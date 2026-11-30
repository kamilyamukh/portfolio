# Portfolio Visuals Implementation Plan: seven figures, logos, small details

> **For agentic workers:** eight tasks run in parallel, one Sonnet 5.5 subagent each: seven figures (Tasks 1 to 7) and the page (Task 8). Then the lead integrates. Read "Global Constraints" and your task.

**Goal:** Every project and study on Kamilya's landing page gets its own small animated figure; the page gains real university logos, icons, live details and four hidden extras, and stays minimal.

**Architecture:** Each figure is a stageshow demo in `demos/<name>/` (a `Stage` from the vendored `kit/`), dropped into a list row of `app/page.tsx` exactly like the three that exist. Extras are small client components beside the page.

**Tech Stack:** Next.js 16.4.5, React 19, the stageshow kit in `kit/`, Hugeicons through Iconify, Tailwind for the page only.

## What the owner chose (2026-11-11)

- A new figure for all seven: FabStory AI, Buddy's Music Club, Osso Clothing, the Kazakh DSS, prosody, the piano pilot, the NLP study.
- Real logos downloaded from Wikimedia Commons (he approved the download: one SVG per organization, about 5 to 60 KB each).
- Extras: a piano on the keyboard, the name that types itself out, a retro mode, live small details.
- His words: more visuals, small things and easter eggs, creative, "but in minimalism".

## Global Constraints

- The stageshow skill is the method for every figure: read `/Users/milan/.claude/skills/stageshow/SKILL.md` first, then `references/craft.md`, `references/framing.md`, `references/motion.md`, `references/kit.md`, `references/rehearse.md` and `references/verify.md` as its workflow tells you. Film the closest gold example before you write, copy its structure, prove the still at both widths, then choreograph, then rehearse.
- The three finished figures are your conventions: `demos/reko/`, `demos/neuharmony/`, `demos/recount/` and `demos/look.css` (one ground, corner, gutter and "done" green for the whole page). Read one of them fully, including its `REHEARSAL.md`.
- Every figure: `'use client'` on line 1, `import … from '@/kit'`, `import '../look.css'` then its own CSS, `<Stage … className="fig <cls>">`, wide design 680 x 420, `compact={{ below: 580, width: 358, height: <yours> }}` as a real second design, `play="once"`, a `poster` that is the payoff, an opening frame that already works as a still. Scope every selector under the figure's class, prefix its classes.
- The page column is 600 px, so the wide design draws at 0.88: no visible text under 11.5 px in the wide design.
- Truth: these figures illustrate real work on a page that professors read. Never show an invented result, score, finding, participant detail or statistic as if it were real. Each task says what may appear. Sample values that are obviously illustrative (a made-up order, a made-up schedule) are fine and are listed as invented in `REHEARSAL.md`.
- Icons: Hugeicons only (`import { Icon } from '@iconify/react/offline'` plus `import x from '@iconify-icons/hugeicons/<name>'`; check the name exists in `node_modules/@iconify-icons/hugeicons/package.json`). Never `lucide-react`. No emoji, no sparkles, no invented logos, no hand-drawn icons.
- Edit only your task's files. Never touch `kit/`, `demos/look.css`, another figure, `app/jarvis/`, `package.json`. No new packages. No commits. Do not start, stop or restart servers.
- Filming: the playground runs at `http://127.0.0.1:5199`; a gold is `?capture=<gold-name>`, your figure is `?capture=pf-<name>`, always with `--select '#example'`. Use `cd <SP>/stageshow && ./film.sh "<url>" --select '#example' <flags> --out <SP>/shots/portfolio/<name>/<file>.png` (flags: `--still`, `--reduced --still`, `--every 500 --count 16`, `--width 390`, `--states --gate`, `--gate`, `--zoom x,y,w,h --still`). `<SP>` is `/private/tmp/claude-501/-Users-milan-Documents-GitHub-portfolio/2b587cd1-2302-4abf-a86d-bbad1cd9f422/scratchpad`. Read every image you make. A coverage line reading `inconclusive` on a loaded machine is not a failure; the gate line is what counts.
- Done means: `--states --gate` passes wide and at `--width 390`, both posters read well, `npx tsc --noEmit` and `pnpm lint` are clean for your files, and `demos/<name>/REHEARSAL.md` exists (English, the template in `references/verify.md`) and lists everything invented.

