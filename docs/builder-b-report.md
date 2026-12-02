# Builder B report: Tasks 7 and 8

Branch `worktree-agent-a3690502b17a9b80a`, based on 056290c (the worktree was
created at dfc2bc2 by mistake and was reset to 056290c before any work).
Not pushed.

## What changed

**Task 7: the four populated track pages** (`computing.html`,
`electronics.html`, `power-energy.html`, `telecommunications.html`)

- Head, header, menu sheet and footer copied from `docs/chrome-snippets.html`.
  The per-page SEO block (title, description, robots, canonical, theme-color,
  favicons, manifest, og:*, twitter:*) is byte-identical to 056290c on all five
  track pages (checked by slicing the `<!-- SEO & social -->` block from both).
- Two deliberate chrome edits per page: `aria-current="page"` moves from the
  menu's Home link to the page's own track link, and the menu column head
  "This page" (true only on index) reads "Triple Helix" on track pages.
- Body, in the existing content order, with the system's furniture:
  opener (chapter-deep: back link, `[ Track NN / 05 ]`, eyebrow, Outfit
  title, subtitle, 2026 report actions, 2025 report), `[ 01 ]` Overview,
  `[ 02 ]` Key Discussion Points as numbered hairline rows, `[ 03 ]` Action
  Items as numbered groups with tick lists (deep), `[ 04 ]` contributing
  organisations as chips (light).
