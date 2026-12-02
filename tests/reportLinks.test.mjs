// The report links on the LIVE pages. contentBaselinePin.test.mjs pins what
// the pages said before the rebuild; this pins what they must say now, so a
// later task cannot quietly put back a replaced link or conflate the reports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractInventory } from '../scripts/content-inventory.mjs';

// The user's "Outcome Report" Drive folder, which holds the 2026 final report
// PDF. It replaced the 2026 file link below at the user's request.
const REPORT_2026_FOLDER = 'https://drive.google.com/drive/folders/1ejK6s82bJX9XwZi_JZZU6JoBK9e7AbCC?usp=sharing';
const REPLACED_2026_FILE_ID = '1ZCr9_LjnJEN6ODx-PsG8o884ja-OKd1E';
// A different document: the 2025 report, behind the track pages' button.
const REPORT_2025_ID = '1tBEUuG_5ZCPmpTQt3VJMpWWV-VPZub0K';

const live = (page) => readFileSync(page, 'utf8');

test('index.html links the 2026 report mirror to the Outcome Report Drive folder', () => {
  const html = live('index.html');
  assert.ok(extractInventory(html).hrefs.includes(REPORT_2026_FOLDER), 'the folder URL, verbatim, including ?usp=sharing');
  const a = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]).find((t) => t.includes(REPORT_2026_FOLDER));
  assert.match(a, /\starget="_blank"/);
  assert.match(a, /\srel="noopener noreferrer"/);
  assert.match(a, /\sclass="btn-quiet"/);
});

test('the replaced 2026 Drive file link is gone from index.html', () => {
  assert.ok(!live('index.html').includes(REPLACED_2026_FILE_ID), 'the old file ID must not come back');
});

test('the 2025 report link stays where it was, and never on index.html', () => {
  const count = (page) => extractInventory(live(page)).hrefs.filter((h) => h.includes(REPORT_2025_ID)).length;
  for (const page of ['computing.html', 'electronics.html', 'power-energy.html', 'telecommunications.html']) {
    assert.equal(count(page), 1, `${page} keeps its one 2025 report link`);
  }
  assert.equal(count('biomed.html'), 0, 'biomed.html never had it');
  assert.equal(count('index.html'), 0, 'the 2025 report is not the 2026 one');
});
