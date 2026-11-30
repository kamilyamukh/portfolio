import type { AppRow, CallItem, CampaignStat, DayCount, Datasets, DeadlineItem, GeoPoint, NetEdge, NetNode, StageCount } from './contracts'

// The outreach Datasets for the scenes: ONE read-only SELECT that returns
// (k, v) rows of raw JSON, shaped here. Pure (coordinates come in as an
// argument) so it loads under plain Node for its tests. The fetch is in
// datasets-fetch.ts. The SQL was run against the live database.

const NOT_REPLY = `(kind IS NULL OR kind != 'reply')`
const ZONE = `coalesce(json_extract(extra, '$.real_timezone'), tz)`

export function datasetsSql(): string {
  return `
SELECT 'totals' AS k, json_object('sent', (SELECT count(*) FROM rows WHERE sent_at IS NOT NULL AND ${NOT_REPLY}), 'replied', (SELECT count(*) FROM rows WHERE replied_at IS NOT NULL AND ${NOT_REPLY}), 'bounced', (SELECT count(*) FROM rows WHERE bounced_at IS NOT NULL), 'drafts', (SELECT count(*) FROM agent_drafts WHERE status = 'pending'), 'tasks', (SELECT count(*) FROM tasks WHERE status = 'open'), 'new24', (SELECT count(*) FROM rows WHERE replied_at > datetime('now', '-1 day') AND ${NOT_REPLY})) AS v
UNION ALL SELECT 'daily', json_group_array(json_array(d, s, r)) FROM (SELECT d, sum(s) s, sum(r) r FROM (SELECT date(sent_at) d, 1 s, 0 r FROM rows WHERE sent_at >= date('now', '-181 day') AND ${NOT_REPLY} UNION ALL SELECT date(replied_at), 0, 1 FROM rows WHERE replied_at >= date('now', '-181 day') AND ${NOT_REPLY}) GROUP BY d)
UNION ALL SELECT 'stages', json_group_array(json_array(stage, n)) FROM (SELECT stage, count(*) n FROM outcomes GROUP BY stage ORDER BY n DESC)
UNION ALL SELECT 'campaigns', json_group_array(json_array(name, s, r)) FROM (SELECT c.name, count(x.sent_at) s, count(x.replied_at) r FROM campaigns c JOIN rows x ON x.campaign_id = c.id AND (x.kind IS NULL OR x.kind != 'reply') WHERE c.deleted_at IS NULL GROUP BY c.id ORDER BY s DESC LIMIT 10)
UNION ALL SELECT 'geo', json_group_array(json_array(z, s, r)) FROM (SELECT ${ZONE} z, count(sent_at) s, count(replied_at) r FROM rows WHERE ${NOT_REPLY} AND ${ZONE} IS NOT NULL GROUP BY z ORDER BY s DESC LIMIT 100)
UNION ALL SELECT 'refs', json_group_array(json_array(a, an, ae, b, bn, be)) FROM (SELECT r.id a, r.name an, r.email ae, p.id b, p.name bn, p.email be FROM rows r JOIN rows p ON p.id = CAST(json_extract(r.extra, '$.referral_of') AS INTEGER) WHERE json_extract(r.extra, '$.referral_of') IS NOT NULL ORDER BY r.id DESC LIMIT 60)
UNION ALL SELECT 'apps', json_group_array(json_array(name, owner, round, status, deadline)) FROM (SELECT c.name, a.owner, a.round, a.status, a.deadline FROM applications a JOIN colleges c ON c.id = a.college_id ORDER BY a.deadline IS NULL, a.deadline)
UNION ALL SELECT 'calls', json_group_array(json_array(title, starts_at, kind, platform)) FROM (SELECT substr(title, 1, 90) title, starts_at, kind, platform FROM tasks WHERE kind IN ('call', 'hold') AND status = 'open' AND starts_at >= datetime('now', '-1 hour') AND starts_at <= datetime('now', '+2 day') ORDER BY starts_at LIMIT 12)
UNION ALL SELECT 'due_tasks', json_group_array(json_array(title, due_on)) FROM (SELECT substr(title, 1, 70) title, due_on FROM tasks WHERE status = 'open' AND kind NOT IN ('call', 'hold') AND due_on BETWEEN date('now') AND date('now', '+21 day') ORDER BY due_on LIMIT 15)
UNION ALL SELECT 'due_apps', json_group_array(json_array(name, deadline)) FROM (SELECT DISTINCT c.name, a.deadline FROM applications a JOIN colleges c ON c.id = a.college_id WHERE a.deadline BETWEEN date('now') AND date('now', '+21 day') AND a.status NOT IN ('submitted', 'withdrawn') ORDER BY a.deadline LIMIT 15)`.trim()
}

