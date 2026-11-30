# Jarvis page: design

Next action for the owner: read "Calls I made" near the end (2 minutes) and say if one is wrong.

Date: 2026-11-11. Status: approved by the owner on 2026-11-11; being built from `docs/superpowers/plans/2026-11-11-jarvis.md`. Secrets are not in this file; they are named by environment variable.

## 1. What it is

A private page at `/jarvis` on the portfolio site. The owner holds a key, asks a question out loud, and a film-style assistant answers in a cloned voice while the screen draws the answer around a glowing core. It reads the owner's research-outreach system (ra-outreach) and the web. It is an experiment, and the look matters as much as the answers.

## 2. What the owner decided

These are his answers, not mine.

1. Access to ra-outreach is read only in this version.
2. Jarvis answers in the language the question was asked in (Russian or English).
3. Voice input is hold-to-talk.
4. While answering, the screen shows a live core, data cards, charts and numbers, and word-by-word captions.
5. Jarvis signs in to ra-outreach once through a Connect button on the page.

More of his answers:

1. Besides ra-outreach: web search, memory between sessions, and a briefing on the phrase "че там, Джарвис".
2. The briefing covers new replies, calls, tasks and deadlines, drafts and campaign numbers. All of it, briefly.
3. Laptop only (desktop Chrome).
4. Look: a holographic HUD, as close to the film as an original design can be.
5. Jarvis calls him "sir" ("сэр" in Russian). At rest the screen shows only the core and a clock.

Given by the owner: the page password, a Fish Audio key and voice model, a Perplexity key, and the model (Claude Sonnet 5.5 through Perplexity).

## 3. Goals, non-goals, anti-goals

Goals:

1. A spoken question gets a spoken answer with visuals that appear at the moment they are mentioned.
2. Every number, name and date on screen comes from a tool result.
3. The page and its API routes are closed without the password.

Non-goals for this version: changing anything in ra-outreach, a phone layout, a wake word, accounts for other people, sound effects, other data sources.

Anti-goals, in the owner's order. Any one of these makes it a failure even if it works:

1. A long silence between the question and the first word.
2. Long speech. Lists are shown, never read aloud.
3. A screen that looks like a chat app or a stock sci-fi template.

## 4. One turn, step by step

1. The owner holds Space (or the on-screen key). The core switches to listening and reacts to his voice.
2. On release the recording goes to the server, which sends it to Fish Audio speech-to-text. The reply carries the text and the language.
3. The question appears on screen. If the model's first sentence is not ready about 0.8 s later, a short cached acknowledgement plays ("Right away, sir.").
4. The server sends the question to the Perplexity Agent API with streaming on. Tool activity ("Reading 12 threads") shows under the core as it happens.
5. Each finished sentence goes to Fish Audio text-to-speech at once and is played in order. Captions light up word by word from the returned timestamps. Each visual block appears when the sentence before it starts playing.

Pressing Space while Jarvis speaks cuts him off and starts a new question. Esc stops speech. A small text field (opened with `/`) sends a typed question through the same path.

Latency targets, to be measured, not promised: text on screen within 1.5 s of release, a first audible word within 2 s, the first real sentence within 3 s without tools and 5 s with them.

## 5. The screen

Dark field, cyan as the main light, amber for anything that needs attention. Original shapes; no film artwork, logos or quoted lines.

States of the core: idle (slow breathing), listening (follows the microphone level), thinking (rings spin up, tool lines tick by), speaking (follows the output level), error (amber, with one plain sentence).

Layout on a laptop screen:

1. Core in the center, a clock in a corner. Nothing else at rest.
2. The recognized question above the core, small.
3. Panels dock left and right of the core, up to three a side, each tied to the core by a thin leader line.
4. Captions at the bottom center.
5. A Connect panel when ra-outreach is not linked.

Panels draw in (outline first, then content) and stay for the whole answer. They recede when the next question starts.

Six block types, all the model may ask for:

| Type | Shows |
|---|---|
| `stat` | one big number, a label, an optional change |
| `list` | rows with a title, a meta line and a status chip (threads, tasks, calls, drafts) |
| `chart` | bars or a line from a short series (a campaign funnel, replies per day) |
| `timeline` | dated items on an axis (calls, deadlines) |
| `profile` | one person or college: name, role, a few facts |
| `sources` | web links used in the answer |

Icons come from Hugeicons through Iconify, as elsewhere in the repo.

## 6. The brain

Perplexity Agent API (`POST /v1/agent`, streaming), model `anthropic/claude-sonnet-5-5`. Checked on 2026-11-11: the owner's key lists that model.

Tools in every request:

1. `mcp`: the ra-outreach server at `https://ra.kamilya.love/mcp`, with the owner's access token and an `allowed_tools` list that names only reading tools (the `list_*`, `get_*`, `kb_list`, `kb_get`, `kb_history`, `whoami` and `query` tools). `require_approval` is `never`, because nothing on the list can change data.
2. `web_search`: Perplexity's own.

The model answers in plain text with two inline tags, so no extra round trip is needed for visuals:

- `<show>{...}</show>` holds one block as JSON. It is displayed from that point of the speech on.
- `<remember>...</remember>` holds one fact worth keeping.

The server parses the stream into events for the page: `speech`, `show`, `remember`, `tool`, `done`, `error`. A block that fails validation is dropped, never guessed.

The instructions tell Jarvis to speak one to three short sentences, put everything countable into blocks, state nothing that a tool did not return, say plainly when he does not know, and keep a polite, dry, brief manner with "sir".

## 7. Voice

