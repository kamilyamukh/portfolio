import type { Block, Lang } from './contracts'

// The briefing's data, gathered by the server in ONE read-only SQL query.
// Why: ra-outreach holds a lot (on 2026-11-11: 1,024 drafts in 1.9 MB, 766
// tasks, 656 threads). When the model fetched it through its own tool calls
// the answer outgrew its context and ended in silence. A fixed digest is
// small, takes about a second, and leaves the model nothing to do but talk.
// Pure: the fetch itself is in brief-fetch.ts. The SQL was checked against
// the live database's schema.

/** `since` as the database writes times: naive UTC, "YYYY-MM-DD HH:MM:SS". */
export function sinceUtc(lastBriefAt: string | undefined, now: Date = new Date()): string {
  const day = 24 * 60 * 60 * 1000
  const last = lastBriefAt ? Date.parse(lastBriefAt) : NaN
  // No earlier briefing: the last 24 hours. Never further back than a week.
  const from = Number.isFinite(last) ? Math.max(last, now.getTime() - 7 * day) : now.getTime() - day
  return new Date(Math.min(from, now.getTime())).toISOString().slice(0, 19).replace('T', ' ')
}

const NOT_REPLY = `(kind IS NULL OR kind != 'reply')`

/** One SELECT that returns (k, v) rows; every v is JSON. `since` must come from sinceUtc(). */
export function briefSql(since: string): string {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(since)) throw new Error('bad since')
  return `
SELECT 'new_replies' AS k, json_object('count', (SELECT count(*) FROM rows WHERE replied_at > '${since}' AND ${NOT_REPLY}), 'latest', (SELECT json_group_array(json_object('name', name, 'email', email, 'replied_at_utc', replied_at, 'stage', stage, 'next_step', next_step)) FROM (SELECT r.name, r.email, r.replied_at, o.stage, substr(o.next_step, 1, 90) AS next_step FROM rows r LEFT JOIN outcomes o ON o.row_id = r.id WHERE r.replied_at > '${since}' AND (r.kind IS NULL OR r.kind != 'reply') ORDER BY r.replied_at DESC LIMIT 6))) AS v
UNION ALL SELECT 'calls_next_48h', json_group_array(json_object('title', substr(title, 1, 90), 'with', person, 'starts_at_utc', starts_at, 'kind', kind, 'platform', platform)) FROM (SELECT title, person, starts_at, kind, platform FROM tasks WHERE kind IN ('call', 'hold') AND status = 'open' AND starts_at >= datetime('now', '-1 hour') AND starts_at <= datetime('now', '+2 day') ORDER BY starts_at LIMIT 6)
UNION ALL SELECT 'tasks', json_object('open', (SELECT count(*) FROM tasks WHERE status = 'open'), 'overdue', (SELECT count(*) FROM tasks WHERE status = 'open' AND due_on < date('now')), 'due_within_3_days', (SELECT count(*) FROM tasks WHERE status = 'open' AND due_on BETWEEN date('now') AND date('now', '+3 day')), 'soonest', (SELECT json_group_array(json_object('title', substr(title, 1, 90), 'owner', owner, 'kind', kind, 'due_on', due_on)) FROM (SELECT title, owner, kind, due_on FROM tasks WHERE status = 'open' AND kind NOT IN ('call', 'hold') AND due_on IS NOT NULL AND due_on <= date('now', '+3 day') ORDER BY due_on LIMIT 6)))
UNION ALL SELECT 'application_deadlines_3_weeks', json_group_array(json_object('college', name, 'round', round, 'deadline', deadline, 'status', status, 'owner', owner)) FROM (SELECT c.name, a.round, a.deadline, a.status, a.owner FROM applications a JOIN colleges c ON c.id = a.college_id WHERE a.deadline >= date('now') AND a.deadline <= date('now', '+21 day') AND a.status NOT IN ('submitted') ORDER BY a.deadline LIMIT 6)
UNION ALL SELECT 'drafts_waiting', json_object('count', (SELECT count(*) FROM agent_drafts WHERE status = 'pending'), 'newest', (SELECT json_group_array(json_object('to', to_email, 'subject', substr(subject, 1, 70))) FROM (SELECT to_email, subject FROM agent_drafts WHERE status = 'pending' ORDER BY created_at DESC LIMIT 4)))
UNION ALL SELECT 'outreach_numbers', json_object('sent_total', (SELECT count(*) FROM rows WHERE sent_at IS NOT NULL AND ${NOT_REPLY}), 'replied_total', (SELECT count(*) FROM rows WHERE replied_at IS NOT NULL AND ${NOT_REPLY}), 'bounced_total', (SELECT count(*) FROM rows WHERE bounced_at IS NOT NULL), 'sent_last_7_days', (SELECT count(*) FROM rows WHERE sent_at > datetime('now', '-7 day') AND ${NOT_REPLY}), 'replied_last_7_days', (SELECT count(*) FROM rows WHERE replied_at > datetime('now', '-7 day') AND ${NOT_REPLY}))`.trim()
}