type Coords = Record<string, number[]>

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const text = (v: unknown, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const utcIso = (naive: string) => naive.slice(0, 19).replace(' ', 'T') + 'Z'

const GENERIC = /^(gmail|googlemail|outlook|hotmail|yahoo|icloud|me|live|msn|proton|protonmail|qq|163|126|aol)\./
/** The institution part of an address: "cs.rwth-aachen.de" -> "rwth-aachen.de", "x.cam.ac.uk" -> "cam.ac.uk". Null for webmail. */
export function domainOf(email: string): string | null {
  const host = email.split('@')[1]?.toLowerCase().trim()
  if (!host || !host.includes('.') || GENERIC.test(host)) return null
  const p = host.split('.')
  const second = p[p.length - 2]
  const keep = p[p.length - 1].length === 2 && ['ac', 'edu', 'co', 'com', 'gov', 'org'].includes(second) ? 3 : 2
  return p.slice(-keep).join('.')
}

function dayRange(now: Date, days: number): string[] {
  const t0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Array.from({ length: days }, (_, k) => new Date(t0 - (days - 1 - k) * 86400000).toISOString().slice(0, 10))
}

function shapeGeo(rows: unknown[][], coords: Coords): GeoPoint[] {
  const lower = new Map(Object.keys(coords).map((z) => [z.toLowerCase(), z]))
  const by = new Map<string, GeoPoint>()
  for (const r of rows) {
    const zone = lower.get(text(r[0], 64).toLowerCase())
    if (!zone) continue // "UTC", a made-up zone or an empty one: nowhere to draw
    const at = by.get(zone)
    if (at) {
      at.sent += num(r[1])
      at.replied += num(r[2])
    } else {
      const [lat, lon] = coords[zone]
      by.set(zone, { tz: zone, label: zone.split('/').pop()!.replace(/_/g, ' '), lat, lon, sent: num(r[1]), replied: num(r[2]) })
    }
  }
  return [...by.values()].filter((g) => g.sent + g.replied > 0).sort((a, b) => b.sent - a.sent).slice(0, 80)
}

/** Referral edges between people, plus one place per institution; whole edges only, so at most `max` nodes. */
export function shapeNetwork(refs: unknown[][], max = 60): { nodes: NetNode[]; edges: NetEdge[] } {
  const nodes = new Map<string, NetNode>()
  const edges: NetEdge[] = []
  const person = (id: unknown, name: unknown, email: unknown) => ({
    id: `p${num(id)}`,
    label: text(name, 40) || text(email, 40).split('@')[0] || 'Unknown',
    domain: domainOf(text(email, 120)),
  })
  for (const r of refs) {
    const from = person(r[3], r[4], r[5]) // who named
    const to = person(r[0], r[1], r[2]) // who was named
    const ps = [from, to].filter((p, i, a) => a.findIndex((q) => q.id === p.id) === i)
    const fresh = ps.filter((p) => !nodes.has(p.id)).length + new Set(ps.map((p) => p.domain).filter((d): d is string => !!d && !nodes.has(`d:${d}`))).size
    if (nodes.size + fresh > max) continue
    for (const p of ps) {
      if (!nodes.has(p.id)) nodes.set(p.id, { id: p.id, label: p.label, kind: 'person', weight: 1 })
      if (!p.domain) continue
      const pid = `d:${p.domain}`
      if (!nodes.has(pid)) nodes.set(pid, { id: pid, label: p.domain, kind: 'place', weight: 0 })
      if (!edges.some((e) => e.from === p.id && e.to === pid)) {
        edges.push({ from: p.id, to: pid })
        nodes.get(pid)!.weight++
      }
    }
    if (from.id !== to.id) {
      edges.push({ from: from.id, to: to.id })
      nodes.get(from.id)!.weight++
    }
  }
  return { nodes: [...nodes.values()], edges }
}

const callLabel = (t: string) => t.replace(/^call with /i, '').split(/[,(:;=]/)[0].trim().slice(0, 60) || 'Call'

/** The query tool's `{ rows: [[k, v], …] }` as Datasets, or null when it is not that shape. */
export function datasetsOf(result: unknown, coords: Coords, now: Date = new Date()): Datasets | null {
  const rows = (result as { rows?: unknown } | null)?.rows
  if (!Array.isArray(rows)) return null
  const raw: Record<string, unknown> = {}
  try {
    for (const r of rows) if (Array.isArray(r) && typeof r[0] === 'string') raw[r[0]] = typeof r[1] === 'string' ? JSON.parse(r[1]) : r[1]
  } catch {
    return null
  }
  const list = (k: string): unknown[][] => (Array.isArray(raw[k]) ? (raw[k] as unknown[][]).filter(Array.isArray) : [])
  const t = (raw.totals ?? null) as Record<string, unknown> | null
  if (!t) return null

  const daily = new Map(list('daily').map((r) => [text(r[0], 10), { sent: num(r[1]), replied: num(r[2]) }]))
  const at = (d: string) => daily.get(d) ?? { sent: 0, replied: 0 }
  const activity: DayCount[] = dayRange(now, 30).map((date) => ({ date, ...at(date) }))
  const heat = dayRange(now, 182).map((date) => ({ date, count: at(date).sent + at(date).replied }))

  const calls: CallItem[] = list('calls').map((r) => {
    const title = text(r[0], 90)
    return { label: callLabel(title), startsAtUtc: utcIso(text(r[1], 30)), confirmed: r[2] === 'call' && !/not confirmed|offered/i.test(title), platform: typeof r[3] === 'string' ? r[3] : null }
  })
  const deadlines: DeadlineItem[] = [
    ...list('due_tasks').map((r) => ({ label: text(r[0], 70), date: text(r[1], 10), kind: 'task' as const })),
    ...list('due_apps').map((r) => ({ label: text(r[0], 70), date: text(r[1], 10), kind: 'application' as const })),
  ]
    .filter((d) => d.label && d.date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 40)

  return {
    fetchedAt: now.toISOString(),
    totals: { sent: num(t.sent), replied: num(t.replied), bounced: num(t.bounced), draftsWaiting: num(t.drafts), tasksOpen: num(t.tasks), newReplies24h: num(t.new24) },
    activity,
    heat,
    stages: list('stages').map((r): StageCount => ({ stage: text(r[0], 30), count: num(r[1]) })).filter((s) => s.stage),
    campaigns: list('campaigns').map((r): CampaignStat => ({ name: text(r[0], 60), sent: num(r[1]), replied: num(r[2]) })).slice(0, 10),
    geo: shapeGeo(list('geo'), coords),
    network: shapeNetwork(list('refs')),
    applications: list('apps').map((r): AppRow => ({ college: text(r[0], 60), owner: text(r[1], 20), round: text(r[2], 10), status: text(r[3], 20), deadline: text(r[4], 10) || null })),
    calls,
    deadlines,
  }
}

/** A short digest of Datasets for the model's snapshot (about 1 KB): what a scene shows, so what it says is grounded. */
export function datasetsSummary(d: Datasets): string {
  const apps: Record<string, number> = {}
  for (const a of d.applications) apps[a.status] = (apps[a.status] ?? 0) + 1
  return JSON.stringify({
    scene_data: {
      totals: d.totals,
      top_places: d.geo.slice(0, 5).map((g) => `${g.label} ${g.sent}/${g.replied}`),
      top_campaigns: d.campaigns.slice(0, 5).map((c) => `${c.name.slice(0, 40)} ${c.sent}/${c.replied}`),
      stages: Object.fromEntries(d.stages.map((s) => [s.stage, s.count])),
      applications_by_status: apps,
      last_7_days: d.activity.slice(-7).map((a) => `${a.date.slice(5)} ${a.sent}/${a.replied}`),
      note: 'sent/replied pairs',
    },
  })
}
