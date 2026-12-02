# Builder C report: Task 6, index.html chapters 05 to 08

Base: 056290c. I edited `index.html` only between chapter 04's closing tag and `</main>`, so the head, header, hero, chapters 01 to 04, footer, lightbox and feedback button are untouched. `src/app.css` gets one appended block, `/* === Chapters 05-08 (Task 6) === */`, inside `@layer components`, with no existing rule changed. The footer (08) is left as it was. I changed no JS and no track pages. Line endings in `index.html` are still CRLF.

## What was built

- **05 Tracks** (`#tracks`, deep navy, `[ 05 ]`): the five tracks as a numbered index with hairline rows (numeral, Outfit name, one-line description, arrow to the page). The four-tab 2026 gallery (`#stage-roundtables`, `data-tabs`/`data-tab`/`data-panel` kept) sits directly beneath it. The tabs are ruled buttons, and the selected one fills with the accent. Panels start without `hidden`, so with no script every panel stays visible.
- **06 Evidence** (`#roundtable-2025`, light, `[ 06 ]`): the 2025 head, then the figures 175+, 90+ and 5 as large Outfit numerals on a hairline grid, then a 12-photo mosaic. `#past-success` (2024) follows below a rule with the same treatment: 150+, 80+, 5 and 12 photos.
- **07 Committee** (`#contact`, deep navy, `[ 07 ]`): Leadership and Co-Chairs as ruled rows, each with a square portrait, name, role, organisation and a mailto link. Then the report/feedback follow-on as a ruled row. Then `#ieee-foundation` as a quieter band on the darker `--color-deep` ground, with smaller type and no index: 24 Student Branches, 500k+ Global Members, the ecosystem lists and the affinity groups.
- Lucide is gone (0 `data-lucide`), the carousels are gone (0 `data-carousel`), and there is no `font-extrabold`. Outfit runs at 500 only, and text set at 600 is in Inter.

## Mosaic rules (small sources stay small)

Row height comes from the column width, `100cqi` on a wrapper with `container-type: inline-size`, so lead cells span whole cells exactly.

- Computing and Electronics (`mosaic-6`): one 2x2 lead (computing-01, electronics-01, both 1600px) plus five single cells. `computing-03` (590x394) is always a single cell. On phones the last frame (06, 1600px) also leads, so the grid closes square.
- Power & Energy (`mosaic-even`): six equal single cells, never enlarged. The portrait `power-energy-06` is cropped to `center 35%`.
- Biomedical (`mosaic-portrait`): portrait cells in a strip, 6 columns at 1024px and up, 3 at 640px and up, 2 below that.
- 2025 and 2024 (`mosaic-12`): 6 columns at 1024px and up with two 2x2 leads (rt25-01 and rt25-11, IAG1 and IAG3), 3 columns with one lead from 640px, and 2 columns on phones.

## Controller checklist (375 and 1440, light and night)

**05 Tracks**
- [ ] The navy ground carries the soft glow, then `[ 05 ]`, the FIVE TRACKS eyebrow with its square bullet, and the Outfit heading. It matches chapter 03.
- [ ] Five ruled rows numbered 01 to 05. At 1440 each row has numeral | name | description | arrow. At 375 the description stacks under the name and the arrow stays right. On hover the name and arrow turn accent and the arrow nudges.
- [ ] The gallery head (eyebrow, "University Track Roundtables", lede) is side by side at 1440 and stacked at 375.
- [ ] Four tab buttons, with Computing selected (accent fill, navy text). At 375 they wrap onto lines and none runs past the gutter.
- [ ] Each tab swaps its panel. Computing and Electronics: a big lead plus small cells, 3 columns at 1440. Biomedical: 6 portrait cells in one row at 1440, 2x3 at 375. Power & Energy: six equal cells. No soft image is enlarged.
- [ ] Clicking a photo opens the lightbox with its alt as the caption.

