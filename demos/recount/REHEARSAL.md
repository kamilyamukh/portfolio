# Rehearsal: recount

Next: open `http://localhost:3000/#now`, scroll to the figure and watch the count roll to 22 of 22 (about 5 seconds).

## Gold

- Layout from `table-edit`: one surface inset a gutter at the top and sides, running off the bottom just under its last row.
- Motion from `loading`: the placeholder and its figure share one cell, so nothing moves when the figure arrives.
- Changed: a chromeless card instead of a browser window (her recount is not a web app), no cursor, a rolling count as the one big number.

## Beats (plays once, about 4.5 s, then holds)

1. Opening still: rows 16 to 22 with certified figures, row 15 cut by the header above them; row 16 already matched; "16 of 22".
2. `recount`: each row in turn, 580 ms apart. Its recount figure fades in over its placeholder and its mark starts turning.
3. 340 ms later the mark fills and ticks, and the count rolls up by one.
4. `done`: "22 of 22 contests match", seven ticks. This frame is the `poster`.

## Figures and sources (checked on 2026-11-10 with curl)

Each figure is the winner's vote total in the contest's final round, with the number of tabulation rounds, from the City of Minneapolis results pages under `https://vote.minneapolismn.gov/results-data/election-results/2021/`.

| Row | Contest | Rounds | Votes | Page |
|---|---|---|---|---|
| 15 | City Council Ward 12 | 1 | 9,940 | `council-ward-12/` (checked 2026-11-11; shown cut by the table header) |
| 16 | City Council Ward 13 | 1 | 10,883 | `council-ward-13/` |
| 17 | Park Board District 1 | 1 | 14,418 | `park-board-1/` |
| 18 | Park Board District 2 | 3 | 5,280 | `park-board-2/` |
| 19 | Park Board District 3 | 1 | 9,073 | `park-board-3/` |
| 20 | Park Board District 4 | 1 | 11,900 | `park-board-4/` |
| 21 | Park Board District 5 | 2 | 13,331 | `park-board-5/` |
| 22 | Park Board District 6 | 3 | 11,621 | `park-board-6/` |

The same index page lists 22 contest pages in this order: Mayor, Board of Estimate and Taxation, Park Board At Large, Wards 1 to 13, Districts 1 to 6. The row numbers follow it.

## Captured

- Widths: 680 x 420 design at 1:1 and `--width 390` (compact 358 x 408) in the playground (`?capture=pf-recount`).
- Real page `http://localhost:3000/`: wide at scale 0.88 in the 600 px column (1280 viewport), compact at 1:1 (390 viewport).
- States: `--states --gate` at both widths. Marks: `recount` at 50 ms, the 19 to 20 roll at 40 ms, `done` at 40 ms.
- Reduced motion: `--reduced --still` at both widths shows the poster.
- Look: light only.

## Film

Gate result, last line of each run: `rehearsal passed` for the wide loop, the 390 loop, both states sheets and both posters.

Lines left standing, each looked at in a frame:

1. `touching: div.rc-sub "contests match" is overlapping div.rc-tally` (opening frames only). The detector measures the count's hidden digit strips, 30 figures tall, and they happen to centre on the label while the count shows 16 or 17. It does not fire at 22. `zoom-head.png` shows clear space between the count and its label.
2. `settle snap` and `jump: +200px` on the count's digits. This is the kit's `Count` putting its digit strip back to the middle decade after rolling through 19 to 20. `beat-done.png` (20 frames at 40 ms) shows no visible change.
3. On the real page only: `kit override: .ss-phone…` and a favicon 404. Next merges all CSS into one chunk, so film cannot tell kit CSS from demo CSS there. The demo uses no phone.
4. Coverage read `inconclusive` on one wide states run (a 27.8 ms sampling gap while two other demos were being filmed on the same machine). The gate line still passed; the 390 states run was complete.

## Review

Fresh-eye reviewer, 2026-11-11. Each finding and what was done:

1. The card ran off the bottom with a row-high blank strip after row 22 -> fixed. Row 22 closes with its own hairline, and 16px (wide) or 18px (phone) of the card's padding sit between it and the crop.
2. Nothing above row 16 hinted at rows 1 to 15 -> fixed. Row 15 (City Council Ward 12, 9,940, verified above) shows cut by the table header, as a scrolled list is, under a 10px mask. The list's viewport carries `data-crop` because that cut is deliberate; without it film prints `clipped:` for row 15's cells.
3. Set: three different greens -> fixed. The match green is the one token set in `../look.css` (#00bb7f).
4. Hierarchy, motion, polish: the reviewer found nothing, and judged the `touching` and `jump` lines below as not visible.

After the fixes: `--states --gate` and `--reduced --still` at both widths ended `rehearsal passed`. The `touching`, `jump` and `settle snap` lines still print, for the reasons under Film. Frames: `shots/fix/rc-*.png`.

## Assumptions

- The recount column repeats the certified figures. That is inferred from the claim that the recount matched exactly; the recount output itself was not seen.
- Ward 2 is not shown on purpose. It had an official hand recount (4,056 certified on Nov. 12, 4,055 after the recount), so "certified" is ambiguous for that contest. The table shows the last seven rows, which avoids it without a gap.
- "Final round" for a contest decided in one round means that round.

## Unresolved

1. Live pacing on a real device and browser; only headless Chrome was used.
2. At the 600 px column the wide design draws at 0.88, so row text is about 11.5 px. Expected by the page; not redesigned.
3. No dark theme.

## Files

Stills and sheets: `/private/tmp/claude-501/-Users-milan-Documents-GitHub-portfolio/2b587cd1-2302-4abf-a86d-bbad1cd9f422/scratchpad/shots/recount/` (`poster-wide.png`, `poster-390.png`, `sheet-wide.png`, `sheet-390.png`, `states-wide.png`, `states-390.png`, `beat-recount.png`, `beat-decade.png`, `beat-done.png`, `zoom-head.png`, `page-1280.png`, `page-390.png`).
