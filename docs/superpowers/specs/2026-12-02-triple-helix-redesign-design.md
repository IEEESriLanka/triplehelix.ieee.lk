# Triple Helix Sri Lanka: site redesign

Date: 2026-12-02
Repo: IEEESriLanka/triplehelix.ieee.lk
Status: design, awaiting approval

## Intent and the why

The 2026 cycle is finished. The podcast ran, four university track roundtables ran, the
national Industry–Academia–Government Roundtable ran, and the consolidated outcome report
is published. The site is no longer announcing an event, it is carrying a finished piece
of work to the people who should read it.

Confirmed with the user during review: the national roundtable has taken place. The live
copy that still says it "will present and launch" the report is stale and moves to past
tense. That is a correction of tense on an event the user confirms happened, not a new
claim.

So the site has one job: **get a visitor into the 2026 final report**. An industry
leader, an academic or a policymaker lands here, and the site's whole structure should
move them toward opening that PDF. Everything else on the page exists to make the report
look worth the time it asks for: who convened it, how it was produced, who was in the
room, what came before.

The current site does not do this. It is a competent dark Tailwind-CDN template:
everything centred, uniform glow-cards, one sky-blue accent, and a hero that offers five
roughly equal destinations. It reads as a brochure for an upcoming event, which is no
longer what this is.

The visual bar is https://live.igt1sl.com/, which the user named directly. That site's
power is editorial restraint, not effects: alternating off-white and deep-navy chapters,
one typeface at one weight set very large with very tight tracking, tiny letterspaced
eyebrow labels, numbered section indices, and scroll-pinned modules that pair a stepper
with a full-height visual panel. We match that discipline and beat it on distinctiveness,
because copying its typeface and section order would only produce a second IGT1.

## Goals

1. The report is the dominant action on the page. One primary button in the hero, one
   full chapter devoted to the report itself, and a persistent route back to it.
2. Visual quality at or above live.igt1sl.com, judged on typography, spacing discipline
   and photo handling rather than on animation count.
3. A genuine light and night theme, switchable by the visitor, remembered between visits,
   honouring the system setting on a first visit, with no flash of the wrong theme.
4. One design system across `index.html` and the five track pages, so the site reads as a
   single object rather than a new homepage bolted onto five old pages.
5. A navbar lockup of the IEEE Sri Lanka Section horizontal logo set against a
   typographic "Triple Helix Sri Lanka" wordmark.
6. Every existing SEO artefact survives: canonical, Open Graph, Twitter card, JSON-LD
   graph, `sitemap.xml`, `robots.txt`, favicons, webmanifest.
7. **No existing content is lost anywhere, and that is proved rather than asserted.**
   Every visible string, every link target, every image and every committee detail that
   exists on the six pages today is still present and reachable after the rebuild.

## Non-goals

- No CMS, no backend, no database. It stays a static site on GitHub Pages.
- No on-site feedback form. The Google Form stays where it is and stays external.
- No new research or new copy sourced from outside. Existing copy is reused and re-cut
  for hierarchy. Micro-edits for length and rhythm are fine, new claims are not.
- Not a 2027 programme site. No countdowns, no "register", no future-tense hero.
- The five track pages get the new chrome, tokens and type system. Their body content is
  restyled, not rewritten. The one exception is `biomed.html`, which is a stub and is
  filled from the final report (see Decisions settled during review).

## Anti-goals

Things that would make this a failure even if it technically shipped:

- **It reads as an IGT1 clone.** Same typeface, same section order, same beats in the
  same sequence. Being recognisably derived from the reference is worse than being
  plainer.
- **The theme switch flashes.** A night-theme visitor seeing a white page for 200ms on
  every navigation is worse than having no switch at all.
- **Fixing a typo needs npm.** A committee member who can edit HTML must still be able to
  edit HTML, and the site must keep working if nobody runs a build for a year.
- **SEO regresses.** This domain is indexed, and the report is the thing being indexed.
- **The IEEE logo gets abused.** No recolouring beyond the approved reversed white, no
  stretching, no crowding inside its clear space.

## Constraints

- GitHub Pages is on `build_type: legacy`, serving branch `main` at path `/`. There is no
  `.github/` directory and no CI today.
- The `gh` token in use has no `workflow` scope, so pushing anything under
  `.github/workflows/` will need the user to do that push.
- Assets on hand: 12 photos from the 2025 roundtable, 24 from the four 2026 track
  roundtables (biomedical are portrait, the rest landscape), 12 from 2024, 6 committee
  headshots, one podcast still, and the 2026 final report PDF at 1.9 MB.
