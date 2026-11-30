# Rehearsal: Singing in caregiver speech

Gold: `table-edit` for the surface (one card inset at the top and sides, ending flush on the stage's foot) and `loading` / `payout-flow` for the pacing (rows read in place, slow overlapping arrivals, a payoff that holds); structure follows `demos/recount` and `demos/dss` on this page. Kept: one card, rows on one template, a mark that lands on the thing it describes, the page's shared "done" green, a `Count` rolling to the real figure. Changed: the content (a CHILDES-style transcript of caregiver lines), a conveyor (the transcript scrolls up, each sung line is marked at the foot), a strip of 24 cells (one per corpus), and a counter that rolls to 6,918. No cursor: the system does the work.

Beats: 1 the transcript opens with one sung line marked and the tally at 1; 2 the `&=sings` line is marked, tally 2; 3 the transcript scrolls and three more lines are marked as they come up (`[=! sings]`, `∲`, `@si`), tally 3 to 5; 4 the scan widens to every corpus: 23 of the 24 cells light in turn, the label rolls to 23 and the count rolls to 6,918 of 2,235,176; payoff held about 2.8 s. About 10 s, plays once in view, holds on the payoff. Poster is the payoff.

Captured: wide (680 x 420) and phone (358 x 466 in a 390 viewport), light theme, `--states --gate` at both widths, loop contact sheets (500 ms) at both widths, reduced-motion posters at both widths, zooms on the header, the strip and the code marks. Filmed against the Next dev server (`/figs?name=singing`). Not captured: the real page.

Strings on screen (everything):
- Labels: "Singing in caregiver speech", "24 CHILDES home-routine corpora", "of 2,235,176", "utterances marked as sung", "Singing marked in 23 of 24 corpora", "Sung".
- Figures, all from `childes-singing-counts` (README and `results/singing_by_corpus.*`): 24 corpora, 23 of 24 mark singing, 6,918 marked as sung, 2,235,176 caregiver utterances. No percentage, no per-10k rate, no per-corpus figure is shown.
- The 24 cells follow the results file's row order (largest corpus first); the last cell, Serra, is the one corpus with no singing code, and it stays gray.
- The four codes are the ones in `src/singcount/markers.py`: sung word `@si`, event `&=sings`, sung scope `[=! sings]`, CA singing `∲` (the two delimiters are marked).

Invented (list for the lead):
- Every transcript line. They are short constructed caregiver lines, not lines from any corpus: `where is your teddy ?`, `twinkle_twinkle@si .`, `come here , sweetheart .`, `do you want some milk ?`, `&=sings la la la .`, `that is a big bubble !`, `*FAT: shall we get your shoes ?`, `<baa baa> [=! sings] .`, `good job .`, `one more bite .`, `∲round and round∲ .`, `what is that ?`, `*FAT: lalala@si .`, `shall we read a book ?`, `time for your bath .`, `up we go !`. The rhymes (Twinkle Twinkle, Baa Baa Black Sheep, a round-and-round rhyme) are public domain fragments. The speaker codes `*MOT:` and `*FAT:` are the CHAT convention for a caregiver (the README counts Mother and Father among the caregivers).
- The share of sung lines in the scroll (about one in three) is far higher than in the corpora (6,918 of 2,235,176); it is a short scroll chosen so marks show. Nothing on screen says it is typical.
- The running tally before the final count (1, 2, 3, 4, 5) is the figure's own count of the marks on screen, not a corpus figure. The label's count (1, then 23) and the order in which the cells light are animation; only the final 23 of 24 and 6,918 are data.
- No line is attributed to a corpus, a child or a family.

Film:
- Wide `--states --gate`: no line of ours. The gate prints `rehearsal failed: 6 never-intentional line(s)`: those six are `kit override: .ss-phone ...` lines about phone CSS that some other demo on the shared `/figs` page restyles; the same six print on `?name=dss` and none points at this folder (no `ss-phone` in `singing.css`). Coverage reads `inconclusive` on a busy machine (sampling gaps), as on the other figures.
- 390 `--states --gate`: same. In one of three runs `appears with no entrance: span.ss-count` was printed once and did not come back in the other two; not reproduced, probably a sampling gap on the layout switch. Worth one look in a real browser.
- Fixed during rehearsal (by layout, not by hiding): the Count's comma and digit windows sit on different baselines and dropped the figure 3.8 px when the comma arrived (top-aligned in `.ss-count`); a new Count column popped in (columns now fade in); the label's count pushed its words when it gained a digit (a right-aligned slot, label split in three with a gap); the tag column on rows without a tag read as an uneven inset (the tag is positioned on the row's right edge instead); the phone card ran only 16 px past the bottom (it now ends flush on the stage, the list's fade is the only edge); the phone tag was an icon swapped for a badge by layout and flagged as an appear/vanish (it is the same badge at both widths, which cost the longest sung line: `<jingle bells>` became `<baa baa>`).

Assumptions:
- The transcript font is the system monospace stack. `∲` (U+2232) is drawn by a fallback font on this Mac (it renders like a small contour sign) and will be drawn by whatever the visitor's system has. It is the real CHA code, and the two marked delimiters read as marks either way.
- The three green marks per sung line (code wash, underline, "Sung" tag) all mean the same thing, as the DSS figure does with its verb.

Unresolved:
- Real-page check at 1280 and 390 not done (the lead integrates). Live pacing in a real browser not watched, only the filming clock. Dark theme not designed (the page is light only).
- The scroll curve is `cubic-bezier(0.35, 0, 0.65, 1)` over 3.6 s so marks land while their rows are still in view; the marks are timed by hand against it (`a.wait` 1100, 1000, 900 ms) and would need re-timing if the scroll changes.
- Fresh-eye review not run.
