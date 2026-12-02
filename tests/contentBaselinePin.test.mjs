// Pins existing state (not red-green): guards against regenerating the baseline from an already-modified page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const idx = JSON.parse(readFileSync('docs/content-baseline.json', 'utf8')).pages['index.html'];
const all = JSON.parse(readFileSync('docs/content-baseline.json', 'utf8')).pages;

test('baseline pins the six committee names and their mailto addresses', () => {
  for (const n of ['Prof. Tharaka Samarasinghe', 'Manodya Nabadawewa', 'Mohammed Jaseem', 'Kasundi Neelagolla', 'Prabhani Jayaweera', 'Asiri Weerasinghe'])
    assert.ok(idx.text.includes(n), n);
  for (const m of ['tharakas@uom.lk', 'manodyanabadawewa@gmail.com', 'jaseemm@ieee.org', 'kasu@ieee.org', 'prabhanijayaweera@gmail.com', 'va.weerasinghe@gmail.com'])
    assert.ok(idx.hrefs.includes(`mailto:${m}`), m);
});

test('baseline pins headline statistics', () => {
  // 24 and 500k+ are the figures PR #7 put on main; the baseline is taken from main.
  for (const s of ['175+', '90+', '150+', '80+', '24', '500k+']) assert.ok(idx.text.includes(s), s);
});

test('baseline pins the YouTube ID, feedback form and both Drive IDs', () => {
  assert.ok(idx.attrs.includes('data-youtube|hnaqacdmXo4'));
  assert.ok(idx.hrefs.includes('https://forms.gle/jpQuNLW1Fi1syV4p6'));
  // PR #7's 2026 Drive file link, as it stands on main. The live page replaces it
  // with the user's Outcome Report folder; reportLinks.test.mjs pins that.
  assert.ok(idx.hrefs.some((h) => h.includes('12fyi-fo4KUkJlz95SfD2QnZy9r3hxZVw')));
  assert.ok(all['computing.html'].hrefs.some((h) => h.includes('1tBEUuG_5ZCPmpTQt3VJMpWWV-VPZub0K')));
});
