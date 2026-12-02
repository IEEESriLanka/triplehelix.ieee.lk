// The track pages are on the token system: no hard-coded palette classes, no
// browser-side Tailwind or Lucide, the shared chrome, and the two reports kept
// apart. index.html is left out here on purpose while its chapters 05 to 08 are
// rebuilt in parallel; it joins the loops once that lands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { migrateClassList, migrateHtml } from '../scripts/migrate-palette.mjs';

const PAGES = ['computing', 'electronics', 'power-energy', 'telecommunications', 'biomed'];
// The page-agnostic rules also guard the homepage. Builder B could not include it,
// because chapters 05-08 were being rebuilt in parallel; they are merged now.
const ALL_PAGES = [...PAGES, 'index'];
const read = (page) => readFile(`${page}.html`, 'utf8');

test('no page keeps hard-coded palette classes', async () => {
  for (const page of ALL_PAGES) {
    const html = await read(page);
    assert.doesNotMatch(html, /\b(text|bg|border)-(gray|slate|zinc)-\d{2,3}\b/, `${page}.html`);
    assert.doesNotMatch(html, /\bbrand-(dark|medium|light|accent-blue|accent-teal)\b/, `${page}.html`);
  }
});

test('no page loads a browser-side framework or icon runtime', async () => {
  for (const page of ALL_PAGES) {
    const html = await read(page);
    assert.doesNotMatch(html, /cdn\.tailwindcss\.com|unpkg\.com\/lucide|tailwinf\.config/, `${page}.html`);
    assert.doesNotMatch(html, /data-lucide|lucide\.createIcons/, `${page}.html`);
  }
});

test('no page writes a literal colour or an 800 weight in its markup', async () => {
  for (const page of ALL_PAGES) {
    const html = await read(page);
    // theme-color is an SEO artefact kept byte-identical; it is the one hex allowed.
    const body = html.replace(/<meta name="theme-color"[^>]*>/, '').replace(/\shref="[^"]*"/g, '');
    assert.doesNotMatch(body, /#[0-9a-fA-F]{3,8}\b/, `${page}.html has a hex colour`);
    assert.doesNotMatch(body, /\b(?:rgb|rgba|hsl|hsla)\(/, `${page}.html has a colour function`);
    assert.doesNotMatch(html, /font-extrabold|font-black|wght@[^"]*800/, `${page}.html`);
  }
});

test('every track page carries the shared chrome and theme boot', async () => {
  for (const page of PAGES) {
    const html = await read(page);
    assert.match(html, /<html lang="en" data-theme="light"/, `${page}.html`);
    assert.match(html, /<link rel="stylesheet" href="css\/app\.css">/, `${page}.html`);
    assert.match(html, /<script type="module" src="js\/site\.js"><\/script>/, `${page}.html`);
    assert.match(html, /family=Inter:wght@400;500;600&family=Outfit:wght@500;600/, `${page}.html`);
    assert.match(html, /<header class="site-header">/, `${page}.html`);
    assert.match(html, /id="mobile-menu-button"/, `${page}.html`);
    assert.match(html, /<footer class="site-footer">/, `${page}.html`);
    assert.match(html, /<main id="main">/, `${page}.html`);
    // The current page is the one marked in the menu, and only that one.
    const current = [...html.matchAll(/<a href="([^"]+)" aria-current="page">/g)].map((m) => m[1]);
    // Clean URLs: the site links to /computing, never computing.html.
    assert.deepEqual(current, [`/${page}`], `${page}.html aria-current`);
  }
});

test('the 2026 report is the primary action and the 2025 report says it is 2025', async () => {
  for (const page of ['computing', 'electronics', 'power-energy', 'telecommunications']) {
    const html = await read(page);
    assert.match(html, /<a href="report\/triple-helix-sri-lanka-2026-final-report\.pdf"[^>]*class="btn-primary"/, `${page}.html primary`);
    const a2025 = /<a href="https:\/\/drive\.google\.com\/file\/d\/1tBEUuG_5ZCPmpTQt3VJMpWWV-VPZub0K[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(html);
    assert.ok(a2025, `${page}.html keeps the 2025 report link`);
    assert.match(a2025[1], /2025 report/, `${page}.html labels the 2025 link`);
    assert.doesNotMatch(a2025[0], /btn-primary/, `${page}.html: the 2025 report is not the primary action`);
  }
});

test('the lightbox follows the shared contract: no <img> until first open', async () => {
  for (const page of PAGES) {
    const html = await read(page);
    const m = /<div id="lightbox"[\s\S]*?<p data-lightbox-caption[^>]*><\/p>\s*<\/div>/.exec(html);
    if (!m) continue;
    assert.doesNotMatch(m[0], /<img\b/, `${page}.html lightbox`);
  }
});

test('migrate-palette maps old classes onto tokens, keeping variants and opacity', () => {
  assert.equal(migrateClassList('text-gray-300 text-gray-400').out, 'text-ink-muted text-ink-muted');
  assert.equal(migrateClassList('bg-brand-dark/90 hover:text-brand-accent-blue').out, 'bg-paper/90 hover:text-accent');
  assert.equal(migrateClassList('bg-brand-medium border border-brand-light').out, 'bg-raised border border-rule');
  assert.equal(migrateClassList('text-brand-accent-teal bg-brand-light').out, 'text-accent bg-raised');
  assert.equal(migrateClassList('text-gray-200').out, 'text-ink');
  const { out, count } = migrateHtml('<p class="text-white text-gray-300">text-gray-300 in prose</p>');
  assert.equal(out, '<p class="text-ink text-ink-muted">text-gray-300 in prose</p>');
  assert.equal(count, 2);
});

test('biomed.html is filled from the report and keeps its qualifier', async () => {
  const html = await read('biomed');
  assert.ok(html.includes('Proposed Follow-Up Actions &amp; Responsibilities (Subject to Confirmation)'), 'the report\'s qualifier stays');
  assert.doesNotMatch(html, /we are excited to see what the Biomedical Engineering/, 'the future-tense stub is gone');
  assert.equal((html.match(/<img src="res\/images\/2026\/biomedical\/biomedical-0[1-6]\.jpg"[^>]*data-lightbox/g) ?? []).length, 6);
  assert.match(html, /<div id="lightbox"/);
});
