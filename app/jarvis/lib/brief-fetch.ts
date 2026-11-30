import { createHash } from 'node:crypto'
import { briefSql, digestOf, sinceUtc } from './brief'
import { mcpCall } from './mcp'

// The digest is kept for a short while per token, so a question asked soon
// after the page opened (which warms it) or after another question costs
// nothing. Short enough that "new replies" stays honest.
const TTL = 90_000
const cache = new Map<string, { at: number; data: Promise<string | null> }>()

/** The outreach digest as compact JSON, or null when it could not be fetched (the caller falls back). Server only. */
export function gatherBrief(url: string, token: string, lastBriefAt: string | undefined, signal?: AbortSignal): Promise<string | null> {
  // The minute is enough to tell briefings apart; seconds would defeat the cache.
  const since = sinceUtc(lastBriefAt).slice(0, 16) + ':00'
  const key = createHash('sha256').update(`${token}\n${since}`).digest('hex')
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.data
  const data = (async () => {
    try {
      const digest = digestOf(await mcpCall(url, token, 'query', { sql: briefSql(since), max_rows: 20 }, signal))
      return digest ? JSON.stringify({ since_utc: since, ...digest }) : null
    } catch {
      return null
    }
  })()
  cache.set(key, { at: Date.now(), data })
  // A failed fetch must not be remembered.
  void data.then((d) => d === null && cache.get(key)?.data === data && cache.delete(key))
  return data
}
