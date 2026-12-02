# Triple Helix Sri Lanka Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild triplehelix.ieee.lk as an editorial site whose structure drives visitors into the 2026 final report, with a light/night theme switch, at or above the visual quality of live.igt1sl.com, losing none of the existing content.

**Architecture:** Static site, no backend. Tailwind v4 configured CSS-first in `src/app.css`, built by `@tailwindcss/cli` into `css/app.css`, which is committed so GitHub Pages keeps serving `main` at `/` with no deploy change. Theme is an attribute on `<html>` set by a blocking inline script before first paint. A content inventory harness extracts every visible string, link, image and alt from the pre-rebuild pages and fails the build if any goes missing.

**Tech Stack:** Tailwind CSS v4, `@tailwindcss/cli`, Node's built-in `node:test`, Outfit and Inter from Google Fonts, vanilla JS (no framework, no Lucide).

**Spec:** `docs/superpowers/specs/2026-12-02-triple-helix-redesign-design.md`

## Global Constraints

- Node's built-in `node:test` is the only test runner. No test framework dependency.
- Only two npm dependencies, both dev: `tailwindcss` and `@tailwindcss/cli`.
- `css/app.css` is a committed build artefact. `npm run check` must fail if it is stale.
- Display face is **Outfit**, weights 500 and 600 only, never 800. Body face is **Inter**. Outfit is never used for running text.
- Display tracking is `-0.03em`, tightening to `-0.038em` above 90px. Never `-0.05em`.
- Theme attribute is `data-theme` on `<html>`, values exactly `light` and `night`. The night variant selector is `@custom-variant night (&:where([data-theme="night"], [data-theme="night"] *))`.
- Palette tokens, exact values: `--color-paper` `#FAFAF9`/`#080C14`, `--color-raised` `#FFFFFF`/`#0F1724`, `--color-ink` `#0A0A0A`/`#F4F6F8`, `--color-ink-muted` `#55606E`/`#9BA7B6`, `--color-rule` `#E2E5E9`/`#1C2736`, `--color-accent` `#00629B`/`#00A3E0`, `--color-deep` `#00385E` in both.
- No new factual claims. Copy is reused, re-cut, or corrected in tense only where the spec records the national roundtable as having happened. `biomed.html` is the sole exception and every statement on it traces to the final report PDF.
- `1ejK6s82bJX9XwZi_JZZU6JoBK9e7AbCC` is a Drive **folder** ("Outcome Report") holding the **2026** final report PDF. Link it verbatim as `https://drive.google.com/drive/folders/1ejK6s82bJX9XwZi_JZZU6JoBK9e7AbCC?usp=sharing`. It replaced the earlier 2026 file link `1ZCr9_LjnJEN6ODx-PsG8o884ja-OKd1E` at the user's request, so never reintroduce that one (`tests/reportLinks.test.mjs` fails if it comes back). `1tBEUuG_5ZCPmpTQt3VJMpWWV-VPZub0K` is the **2025** report. Never conflate them.
- Remove from all six pages: the `cdn.tailwindcss.com` script, `js/tailwinf.config.js`, and every `unpkg.com/lucide` script and `data-lucide` attribute.
- Preserve on all six pages: canonical, Open Graph, Twitter card, JSON-LD, favicons, webmanifest links.
- No em dashes in any prose written into the repo.

## Review Focus

These are implied by the spec but owned by no task's happy path. Each line's test is added to the task named.

1. **Scroll-reveal with JavaScript unavailable.** If reveal styles start at `opacity: 0`, a blocked or failed script leaves the entire page invisible, silently destroying goal 7. Reveals must be opt-in from JS (a class JS adds), never opt-out. Test in Task 4.
2. **First visit with `prefers-color-scheme: dark` and no stored choice.** Must resolve to night before first paint, not after. Test in Task 3.
3. **`localStorage` throwing in private mode.** The theme boot script and the toggle must both work for the session rather than throwing and leaving the page unstyled. Test in Task 3.
4. **`prefers-reduced-motion: reduce`.** Transforms off, pinned stepper degrades to ordinary stacked scroll, counters show final values. Test in Task 6.
5. **360px viewport.** Hero display type at the bottom of its `clamp()` must not overflow horizontally, and the two-column pinned module must stack. Test in Task 6.

---

