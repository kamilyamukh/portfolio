# Rehearsal: Piano pilot

Next: nothing blocking. Optional, 2 minutes: watch it once at speed in a real browser.

Gold: `static-card` (a card in front of the hero's edge) and `tilted-stack` (paper, bars as text); layout is the page's pinned-top, bottom-bleed.
- Kept: one hero object bleeding off the bottom, one satellite straddling its right edge, a gutter of 40 (16 on a phone), `play="once"` with the payoff as poster.
- Changed: the hero is a journal page, not a window; the satellite is a study card. Tilt was not used (a flat page beside the other figures).

Beats (about 4 seconds, plays once):
1. Opening: journal page ("Curieux", title and text as bars, a strip of seven colored notes), study card "Pilot", "n = 5", five empty rings.
2. `mark`: five identical participant marks fill one by one, 520 ms apart.
3. `done` (payoff): all five filled, held 2 s.

Truth: the only real facts on screen are "Curieux", "Pilot" and "n = 5". The five marks are identical; nothing about any child is drawn.

Invented / illustrative: the note strip is a made-up phrase (C E G B G E C) in the NeuHarmony colors, copied from `demos/neuharmony/index.tsx` (a plain rainbow, not the method's confirmed mapping). The page's title, byline and text are bars, not real copy.

Captured (playground, `?capture=pf-pilot`): wide 680 and 390 (compact 358 x 440): `--states --gate`, reduced-motion stills.
Film: wide `--states --gate` and 390 `--states --gate` both ended `rehearsal passed` (coverage `inconclusive` on a loaded machine). Earlier runs: `uneven gutters` on the card floating over empty ground (fixed by straddling the page edge), `translucent icon` on the marks (fixed: opacity on the whole svg).
Review: no separate fresh-eye reviewer.

Not checked: live pacing in a real browser, the real page at 1280.

## Review (design review, 2026-11-11)

1. Hierarchy: the study card is now the subject (300 px wide on the 680 design, 278 px on the phone; "Pilot" and "n = 5" at 20 px; five marks at 44 px). The page recedes: title bars went from the heaviest ink step to a light one (tone 3), the masthead bar, byline bar and body filler to the lightest (tone 1), page narrowed to 440 px. The colored note strip (slightly larger) is the page's one recognizable feature.
2. Framing: wide, the card is moved so its left half hangs over the page's right margin and body filler; it clears the title bars and the note strip. Phone: the card sits over the empty lower page (no body bars there), also clear of both. Not fixed: on the phone the card no longer straddles the page edge (the page already fills the gutters).
3. Phone: the page now ends a full gutter (16 px) above the stage foot, and the body filler is hidden there, so no bar is cut. Wide: two more filler bars; the page still bleeds off the bottom and the last bar is whole.

Film (fix- stills): wide and 390 `--states --gate` both `rehearsal passed`; reduced-motion posters read well.
