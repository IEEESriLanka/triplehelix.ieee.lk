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
    '<p class="bg-paper bg-raised text-ink text-ink-muted border-rule text-accent bg-accent bg-deep night:underline"></p>');
  const entry = join(dir, 'entry.css');
  await writeFile(entry, `@import "${fwd(resolve('src/app.css'))}";\n@source "${fwd(dir)}";\n`);
  const out = join(dir, 'out.css');
  buildTo(out, entry);
  const css = await readFile(out, 'utf8');
  for (const u of ['bg-paper', 'bg-raised', 'text-ink', 'text-ink-muted', 'border-rule', 'text-accent', 'bg-accent', 'bg-deep']) {
    has(css, new RegExp(`\\.${u}[{:,\\s]`), `.${u} missing`);
  }
  // underline is not themed by any token, so only the variant can gate it.
  const rule = /\.night\\:underline:where\(([^)]*)\)\{([^}]*)\}/.exec(css);
  assert.ok(rule, 'night:underline rule missing');
  assert.match(rule[1], new RegExp(`${NIGHT_SEL.source} \\*`), 'variant must cover descendants');
  assert.match(rule[1], NIGHT_SEL, 'variant must match the root');
  assert.match(rule[2], /text-decoration-line:underline/);
});

test('build takes its sources only from the pages and js, not the whole repo', async () => {
  const src = await readFile('src/app.css', 'utf8');
  assert.match(src, /@import "tailwindcss" source\(none\)/);
  assert.match(src, /@source "\.\.\/\*\.html"/);
  assert.match(src, /@source "\.\.\/js"/);
});

test('display type uses Outfit and Inter, tight tracking, never 800 or -0.05em, no network', async () => {
  const css = await readFile('css/app.css', 'utf8');
  has(css, /Outfit/);
  has(css, /Inter/);
  has(css, /-0?\.03em/);
  has(css, /-0?\.038em/);
  lacks(css, /-0?\.05em/);
  lacks(css, /@import\s+url|fonts\.googleapis/, 'no network dependency');
});

test('display classes set Outfit at weight 500 or 600 and nothing heavier', async () => {
  const css = await readFile('css/app.css', 'utf8');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));
  // Rules that set the display face (a non-vacuous anchor: they must exist).
  const face = rules.filter((r) => /font-family:\s*var\(--font-display\)/.test(r.body));
  const shared = face.find((r) => ['.display-hero', '.display-chapter', '.display-sub'].every((c) => r.sel.includes(c)));
  assert.ok(shared, 'shared display-face rule not found');
  assert.match(shared.body, /font-weight:500\b/);
  // Every rule touching a display class, or setting the display face, stays at or under 600.
  const touching = rules.filter((r) => /\.display-(hero|chapter|sub)\b/.test(r.sel) || face.includes(r));
  for (const r of touching) {
    for (const [, w] of r.body.matchAll(/font-weight:\s*([^;}]+)/g)) {
      assert.ok(/^\d+$/.test(w) && Number(w) <= 600, `${r.sel} requests font-weight ${w}`);
    }
    assert.doesNotMatch(r.body, /extrabold|font-weight:\s*var/, `${r.sel} uses a weight token`);
  }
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