### Task 1: Content inventory harness and baseline

The safety net. Built first so every later task is measured by it.

**Files:**
- Create: `package.json`
- Create: `scripts/content-inventory.mjs`
- Create: `scripts/content-check.mjs`
- Create: `docs/content-baseline.json`
- Test: `tests/contentInventory.test.mjs`

**Interfaces:**
- Produces: `extractInventory(html: string) -> { text: string[], hrefs: string[], srcs: string[], alts: string[] }` from `scripts/content-inventory.mjs`. Text nodes are whitespace-normalised to single spaces and trimmed; empty strings are dropped; `<script>` and `<style>` contents are excluded; HTML comments are excluded.
- Produces: `npm run content-check`, exit 1 on unjustified loss.

- [ ] **Step 1: Write the failing test**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractInventory } from '../scripts/content-inventory.mjs';

test('collects visible text, normalising whitespace', () => {
  const inv = extractInventory('<p>Triple   Helix\n  Sri Lanka</p>');
  assert.deepEqual(inv.text, ['Triple Helix Sri Lanka']);
});

test('excludes script and style contents', () => {
  const inv = extractInventory('<script>var a=1</script><style>p{}</style><p>Keep</p>');
  assert.deepEqual(inv.text, ['Keep']);
});

test('excludes HTML comments', () => {
  const inv = extractInventory('<!-- <span>Upcoming</span> --><p>Keep</p>');
  assert.deepEqual(inv.text, ['Keep']);
});

test('collects hrefs, srcs and alts', () => {
  const inv = extractInventory('<a href="/r.pdf">R</a><img src="a.jpg" alt="A photo">');
  assert.deepEqual(inv.hrefs, ['/r.pdf']);
  assert.deepEqual(inv.srcs, ['a.jpg']);
  assert.deepEqual(inv.alts, ['A photo']);
});

