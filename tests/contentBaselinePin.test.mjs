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
  for (const s of ['175+', '90+', '150+', '80+', '486k+']) assert.ok(idx.text.includes(s), s);
});

test('baseline pins the YouTube ID, feedback form and both Drive IDs', () => {
  assert.ok(idx.attrs.includes('data-youtube|hnaqacdmXo4'));
  assert.ok(idx.hrefs.includes('https://forms.gle/jpQuNLW1Fi1syV4p6'));
  assert.ok(idx.hrefs.some((h) => h.includes('1ZCr9_LjnJEN6ODx-PsG8o884ja-OKd1E')));
  assert.ok(all['computing.html'].hrefs.some((h) => h.includes('1tBEUuG_5ZCPmpTQt3VJMpWWV-VPZub0K')));
});