---

### Task 1: FabStory AI (`demos/fabstory/`, class `fs`, export `FabStory`)

Her words: "FabStory AI does 3D face analysis for medtech. I led product for a team of seven, and we were regional finalists of TechCrunch Road to Battlefield, Central Eurasia."

- [ ] Story: an analysis screen. A face drawn only as a mesh of landmark points and thin lines (frontal, abstract, no photo, no likeness of a person) is scanned: the mesh draws in, a symmetry axis and two or three proportion lines appear, and a readout panel fills beside it.
- [ ] Allowed text: "Face analysis", "Landmarks", "Symmetry axis", "Proportions", "Scan complete". Figures are bars, except a landmark count that matches the dots you draw. No medical claims, no percentages of anything.
- [ ] The mesh must look precise and real: an even, symmetric arrangement of points with a believable facial topology, not a cartoon.

### Task 2: Buddy's Music Club (`demos/buddys/`, class `bd`, export `Buddys`)

Her words: "Buddy's Music Club runs weekly piano sessions for neurodivergent kids at four social centers, with 40+ volunteers."

- [ ] Story: the week's roster. Four sessions, one per center, sit on a week; volunteers (kit `Avatar`, `Facepile`) join a session that needs one more, and it turns from "Needs 1" to "Ready".
- [ ] Allowed real figures: four centers, weekly, 40+ volunteers. Center names are "Center 1" to "Center 4" (their real names are not known); volunteer names are invented first names and listed as invented.
- [ ] Closest golds: `calendar`, `presence`, `reorder`.

### Task 3: Osso Clothing (`demos/osso/`, class `os`, export `Osso`)

Her words: "Osso Clothing. Got bored of school at 15 and opened a wholesale clothing business."

- [ ] Story: a wholesale order sheet. A size run (S, M, L, XL quantities) is filled for one item and the order total rolls up; the order is marked "Packed".
- [ ] Everything here is an invented sample order (item names, quantities, prices in tenge): keep it small and list it as invented. No revenue or customer claims.
- [ ] Closest golds: `table-edit`, `stacked-cards`, `tilted-stack`.

### Task 4: Kazakh DSS (`demos/dss/`, class `ds`, export `Dss`)

Her words: "A Kazakh version of Developmental Sentence Scoring, a measure of children's grammar from language samples, with Brian MacWhinney at Carnegie Mellon. We start with verbs in the Balausa Kazakh corpus in CHILDES. I handle the Kazakh side and draft the rules."

- [ ] Story: a transcript in the CHILDES style. Two child lines appear; in each the verb is found and marked, its parts are glossed, and it gets the tag "Main verb". A small "Rule draft" card stays as bars.
- [ ] Use exactly these two sentences and glosses, with nothing added (they were checked):
  - `*CHI: мен үйге барамын .` gloss: `бар-а-мын` = go, non-past, 1st person singular. Meaning: "I am going home."
  - `*CHI: бала доп ойнап жатыр .` gloss: `ойна-п жатыр` = play, converb + progressive auxiliary, 3rd person. Meaning: "The child is playing ball."
- [ ] No DSS point values, no scores, no totals: the scoring rules are still being drafted, and an invented score would be wrong in front of the people who wrote the original. The payoff is both verbs found and tagged.
- [ ] Say in `REHEARSAL.md` that the two lines are constructed examples, not lines from the Balausa corpus.

### Task 5: Prosody (`demos/prosody/`, class `pr`, export `Prosody`)

Her words: "Prosody in autistic speech with Tamar Regev at MIT. The question is whether its time scale differs from typical speech. First step: replicate her ACL 2025 result on LibriTTS."

- [ ] Story: the method, not a finding. A pitch contour (one smooth line over a short stretch of speech, words as bars under it) is read through a window; the window widens from a few words to many, and a readout names the scale ("Window: 2 words", then 4, then 8).
- [ ] No result may appear: no comparison between groups, no difference, no score, no "autistic vs typical" curves. The work is at the replication step. Allowed labels: "Pitch", "Window", "LibriTTS sample", "Replication, step 1".
- [ ] Closest golds: `chart-scrub`, `choreography`.

### Task 6: Piano pilot (`demos/pilot/`, class `pl`, export `Pilot`)