- Report links: the 2026 PDF is the one `btn-primary` ("Read the Report
  (2026, PDF, 3.8 MB)"), with "View on Google Drive" pointing at the 2026
  Outcome Report folder and "Share Your Feedback". The 2025 report keeps its
  one link per page, labelled "Previous edition / Download Report, the 2025
  report, on Google Drive". telecommunications.html had no report banner and
  now has the same opener.
- Chips: every one survives. Computing 95 (64 organisations + 31
  universities), electronics 39, power-energy 23, telecommunications 29, the
  same counts as 056290c.
- Removed from these pages: the Tailwind CDN script, `js/tailwinf.config.js`,
  Lucide (script, `data-lucide`, `lucide.createIcons()`), `js/script.js`,
  `css/style.css`, `font-extrabold`, Inter 700/800. Icons are inline SVG.
- `scripts/migrate-palette.mjs`: fixed map from gray/slate/zinc and brand-*
  classes to token classes, class attributes only, keeping variant prefixes
  and `/opacity`. Run over the five track pages, never index.html:
  computing 301, electronics 195, power-energy 183, telecommunications 167,
  biomed 77 substitutions. The pages were then rebuilt from their own content,
  so the final markup uses only token classes.
- `tests/palette.test.mjs` (8 tests, track pages only, index.html left out as
  instructed): no palette classes, no CDN/Lucide, no hex or colour function in
  markup apart from the SEO theme-color, no 800 weights, shared chrome present,
  aria-current on the right link, 2026 report is primary and the 2025 link says
  2025, lightbox has no `<img>`, biomed keeps "(Subject to Confirmation)", and
  a unit test of the migration map.

**Task 8: `biomed.html`** from the report's Biomedical Engineering Track
section, pp. 10 to 15. Structure: opener (no 2025 link, the page never had
one), key facts (30 participants, 27 September 2026, University of Moratuwa,
organisers), `[ 01 ]` Executive Summary, `[ 02 ]` Discussion Points & Key
Challenges (16 items in the report's three groups), `[ 03 ]` One Year Goals
plus the centralized data source note, `[ 04 ]` Main Goals and `[ 05 ]`
Collaboration with TRACE Expert City, `[ 06 ]` "Proposed Follow-Up Actions &
Responsibilities (Subject to Confirmation)" (7 rows, No. / Action /
Responsible, stacked on phones with a "Responsible:" label), `[ 07 ]` the six
biomedical photos with lightbox. No contributing-organisations section: the
report names none for this track. The stub sentence is the one content loss
of substance, waived.

**Dead files:** `js/script.js` and `js/tailwinf.config.js` deleted (no page
references them). `css/style.css` kept: index.html still loads it.

## Gaps and notes for the controller

- **Lightbox needs Builder A's site.js.** biomed.html carries the contract
  markup with no `<img>`. The site.js in this branch still does
  `lightbox.querySelector('img')`, so clicking a photo here throws until
  Builder A's site.js (which creates the image on first open) is merged.
- No gaps found in `src/app.css`. Track-page specifics (numbered rows, group
  grids, the key-facts row, the follow-up table) are Tailwind utilities on
  token colours. If Builder A renames `.chapter-*`, `.head-pair`,
  `.chapter-index`, `.eyebrow`, `.lede`, `.btn-primary`, `.btn-quiet`,
  `.btn-note`, `.step-label`, `.col-num`, `.chip`, `.chip-row`,
  `.tick-list`, `.rail-link`, `.report-actions`, `.deep-glow` or
  `.display-*`, these pages need the same rename.
- `.chapter-deep` sets its own literal navy and local tokens in src/app.css;
  the pages only use the class, so they follow whatever Builder A sets there.
- power-energy.html keeps one existing em dash, between "formal platforms"
  and "learning from Singapore/China models": original copy, pinned by
  content-check, so it was not edited.
- The lightbox snippet uses `bg-black/90` and `text-white/*` (shared contract,
  copied verbatim). No hex in any page apart from the SEO `theme-color` meta.

## Checklist for the controller (375 and 1440, light and night)

All five track pages:

1. Bar: IEEE lockup + theme toggle + menu button only; material bar (not
   transparent), no hero under it. At 375 only the IEEE mark shows.
2. Menu sheet: the current track's link is highlighted (aria-current), Home is
   not; column head reads "Triple Helix"; sheet opens and closes from the
   same button; every link closes it.
3. Opener on navy: "All tracks" rail link, `[ Track NN / 05 ]`, eyebrow, the
   title in Outfit 500 (never 800). At 375 "Telecommunications Track" and
   "Biomedical Engineering Track" fit with no horizontal scroll and no
   mid-word break (hyphenation allowed). At 1440 title is about 88px.
4. Report strip: the sentence "The Triple Helix Sri Lanka 2026 final report is
   out." then one solid primary button "Read the Report (2026, PDF, 3.8 MB)"
   and two ruled quiet links (Drive folder, feedback). Buttons wrap cleanly at
   375. In night the primary is light-blue on navy and readable.
5. Four populated pages only: "PREVIOUS EDITION  Download Report, the 2025
   report, on Google Drive" under the strip, visibly secondary.
6. Overview: heading left, paragraph right at 1440 (top-aligned), stacked at
   375; paragraph is ink, not washed out, in both themes.
7. Key Discussion Points: numbered rows 01..NN with hairlines; three columns
   (number, title, text) at 1440, stacked at 375.
8. Action Items on navy: numbered groups, tick icons in accent; 3 columns at
   1440 for computing, electronics, telecommunications, 2 for power-energy;
   one column at 375. Power-energy items show a bold label then text.
9. Contributing organisations: two blocks side by side at 1440, stacked at
   375; chips wrap, none clipped; computing shows 64 + 31 chips.
10. Footer: tagline, "Read the 2026 Final Report", numbered index 01..08,
    tracks list, base row with second theme toggle.
11. Theme toggle switches with no flash on reload; light grounds become raised
    panels in night, navy chapters stay navy.
12. With JS disabled every `.reveal` block is visible and the menu is a plain
    block under the bar.

biomed.html additionally:

13. Key-facts row: "30" large, "27 September 2026", "University of Moratuwa",
    organiser line; 3 columns at 1440, stacked at 375.
14. Executive Summary: four paragraphs, the first as the ink lede.
15. 16 challenges under three small labels (Academia and research, Industry
    and entrepreneurship, Government and policy), numbered 01 to 16 straight
    through.
16. One Year Goals (navy): 4 numbered goals in 2 columns at 1440; the
    "Centralized data source" note with an accent left rule.
17. Main Goals and TRACE side by side at 1440, stacked at 375.
18. Follow-up section (navy): eyebrow "SUBJECT TO CONFIRMATION" and the full
    heading "Proposed Follow-Up Actions & Responsibilities (Subject to
    Confirmation)"; header row No. / Action / Responsible at 1440 only; at 375
    each row shows "Responsible: ..." under the action.
19. Six portrait photos, 3 columns at 1440, 2 at 375, 3:4 crop; clicking opens
    the lightbox once Builder A's site.js is merged (see Gaps).
20. The old stub paragraph ("we are excited to see ...") is gone.

## Tests

`npm test`: 93 passing, 0 failing. `npm run check`: css/app.css up to date.
`npm run content-check`: all six pages ok.

## content-check output

```
ok   index.html: 0 lost, 19 waived, 451 baseline entries
ok   computing.html: 0 lost, 12 waived, 220 baseline entries
ok   electronics.html: 0 lost, 12 waived, 175 baseline entries
ok   power-energy.html: 0 lost, 12 waived, 165 baseline entries
ok   telecommunications.html: 0 lost, 12 waived, 154 baseline entries
ok   biomed.html: 0 lost, 14 waived, 94 baseline entries
```

## Waivers added (docs/content-waivers.json)

The same eleven entries (twelve lost items) for each of computing,
electronics, power-energy, telecommunications and biomed:

