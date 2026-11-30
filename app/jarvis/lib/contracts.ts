import type React from 'react'

// Shared contracts for the Jarvis page: types and constants only. Every
// module on both sides of the wire imports from here, so parallel work meets
// at these names. Change a shape here first, then its users.

export type Lang = 'en' | 'ru'

/* ---- Visual blocks: the only things the model may ask the screen to draw ---- */

export type Tone = 'ok' | 'warn' | 'muted'
export type StatBlock = { type: 'stat'; label: string; value: string; delta?: string; tone?: Tone }
export type ListRow = { title: string; meta?: string; status?: string; tone?: Tone }
/** Up to 6 rows. */
export type ListBlock = { type: 'list'; title: string; rows: ListRow[] }
export type ChartKind = 'bar' | 'line' | 'area' | 'donut' | 'radar' | 'gauge' | 'funnel' | 'heat'
/** 2 to 12 points (1 for a gauge; up to 182 for heat, whose labels are ISO dates). `series2` is a second
    series aligned with `points`, named by `legend`. `max` is the top of a gauge or radar scale. */
export type ChartBlock = {
  type: 'chart'
  title: string
  kind: ChartKind
  points: { label: string; value: number }[]
  unit?: string
  series2?: number[]
  legend?: [string, string]
  max?: number
}
/** 2 to 4 columns, up to 6 rows of cells. */
export type TableBlock = { type: 'table'; title: string; columns: string[]; rows: string[][] }
/** Up to 6 items; `when` is an ISO date or date-time. */
export type TimelineBlock = { type: 'timeline'; title: string; items: { when: string; label: string; tone?: Tone }[] }
/** Up to 5 facts. */
export type ProfileBlock = { type: 'profile'; name: string; role?: string; facts: { label: string; value: string }[] }
/** Up to 5 links, https only. */
export type SourcesBlock = { type: 'sources'; items: { title: string; url: string }[] }
export type Block = StatBlock | ListBlock | ChartBlock | TimelineBlock | ProfileBlock | SourcesBlock | TableBlock
export const BLOCK_TYPES = ['stat', 'list', 'chart', 'timeline', 'profile', 'sources', 'table'] as const

/* ---- POST /jarvis/api/ask: JSON in, Server-Sent Events out ---- */

export type Turn = { role: 'user' | 'assistant'; text: string }
export type AskRequest = {
  text: string
  lang: Lang
  /** The last turns, oldest first (the page sends at most 8). */
  history: Turn[]
  /** Facts remembered from earlier sessions. */
  memory: string[]
  /** IANA time zone of the browser, e.g. "Asia/Almaty". */
  tz: string
  /** ISO time in the browser when the question was asked. */
  now: string
  /** ISO time of the previous briefing, when there was one. */
  lastBriefAt?: string
}
/** Each event travels as one SSE message: `data: <json>\n\n`. */
export type AskEvent =
  /** One sentence to speak. Ids count up from 0 in speaking order. */
  | { type: 'speech'; id: number; text: string }
  /** A block to display when speech `after` becomes audible (-1: at once). */
  | { type: 'show'; after: number; block: Block }
  | { type: 'remember'; text: string }
  /** A full-screen scene to open when speech `after` becomes audible (-1: at once). */
  | { type: 'scene'; after: number; scene: SceneSpec }
  /** A short activity line for under the core, e.g. "Reading outreach". */
  | { type: 'tool'; label: string }
  | { type: 'done' }
  | { type: 'error'; message: string }

/* ---- POST /jarvis/api/listen: raw audio body in, JSON out ---- */

export type ListenResponse = { text: string; lang: Lang }

/* ---- POST /jarvis/api/speak: JSON in, Server-Sent Events out ---- */

export type SpeakRequest = { text: string; lang: Lang }
/** Seconds from the start of this utterance's audio. */
export type Word = { text: string; start: number; end: number }
/** `audio` chunks are base64 MP3; joined in arrival order they are one MP3 stream. */
export type SpeakEvent =
  | { type: 'audio'; b64: string }
  /** The full word list so far; each message replaces the previous one. */
  | { type: 'words'; words: Word[] }
  | { type: 'end' }
  | { type: 'error'; message: string }

/* ---- Other routes ----
   POST /jarvis/api/login            { password } -> 200 { ok: true } + cookie | 401 | 429
   GET  /jarvis/api/oauth/start      -> 302 to ra-outreach
   GET  /jarvis/api/oauth/callback   -> 302 to /jarvis
   GET  /jarvis/api/oauth/status     -> { connected: boolean }
   GET  /jarvis/api/ack?lang=en&i=0  -> audio/mpeg, cacheable
   Every route except login answers 401 without a valid session cookie. */

export const COOKIE_SESSION = 'jv_session'
export const COOKIE_RA = 'jv_ra'
export const COOKIE_RA_PENDING = 'jv_ra_pending'

