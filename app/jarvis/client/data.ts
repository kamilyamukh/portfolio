// Outreach data for scenes and the ambient layer: one GET, kept two minutes.
// Never throws and never hangs a turn: a failure returns the last good data,
// or { connected: false, data: null } when there is none.
import type { DataResponse } from '../lib/contracts'

const FRESH_MS = 120_000
const TIMEOUT_MS = 8_000
const NONE: DataResponse = { connected: false, data: null }

let cache: { at: number; res: DataResponse } | null = null
let inflight: Promise<DataResponse> | null = null

async function fetchData(): Promise<DataResponse> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const r = await fetch('/jarvis/api/data', { signal: ctrl.signal })
    if (!r.ok) return cache?.res ?? NONE
    const j = (await r.json()) as Partial<DataResponse> | null
    const res: DataResponse = { connected: !!j?.connected, data: j?.data ?? null }
    cache = { at: Date.now(), res }
    return res
  } catch {
    return cache?.res ?? NONE
  } finally {
    clearTimeout(timer)
  }
}

export function loadData(force = false): Promise<DataResponse> {
  if (!force && cache && Date.now() - cache.at < FRESH_MS) return Promise.resolve(cache.res)
  return (inflight ??= fetchData().finally(() => (inflight = null)))
}
