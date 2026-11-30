# Rehearsal: Kazakh DSS

Gold: `table-edit` for the surface (one card inset at the top and left, running off the bottom just under its last row) and `payout-flow` for the second card straddling its edge; the structure follows `demos/reko` on this page. Kept: the card and satellite pair, rows on one template, a mark that lands on the thing it describes, the page's shared "done" green. Changed: the content (a CHILDES-style transcript), a verb highlight that sweeps in with a thin underline, glosses that open under the line with `Collapse`, the "Main verb" tag landing a beat after the gloss, and a "Rule draft" card that stays as bars. No cursor: the system does the work.

Beats: 1 the verb of line 1 is marked, 2 its gloss and the tag "Main verb" open under it, 3 the verb of line 2 is marked, 4 its gloss and tag open; payoff: both verbs found and tagged, held. About 6.5 s, plays once in view, holds on the payoff. Poster is the payoff.

Captured: wide (680 x 420) and phone (358 x 464 in a 390 viewport), light theme, `--states --gate` at both widths, the reduced-motion poster at both widths, zooms on the Kazakh text at both widths. Filmed in the stageshow playground (`?capture=pf-dss`). Not captured: the real page (the lead integrates it).

Strings on screen (everything):
- The two lines, exactly: `*CHI: мен үйге барамын .` and `*CHI: бала доп ойнап жатыр .`
- Their glosses, exactly: `бар-а-мын` = go, non-past, 1st person singular; `ойна-п жатыр` = play, converb + progressive auxiliary, 3rd person.
- Their meanings: "I am going home." and "The child is playing ball."
- Labels: "Transcript", "Main verb", "Rule draft", "Draft", "Category", "Examples".
- "Examples" is a count, 0 then 1 then 2, rolled as each verb is tagged: the figure's own count of what it shows, not a score.
- No other Kazakh text, no scores, points or totals. Below the two label rows the Rule draft card keeps two bar rows.

Film:
- Wide gate: `rehearsal passed`. Phone gate: `rehearsal passed`. Coverage read `inconclusive` on both (sampling gaps on a loaded machine).
- Earlier phone runs flagged `uneven gutters` (the transcript card against the stage with the draft card below it) and a clipped filler bar. Fixed by layout, not hiding: on a phone the draft card sits on the transcript card's empty foot, inset 16 px, and the placeholder rows are laid out whole and close as the first gloss opens.
- `lands on a transform: span.ds-tag` fixed with `will-change: transform`.

Assumptions:
- The two lines are constructed examples, not lines from the Balausa corpus. The page says nothing that implies otherwise: "Balausa" is not on screen.
- The `*CHI:` speaker code is the CHILDES convention for a child line.
- The gloss line splits the verb at the hyphens given in the gloss; the words are the ones in the checked gloss, nothing is split further.
- (Superseded by the Review: the gloss forms are now sans.) The transcript uses a system monospace stack (`ui-monospace`, SF Mono, Menlo, DejaVu Sans Mono, Consolas). Cyrillic including ү rendered correctly in Menlo/SF Mono at both widths (zoomed). In Menlo the hyphen glyph is wide and reads close to a dash; the source character is a plain hyphen-minus. Other systems fall back glyph by glyph.
- The placeholder rows below the two lines stand for the rest of the file; the "Rule draft" bars stand for rules still being drafted. Neither says anything.

Unresolved:
- Real-page check at 1280 and 390 not done (the lead integrates).
- Live pacing in a real browser was not watched; only the filming clock.
- Dark theme not designed: the page is light only.
- Fresh-eye review not run.

## Review

1. Hierarchy: the Rule draft card was seven bar rows with no words. It is now smaller (188 px wide), has a "Draft" status word in its header, two real rows ("Category" / "Main verb", "Examples" / a `Count` of 0, 1, 2 that rolls as each verb is tagged) and two bar rows. On the phone only the two real rows remain.
2. Framing: the transcript card is 420 x 480 and runs off the bottom at wide; on the phone it is 480 tall (was 8 px short of the edge, flagged by the gate). The rule card now sits right of the transcript text (wide) and on the empty foot (phone); no frame of `--states` shows it over transcript text. The filler rows stay.
3. Polish: the gloss forms `бар-а-мын` and `ойна-п жатыр` are set in the stage sans face (`.ds-parts`), so U+002D is a short hyphen; zoomed at both widths to confirm. `*CHI:` lines stay monospace. Characters unchanged.

Film (fix- prefix): `--states --gate` wide `rehearsal passed`, phone `rehearsal passed` (coverage `inconclusive` on a loaded machine); both reduced-motion posters and all four gloss zooms read.
