import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { PAGES, inventoryPages } from '../scripts/content-inventory.mjs';

const script = resolve('scripts/content-check.mjs');

function sandbox(waivers) {
  const dir = mkdtempSync(join(tmpdir(), 'cc-'));
  mkdirSync(join(dir, 'docs'));
  const html = '<title>T</title><p>Keep</p><p>Gone</p>';
  for (const p of PAGES) writeFileSync(join(dir, p), html);
  const baseline = { pages: inventoryPages(() => html) };
  writeFileSync(join(dir, 'docs/content-baseline.json'), JSON.stringify(baseline));
  for (const p of PAGES) writeFileSync(join(dir, p), '<title>T</title><p>Keep</p>');
  if (waivers !== undefined) writeFileSync(join(dir, 'docs/content-waivers.json'), waivers);
  return dir;
}
const run = (dir) => spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' });

test('CLI exits 1 on unwaived loss and 0 when every loss is waived', () => {
  assert.equal(run(sandbox()).status, 1);
  const w = PAGES.map((page) => ({ page, kind: 'text', value: 'Gone', reason: 'test waiver' }));
  const r = run(sandbox(JSON.stringify(w)));
  assert.equal(r.status, 0);
  assert.match(r.stdout, /WAIVED \[text\] Gone \(test waiver\)/);
});

test('CLI treats an empty waivers file as no waivers, not an error', () => {
  const r = run(sandbox('[]'));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /LOST \[text\] Gone/);
});

test('CLI treats a zero-byte waivers file as no waivers', () => {
  assert.equal(run(sandbox('')).status, 1);
});

test('CLI names the page when the baseline lacks it, instead of a bare TypeError', () => {
  const dir = sandbox();
  writeFileSync(join(dir, 'docs/content-baseline.json'), JSON.stringify({ pages: {} }));
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /baseline has no entry for index\.html/);
  assert.doesNotMatch(r.stderr, /TypeError/);
});