| Kind | Value | Count | Reason |
|---|---|---|---|
| text | Program | 2 | Header and mobile-menu links to index.html#agenda / #agenda; the agenda section is commented out of index.html and the programme has finished. The shared chrome has no Program link. |
| hrefs | index.html#agenda | 1 | Same as above. |
| hrefs | #agenda | 1 | Same as above. |
| hrefs | Inter 400..800 Google Fonts URL | 1 | Replaced by Inter 400/500/600 + Outfit 500/600; same waiver as index.html. |
| links | stylesheet\|that URL | 1 | Same. |
| hrefs | css/style.css | 1 | Old CDN-template stylesheet no longer loaded; pages use css/app.css. File kept for index.html. |
| links | stylesheet\|css/style.css | 1 | Same. |
| hrefs | index.html | 1 | Old Home link (mobile on four pages, desktop on biomed) now goes to index.html#home; the lockup still links index.html. |
| hrefs | #track-details | 1 | Old dropdown self-link; the menu now links the page with aria-current, and the id track-details stays on the opener. |
| hrefs | #power-energy.html | 1 | Broken fragment link in the old mobile menu; power-energy.html is linked properly. |
| hrefs | #contact | 1 | Fragment absent on track pages; replaced by index.html#contact. |

biomed.html only:

| Kind | Value | Count | Reason |
|---|---|---|---|
| hrefs | #home | 1 | Old mobile-menu fragment absent on biomed.html; replaced by index.html#home. |
| text | "The Biomedical Engineering is the latest specialized track ... engineering and technology." | 1 | Future-tense stub removed; the page is now filled from the report (pp. 10 to 15), traced in docs/biomed-sources.md. The "newest dedicated track" fact stays in the unchanged meta description. |

## Re-sourced against the 46-page report (PR #8)

The report PDF on main was replaced by a 46-page version (3,754,154 bytes;
the old one was 37 pages, 1,895,094 bytes). It was brought in with
`git checkout origin/main -- report/...` at 3165539. The Biomedical
Engineering Track section is still printed pages 10 to 15, confirmed against
the contents on page 2. Every sentence on biomed.html was matched by script
against the new text. The wording is unchanged, and "Proposed Follow-Up
Actions & Responsibilities (Subject to Confirmation)" is still the table
heading on page 15, now set in letterspaced caps. Only page distribution
moved: the executive summary now spans pp. 10 to 11, discussion points
pp. 11 to 13, goal 4 pp. 13 to 14 and the data-source note p. 14. All 47 rows
in docs/biomed-sources.md were renumbered. The size label on all five track
pages is now "(2026, PDF, 3.8 MB)". RT Highlights moved from p. 36 to p. 44
(no page content depends on it).

## Source table (copied from docs/biomed-sources.md)

### Opener and key facts

| ID | Statement on the page | Report page |
|---|---|---|
| O1 | Held on 27 September 2026 at the University of Moratuwa | 10 |
| O2 | 30 participants from industry, academia and government | 10 |
| O3 | Organised by the IEEE Engineering in Medicine and Biology Society Student Branch Chapter of the University of Moratuwa, with the IEEE Sri Lanka Section | 10 |

### Executive summary

| ID | Statement on the page | Report page |
|---|---|---|
| E1 | The roundtable examined what prevents locally developed biomedical technologies from progressing from research and prototyping to clinical use and commercialization | 10 |
| E2 | Barriers identified: limited research and startup funding, weak clinician-engineer collaboration, limited access to clinical data and testing facilities; unclear ethics approval procedures and delays for student projects and healthcare AI research; need for clearer regulatory pathways for local medical devices and defined public-sector roles for biomedical engineers | 10 |
| E3 | Four priorities for the coming year: a regular industry, university and hospital forum; a platform to streamline ethics approvals; clear career pathways for biomedical engineers; startup incubation support with TRACE Expert City | 11 |
| E4 | Proposed next steps: map existing ethics approval procedures, engage the Ministry of Health and the NMRA, prepare a collaboration proposal with TRACE | 11 |
| E5 | Recommendations for the final Industry–Academia–Government Roundtable: a national biomedical engineering council or coordinating platform, clear timelines for ethics reviews, a national framework for controlled access to clinical data, public-sector positions for biomedical engineers, wider access to shared testing facilities and incubation support; aim is to help local teams validate devices and bring them into clinical use | 11 |

### Discussion points and key challenges

