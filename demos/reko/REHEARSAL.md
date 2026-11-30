# Rehearsal: Reko

Gold: `payout-flow`. Kept: the two-card composition (a list card that runs off the bottom, a card beside it tied back by a connector ending in a dot), the staggered arrival, the button's stacked states with one `Check` going pending to done, the dark note under the card. Changed: the look (Reko's near-black ink and emerald, read from tryreko.cc), the content (a bank statement and an invoice), the opening (the statement is on screen from the first frame instead of rising into an empty stage), one cursor click on the button because "in one click" is the product's claim, a `Meter` and a rolling count for the match, and a wider stage (680 x 420) to fit the page column.

Beats: 1 the invoice arrives and the statement slides aside, 2 a line draws from the payment to the invoice, 3 the payment turns Matched and the count rolls 4 to 5, 4 one click files the e-invoice (Filing, then Filed), payoff: the note "Sent to the state e-invoice system", and the cursor leaves the button. Plays once in view, about 7 s, and holds on the payoff.

Captured: wide (680 x 420) and phone (358 x 566 in a 390 viewport), light theme, `--states --gate` at both widths, the reduced-motion poster at both widths, the real page at 1280 and 390. Filmed in the stageshow playground (`?capture=pf-reko`). The real page was shot from a production build (`next start` on a temporary port), because the dev server on :3000 was not running at the time.

Film:
- `uneven gutters: section.rk-invoice sits 384px from the left ... 40px from the right and 84px from the bottom` (wide only) -> `shots/fix/rk-states-wide.png`, every frame from `match` on -> stands. The 384 px is the statement card, which the check does not see as a neighbor; the composition is the gold's own. The gold escapes the line only because its color wash sits under the card's center. Nothing was hidden or marked to clear it, so the wide `--gate` ends `rehearsal failed: 1 never-intentional line(s)` on this line alone.
- `vanishes with no exit: span.ss-swap__in "Filing"` -> stands. It is the kit's `Swap` crossfading Filing to Filed with a blur; the frames show a fade, not a pop.
- Phone gate: `rehearsal passed`.
- Coverage read `inconclusive` on both states runs (sampling gaps of 32 to 40 ms on a loaded machine); the gate lines above are from those runs.
- On the real page under `next dev` only: `kit override: .ss-phone...` lines. They are false: Next merges the kit's CSS and the demo's into one chunk, so the script cannot tell them apart. The playground run has none.

Review (fresh-eye reviewer, 2026-11-11), each finding and what was done:
1. Phone: the invoice sat 24 px in on the left and flush right, and the figure was 600 px tall -> fixed. The card is inset 16 px from both of the statement's edges (left 32, width 294), keeps only "From", and the stage is 566 px: card, 16 px, note, 16 px gutter.
2. Wide: dead corner under the note, gate line -> partly fixed. A third detail row ("Due / Oct 28") and a 420 px stage put the note about one gutter (47 px) above the bottom. The gate line itself stands, see Film.
3. The named row had the same blank tile as filler rows -> fixed. It carries the kit `Avatar` for "Alatau Print"; filler rows are gray discs of the same size.
4. Phone: the connector hung in the left padding and bracketed two rows -> fixed. The focal payment is now the second row, the last one above the invoice, and the line drops straight from its Matched pill to the card's top edge.
5. The cursor clicked the button's corner and parked on it -> fixed. It clicks at 0.82, 0.55 (inside, off the label) and returns to the corner after Filed lands.
6. Set: three different greens -> fixed. The done green is one token set in `../look.css`; this demo no longer sets its own.
7. Set: pills under 10 px on the page -> fixed. Badges and the note are 11.5 px (about 10 px at the page's 0.88).
8. Set: this well was shorter than the others -> fixed. All three wide stages are 420 px.

Assumptions:
- "Alatau Print", "Invoice No 218", the dates and every amount are invented sample data, not a real client's.
- The demo is in English although Reko's product UI is Russian, to match the page.

Unresolved:
- The wide gate line above. A fix would be a different composition (the invoice straddling the statement's edge), which would cover the Matched badge the story is about.
- Live pacing in a real browser was not watched; only the filming clock.
- Dark theme is not designed: the page is light only.
