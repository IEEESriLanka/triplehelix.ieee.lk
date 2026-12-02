import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { buildTo } from '../scripts/build-css.mjs';

const TOKENS = ['--color-paper', '--color-raised', '--color-ink', '--color-ink-muted', '--color-rule', '--color-accent', '--color-deep'];
const has = (s, re, msg = String(re)) => assert.ok(re.test(s), 'missing: ' + msg);
const lacks = (s, re, msg = String(re)) => assert.ok(!re.test(s), 'unexpected: ' + msg);
// The minifier lowercases hex and shortens #ffffff to #fff, so match either spelling.
const hex = (v) => {
  const l = v.toLowerCase();
  const s = /^#(.)\1(.)\2(.)\3$/.exec(l);
  return s ? `(?:${l}|#${s[1]}${s[2]}${s[3]})` : l;
};
const NIGHT_SEL = /\[data-theme=["']?night["']?\]/;
const fwd = (p) => p.replace(/\\/g, '/');

// Declaration block that follows the first occurrence of `selector`.
function block(css, selector) {
  const start = css.indexOf(selector);
  assert.notEqual(start, -1, `${selector} not found`);
  return css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
}

test('built css defines both theme scopes for every palette token', async () => {
  const css = await readFile('css/app.css', 'utf8');
  for (const token of TOKENS) {
    has(css, new RegExp(`${token}\\s*:`), `${token} missing`);
  }
  has(css, /#00629B/i, 'light accent missing');
  has(css, /#00A3E0/i, 'night accent missing');
});

test('light palette lives in the theme root and night overrides in [data-theme="night"]', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const light = { paper: '#FAFAF9', raised: '#FFFFFF', ink: '#0A0A0A', 'ink-muted': '#55606E', rule: '#E2E5E9', accent: '#00629B', deep: '#00385E' };
  const night = { paper: '#080C14', raised: '#0F1724', ink: '#F4F6F8', 'ink-muted': '#9BA7B6', rule: '#1C2736', accent: '#00A3E0' };
  const root = block(css, ':root,:host');
  for (const [k, v] of Object.entries(light)) {
    has(root, new RegExp(`--color-${k}:\\s*${hex(v)}(?![0-9a-f])`, 'i'), `light ${k}`);
  }
  const nightBlock = block(css, '[data-theme=night]{');
  for (const [k, v] of Object.entries(night)) {
    has(nightBlock, new RegExp(`--color-${k}:\\s*${hex(v)}(?![0-9a-f])`, 'i'), `night ${k}`);
  }
  lacks(nightBlock, /--color-deep/, 'deep is identical in both themes');
});

test('built css carries the night variant selector', async () => {
  const css = await readFile('css/app.css', 'utf8');
  // The minifier drops the quotes around the attribute value.
  has(css, NIGHT_SEL);
});

test('semantic utilities and the night: variant resolve from the theme', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'tw-'));
  await writeFile(join(dir, 'fixture.html'),
    '<p class="bg-paper bg-raised text-ink text-ink-muted border-rule text-accent bg-accent bg-deep night:bg-raised"></p>');
  const entry = join(dir, 'entry.css');
  await writeFile(entry, `@import "${fwd(resolve('src/app.css'))}";\n@source "${fwd(dir)}";\n`);
  const out = join(dir, 'out.css');
  buildTo(out, entry);
  const css = await readFile(out, 'utf8');
  for (const u of ['bg-paper', 'bg-raised', 'text-ink', 'text-ink-muted', 'border-rule', 'text-accent', 'bg-accent', 'bg-deep']) {
    has(css, new RegExp(`\\.${u}[{:,\\s]`), `.${u} missing`);
  }
  has(css, /\.night\\:bg-raised/, 'night:bg-raised missing');
  has(css, new RegExp(`${NIGHT_SEL.source} \\*`),'night variant selector must cover descendants');
});

test('display type uses Outfit and Inter, tight tracking, never 800 or -0.05em, no network', async () => {
  const css = await readFile('css/app.css', 'utf8');
  has(css, /Outfit/);
  has(css, /Inter/);
  has(css, /-0?\.03em/);
  has(css, /-0?\.038em/);
  lacks(css, /-0?\.05em/);
  lacks(css, /font-weight:\s*800/);
  lacks(css, /@import\s+url|fonts\.googleapis/, 'no network dependency');
});

test('built css is not stale', () => {
  const r = spawnSync(process.execPath, ['scripts/check-css.mjs'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr + r.stdout);
});

test('check-css fails when the artefact differs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'stale-'));
  const bad = join(dir, 'app.css');
  await writeFile(bad, '/* stale */');
  const r = spawnSync(process.execPath, ['scripts/check-css.mjs', bad], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /out of date/i);
});