**06 Evidence**
- [ ] Light paper ground (raised panel in night). `[ 06 ]`, the eyebrow "24 November 2025 · Waters Edge, Colombo", and "IAG Roundtable 2025" with the lede beside it at 1440.
- [ ] Figures: at 1440, three columns divided by vertical hairlines, with large numerals 175+ / 90+ / 5. At 375, three ruled rows with the numeral on the left and the label on the right.
- [ ] The 12-photo mosaic at 1440 shows two leads (top-left, bottom-right) and closes as a clean 6x3 rectangle with no holes. At 375 it is 2 columns and closes square.
- [ ] Below a rule: "Where It Started: Roundtable 2024", its lede, 150+ / 80+ / 5, and the 12-photo mosaic.
- [ ] No horizontal scroll at 375 or 650. The old carousels' overflow is gone.

**07 Committee and snapshot**
- [ ] Navy ground. `[ 07 ]`, CONTACT US, "Organizing Committee", and the lede.
- [ ] LEADERSHIP label with a trailing hairline, then 3 people in 3 columns at 1440 and 1 column at 375. Each has a square portrait, Outfit name, accent role, muted organisation, and the email with a mail icon. Long Gmail addresses wrap rather than overflow.
- [ ] CO-CHAIRS in the same layout.
- [ ] The "Have thoughts on the outcome report?" ruled row with Read the Report (primary) and Share Your Feedback.
- [ ] The snapshot band on a darker navy, quieter than the committee: intro on the left at 1440, then 24 and 500k+ in accent numerals, then three ecosystem lists. The "Chapters (Cont.)" heading is visible at 375 and hidden at 640px and up, as before.
- [ ] The footer (08) is unchanged and follows on the paper ground.

**Both themes**: in night, chapter 06 sits on the raised panel and the navy chapters stay navy. Rules, muted ink and accent all come from tokens, with no hardcoded colour in the Task 6 block.

## Waivers added (4)

| kind | value | count | reason |
|---|---|---|---|
| attrs | `aria-label\|Previous photos` | 2 | The carousels became static mosaics, as the spec directs for 06, so the arrow buttons are gone. Every photo, src and alt survives. |
| attrs | `aria-label\|Next photos` | 2 | Same as above. |
| text | `23` | 1 | Updated on main by PR #7: University Student Branches is now 24. The coordinator directed this. It is temporary until the baseline is regenerated from main. |
| text | `486k+` | 1 | Updated on main by PR #7: Global Members is now 500k+. The coordinator directed this. It is temporary until the baseline is regenerated. |

## content-check output

```
ok   index.html: 0 lost, 25 waived, 451 baseline entries
ok   computing.html: 0 lost, 0 waived, 220 baseline entries
ok   electronics.html: 0 lost, 0 waived, 175 baseline entries
ok   power-energy.html: 0 lost, 0 waived, 165 baseline entries
ok   telecommunications.html: 0 lost, 0 waived, 154 baseline entries
ok   biomed.html: 0 lost, 0 waived, 94 baseline entries
```

`npm test`: 90 pass, 0 fail. This includes the new `tests/responsive.test.mjs`, which checks the font-size clamp minimums (68px or less), all 12 section ids, that Lucide, the carousels and extrabold are gone, the tab wiring, and the six committee mailto links. `npm run check`: css/app.css is up to date.

## Notes for the merge

- Every committee name, role, organisation and email survives, and the content-check confirms 0 lost.
- My waivers are appended to the end of `docs/content-waivers.json`. If Builder A also appends there, expect a trivial array-end conflict.
- The design hook flagged two things in `index.html` that are not in my chapters: the lightbox's deliberately src-less `<img>`, and a glow finding that comes from existing chapter 01 to 03 styling. I left both alone because they are out of my scope.
- `.snapshot-band` relies on `.chapter-deep` setting `--color-deep` locally (to the darker navy). If Builder A renames that local token, the band's ground follows it.
