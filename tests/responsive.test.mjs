import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const toPx = (v) => {
  const m = /^(-?[\d.]+)(px|rem)$/.exec(v.trim());
  if (!m) return null;
  return m[2] === 'rem' ? Number(m[1]) * 16 : Number(m[1]);
};

test('no font-size clamp() minimum is too large for a 360px viewport', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const mins = [...css.matchAll(/font-size:\s*clamp\(\s*([^,]+),/g)].map((m) => [m[1], toPx(m[1])]);
  assert.ok(mins.length > 0, 'expected font-size clamp() values in css/app.css');
  for (const [raw, px] of mins) {
    if (px === null) continue;
    assert.ok(px <= 68, `clamp minimum ${raw} exceeds 68px`);
  }
});

test('every section id from the pre-rebuild page still exists', async () => {
  const html = await readFile('index.html', 'utf8');
  for (const id of ['home', 'report', 'about', 'journey', 'stage-podcast', 'stage-roundtables', 'stage-iag', 'tracks', 'roundtable-2025', 'past-success', 'ieee-foundation', 'contact']) {
    assert.match(html, new RegExp(`id="${id}"`), `#${id} missing`);
  }
});

test('index.html carries no Lucide hooks, no carousels and no extrabold weight', async () => {
  const html = await readFile('index.html', 'utf8');
  assert.doesNotMatch(html, /data-lucide/);
  assert.doesNotMatch(html, /data-carousel/);
  assert.doesNotMatch(html, /font-(?:extrabold|black)\b/);
});

test('the four-tab 2026 gallery keeps its tab wiring', async () => {
  const html = await readFile('index.html', 'utf8');
  assert.match(html, /id="stage-roundtables"[^>]*data-tabs/);
  for (const t of ['computing', 'electronics', 'biomedical', 'power-energy']) {
    assert.match(html, new RegExp(`data-tab="${t}"`));
    assert.match(html, new RegExp(`data-panel="${t}"`));
  }
});

test('every committee email survives as a mailto link', async () => {
  const html = await readFile('index.html', 'utf8');
  for (const mail of ['tharakas@uom.lk', 'manodyanabadawewa@gmail.com', 'jaseemm@ieee.org', 'kasu@ieee.org', 'prabhanijayaweera@gmail.com', 'va.weerasinghe@gmail.com']) {
    assert.match(html, new RegExp(`href="mailto:${mail.replace(/\./g, '\\.')}"`), `${mail} missing`);
  }
});