Her words: "My color-coded piano method, tested in a pilot with five children and published in Curieux. I built it for autistic kids, but it worked best for kids with motor-coordination difficulties. It didn't carry over to other autistic kids with a similar profile."

- [ ] Story: the paper as an object. A journal page (title and text as bars, a small strip of the colored notes from `demos/neuharmony`) with a "Curieux" label, and a study card reading "Pilot" and "n = 5": five participant marks appear one by one.
- [ ] Nothing about any child's outcome, profile or score may be drawn: the marks are identical. The only real facts on screen are the journal name, "Pilot" and "n = 5".
- [ ] Reuse the note colors from `demos/neuharmony/index.tsx` (read them, copy the values, do not import across figures).
- [ ] Closest golds: `static-card`, `tilted-stack`, `corner-chip`.

### Task 7: NLP study (`demos/nlp/`, class `nl`, export `NlpStudy`)

Her words: "How eight techniques from Neuro-Linguistic Programming hold up against the research on language anxiety, with KIMEP University and Asfendiyarov Kazakh National Medical University."

- [ ] Story: a review sheet. Eight rows, "Technique 1" to "Technique 8" (their names are bars), are checked against the literature one after another; a count rolls to "8 of 8 reviewed".
- [ ] No verdicts: no "supported", "refuted", ratings or colors that suggest an outcome. Every row ends in the same neutral "Reviewed" mark.
- [ ] Closest golds: `loading`, `table-edit` (see how `demos/recount` did rows resolving).

### Task 8: The page (logos, icons, live details, extras)

**Files:** Modify `app/page.tsx`, `app/layout.tsx`, `app/globals.css`; create `app/extras/` (client components), `public/logos/` with `SOURCES.md`.

- [ ] Figures: import the seven new figures (stubs exist at `demos/<name>/index.tsx`) and place each under its own row, as the three existing ones are placed, each with an accurate `aria-label`.
- [ ] Logos: download SVG logos from Wikimedia Commons only (`commons.wikimedia.org`, through its API: search, then `prop=imageinfo&iiprop=url|size|extmetadata`). Wanted: Carnegie Mellon University, MIT, Stanford University, KIMEP University, Asfendiyarov Kazakh National Medical University. Take one only when it is the organization's real mark as an SVG under 100 KB; skip one you cannot find rather than use a look-alike. Record each file's page URL, author and license in `public/logos/SOURCES.md`. Show a logo small (16 to 18 px tall), in gray, beside the row that names the organization, never larger than the text line and never in color.
- [ ] Icons and live details, all quiet: Almaty's current time beside "Almaty, Kazakhstan" (ticks each minute), a small Hugeicons mark on each section label and on outgoing links, a copy-to-clipboard response on the email, and a gentle hover response on rows. Nothing moves unless the reader does something.
- [ ] Extra 1, the name: clicking "Kamilya Mukh" types out the rest of the surname ("ametkaliyeva") one letter at a time, and clicking again takes it back.
- [ ] Extra 2, the piano: keys A S D F G H J play C D E F G A B (Web Audio, a soft piano-like tone), and a small strip of seven keys in the NeuHarmony colors rises at the bottom of the window, lights the key played and leaves after four seconds of silence. It never responds while a modifier key is held.
- [ ] Extra 3, retro mode: the Konami code (up up down down left right left right B A) switches the page to the old site's look (black ground, the VT323 pixel font, amber accent) and back. Load VT323 with `next/font/google` as a variable used only in that mode. The figures keep their own look.
- [ ] `app/globals.css` has a development quirk: after you edit it, run `printf '\n' >> app/globals.css` once, or the dev server keeps serving the previous compile.
- [ ] The page stays minimal: no new sections, no color outside the figures and retro mode, 15 px text, the same column. Reduced motion turns the extras' animation off but keeps them working.
- [ ] Verify: screenshots at 1280 and 390 wide (`node <SP>/stageshow/shot.mjs http://localhost:3000/ <out.png> <width> 900`), read them; press the keys in a headless browser and confirm the piano strip appears, the name types, and the Konami code switches the look; `npx tsc --noEmit`, `pnpm lint` and `pnpm build` clean.

### Integration (lead)

- [ ] Review each figure's stills and gate lines, fix what the frames show, run the build, and confirm the page at both widths.