- **Photo resolution is a hard ceiling.** The originals are not available, so the
  committed files are what we have: the 2025 set tops out at 1600x1067, `computing-03`
  is 590x394, four power-energy shots are around 940x788, `power-energy-06` is portrait
  at 1080x1350, and the biomedical six are 784x1080. The mosaic is designed around the
  weakest images rather than discovering them late: small files go in small cells, and
  the full-bleed hero uses one of the 1600px 2025 frames, darkened heavily, which hides
  softness.
- **The horizontal logo is not in this repo.** It lives in the sibling project at
  `ieee.lk---revamp/public/brand/logo-primary.png`, 3703x556, IEEE Blue, verified as the
  "IEEE | Sri Lanka Section" horizontal lockup. It is copied into
  `res/images/logo/ieee-sl-logo-horizontal.png` as part of this work. The stacked
  lockups already in `res/` are not substitutes and are left alone.
- **Two Google Drive links are in play, and they are different documents.**
  `1ejK6s82...` is a Drive folder ("Outcome Report") holding the 2026 final report; it
  replaced the earlier 2026 file link `1ZCr9_Lj...` at the user's request (2026-12-02).
  `1tBEUuG_...`, behind the "Download Report"
  button on all five track pages, is the 2025 report. Both are kept, with the 2026 report
  as the primary action and the 2025 one relabelled so it is obvious which is which.
- The IEEE Sri Lanka Section brand guidelines name Formata, Calibri and Open Sans for
  print and office materials and do not mandate a web display face, so the web typeface
  is an open choice. The logo's blue is IEEE Blue.
- Content that must survive in substance: the five track names, the committee names,
  roles and email addresses, the 2025 and 2024 participant and organisation counts, the
  Section snapshot figures, the Google Form URL, the YouTube video ID, and the Google
  Drive mirror of the report.

## Approaches

Three ways to build it were considered.

**A. Keep Tailwind CDN, add `darkMode: 'class'`.** No deployment change at all. Rejected:
`cdn.tailwindcss.com` compiles in the browser on every page load, is explicitly not for
production, produces a flash before styles land, and leaves the theme switch racing a
runtime that is still booting. The editorial layout work is custom CSS underneath it
regardless, so the framework buys little and costs the quality bar.

**B. Hand-written CSS with design tokens, no framework, no build step.** Clean, total
control, zero toolchain, and the light/night switch becomes a twenty-line block. Rejected
on one concrete count: the five track pages are roughly 1,400 lines of existing Tailwind
markup. B requires rewriting every class on all of them to reach one consistent system,
which is both more work and more risk than restyling them through tokens.

**C. Tailwind with a real build step. Chosen.** Tailwind v4 with CSS-first `@theme`
configuration, built by `@tailwindcss/cli` into a committed stylesheet. The existing
track-page markup keeps working and gets restyled through tokens and a custom dark
variant rather than rewritten. Production-grade output, no browser-side compile, and the
design tokens live in CSS where they are readable.

**Deploy sub-decision.** Because Pages is on the legacy branch build and the domain is
live, the built CSS is committed to the repo rather than produced by an Actions deploy.
The live deploy path is untouched, a fresh clone works without npm, and a CI check fails
if the committed CSS is stale relative to its sources. Switching Pages to an Actions
deploy stays available later, and was set aside to keep risk off a live domain during a
visual redesign.

## The design

### Tokens and theming

Tailwind v4, configured in CSS via `@theme`. A custom variant maps dark styling to an
attribute rather than a class:

```css
@custom-variant night (&:where([data-theme="night"], [data-theme="night"] *));
```

Themes are set by `data-theme` on `<html>`, with values `light` and `night`. Resolution
order on load: stored choice in `localStorage`, else `prefers-color-scheme`, else light.

A small inline script in `<head>`, before any stylesheet, sets the attribute. It is
blocking, deliberately, because that is the only way to avoid a flash. It is the one
piece of inline JS on the site.

Core palette, as tokens rather than literals:

| Token | Light | Night |
|---|---|---|
| `--color-paper` | `#FAFAF9` | `#080C14` |
| `--color-raised` | `#FFFFFF` | `#0F1724` |
| `--color-ink` | `#0A0A0A` | `#F4F6F8` |
| `--color-ink-muted` | `#55606E` | `#9BA7B6` |
| `--color-rule` | `#E2E5E9` | `#1C2736` |
| `--color-accent` | `#00629B` (IEEE Blue) | `#00A3E0` (IEEE Light Blue) |
| `--color-deep` | `#00385E` | `#00385E` |