In: the browser records while the key is held and posts the audio to the server, which calls Fish Audio `POST /v1/asr`. It returns text and a language code.

Out: Fish Audio `POST /v1/tts/stream-with-timestamps` with the owner's voice model as `reference_id`. It streams audio with word timing, which drives the captions and the timing of the panels.

The voice model is public, is titled "Jarvis" and lists English only. A Russian test sentence was synthesized with it on 2026-11-11, and the owner listened and accepted it.

## 8. Access

Password: checked on the server against `JARVIS_PASSWORD` in constant time. Success sets a signed, httpOnly session cookie for 30 days. Every Jarvis API route checks it. Wrong attempts are slowed and limited per address. The page is marked noindex.

ra-outreach: standard OAuth with PKCE and dynamic client registration (issuer `https://ra.kamilya.love`, scope `ra`, refresh tokens supported; checked 2026-11-11). The client id, access token and refresh token live in an encrypted httpOnly cookie, so there is no database. The server refreshes the access token when it expires.

Environment variables: `PERPLEXITY_API_KEY`, `FISH_API_KEY`, `FISH_VOICE_ID`, `JARVIS_PASSWORD`, `JARVIS_SECRET`. They go in `.env.local` (already ignored by git) and in the host's settings. No key reaches the browser.

## 9. Memory and the briefing

Memory: the last turns and the remembered facts are kept in the browser's local storage and sent with each question. A "forget" command and a clear control wipe them.

Briefing: "че там, Джарвис", "what's up, Jarvis" or "brief me" runs one prepared request. It asks for new replies since the last briefing, calls today and tomorrow in the owner's time zone, overdue and upcoming tasks and application deadlines, and drafts waiting for approval with campaign numbers. Jarvis speaks at most four sentences. The rest is panels.

## 10. Calls I made

None of these were agreed. Each is my default; say so if one is wrong.

1. Perplexity's servers call ra-outreach directly through the `mcp` tool, so they hold the access token for the length of a request. It is the fastest path. The slower alternative keeps the token on our server.
2. Memory lives in this one browser. Clearing site data erases it. A server store can replace it later.
3. Visuals come from inline tags in the answer, not from a separate tool call, to save a second or two per answer.
4. A cached acknowledgement line covers the wait when the model is slow.
5. The six-digit password is weak against guessing. Attempts are limited, and a guesser still cannot read ra-outreach, because that token sits only in the owner's browser. They could spend API credit.

Added after the builder's check (2026-11-11):

1. Goal 2 is enforced by Jarvis's instructions. The server checks the shape of a block, not whether its figures are true, because the tool results stay on Perplexity's side.
2. The page is built to run on localhost and on the live domain alike: the sign-in redirect follows the address of the request. Publishing the v2 site is the owner's step and is outside this build.
3. Wrong-password limiting is best effort (memory of one server instance). A firewall rate rule on the host is the upgrade if it matters.

Changed during the build (2026-11-11), each for a reason found by testing:

1. Speech to text runs in the browser (Chrome's own dictation), not through Fish Audio. Fish took 1.3 to 2.8 s per question and read "Че там, Джарвис?" as Polish. The browser needs the language before the first word, so the owner's choice "answer in the language I speak" became a switch: Tab flips between RU and EN, the choice is remembered, and Jarvis answers in it. The Fish route stays as the fallback for browsers without dictation. Typed questions still pick the language by their letters.
2. The words appear on screen while the key is held.
3. The server speaks at most four sentences per answer (six for a briefing), whatever the model writes.
4. The Fish endpoint for speech with word timing is `/v1/tts/stream/with-timestamp`.

Changed after the owner's first real test (2026-11-11). With outreach linked, "What's up Jarvis" spoke one line and went silent:

1. Cause: the data is large (1,024 drafts in 1.9 MB, 766 tasks, 656 threads). The model pulled it through its own tool calls and the answer outgrew its context.
2. A briefing no longer lets the model fetch anything. The server reads a fixed digest with one read-only SQL query through its own small MCP client (`lib/mcp.ts`, `lib/brief.ts`), says the first sentence and shows the first two panels straight from it, and the model continues from the second sentence with no tools.
3. For other outreach questions the model keeps the tools, with 18 instead of 34 and with rules that keep every call small (`query` with a LIMIT, compact lists).
4. An answer never ends in silence: if it is cut short, or tools ran and nothing followed, Jarvis says so in one line.
5. Speed: web search runs on Perplexity's fast path and the model runs at low reasoning effort. Measured on the same questions: a web answer came at 5.7 s instead of 10.1 s, a plain answer at 1.5 to 1.9 s instead of 2.0 to 2.4 s, and a briefing's first sentence leaves the server 0.4 s after the request.
6. Not yet run against the real service with the owner's token: the server's own MCP call (tested against a stand-in server that speaks the same protocol, with SQL checked on the live database), and outreach questions outside the briefing.

Smaller ones: a typed-question field, Space to interrupt, a 30-day session, hosting on Vercel as the repo suggests, everything under `app/jarvis/`.

## 11. Left to the builder

The exact HUD art (shapes, type, motion curves) inside section 5, file layout, prompt wording, the acknowledgement lines, the Fish TTS model header, panel layout rules, and the checks: one runnable test each for the stream parser, the cookie crypto and the tool allowlist, plus a filmed run of a real question.

## 12. Size

A project with a written plan. About 5 hours of build time in six blocks: access and OAuth (40 min), voice in and out (40 min), the brain and stream parser (60 min), the HUD (90 min), memory and briefing (30 min), verification (40 min).

Next step after approval: the implementation plan.
