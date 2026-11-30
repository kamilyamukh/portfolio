# Rehearsal: switching

Gold: `recount` (the site's chromeless table card, inset a gutter at the top and sides and running off the bottom just under its last row; the result placeholder and its words share one cell, from `loading`) for layout and structure; `dark-hero` for a status that changes on one pill (here the kit's `Badge` with `Roll`, since the status words are different lengths). Changed: four condition rows of fifteen round dots instead of a table, a job pill, a budget meter in the header, no cursor.

Beats (plays once, about 9.5 s, then holds):

1. Opening still: "Strategy switching", pill "Running", budget a quarter full, rounds 1 to 4 played in all four rows, the result slot an empty bar.
2. `rounds`: rounds 5 to 8 fill in, one every 340 ms, rows 70 ms apart; the switch counts roll; the meter follows.
3. `restart`: the pill turns amber and rolls to "Restarted" (refresh glyph); nothing else moves for 1.5 s, because the saved dots stay where they were.
4. `resume`: the pill rolls back to "Running"; rounds 9 to 15 fill in.
5. `stop`: the meter is full and turns dark gray; the pill rolls to "Stopped at budget" (stop glyph).
6. `done`: "No clear effect yet" arrives over the placeholder bar. This frame is the `poster`.

## What the figure says (and the source)

Source: `/Users/admin/Documents/GitHub/prof-work-goldstone-review/goldstone-switching-prompts` (README.md, `src/switchlab/prompts.py`, `results/sample_prompts.md`, `RESULTS.md`, `RUN_FINAL.md`).

- Strategy switching, Llama 3.3 70B on Cloudflare Workers AI. The text on the figure says only "Llama 3.3 70B".
- The task (Group Binary Search): in each round a player picks a number from 0 to 50 and is told whether the group's sum was too high or too low; 15 rounds a game. So the two "strategies" are raising or lowering the guess, and a switch is a reversal of direction (what line A counts). The dots show that, not an invented choice.
- Condition names and glosses are the source's: standard (no added line), line A (own switches), line B (group flips), control C (rounds played).
- The cloud jobs restart themselves and stop at a set spend cap (`RUN_FINAL.md`: watchdog restarts, cap ends the batch; only complete seed blocks count). That is the pill and the meter. No amount is shown.
- Result words: "No clear effect yet". `RESULTS.md` reports null results for the preregistered contrasts, with no verdict stronger than that.

## Invented (read before publishing)

1. All 60 round choices (raised or lowered, per row and round) and the four totals they give (11, 10, 11, 10 direction switches at round 15). The totals are kept alike on purpose so nothing reads as a difference; they are not the study's numbers.
2. Each row is one illustrative player in one game; the real study has two players per group, nine days, many games and seeds.
3. The run timeline: that one view ends with all four rows at round 15 exactly as the budget is spent. In the study the cap ends a batch of many runs.
4. The meter's fill level at each moment (it tracks rounds played, 1/15 per round). No budget figure appears; the meter has no scale.
5. The restart at round 8 (the real restarts were not tied to any round).
6. The words "Budget", "Condition", "Switches", "Guess raised", "Guess lowered", "Result", "Raised", "Lowered", "N switches" are labels written for this figure. "Running" is the generic job word.
7. Colors: blue for raised, gray for lowered, amber on the Restarted pill, dark gray on the stopped meter. No meaning from the study.
8. The `Result` row reads "No clear effect yet" for the whole figure. It is the project's one-line status as given in the brief, not a statistic.

## Captured

- Widths: 680 x 420 (wide, `--select '#example'` on `http://localhost:3100/figs?name=switching`) and `--width 390` (compact 358 x 408).
- Reduced motion: `--reduced --still` at both widths shows the poster (`poster-wide.png`, `poster-390.png`).
- `--states --gate` and the loop `--gate` at both widths; the restart beat at 100 ms (`beat-restart.png`); a zoom on the header (`zoom-head.png`).
- Look: light only. Icons: Hugeicons `refresh` and `stop` (Iconify offline), the kit's `Spinner`.

## Gate

Last line on every run, wide and 390, states and loop: `rehearsal failed: 6 never-intentional line(s) above`. The six lines are always the same six `kit override: .ss-phone…` lines (android frame, status, island, home, screen), from the figs preview page that bundles all demos' CSS into one chunk (the same lines appear when filming `recount` on that page; `recount/REHEARSAL.md`, Film 3). The figure uses no phone. Nothing else is counted: with those six filtered out, no other never-intentional line prints.

Other lines left standing, each looked at:

1. `lopsided: span.ss-badge "Running" has 6px on the left and 9px on the right` (a few frames, 0.0 s to 0.7 s). The kit's spinner is a quarter arc that turns; the detector measures its moving ink. `zoom-head.png` and the sheets show the pill balanced; the pill's padding is 8px left, 9px right.
2. At 390 only: `appears with no entrance` for the "N switches" line and `vanishes with no exit` for the wide-only labels (first frames). The stage draws the wide markup for a moment before it measures the column and applies the compact one; the wide-only labels are hidden by CSS and the phone-only "N switches" line is drawn only on the compact design (a `Roll` mounted hidden kept a stale width and drew "3switches"; fixed, `states-390.png`). No frame of the loop shows a pop.
3. `tight mark` at the first width of the compact dots was 4.5 px; the dots are now 8 px at a 14.5 px pitch (6.5 px clear).
4. Coverage read `inconclusive` on every run (largest gap 29 to 52 ms on a busy machine). The gate verdict above is the line that counts.

## Review

No separate fresh-eye reviewer run (I worked alone, as asked). My own pass against the gold: the heaviest marks sit on the dots and the result line; the pill is the only amber and only while Restarted; no bars where the eye lands except the empty result slot in the opening frame, which is filler by design and is replaced by words in the poster.

## Assumptions

- A dot per round for one player stands for "the agents' round-by-round choices"; the brief's "two strategies" are raising and lowering the guess.
- "Stopped at budget" is the right word for the run ending at its cap, as the brief allows.

## Unresolved

1. Live pacing on a real device and browser: only headless Chrome.
2. At the page column (about 600 px) the wide design draws at 0.88: row text is 13 px (11.4 px drawn), the labels 12 px (10.6 px drawn), pill text 12 px. Same as `recount`; not redesigned.
3. No dark theme.
4. The film host (`/figs`) is the dev page; not checked on the real home page.

## Files

`/Users/admin/.claude/jobs/5848ff89/tmp/shots/switching/`: `poster-wide.png`, `poster-390.png`, `open.png`, `open-390.png`, `loop-wide.png`, `loop-390.png`, `states.png`, `states-390.png`, `beat-restart.png`, `zoom-head.png`.
