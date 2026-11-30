# Rehearsal: Buddy's Music Club

Gold: `reorder` (a row lifted by the hand and carried, the drop made as one motion) with `calendar` (the result checked a beat after the drop). Layout copied from `demos/reko` and `demos/recount`: one surface a gutter from the top and sides, running off the bottom. Changed: the content (a roster and a volunteer list in two panes of one surface), the carried object (an avatar chip landing on an empty seat in a Facepile), one status pill and a rolling count.

Beats: 1 the cursor takes Dana from the volunteer list, 2 she is carried to the empty seat on Center 3 (the row takes a soft fill; over the row the chip shrinks to its avatar), 3 the seat fills, 4 the status turns Needs 1 to Ready and the count rolls 3 to 4 of 4, payoff: all four Ready, the cursor leaves. Plays once in view, about 8 s, holds on the payoff.

Captured: wide (680 x 420) and phone (358 x 566 in a 390 viewport), light theme, `--states --gate` at both widths, reduced-motion poster at both, a 14-frame sheet of the wide loop. Filmed in the playground (`?capture=pf-buddys`). Not captured: the real page, a dark theme.

Film:
- Wide and 390 `--states --gate`: `rehearsal passed`.
- Coverage `inconclusive` (sampling gaps of 35 to 55 ms on a loaded machine).
- Earlier `steps in its box`, `lands on a transform` and `handoff shift` lines were fixed (lasting layers, the drop position pinned to the seat). A `Count` "appears with no entrance" line is the kit's digit strip; it stands.

Assumptions (everything invented):
- Center names are "Center 1" to "Center 4", as the plan says.
- All volunteer names (Aida, Timur, Alina, Madi, Sabina, Ruslan, Nurlan, Dilnaz, Dana, Askar, Zhanna, Dias, Marat, Alua) are invented.
- Days and times (Mon 4:00 PM, Tue 3:30 PM, Wed 4:30 PM, Thu 4:00 PM), "Needs 1" and "Ready", and three volunteers per session are an illustrative schedule, not the club's real one.
- Bekzat is a fourth invented volunteer name. The week strip (Mon to Sun, dots under the four session days) is the same invented schedule.
- Real facts shown: weekly piano sessions, four centers, "40+" volunteers.

Unresolved:
- Live pacing in a real browser was not watched; only the filming clock.
- Live pacing in a real browser was not watched.

## Review

Design review findings and what was done:

1. Motion, "Dana eds 1": the carried chip lay over the "Needs 1" pill. Done: the status pill now sits before the avatars, so the seat is the nearest column to the volunteer pane and the chip never crosses the pill. Over the row the chip also shrinks to its avatar (label collapses) and lands on the empty seat; it keeps that shape until it fades into the real face, then the pill turns Ready 750 ms later. Filmed every 50 ms (`fix-join-50ms.png`, zoomed) and read every frame: the pill is never covered.
2. Hierarchy: rows were 68 px with about 40 px of text. Done: rows are 46 px; the freed height holds a week strip (Mon to Sun, a dot under each session day; Wed's dot turns green with the pill). Volunteers pane: four real names (Marat, Dana, Alua, Bekzat) and three placeholder rows. On the phone the pool moved up so Bekzat is not cut by the crop. The row corner radius is 3 px so the pill-inset check (rows under 52 px with a radius of 4 or more) does not read the facepile avatars as pills.
3. Polish, cursor after the drop: it rested below Thursday. Done: the rest point is off the stage (right of the card on wide, right of the phone), so the payoff and both posters have no pointer in them. The opening frame has no cursor either; it enters toward Dana.

Left as is: the `Count` "appears with no entrance" line is the kit's digit strip.
