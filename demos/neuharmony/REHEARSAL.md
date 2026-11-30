# Rehearsal: NeuHarmony

Next: put the method's real note colors into `HUE` in `demos/neuharmony/index.tsx` (7 values, about 2 minutes).

Gold: `stacked-cards` (a plan over the detail it drives).
- Kept: the plan header (mark, title, subtitle), the label, value and `Meter` row, a lower part that runs off the bottom, `play="once"` with the payoff as the poster.
- Changed: the two cards became one lesson screen pinned a gutter from the top and sides. As two cards the top one drew `uneven gutters` (the gold draws the same line and fails `--gate` on it). The chart became an on-screen piano. The accent became neutral ink, so the only color is the notes and keys.

Beats (about 6 seconds, plays once):
1. Opening: step header, plan at 2 of 5 steps, eight colored rings in two bars, piano with a color sticker on every white key.
2. `play`: each note fills as its key goes down, 600ms a note, with a longer breath at the bar line.
3. `done` (payoff): the check ticks, "2 of 5 steps" rolls to 3, the plan bar fills to 60%. It holds there.

Captured (playground, `?capture=pf-neuharmony`, 1:1):
- Wide 680: full loop every 500ms, `--states`, `play` at 50ms, `done` at 60ms, opening at `--slow 8`, reduced-motion poster.
- 390 (compact 358 x 368): full loop every 900ms, `--states`, reduced-motion poster.
- Real page `http://localhost:3000/`: screenshots at 1280 (wide design at 0.88 in the 600px column) and at 390 (compact, 1:1).
- One look only: light, accent palette, standard fidelity.

Film:
- `--gate` wide loop, `--gate --width 390`, `--states --gate` at both widths, `--reduced --still --gate` at both widths: each ended `rehearsal passed`, with `film: no-issues-detected`.
- `uneven gutters: section.nh-plan …` (first build, two cards) → `poster-1.png` → fixed by the one-screen layout above, not marked or hidden.
- Real page only: `kit override: .ss-phone…` lines and a favicon 404 make the run `inconclusive`. Both come from the host (Next merges all CSS into one chunk, and the page has no favicon), not from this demo.

Review (fresh-eye reviewer, 2026-11-11), each finding and what was done:
1. Phone: about 70px of blank key under the stickers -> fixed. The compact stage is 368px, so the crop falls about 20px under them.
2. The heaviest marks were black furniture (a thick rule, a black progress bar) -> fixed. The progress bar is the page's shared done green, and the rule above the keys is a hairline.
3. The hold showed no trace of playing -> fixed. The last key played (D) keeps a soft 12% tint through the hold and the poster.
4. White-key dividers vanished at 1x -> fixed. They are one step darker (`--ss-ink-5`).
5. Set: three different greens, and the tick equal to the F note's green -> fixed. Tick and bar use the one green from `../look.css` (#00bb7f); the note colors are unchanged.
- Motion: the reviewer found nothing.
- After the fixes: `--states --gate` at both widths and `--reduced --still` at both widths ended `rehearsal passed` (coverage read `inconclusive` on the states runs, sampling gaps of 34 to 40ms on a loaded machine). Frames: `shots/fix/nh-*.png`.

Assumptions:
- The colors are a plain rainbow, C red to B violet. The method's real mapping is not known here.
- Ode to Joy, bars 1 and 2 (E E F G, G F E D), stands in for a real lesson.
- "Step 3 · Right hand" and "Today's plan, 3 of 5 steps" are plausible labels, not the product's own wording.
- Black keys carry no color.

Unresolved:
- Live pacing in a real browser at speed, pause and resume, and scrolling away mid-play. Only the virtual clock was filmed.
- No dark look. The page is light only.
