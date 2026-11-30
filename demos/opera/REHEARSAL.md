# Rehearsal: opera

Next: open the figure in the page, scroll to it and watch one turn of the study (about 9 seconds, plays once, then holds).

## What it shows

One turn of the opera curiosity study, as a participant would see it: a clip (Aida, "Celeste Aida") beside the AI opera guide. The participant asks one question, the guide's answer streams in, a "Turn logged" mark lands, and the curiosity item appears below the chat, unanswered. No results, no numbers, no participant data: nobody has taken part yet, so no point on the scale is chosen.

## Gold

- `ai-chat`: typed question, Thinking, the answer streaming into its own height (kit `Stream` and `Collapse`), the thread growing as one.
- `hero-demo` and `device-pair`: one surface inset a gutter at the top and sides, running off the bottom; two objects with different weights (a dark clip pane, a light chat).
- Layout and house style from `recount` and `../look.css` (same ground, gutter, corner, `Check` green).
- Changed: a split card instead of a window (the clip is a dark pane, the chat is white), no cursor (the system does the work, as in `recount`), a band across the chat's foot for the survey item, a "Turn logged" row built on the kit's `Check` (pending ring turns into a tick, then the words follow).

## Beats (plays once, about 9 s, then holds)

1. Opening still: clip with its title, an empty chat ("Ask the AI opera guide"), the composer focused.
2. `type`: the question is typed. `send`: it lands as the participant's message and the empty state fades.
3. Thinking (1 s), then `stream`: the answer arrives word by word.
4. `logged`: the "Turn logged" row arrives with its mark turning, the mark fills and ticks, the words slide in a beat later.
5. `rate`: the survey item drops in at the chat's foot, the seven points rise in turn (45 ms apart). This frame is the `poster`.

## Real and invented

From the study materials (`rubin-study-materials`, read only):

- Clip title "Aida" and piece "Celeste Aida": `data/clips.json` (Gran Teatre del Liceu, Piotr Beczała, CC BY 4.0). The 38 % progress line and the play glyph are decoration; the frame carries no image of the real video.
- Survey item "How curious are you about opera right now?" with the anchors "1 not at all" and "7 extremely": `data/survey.json`, items C1 and Q1 (7-point scale).
- "Turn logged": the per-turn logging described in `LOGGING_PLAN.md` (one row per chat turn). The words are ours; a participant would not see this mark in the real study, it stands for the logging.
- "AI opera guide": the brief's allowed wording (the study's own word is "docent").

Invented (all sample content, none of it from the study):

1. The question "What is he singing about?"
2. The guide's answer: "That is Radamès, an Egyptian captain, in Act 1. He loves Aida, an Ethiopian captive, and hopes a victory in the coming war will let him give her back her homeland." Checked against the plot of Verdi's Aida and the clip description in `clips.json` ("Radames imagines victory and his return to Aida"): Radamès is an Egyptian captain; "Celeste Aida" is in Act 1; he loves Aida, an Ethiopian captive; the aria text wishes to give her back her sky and homeland. Not checked against the sung words of the specific recording.
3. The chat's empty state "Ask the AI opera guide", the composer placeholder "Ask a question", and the "Thinking" line.
4. The look of the clip frame (warm dark with a light from above, a paused play glyph, a scrub line at 38 %). The real video frame was not seen.
5. That the curiosity item sits under the chat in the same page. The materials describe the item and its wording, not this layout; in the study the item is also asked before and after the chat.
6. No answer is selected on the scale, on purpose: any chosen point would read as a result.

## Captured

- Widths: wide 680 x 420 (drawn at 0.88 in the 600 px column; smallest text is 11.5 design px) and `--width 390` (compact 358 x 520, a real second design: the clip becomes a bleeding strip on top, the chat below).
- Preview: `http://localhost:3100/figs?name=opera`.
- `--states --gate` at both widths; `--reduced --still` at both widths (the poster); beats `logged` and `rate` at 60 ms.
- Look: light only. No dark theme.

## Film

Gate result, last line at each width: `rehearsal failed: 6 never-intentional line(s)`. All six are the same `kit override: .ss-phone...` lines that every figure prints on this preview route, `recount` included (Next merges every figure's CSS into one chunk, so film cannot tell kit CSS from demo CSS; the figure uses no phone). Nothing else is counted: the opera figure's own never-intentional lines are at 0 at both widths. First rounds caught and fixed:

1. `uneven gutters` on the clip frame: the frame now runs edge to edge in its pane (wide), or bleeds off the top, left and bottom (compact).
2. `uneven gutters` on the survey item: it is now a band across the chat's foot, edge to edge, not an inset card.
3. `framing` (card ran 18 px past the bottom, composer cut): card runs 40 px past, the composer keeps a gutter above the edge.
4. `uneven inset` and `near aligned` on the composer and the send button: insets set per layout.
5. `lands on a transform` on "Turn logged" and the scale points: `will-change: transform`.

Lines left standing:

1. `jump: ss-field__chars "W" width +7.6px in one frame [type]`, once per typed character. The kit `Field` growing its typed text; `ai-chat` (the gold) prints the same line.
2. At `--width 390`, some runs also print `jump:` lines for the whole card at 0.09 to 0.15 s. That is the first frame drawn as the wide design before the compact design takes over on hydration in the dev server; some runs do not show it. `recount` shows the same switch (as `vanishes with no exit` lines). Not seen in the posters or in the states sheets after that frame.
3. Coverage read `inconclusive` on some runs (one sampling gap of 27 to 56 ms on a busy machine); other runs were complete.

## Assumptions

- The clip window shown on screen is not a real frame of the video; nothing in the frame claims to be.
- A study screen with the clip on the left and the guide on the right is our staging of the page, not the design of a built page.

## Unresolved

1. Live pacing on a real device and browser; only headless Chrome was used.
2. Wide design in the 600 px column: text is at least 11.5 design px, drawn at 0.88.
3. No dark theme.
4. No fresh-eye review (no reviewer was available in this run).
5. The real page (`/#...`) was not filmed; only the `/figs` preview.

## Files

Stills and sheets: `/Users/admin/.claude/jobs/5848ff89/tmp/shots/opera/` (`poster-wide.png`, `poster-390.png`, `states-wide.png`, `states-390.png`, `beat-logged.png`, `beat-rate.png`).
