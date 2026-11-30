# Rehearsal: FabStory AI

Gold: `payout-flow` for the composition (a hero card pinned at the top and bleeding off the bottom, a second card beside it), with `reko` as the page convention. Kept: two cards, staggered arrivals, a `Count` and `Check` in the readout, no cursor (a system story). Changed: the hero is a face drawn only as landmark points and a mesh, a scan line drives the reveal, and the readout ticks as the analysis lays things over the face. Wide 680 x 420, phone 358 x 616 (one card: the face over the readout, under a hairline).

Beats: 1 a scan line sweeps down the face, the mesh draws in behind it and the landmark count steps up with the dots it has passed, 2 the symmetry axis draws from the top and its row ticks, 3 three proportion lines draw one after another, each with its bar, payoff: "Scan complete". Plays once in view, about 9 s, holds on the payoff. The opening already shows the jaw outline (22 points) with the readout empty, so it works as a still; the poster is the finished screen.

Captured: wide and 390, light theme, `--states --gate` at both, reduced-motion poster at both, a 700 ms contact sheet (wide). Filmed in the playground (`?capture=pf-fabstory`). Not captured: the real page, a dark theme (the page is light only), live frame rate.

Film:
- `jump` / `settle snap` on span "7", "8", "9": the kit `Count` rolling digits (a 520 px strip), the same in `payout-flow`. Stands.
- `hard edge: div.fs-sweep is cut by div.fs-face`: the scan line enters from the top edge of the face box; only its transparent body is clipped there. Stands.
- `manual: same-box content change: svg ... [axis]`: the axis and the thirds are drawn at full length and revealed by dash offset, nothing resizes. Stands.
- `lands on a transform` on "Scan complete": fixed with `will-change: transform`.
- Gate: wide and 390 both end `rehearsal passed`. The 390 run also lists `touching: ss-bar ... fs-sweep` (the scan overlay passing over the header bar), a candidate that stands.

Assumptions (everything invented):
- The face is constructed, not traced from anyone: 79 points (33 mirrored pairs and 13 on the axis), triangulated with Delaunay, then made exactly symmetric by mirroring. It is a generic frontal topology, not a real model's landmark set.
- "79" is the number of dots drawn, nothing more. The count steps with the dots the scan line has passed.
- The three proportion lines (brow, nose base, chin) and the three equal bars are the classic "thirds" of a drawn face. The bars are equal on purpose: no measured value, score or percentage is shown.
- The ink, the blue (#2f6fed) and the layout are invented; FabStory's real product UI was not seen. Icon: Hugeicons `center-focus`.
- No result, diagnosis or medical claim appears. Words on screen are only "Face analysis", "Landmarks", "Symmetry axis", "Proportions", "Scan complete".

Unresolved:
- Live pacing in a real browser was not watched; only the filming clock.
- A facial-analysis expert might want a different landmark set (for example 68 or 468 points); this one is illustrative.

## Review

Findings from the design review and what was done (re-filmed as `fix-*` under `shots/portfolio/fabstory/`):
1. Framing and density: the readout card is now sized to its content (340 px, 40 px gutter below it, 40 px from the left card) and the status row follows the bars in normal flow, so the 130 px gap is gone. The face is enlarged from 224 to 248 px wide and fills the visible scan card (chin and lowest line stay whole; nothing is cut). The phone readout flows the same way.
2. Hierarchy: each bar has a real label in the order the lines are drawn: "Brow line", "Nose line", "Chin line". The first line is drawn at brow height, so it is named "Brow line", not "Eye line", to stay true to the drawing. Bars are 3 px, a pale tint of the blue (#a9c2f5) on a faint track, lighter than the mesh-overlay blue. They stay equal in length and carry no numbers. On the phone the three bars sit in a row.
3. Motion: the opening is a finished still (a plain "22", the jaw count). The rolling `Count` mounts only when the scan starts (a crossfade from the still), waits 300 ms, then rolls once over the sweep and settles on 79. The idle hold before the scan is 1.6 s. The scan line now fades in over its travel.
Gate: wide and 390 both end `rehearsal passed`. Not fixed: the first label is "Brow line", not "Eye line", on purpose (see 2).