IEEE Blue carries the light theme because it is the Section's own colour, and it is
darker and more serious than IGT1's generic electric blue. IEEE Light Blue takes over in
night, where the darker blue loses contrast against the ground. Both are approved IEEE
colours, so the site stays on-brand in either theme.

### Typography

**Outfit** for display, **Inter** for body and UI. Both are on Google Fonts and both have
real variable ranges.

Outfit is the user's choice and it is already the Section's display face in its other
visual work, so the site inherits a family resemblance to the Section's own material
rather than standing apart from it.

IGT1's entire typographic trick is Inter Tight at weight 600, around 84px, tracked to
roughly -0.05em. Outfit is geometric rather than neo-grotesque, which makes the
difference obvious at a glance and removes any risk of reading as a copy. It also means
the tracking has to be handled differently: geometric letterforms close up faster, so
display tracking sits at -0.03em rather than -0.05em, tightening to -0.038em only above
90px. Over-tracking Outfit collapses the counters in `e`, `a` and `o`.

Outfit is a display face and is not used for running text. Inter carries body copy, where
Outfit's wide, even letterforms and comparatively low contrast tire the eye over
paragraphs. Long passages on the track pages are the test case for this, and they stay in
Inter.

Display scale, fluid via `clamp()`: hero 68 to 128px, chapter openers 44 to 76px,
sub-heads 26 to 34px. Weights 500 and 600 only, never 800, because Outfit's heaviest
weights lose the geometric clarity that justifies choosing it. Body 17px at 1.65 line
height, measure capped near 68 characters.

Eyebrow labels: 11px, uppercase, 0.18em tracking, accent-coloured, preceded by a 6px
square bullet. Section indices set as `[ 02 ]` in the body face at 12px.

### Structure of index.html

Chapters alternate paper and deep-navy grounds. In night theme the light grounds become
raised panels rather than flipping to white, so the alternation survives in both themes.

```
01  Hero             full-bleed 2025 photo, heavily darkened. Eyebrow: IEEE SRI LANKA
                     SECTION. Headline two-tone across two lines. One primary action,
                     Read the 2026 Report, and one quiet secondary, the feedback form.
                     No five-way choice.
02  The report       the centrepiece chapter. Large cover-spread treatment, what the
                     report covers, the four track chips, size and format stated,
                     primary download plus the Drive mirror, feedback as the follow-on
                     step rather than a competing button.
03  What this is     Industry / Academia / Government as three editorial columns with
                     numerals and hairlines, replacing the three hover-glow cards.
04  How it was made  the three-stage journey as a scroll-pinned module: stage list on
                     the left with 01/02/03 and a running counter, photo or video panel
                     on the right. IGT1's strongest module, reinterpreted with our own
                     content rather than copied in form.
05  Tracks           five tracks as a numbered index list, not a card grid. Each row:
                     numeral, name, one line, arrow to its page. The four-tab 2026
                     roundtable gallery (23 photos) lives here, directly under the
                     index, because this is the chapter about the tracks. It does not
                     go in chapter 04's pinned panel, which holds one visual per stage.
06  Evidence         2025 and 2024 figures set as large numerals on a hairline grid,
                     then the photo mosaic. Photos get the mosaic treatment rather than
                     the current equal-weight carousel.
07  Committee        leadership and co-chairs, portraits on a consistent ground,
                     followed by the IEEE Sri Lanka Section snapshot as a quieter band:
                     23 Student Branches, 486k+ global members, the 13 technical
                     chapters and the affinity groups. It sits here because it answers
                     "who convened this", which is the same question the committee
                     answers.
08  Footer           numbered structured nav 01..08, Section link, the report one more
                     time, theme switch repeated.
```

The lightbox, the four-tab 2026 track gallery, the click-to-play YouTube embed and the
floating feedback button all survive. The feedback button is restyled and keeps its
dismiss-for-session behaviour.

Chapter 02's "cover spread" uses page 1 of the final report, rendered to an image and
committed, with an npm script to regenerate it so the step is recorded rather than
remembered. No designed cover asset exists, and a typographic-only centrepiece would
leave the most important chapter on the page without a visual.

### Navbar lockup

IEEE SL horizontal logo, a vertical hairline divider, then "TRIPLE HELIX" in Archivo 600
with "SRI LANKA" beneath it in 10px caps at 0.22em tracking. The divider and the cap
height of the wordmark align to the logo's own cap height, and the logo keeps its
required clear space.

