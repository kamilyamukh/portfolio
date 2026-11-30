# Rehearsal: naming

Next: open `http://localhost:3100/figs?name=naming` and watch 24 players on a ring settle on one name over 12 rounds (about 10 seconds, then it holds on "Agreed").

## Gold

- Hero and satellite from `payout-flow` / `static-card`: one card inset a gutter at the top and left, running off the foot, with a smaller card straddling its right edge over empty margin (the marked player's memory). The phone design stacks them: one card running off the foot, the memory panel inside it, as `demos/recount` does.
- Motion from `subscriptions` (a system story, no cursor, rolling counters) and `many-of-one` (one thing repeated, one marked).
- Changed: a ring of dots instead of a grid; chords between paired players; a strip of cells that slide between groups; one leader (kit `Connector`) from the marked player to its memory.

## Beats (plays once, about 10 s, then holds)

1. Opening still: round 1, four names in use, the 12 pairings drawn as lines, the marked player's memory (3 ROKA, 5 TEVI, 4 MULO) with the notch at 8 of 12.
2. Each round: the counter rolls, the ring recolors to what everyone says, lines appear for the pairs, then the marked player hears its partner and its memory cells slide into their groups, then the lines let go. Rounds 1 and 2 take 0.9 s, the rest 0.78 s.
3. Round 5: ROKA reaches the notch (8 of 12) in the marked player's memory; the label turns bold. From round 6 that player says ROKA every time.
4. Round 12: all 24 say ROKA, the memory is 12 of 12, "Agreed" rises in, the caption rolls to the real figure. This frame is the `poster`.

## What the figure uses from the paper and the project

- Real: memory of 12; threshold 8 of 12 (Tolerance Principle, 12 - 12/ln 12 = 7.17, so 8 slots); 24 players on a fully connected network; the memory update (a player hears its partner's name, drops its oldest slot holding the name it said when the two differ, keeps the newest 12) and the rule "a name in 8 of 12 slots is said every time, otherwise a remembered name is said at random", both from `yang-naming-game/src/namegame/agents.py`.
- Real: "Qwen 14B groups of 24: 14.4 rounds on average" from `results/open_models_gpu_2026-11-24/qwen2.5-14b-awq_game_complete_N24.json` (30 games, 24 players, mean round 14.4) as pinned in `tests/test_cogsci_outline_numbers.py` (`{"games": 30, "converged": 29, "mean_round": 14.4}`). Note: 29 of 30 games converged; the page does not say so, and 14.4 is the mean of that run's reported rounds. Check with the owners that "on average" is the wording they want.
- Not shown: any percentage, any ranking of models, any result for 48 or 96 players.

## Everything invented

- The four names ROKA, TEVI, MULO, KEPI and their four colors (blue, burnt orange, rose, violet: labels only, no meaning).
- The single run: every round's names for all 24 players, every round's 12 pairings, player 0's starting memory (`TTTMRRMMTTRM`), and the round it ends on (12). It was generated offline with the rules above (random seed 3996, initial memories drawn with weights 0.55, 0.22, 0.14, 0.09 over the four names so the run is short; the paper's runs are not seeded like this) and was chosen out of many seeds because it ends in 12 rounds, shows four names at the start, and the marked player crosses 8 of 12 in the middle. It is labeled "Illustrated game, 24 players" and is not a result. The other 23 players' memories were simulated but are not shipped in the file.
- The marked player: player 0, drawn a little below 3 o'clock. Its memory is drawn grouped by name (ROKA first), not in arrival order, so the 8-of-12 notch can be read as a position; this is a view of the same 12 slots, not the paper's FIFO order.
- The per-name counts in the legend (12/5/4/3 in round 1 and so on): they come from the invented run.
- The caption wording "Qwen 14B groups of 24" (the project's data is `qwen2.5-14b-awq`; "Qwen 14B" is shorthand).
- The Agreed rule shown: everyone says the same name in the same round; the run also stays unanimous in the next 4 rounds (not shown). The paper's convergence test allows two players to deviate.

`node demos/naming/check.mjs` checks what the file lets it: every round is a perfect matching of the 24 players, round 1 has four names, only the last round is unanimous, and player 0's memory, replayed with the paper's update, obeys the threshold rule in every round and ends at 12 of 12 ROKA. It cannot check the other 23 players (their memories are not in the file).

## Captured

- Page `http://localhost:3100/figs?name=naming` (Next dev), `--select '#example'`. Widths: 680 x 420 wide (drawn at 1:1 here) and `--width 390` (compact 358 x 540).
- States: `--states --gate` at both widths. Loop sheets every 500 ms (30 frames) at both widths; a beat sheet every 100 ms from the start. Posters: `--reduced --still` at both widths.
- `npx eslint demos/naming` clean; `npx tsc --noEmit 2>&1 | grep demos/naming` prints nothing.
- Look: light only.

## Film

Gate result at both widths: `rehearsal failed: 6 never-intentional line(s)`, and all six are the same: `kit override: .ss-phone[...] ... is restyled by the example's own CSS`. They are not from this figure: no file in `demos/` styles `.ss-phone`, and `naming.css` has no phone rule. On the Next page all CSS is merged into one chunk, so film cannot tell the kit's own phone CSS from a demo's (the same line is in `demos/recount/REHEARSAL.md`, item 3). I could not film in the playground because this task writes only inside `demos/naming/`. The line count did not change with any edit to `naming.css`. Every other gate line category is at 0 (`framing`, `cut by the crop`, `uneven gutters`, `tight inset` and so on); `uneven gutters` showed up on the first two layouts (a panel in the right column; a stacked card on the phone) and was fixed by changing the composition (satellite over the hero's edge; one card on the phone), not by hiding anything.

Lines left standing, each looked at in a frame:

1. `settle snap`, `jump: span y +130px` and `handoff shift` on `span.ss-count__strip`: the kit's `Count` putting its hidden digit strip back to the middle decade after a roll. Same as `recount` item 2; the visible digit does not move in `beat-wide.png`.
2. `appears with no entrance` on `span.ss-count__digit` / `span.ss-count`: the hidden strips of `Count` and the legend count growing from one digit to two; the visible figures roll.
3. `appears with no entrance: svg.ss-connector.ng-leader` (wide only): the leader mounts when the stage first measures the marked player and the memory card, then draws on (the line itself starts at zero length and the dot scales in). In the first still it is already drawn.
4. `manual: same-box content change: ng-mesh`: the 12 pair lines swap for the next round's pairs while their opacity is at 0 (they fade out 250 ms before the next round starts; each round is at least 780 ms). Checked in `beat-wide.png`: no frame shows lines jumping.
5. `jump: span "Round" x -8px` (the counter going 9 to 10) was real and fixed with a two-digit slot (`min-width: 2ch`).
6. Coverage read `inconclusive` on every loop run (largest gap 36 to 80 ms) because two other figures were being filmed on the same machine. Gaps were isolated; no beat is missing in the sheets.

## Review

Not done: no fresh-eye reviewer was run (this task was a single solo build). My own pass against the closest golds: the eye lands first on the ring and its colors, then on the rolling "Round" number and the Agreed pill; the memory card is the one satellite, with the only leader. Compared with `payout-flow` and `static-card` the card is as full and the satellite has depth (`--ss-shadow-satellite`). Weak spots I know of: the hero card's lower-left is open white under the ring (about 50 px visible); on the phone the card is cut after the memory panel with about 36 px of white below it.

## Assumptions

- The marked player's cells sorted by name (see above) is acceptable as a picture of "8 of 12".
- Nodes show what each player says in the round; after round 11 one player (MULO) still disagrees, so round 12 is the first unanimous round.
- No Kazakh, no location, no model comparison, no percentage anywhere in the figure.

## Unresolved

1. Live pacing on a real device and browser; only headless Chrome on a busy machine.
2. At the 600 px column the wide design draws at about 0.88: the smallest text is the 12 px legend and the "8 of 12" label, about 10.6 px on the page, as in the other figures.
3. No dark theme; the four name colors are tuned for white.
4. Reduced motion shows the poster (round 12, Agreed); not toggled mid-playback.
5. The kit-override gate lines above, on this host only.
6. Whether the owners want "on average" next to 14.4 when 1 of 30 games did not converge.

## Files

Stills and sheets: `/Users/admin/.claude/jobs/5848ff89/tmp/shots/naming/` (`poster-wide.png`, `poster-390.png`, `open-wide.png`, `open-390.png`, `sheet-wide.png`, `states-wide.png`, `states-390.png`, `beat-wide.png`).