| ID | Statement on the page | Report page |
|---|---|---|
| D1 | Insufficient funding for research and development (funding fell to zero in some cases during COVID-19; recovered but still a constraint; affects resources and high-impact publication; approval processes keep prototypes in the lab) | 11 |
| D2 | Access to clinical data and ethics approval (healthcare AI needs large datasets; ethics approval can take months; some avoid patient- or device-related studies) | 11 |
| D3 | Collaboration between clinicians and engineers (clinical workloads cause delays; some practitioners hesitant; long-term hospital, industry and university partnership proposed) | 11 |
| D4 | Graduate technical competencies (curriculum update needed for current industry skills) | 12 |
| D5 | Talent retention (few jobs, low demand; graduates and PhD holders abroad often do not return) | 12 |
| D6 | Startup funding and product validation | 12 |
| D7 | Commercialization barriers, including for Class I devices | 12 |
| D8 | Clinical testing and acceptance of local devices (reliance on imported equipment, clinician preference) | 12 |
| D9 | Employment and career progression (limited jobs, few prospects, low salaries; employment prospects should inform degree planning) | 12 |
| D10 | Startup development and medical student involvement | 12 |
| D11 | Startup support through TRACE (exposure programs at IIT, market access, donor funding including through the Indian High Commission) | 12 |
| D12 | Stakeholder connections and export potential (shared platform for startups, investors, researchers and students) | 12 |
| D13 | Industry growth potential (Mr. Irfan Ahamed, MAS Holdings: biomedical engineering could become Sri Lanka's next major industry) | 13 |
| D14 | Public-sector career pathways (no defined cadre or salary scale; NMRA recently recruited only one biomedical engineer) | 13 |
| D15 | National clinical data access and research coordination (data and early device work sent abroad; council under the government proposed) | 13 |
| D16 | Regulatory support (clearer approval pathways for local devices and research) | 13 |
| D-groups | Grouping into "Academia and research", "Industry and entrepreneurship", "Government and policy" | 11 to 13 |

### One year goals and centralized data source

| ID | Statement on the page | Report page |
|---|---|---|
| G0 | "The participants agreed on the following goals to be achieved within one year" | 13 |
| G1 | Increase collaboration between stakeholders (regular joint industry, academia and hospital forum) | 13 |
| G2 | Establish a platform to simplify ethical approval (centralized, faster, especially for student research; no set procedures today; documentation; technically informed committees; business potential; approval difficult in Europe too) | 13 |
| G3 | Provide career clarity for students (defined positions and a public-sector cadre) | 13 |
| G4 | Develop incubator support (with TRACE Expert City, models such as the IIT Madras incubator) | 13 to 14 |
| C1 | Centralized national data source, similar to the model used in Estonia, for controlled access to clinical data | 14 |

### Main goals and collaboration with TRACE Expert City

| ID | Statement on the page | Report page |
|---|---|---|
| M1 | Improving collaboration between industry, academia and government and between the medical and technical fields | 14 |
| M2 | A governing entity with a common platform, potentially a council under the government, covering research, data management, funding, medical practitioner involvement and quality; leadership an open question | 14 |
| T0 | "It was agreed to collaborate with TRACE Expert City to support biomedical engineering startups and innovation" | 14 |
| T1 | Incubation pathway for startups and student teams through TRACE, drawing on models such as the IIT Madras incubator | 14 |
| T2 | Connect startups with mentors, industry partners and clinicians through TRACE | 14 |
| T3 | Link startups with investors, donor agencies and existing startup support programs | 14 |
| T4 | TRACE as a common platform where startups, investors, researchers and students can meet | 14 |
| T5 | Explore working space and shared facilities at TRACE for early stage ventures | 14 |
| T6 | The IEEE EMBS Student Branch Chapter, with the IEEE Sri Lanka Section, will meet TRACE to agree on scope and prepare a joint proposal | 14 |

### Proposed Follow-Up Actions & Responsibilities (Subject to Confirmation)

The table heading, including "(Subject to Confirmation)", is reproduced on the
page verbatim, and the eyebrow above it repeats "Subject to confirmation".
Dropping the qualifier would present tentative commitments as agreed ones.

| ID | Action on the page | Responsible, as printed | Report page |
|---|---|---|---|
| F1 | Meet TRACE Expert City to discuss incubation support for biomedical engineering startups and prepare a collaboration proposal | IEEE EMBS SBC, University of Moratuwa, with IEEE Sri Lanka Section | 15 |
| F2 | Initiate connections among industry, academia, hospitals and government stakeholders, starting with the participants of this roundtable | IEEE EMBS SBC, University of Moratuwa | 15 |
| F3 | Engage the government through the Ministry of Health and the NMRA, on ethical clearance, data access and positions for biomedical engineers | IEEE Sri Lanka Section (Triple Helix team) | 15 |
| F4 | Create a WhatsApp group for participants to continue the discussion | IEEE EMBS SBC, University of Moratuwa | 15 |
| F5 | Prepare a concept note for the proposed biomedical engineering council, covering its scope, membership and leadership options | IEEE Sri Lanka Section (Triple Helix team) | 15 |
| F6 | Map the current ethical clearance processes across universities and hospitals as input to the proposed approval platform | Academic participants | 15 |
| F7 | Hold a follow up meeting to agree on objectives and responsibilities for the one year goals | IEEE Sri Lanka Section (Triple Helix team) | 15 |
