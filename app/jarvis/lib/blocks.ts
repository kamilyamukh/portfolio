import type { Block, ChartKind, ListRow, SceneName, SceneSpec, Tone } from './contracts'

// Turns what the model wrote into a block the screen may draw, or null.
// Strings are trimmed and cut to 140 characters; lists are cut to their maximum.

type Raw = Record<string, unknown>
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string | null => {
  // Models often write a figure as a number ("value": 3); that is still a value.
  if (typeof v === 'number' && Number.isFinite(v)) v = String(v)
  if (typeof v !== 'string') return null
  const s = v.trim().slice(0, 140).trim()
  return s || null
}
const CHART_KINDS: ChartKind[] = ['bar', 'line', 'area', 'donut', 'radar', 'gauge', 'funnel', 'heat']
const tone = (v: unknown): Tone | undefined => (v === 'ok' || v === 'warn' || v === 'muted' ? v : undefined)
const opt = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
const arr = (v: unknown, max: number): Raw[] | null => {
  if (!Array.isArray(v) || v.length === 0) return null
  const items = v.slice(0, max)
  return items.every(isObj) ? (items as Raw[]) : null
}
const isoDate = (s: string) => /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/.test(s) && !Number.isNaN(Date.parse(s))
const httpsUrl = (s: string) => {
  try {
    return new URL(s).protocol === 'https:'
  } catch {
    return false
  }
}

export function validateBlock(raw: unknown): Block | null {
  if (!isObj(raw)) return null
  switch (raw.type) {
    case 'stat': {
      const label = str(raw.label)
      const value = str(raw.value)
      if (!label || !value) return null
      return opt({ type: 'stat' as const, label, value, delta: str(raw.delta) ?? undefined, tone: tone(raw.tone) })
    }
    case 'list': {
      const title = str(raw.title)
      const src = arr(raw.rows, 6)
      if (!title || !src) return null
      const rows: ListRow[] = []
      for (const r of src) {
        const t = str(r.title)
        if (!t) return null
        rows.push(opt({ title: t, meta: str(r.meta) ?? undefined, status: str(r.status) ?? undefined, tone: tone(r.tone) }))
      }
      return { type: 'list', title, rows }
    }
    case 'chart': {
      const title = str(raw.title)
      const kind = CHART_KINDS.find((k) => k === raw.kind)
      if (!title || !kind) return null
      const src = Array.isArray(raw.points) ? raw.points.slice(0, kind === 'heat' ? 182 : 12) : []
      if (src.length < (kind === 'gauge' ? 1 : 2)) return null
      const points: { label: string; value: number }[] = []
      for (const p of src) {
        if (!isObj(p)) return null
        const label = str(p.label)
        if (!label || typeof p.value !== 'number' || !Number.isFinite(p.value)) return null
        if (kind === 'heat' && !isoDate(label)) return null
        points.push({ label, value: p.value })
      }
      // series2 must line up with points one for one, or it is dropped.
      const s2 = Array.isArray(raw.series2) ? raw.series2.slice(0, points.length) : []
      const series2 = s2.length === points.length && s2.every((n) => typeof n === 'number' && Number.isFinite(n)) ? (s2 as number[]) : undefined
      const lg = Array.isArray(raw.legend) ? [str(raw.legend[0]), str(raw.legend[1])] : []
      const legend = lg[0] && lg[1] ? ([lg[0], lg[1]] as [string, string]) : undefined
      const max = typeof raw.max === 'number' && Number.isFinite(raw.max) && raw.max > 0 ? raw.max : undefined
      return opt({ type: 'chart' as const, title, kind, points, unit: str(raw.unit) ?? undefined, series2, legend: series2 ? legend : undefined, max })
    }
    case 'table': {
      const title = str(raw.title)
      const cols = Array.isArray(raw.columns) ? raw.columns.slice(0, 4).map(str) : []
      const src = Array.isArray(raw.rows) ? raw.rows.slice(0, 6) : []
      if (!title || cols.length < 2 || cols.some((c) => c === null) || src.length === 0) return null
      const rows: string[][] = []
      for (const r of src) {
        if (!Array.isArray(r)) return null
        rows.push(cols.map((_, i) => str(r[i]) ?? ''))
      }
      return { type: 'table', title, columns: cols as string[], rows }
    }
    case 'timeline': {
      const title = str(raw.title)
      const src = arr(raw.items, 6)
      if (!title || !src) return null
      const items: { when: string; label: string; tone?: Tone }[] = []
      for (const i of src) {
        const when = str(i.when)
        const label = str(i.label)
        if (!when || !label || !isoDate(when)) return null
        items.push(opt({ when, label, tone: tone(i.tone) }))
      }
      return { type: 'timeline', title, items }
    }
    case 'profile': {
      const name = str(raw.name)
      const src = arr(raw.facts, 5)
      if (!name || !src) return null
      const facts: { label: string; value: string }[] = []
      for (const f of src) {
        const label = str(f.label)
        const value = str(f.value)
        if (!label || !value) return null
        facts.push({ label, value })
      }
      return opt({ type: 'profile' as const, name, role: str(raw.role) ?? undefined, facts })
    }
    case 'sources': {
      const src = arr(raw.items, 5)
      if (!src) return null
      const items: { title: string; url: string }[] = []
      for (const i of src) {
        const title = str(i.title)
        const url = typeof i.url === 'string' ? i.url.trim() : ''
        if (!title || !httpsUrl(url)) return null
        items.push({ title, url })
      }
      return { type: 'sources', items }
    }
    default:
      return null
  }
}

// Mirrors SCENE_NAMES in contracts.ts (a value import would not load under plain Node).
const SCENES = ['globe', 'command', 'network', 'day', 'admissions'] as const satisfies readonly SceneName[]

/** A scene the model asked for, or null. A bad `focus` or `highlight` is dropped, not the scene. */
export function validateScene(raw: unknown): SceneSpec | null {
  if (!isObj(raw)) return null
  const name = SCENES.find((n) => n === raw.name)
  if (!name) return null
  const f = raw.focus
  const label = isObj(f) ? str(f.label) : null
  const focus =
    isObj(f) && label && typeof f.lat === 'number' && typeof f.lon === 'number' && Math.abs(f.lat) <= 90 && Math.abs(f.lon) <= 180 && Number.isFinite(f.lat + f.lon)
      ? { lat: f.lat, lon: f.lon, label }
      : undefined
  return opt({ name, focus, highlight: str(raw.highlight) ?? undefined })
}
