import { createHash } from 'node:crypto'
import type { Datasets } from './contracts'
import { datasetsOf, datasetsSql } from './datasets'
import { mcpCall } from './mcp'
import coords from './tzcoords.json'

// Datasets are kept for two minutes per token: the scenes, the ambient layer
// and the model's snapshot all ask, and the numbers move slowly.
const TTL = 120_000
const cache = new Map<string, { at: number; data: Promise<Datasets | null> }>()

/** The outreach Datasets, or null when they could not be built (callers carry on without). Server only. */
export function getDatasets(url: string, token: string, signal?: AbortSignal): Promise<Datasets | null> {
  const key = createHash('sha256').update(token).digest('hex')
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.data
  const data = (async () => {
    try {
      return datasetsOf(await mcpCall(url, token, 'query', { sql: datasetsSql(), max_rows: 20 }, signal), coords)
    } catch {
      return null
    }
  })()
  cache.set(key, { at: Date.now(), data })
  // A failed fetch must not be remembered.
  void data.then((d) => d === null && cache.get(key)?.data === data && cache.delete(key))
  return data
}