/** The query tool's `{ columns, rows: [[k, v], …] }` as one object, or null when it is not that shape. */
export function digestOf(result: unknown): Record<string, unknown> | null {
  const rows = (result as { rows?: unknown } | null)?.rows
  if (!Array.isArray(rows) || rows.length === 0) return null
  const out: Record<string, unknown> = {}
  for (const r of rows) {
    if (!Array.isArray(r) || typeof r[0] !== 'string') return null
    try {
      out[r[0]] = typeof r[1] === 'string' ? JSON.parse(r[1]) : r[1]
    } catch {
      return null
    }
  }
  return out
}

/* ---- The opening: one sentence and two panels built straight from the digest,
   so the first word does not wait for the model (about 5 s to its first token). */

type Call = { title?: string; kind?: string; starts_at_utc?: string }
type Reply = { name?: string; stage?: string }

/** A naive UTC time from the database as wall-clock time in `tz`: "YYYY-MM-DDTHH:MM". */
export function toZone(utcNaive: string, tz: string): string | null {
  const t = Date.parse(utcNaive.slice(0, 19).replace(' ', 'T') + 'Z')
  if (Number.isNaN(t)) return null
  try {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date(t))
        .map((x) => [x.type, x.value]),
    )
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
  } catch {
    return null
  }
}

/** Russian plural: plural(3, 'звонок', 'звонка', 'звонков'). */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b === 1) return one
  if (b >= 2 && b <= 4) return few
  return many
}

const unconfirmed = (c: Call) => c.kind === 'hold' || /not confirmed|offered/i.test(c.title ?? '')
const who = (c: Call) => (c.title ?? '').replace(/^call with /i, '').split(/[,(:;=]/)[0].trim().slice(0, 60) || 'Call'

export function briefOpening(digest: Record<string, unknown>, lang: Lang, tz: string): { text: string; blocks: Block[] } {
  const nr = (digest.new_replies ?? {}) as { count?: number; latest?: Reply[] }
  const n = typeof nr.count === 'number' ? nr.count : 0
  const calls = (Array.isArray(digest.calls_next_48h) ? digest.calls_next_48h : []) as Call[]
  const c = calls.length
  const ru = lang === 'ru'

  const replies = ru
    ? n === 0 ? 'Новых ответов нет, сэр' : n === 1 ? 'Один новый ответ, сэр' : `${n} ${plural(n, 'новый ответ', 'новых ответа', 'новых ответов')}, сэр`
    : n === 0 ? 'No new replies, sir' : n === 1 ? 'One new reply, sir' : `${n} new replies, sir`
  const ahead = ru
    ? c === 0 ? 'и ни одного звонка в ближайшие два дня.' : c === 1 ? 'и один звонок в ближайшие два дня.' : `и ${c} ${plural(c, 'звонок', 'звонка', 'звонков')} в ближайшие два дня.`
    : c === 0 ? 'and no calls in the next two days.' : c === 1 ? 'and one call in the next two days.' : `and ${c} calls in the next two days.`

  const first = nr.latest?.[0]
  const blocks: Block[] = [
    {
      type: 'stat',
      label: ru ? 'Новые ответы' : 'New replies',
      value: String(n),
      ...(first?.name ? { delta: [first.name, first.stage].filter(Boolean).join(' · ').slice(0, 140) } : {}),
      tone: n > 0 ? 'ok' : 'muted',
    },
  ]
  const items = calls
    .slice(0, 6)
    .map((x) => ({ when: toZone(x.starts_at_utc ?? '', tz), label: who(x) + (unconfirmed(x) ? (ru ? ' (не подтверждён)' : ' (unconfirmed)') : ''), tone: unconfirmed(x) ? ('warn' as const) : ('ok' as const) }))
    .filter((x): x is { when: string; label: string; tone: 'warn' | 'ok' } => x.when !== null)
  if (items.length) blocks.push({ type: 'timeline', title: ru ? 'Звонки, 48 часов' : 'Calls, next 48 hours', items })
  return { text: `${replies}, ${ahead}`, blocks }
}