/** Short lines played while the model is still working. */
export const ACK_LINES: Record<Lang, string[]> = {
  en: ['Right away, sir.', 'One moment, sir.', 'Looking into it, sir.'],
  ru: ['Сию минуту, сэр.', 'Один момент, сэр.', 'Уже смотрю, сэр.'],
}

/* ---- Browser modules ---- */

export type CoreState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error'

/** Hold-to-talk microphone capture. */
export interface Recorder {
  /** Asks for the microphone on first use, then records. */
  start(): Promise<void>
  /** Ends the recording and returns it (audio/webm). */
  stop(): Promise<Blob>
  /** Input level right now, 0 to 1. */
  level(): number
  dispose(): void
}

/** Speech output: a queue of utterances played in the order they were queued. */
export interface Voice {
  say(id: number, text: string, lang: Lang): void
  /** Plays one cached acknowledgement at once. */
  ack(lang: Lang): void
  /** Cuts playback and clears the queue. */
  stop(): void
  /** Output level right now, 0 to 1. */
  level(): number
  /** Utterance `id` became audible. */
  onStart(cb: (id: number) => void): void
  /** The spoken word changed: the utterance's words so far and the active index. */
  onWords(cb: (id: number, words: Word[], index: number) => void): void
  /** The queue drained. */
  onIdle(cb: () => void): void
}

/** `docked`: drawn small in a corner while a scene holds the center. */
export type CoreProps = { state: CoreState; level: () => number; size?: number; docked?: boolean }
export type PanelsProps = { blocks: { key: string; block: Block }[]; receding?: boolean }
export type CaptionsProps = { words: Word[]; index: number }

/* ================= v2: scenes, datasets, ambient, sound ================= */

/** Scenes the model may open: `<scene>{"name":"globe"}</scene>`. */
export type SceneName = 'globe' | 'command' | 'network' | 'day' | 'admissions'
export const SCENE_NAMES = ['globe', 'command', 'network', 'day', 'admissions'] as const
export type SceneSpec = {
  name: SceneName
  /** globe: turn to this place and mark it (works without outreach data). */
  focus?: { lat: number; lon: number; label: string }
  /** network: light up the node whose label contains this text. */
  highlight?: string
}

/** Outreach data for scenes and the ambient layer. GET /jarvis/api/data -> { connected, data }. */
export type GeoPoint = { tz: string; label: string; lat: number; lon: number; sent: number; replied: number }
export type DayCount = { date: string; sent: number; replied: number }
export type CampaignStat = { name: string; sent: number; replied: number }
export type StageCount = { stage: string; count: number }
export type NetNode = { id: string; label: string; kind: 'person' | 'place'; weight: number }
export type NetEdge = { from: string; to: string }
export type AppRow = { college: string; owner: string; round: string; status: string; deadline: string | null }
export type CallItem = { label: string; startsAtUtc: string; confirmed: boolean; platform: string | null }
export type DeadlineItem = { label: string; date: string; kind: 'task' | 'application' }
export type Datasets = {
  fetchedAt: string
  totals: { sent: number; replied: number; bounced: number; draftsWaiting: number; tasksOpen: number; newReplies24h: number }
  /** The last 30 days, oldest first. */
  activity: DayCount[]
  /** The last 182 days, oldest first: emails sent plus replies received per day. */
  heat: { date: string; count: number }[]
  stages: StageCount[]
  /** Up to 10, largest first. */
  campaigns: CampaignStat[]
  /** Up to 80 time zones, largest first. */
  geo: GeoPoint[]
  /** Who referred whom, and which university each person is at. */
  network: { nodes: NetNode[]; edges: NetEdge[] }
  applications: AppRow[]
  /** The next 48 hours. */
  calls: CallItem[]
  deadlines: DeadlineItem[]
}
export type DataResponse = { connected: boolean; data: Datasets | null }

/** Every scene is a default-exported component with these props. `data` is null when outreach is not linked. */
export type SceneProps = { data: Datasets | null; spec: SceneSpec; state: CoreState; level: () => number }

/** hud/ambient.tsx: quiet telemetry at the edges while Jarvis is idle. */
export type AmbientProps = { data: Datasets | null; visible: boolean }
/** hud/boot.tsx: the start-up sequence; calls onDone when it ends or a key is pressed. */
export type BootProps = { onDone: () => void }

export type SfxName = 'boot' | 'listen' | 'heard' | 'think' | 'panel' | 'scene' | 'done' | 'error'
/** client/sfx.ts: short synthesized interface sounds (Web Audio, no files). */
export interface Sfx {
  play(name: SfxName): void
  setMuted(muted: boolean): void
  muted(): boolean
}

/** hud/chart.tsx: `HudChart` draws an ECharts option in the HUD theme; `chartOption` maps a block to one. */
export type HudChartProps = { option: Record<string, unknown>; className?: string; style?: React.CSSProperties; ariaLabel?: string }