Two logo files are generated from `logo-primary.png` (3703x556): the IEEE Blue original
for the light theme, and a reversed all-white version for night. Both are placed as
`<img>` elements and swapped by CSS, not JS, so there is no flash and no layout shift.

### Motion

Scroll reveals through `IntersectionObserver`, short and small: 16px rise, 400ms, no
stagger beyond two steps. The pinned stage module is driven by scroll position. Counters
count up once. Everything sits behind a `prefers-reduced-motion: reduce` guard that
disables transforms and leaves content in its final state.

### Proving no content is lost

Goal 7 is the kind of promise that is easy to make and easy to break quietly, so it gets
a harness rather than a careful eye.

Before any page is touched, a script walks the six current pages from `git show HEAD:` and
extracts an inventory: every visible text node normalised for whitespace, every `href`,
every `src`, and every `alt`. That inventory is committed as the baseline.

The same script runs against the working tree and reports what is in the baseline but not
in the rebuild. The expected residue is small and each item has to be justified out loud:
Tailwind CDN and Lucide URLs that are deliberately removed, and copy whose tense changed
because the national roundtable ran. Anything else failing is a real loss and gets fixed
rather than waived.

`npm run content-check` runs it. It runs before every commit of page changes, not once at
the end, so a loss is caught in the chapter that caused it.

Two things the harness cannot see, which are checked by hand: that content still reads in
a sensible order, and that nothing is present in the DOM but visually unreachable, for
example stranded in a collapsed panel with no control.

### Build and deploy

- `package.json` with `tailwindcss` and `@tailwindcss/cli` as dev dependencies.
- `src/app.css` holds `@import "tailwindcss"`, the `@theme` tokens, the custom night
  variant, and the handful of component layers utilities cannot express cleanly.
- `npm run build` emits `css/app.css`, which is committed.
- `npm run check` rebuilds to a temp file and fails if it differs from the committed one,
  so a stale stylesheet cannot merge.
- A CI workflow runs `npm run check`. The user pushes that file, since the token in use
  has no workflow scope.
- The Tailwind CDN script tag and `js/tailwinf.config.js` are removed from all six pages.

## Decisions settled during review

A reviewer read this document and raised what a builder would still have to guess. Four
items went back to the user and are recorded above. The rest were settled here.

**From the user:**

1. The national IAG Roundtable 2026 has taken place. Stale future-tense copy moves to
   past tense.
2. `biomed.html` is filled from the Biomedical section of the final report, so it matches
   the other four track pages in substance. This is the one page whose content is written
   rather than restyled, and every statement on it traces to the report.
3. `1tBEUuG_...` is the 2025 report, not a stale 2026 link. Both reports stay reachable,
   relabelled so the 2026 one is clearly primary.
4. No photo originals are available. The mosaic is designed around what is committed.

**Builder calls, recorded so they can be checked:**

5. **Lucide is removed.** It is loaded from `unpkg.com/lucide@latest`, unpinned, and it
   injects SVGs after `DOMContentLoaded`, which works against the no-flash goal and is an
   unpinned third-party dependency on 107 icon instances. The editorial direction keeps
   far fewer icons, and those are inlined as SVG.
6. **Literal palette classes are replaced, not redefined.** The five track pages carry
   roughly 386 hard-coded `text-gray-300`-style classes alongside 537 `brand-*` ones.
   Redefining Tailwind's own gray scale per theme would make `gray-300` mean two
   different things and trap the next editor. Instead a mechanical find-and-replace maps
   them onto semantic token classes. It is a substitution pass, not a rewrite.
7. **Track pages get chrome, tokens, type and section furniture, keeping their content
   order.** New header, footer, theme switch, Archivo display scale, eyebrow labels,
   section indices, hairline rules and measure, applied over the existing sequence of
   overview, discussion points, action items and contributing organisations. They are not
   re-architected into the eight-chapter homepage structure.
8. **The reversed white logo is generated here.** The user asked for the white lockup
   directly. It is produced by recolouring the approved horizontal mark to white, which
   is the standard IEEE reversed treatment, with no other alteration.

## What is left to the builder

- Which specific photos go in which mosaic cells, and their crops, within the resolution
  ceiling recorded in the constraints.
- Exact reveal timings and easing within the stated limits.
- Micro-edits to existing copy for line length and rhythm, within the rule that no new
  claims are introduced.
- Whether the Telecommunications track, which has a page but no 2026 roundtable photos,
  appears in chapter 06's evidence grid or only in chapter 05's index.
- Which icons survive the removal of Lucide, and how they are drawn.