test('decodes entities so comparisons are not defeated by encoding', () => {
  const inv = extractInventory('<p>Power &amp; Energy</p>');
  assert.deepEqual(inv.text, ['Power & Energy']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/contentInventory.test.mjs`
Expected: FAIL, cannot resolve `../scripts/content-inventory.mjs`

- [ ] **Step 3: Create `package.json`**

Name `triplehelix-ieee-lk`, `"private": true`, `"type": "module"`. devDependencies `tailwindcss` and `@tailwindcss/cli` at `^4`. Scripts: `test` runs `node --test tests/`, `content-check` runs `node scripts/content-check.mjs`. Build scripts are added in Task 2.

- [ ] **Step 4: Implement `extractInventory(html)` in `scripts/content-inventory.mjs`**

Regex-based, no DOM dependency. Strip comments, then `<script>`/`<style>` blocks, then collect attribute values, then strip remaining tags and split on tag boundaries for text. Decode the five XML entities plus `&nbsp;` and `&#39;`.

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/contentInventory.test.mjs`
Expected: PASS, 5 tests

- [ ] **Step 6: Implement `scripts/content-check.mjs`**

Reads `docs/content-baseline.json`. For each of the six pages, builds the current inventory from disk and reports baseline entries absent from it, grouped by page and kind. Entries matching `docs/content-waivers.json` (a list of `{ page, kind, value, reason }`) are reported as waived with their reason, not as failures. Exit 1 if any unwaived loss. Print a one-line summary per page either way.

- [ ] **Step 7: Generate and commit the baseline**

Run: `node scripts/content-inventory.mjs --from-git HEAD --out docs/content-baseline.json`
Expected: baseline containing all six pages. Sanity-check that `index.html` text includes `Catalyzing the Triple Helix Model of Innovation for the Digital Age of Sri Lanka` and that hrefs include both Drive IDs.

- [ ] **Step 8: Verify the harness detects a real loss**

Temporarily delete the committee section from `index.html`, run `npm run content-check`, confirm it exits 1 and names the missing names. Restore the file with `git checkout -- index.html`.

- [ ] **Step 9: Commit**

```bash
git add package.json scripts/ tests/ docs/content-baseline.json
git commit -m "test: add content inventory harness and pre-rebuild baseline"
```

---

### Task 2: Tailwind build, tokens, and the night variant

**Files:**
- Create: `src/app.css`
- Create: `css/app.css` (build output, committed)
- Modify: `package.json` (build scripts)
- Test: `tests/buildCss.test.mjs`

**Interfaces:**
- Consumes: `package.json` from Task 1.
- Produces: `npm run build` emitting `css/app.css`; `npm run check` failing on a stale artefact. Semantic utility names available to all later tasks: `bg-paper`, `bg-raised`, `text-ink`, `text-ink-muted`, `border-rule`, `text-accent`, `bg-accent`, `bg-deep`, and the `night:` variant prefix.

- [ ] **Step 1: Write the failing test**

```js
test('built css defines both theme scopes for every palette token', async () => {
  const css = await readFile('css/app.css', 'utf8');
  for (const token of ['--color-paper','--color-raised','--color-ink','--color-ink-muted','--color-rule','--color-accent','--color-deep']) {
    assert.match(css, new RegExp(`${token}\\s*:`), `${token} missing`);
  }
  assert.match(css, /#00629B/i, 'light accent missing');
  assert.match(css, /#00A3E0/i, 'night accent missing');
});

test('built css carries the night variant selector', async () => {
  const css = await readFile('css/app.css', 'utf8');
  assert.match(css, /\[data-theme="night"\]/);
});

test('built css is not stale', async () => {
  // rebuilds to a temp path and byte-compares against the committed file
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL, `css/app.css` does not exist

- [ ] **Step 3: Install dependencies**

Run: `npm install`

- [ ] **Step 4: Write `src/app.css`**

`@import "tailwindcss";` then the `@custom-variant night` line verbatim from Global Constraints, then `@theme` declaring the font families and the light palette, then a `[data-theme="night"]` block overriding the palette tokens, then `@layer base` setting `body` background and colour from tokens and the Outfit display scale as `clamp()` values. Google Fonts are linked from the HTML, not imported here, so the stylesheet has no network dependency.

- [ ] **Step 5: Add build scripts to `package.json`**

`build`: `tailwindcss -i src/app.css -o css/app.css --minify`. `check`: builds to a temp file and diffs against `css/app.css`.

- [ ] **Step 6: Build and run tests**

Run: `npm run build && npm test`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/app.css css/app.css tests/buildCss.test.mjs
git commit -m "build: add tailwind v4 pipeline with light and night tokens"
```

---

### Task 3: Theme boot, toggle, and logo lockup

Owns Review Focus items 2 and 3.

**Files:**
- Create: `res/images/logo/ieee-sl-logo-horizontal.png` (copied from `ieee.lk---revamp/public/brand/logo-primary.png`)
- Create: `js/theme.js`
- Modify: `src/app.css`
- Test: `tests/theme.test.mjs`

**Interfaces:**
- Produces: the blocking boot snippet as an exported string constant `THEME_BOOT` in `js/theme.js` so tests can evaluate it, and the same text inlined in each page's `<head>`. Produces `window.__setTheme(next)` for the toggle.

**Note on the white logo:** the spec describes generating a second reversed file. Use `filter: brightness(0) invert(1)` on the single blue PNG under the night variant instead. The mark is solid IEEE Blue with transparent cutouts, so the filter yields exactly the approved reversed-white treatment, with no second asset, no generation script, and no chance of the two files drifting.

- [ ] **Step 1: Write the failing test**

```js
test('resolves to night when the system prefers dark and nothing is stored', () => {
  const doc = fakeDoc(); runBoot({ doc, stored: null, prefersDark: true });
  assert.equal(doc.documentElement.dataset.theme, 'night');
});

test('a stored choice beats the system preference', () => {
  const doc = fakeDoc(); runBoot({ doc, stored: 'light', prefersDark: true });
  assert.equal(doc.documentElement.dataset.theme, 'light');
});

test('falls back to light when localStorage throws', () => {
  const doc = fakeDoc();
  runBoot({ doc, storageThrows: true, prefersDark: false });
  assert.equal(doc.documentElement.dataset.theme, 'light');
});

test('setTheme does not throw when localStorage is blocked', () => {
  assert.doesNotThrow(() => setTheme('night', { storageThrows: true }));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/theme.test.mjs`
Expected: FAIL, `js/theme.js` not found

- [ ] **Step 3: Implement `js/theme.js`**

Export `THEME_BOOT` (a self-contained IIFE string, no dependencies, safe to inline) and `setTheme(next, opts)`. Both wrap every storage access in try/catch. `THEME_BOOT` must read storage, fall back to `matchMedia('(prefers-color-scheme: dark)')`, and set `document.documentElement.dataset.theme` synchronously.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/theme.test.mjs`
Expected: PASS, 4 tests

- [ ] **Step 5: Copy the horizontal logo and add lockup styles**

```bash
cp "../ieee.lk---revamp/public/brand/logo-primary.png" res/images/logo/ieee-sl-logo-horizontal.png
```

Add a `.logo-mark` rule in `src/app.css` with the night-variant filter above. Verify the copied file is 3703x556.

- [ ] **Step 6: Build and commit**

```bash
npm run build
git add js/theme.js tests/theme.test.mjs res/images/logo/ieee-sl-logo-horizontal.png src/app.css css/app.css
git commit -m "feat: add flash-free theme boot, toggle, and horizontal logo lockup"
```

---

### Task 4: Shared chrome and the reveal mechanism

Owns Review Focus item 1.

**Files:**
- Create: `js/site.js`
- Modify: `src/app.css`
- Test: `tests/reveal.test.mjs`

**Interfaces:**
- Consumes: `setTheme` from Task 3.
- Produces: the header and footer markup pattern that Tasks 5, 6, 7 and 8 copy verbatim; `.reveal` / `.reveal-in` CSS contract; the lightbox, track-tab and click-to-play behaviours carried over from `js/script.js` with Lucide removed.

- [ ] **Step 1: Write the failing test**

```js
test('reveal styles are opt-in, so content is visible without JS', async () => {
  const css = await readFile('css/app.css', 'utf8');
  // .reveal alone must never set opacity:0; only .js-on .reveal may.
  assert.doesNotMatch(css, /(^|[^-\w])\.reveal\s*\{[^}]*opacity\s*:\s*0/);
  assert.match(css, /\.js-on\s+\.reveal/);
});

test('site.js marks the document before any reveal styling applies', async () => {
  const js = await readFile('js/site.js', 'utf8');
  assert.match(js, /classList\.add\('js-on'\)/);
});

test('reveal is disabled under reduced motion', async () => {
  const css = await readFile('css/app.css', 'utf8');
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/reveal.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement the reveal contract in `src/app.css` and `js/site.js`**

`js/site.js` adds `js-on` to `<html>` as its first statement. Only `.js-on .reveal` sets the hidden state; `.js-on .reveal.reveal-in` returns to the visible state. An `IntersectionObserver` adds `reveal-in`. The whole hidden state is nulled inside a `prefers-reduced-motion: reduce` block. Port the lightbox, tab, carousel, click-to-play and feedback-button behaviours from `js/script.js`, dropping `renderIcons`.

- [ ] **Step 4: Run tests**

Run: `npm run build && npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/site.js src/app.css css/app.css tests/reveal.test.mjs
git commit -m "feat: add shared chrome, JS-opt-in reveals, and port page behaviours"
```

---

### Task 5: index.html chapters 01 to 04

**Files:**
- Modify: `index.html`
- Create: `res/images/report-cover.jpg`
- Create: `scripts/make-report-cover.mjs`

**Interfaces:**
- Consumes: chrome from Task 4, tokens from Task 2, theme boot from Task 3.
- Produces: chapter section ids `home`, `report`, `about`, `journey`, preserved from the current page so existing inbound anchors keep working.

- [ ] **Step 1: Render the report cover**

`scripts/make-report-cover.mjs` renders page 1 of `report/triple-helix-sri-lanka-2026-final-report.pdf` to `res/images/report-cover.jpg` at 1400px wide. Add `npm run cover`. If no renderer is available in the environment, stop and report that rather than substituting a placeholder.

- [ ] **Step 2: Replace the head and chapters 01 to 04**

Strip the CDN script, the Tailwind config script and every Lucide reference. Link `css/app.css`, Outfit and Inter. Inline `THEME_BOOT`. Keep every SEO tag and JSON-LD block byte-identical. Build the hero, the report chapter, the Industry/Academia/Government columns and the pinned three-stage module per the spec. Correct the stage 03 paragraph to past tense. Keep both Drive links, the 2026 one primary.

- [ ] **Step 3: Run the content check**

Run: `npm run content-check`
Expected: `index.html` reports only waived losses, which at this point should be the CDN and Lucide URLs and the tense-corrected sentence. Add each to `docs/content-waivers.json` with its reason. Any committee name, email, figure or image path appearing as lost is a bug to fix, not to waive.

- [ ] **Step 4: Verify in the browser**

Serve the directory, open it in the browser pane, screenshot light and night at 1440px. Confirm no flash on reload in night, and that the hero has exactly one primary action.

- [ ] **Step 5: Commit**

```bash
git add index.html res/images/report-cover.jpg scripts/make-report-cover.mjs docs/content-waivers.json package.json
git commit -m "feat: rebuild index chapters 01-04 in the editorial system"
```

---

### Task 6: index.html chapters 05 to 08

Owns Review Focus items 4 and 5.

**Files:**
- Modify: `index.html`
- Test: `tests/responsive.test.mjs`

**Interfaces:**
- Consumes: everything from Task 5.
- Produces: section ids `tracks`, `roundtable-2025`, `past-success`, `ieee-foundation`, `contact` preserved.

- [ ] **Step 1: Write the failing test**

```js
test('hero display type cannot overflow a 360px viewport', async () => {
  const css = await readFile('css/app.css', 'utf8');
  // every clamp() used for display sizes must have a minimum that fits 360px
  // with the page gutter; assert no clamp minimum exceeds 68px
});

test('every section id from the pre-rebuild page still exists', async () => {
  const html = await readFile('index.html', 'utf8');
  for (const id of ['home','report','about','journey','stage-podcast','stage-roundtables','stage-iag','tracks','roundtable-2025','past-success','ieee-foundation','contact']) {
    assert.match(html, new RegExp(`id="${id}"`), `#${id} missing`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/responsive.test.mjs`
Expected: FAIL on the ids not yet present

- [ ] **Step 3: Build chapters 05 to 08**

Tracks as a numbered index with the four-tab 2026 gallery beneath it. Evidence with the 2025 and 2024 figures and the photo mosaic, small source images confined to small cells. Committee, then the Section snapshot band. Footer with numbered nav and a second theme toggle.

- [ ] **Step 4: Run tests and the content check**

Run: `npm test && npm run content-check`
Expected: PASS, and `index.html` showing no unwaived losses

- [ ] **Step 5: Verify responsive and reduced-motion behaviour**

In the browser pane at 360px: no horizontal scroll, stepper stacked. With `prefers-reduced-motion: reduce` emulated: content visible, no transforms. Screenshot both.

- [ ] **Step 6: Commit**

```bash
git add index.html tests/responsive.test.mjs
git commit -m "feat: rebuild index chapters 05-08 and confirm content parity"
```

---

### Task 7: Restyle the four populated track pages

**Files:**
- Modify: `computing.html`, `electronics.html`, `power-energy.html`, `telecommunications.html`
- Create: `scripts/migrate-palette.mjs`
- Test: `tests/palette.test.mjs`

**Interfaces:**
- Consumes: the header and footer pattern from Task 4.
- Produces: the restyled page pattern that Task 8 follows for `biomed.html`.

- [ ] **Step 1: Write the failing test**

```js
test('no page keeps hard-coded palette classes', async () => {
  for (const page of ['computing','electronics','power-energy','telecommunications','biomed','index']) {
    const html = await readFile(`${page}.html`, 'utf8');
    assert.doesNotMatch(html, /\b(text|bg|border)-(gray|slate|zinc)-\d{2,3}\b/, `${page}.html`);
    assert.doesNotMatch(html, /\bbrand-(dark|medium|light|accent-blue|accent-teal)\b/, `${page}.html`);
  }
});

test('no page loads a browser-side framework or icon runtime', async () => {
  for (const page of [/* all six */]) {
    const html = await readFile(`${page}.html`, 'utf8');
    assert.doesNotMatch(html, /cdn\.tailwindcss\.com|unpkg\.com\/lucide|tailwinf\.config/);
    assert.doesNotMatch(html, /data-lucide/);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/palette.test.mjs`
Expected: FAIL on all pages

- [ ] **Step 3: Write and run `scripts/migrate-palette.mjs`**

A fixed map from old class to semantic token class (`text-gray-300` and `text-gray-400` to `text-ink-muted`, `text-white` to `text-ink`, `bg-brand-dark` to `bg-paper`, `bg-brand-medium`/`bg-brand-light` to `bg-raised`, `border-brand-light` to `border-rule`, `text-brand-accent-blue`/`text-brand-accent-teal` to `text-accent`, and so on). It rewrites files in place and prints a count of substitutions per file. Run it over all six pages.

- [ ] **Step 4: Replace head, header and footer on the four pages**

Same treatment as Task 5 step 2. Apply the eyebrow, section-index and hairline furniture over the existing content order. Relabel the navbar "Download Report" button as the 2025 report and add the 2026 report as the primary action.

- [ ] **Step 5: Run tests and the content check**

Run: `npm test && npm run content-check`
Expected: PASS. Every contributing-organisation chip on every page must still be present; this is the largest block of easily-lost content in the repo.

- [ ] **Step 6: Commit**

```bash
git add computing.html electronics.html power-energy.html telecommunications.html scripts/migrate-palette.mjs tests/palette.test.mjs
git commit -m "feat: restyle the four populated track pages onto the new system"
```

---

### Task 8: Fill and restyle biomed.html

The only task that authors content. Every statement must trace to the report.

**Files:**
- Modify: `biomed.html`
- Create: `docs/biomed-sources.md`

- [ ] **Step 1: Extract the Biomedical section from the report**

Read the Biomedical Engineering section of `report/triple-helix-sri-lanka-2026-final-report.pdf`. Record in `docs/biomed-sources.md` each claim that will appear on the page with its page number in the report, so a reviewer can check it. If the report has no Biomedical section, stop and report that rather than writing from the photographs.

- [ ] **Step 2: Build the page**

Match the structure of `computing.html`: overview, key discussion points, action items, contributing organisations if the report names any, and the six existing biomedical photos. Remove the future-tense stub sentence. Nothing appears that is not in `docs/biomed-sources.md`.

- [ ] **Step 3: Run tests and the content check**

Run: `npm test && npm run content-check`
Expected: PASS. The removed stub sentence is the one waived loss, with its reason.

- [ ] **Step 4: Commit**

```bash
git add biomed.html docs/biomed-sources.md docs/content-waivers.json
git commit -m "feat: fill the biomedical track page from the final report"
```

---

### Task 9: CI, final verification, and handover

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `README.md`

- [ ] **Step 1: Write the workflow**

Runs on push and pull request: `npm ci`, `npm test`, `npm run check`, `npm run content-check`. Note in the commit message that the user must push this file, since the working token has no `workflow` scope.

- [ ] **Step 2: Document the build in `README.md`**

How to install, build, test, and regenerate the cover; that `css/app.css` is committed and must be rebuilt after editing `src/app.css`; and what `content-check` is for.

- [ ] **Step 3: Full verification sweep**

Run: `npm test && npm run check && npm run content-check`
Then in the browser pane, across all six pages: light and night at 1440px and 360px, reload in night with no flash, theme choice persisting across navigation, lightbox and track tabs working, and the report link resolving. Screenshot each page in both themes.

- [ ] **Step 4: Confirm the waiver list is honest**

Read `docs/content-waivers.json` end to end. Every entry must be a deliberate removal with a reason a reviewer would accept. Anything that crept in to silence a real loss is fixed instead.

- [ ] **Step 5: Commit and open the pull request**

```bash
git add README.md .github/workflows/ci.yml
git commit -m "ci: verify build freshness and content parity on every push"
```

Open a PR against `main` summarising the redesign, the content-parity result, and the fact that the workflow file needs the user's push.

---

## Self-Review

**Spec coverage.** Goals 1 to 6 land in Tasks 2 to 8; goal 7 is Task 1 and is re-checked in every later task. Both anti-goals about flashing and npm-to-fix-a-typo are covered by Tasks 3 and 2 respectively. The IGT1-clone anti-goal is a judgement call carried by the Outfit constraint and the chapter structure, not testable.

**Deviation from the spec, recorded deliberately.** The spec calls for generating a second reversed-white logo file. Task 3 uses a CSS filter on the single blue mark instead, for the reasons given there. Same visual result, one fewer asset to drift.

**Proportion.** Nine tasks against a spec of comparable length. Test code appears only where assertions pin exact values; implementation bodies are left to the implementer throughout.
