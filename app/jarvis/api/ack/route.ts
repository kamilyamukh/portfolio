import { ACK_LINES, type Lang } from '../../lib/contracts'
import { fishHeaders, fishUrl, ttsBody } from '../../lib/fish'
import { requireSession } from '../../lib/session'

// ponytail: per-instance cache; a cold instance synthesizes again (9 short lines at most).
const cache = new Map<string, ArrayBuffer>()

export async function GET(request: Request) {
  const no = await requireSession()
  if (no) return no

  const params = new URL(request.url).searchParams
  const lang = params.get('lang') as Lang
  const i = Number(params.get('i'))
  const line = ACK_LINES[lang]?.[i]
  if (!line || !Number.isInteger(i)) return Response.json({ error: 'bad request' }, { status: 400 })

  const key = `${lang}:${i}`
  let bytes = cache.get(key)
  if (!bytes) {
    const res = await fetch(fishUrl('/v1/tts'), {
      method: 'POST',
      headers: { ...fishHeaders('s2.1-pro'), 'Content-Type': 'application/json' },
      body: ttsBody(line),
    }).catch(() => null)
    if (!res?.ok) return Response.json({ error: 'speech unavailable' }, { status: 502 })
    bytes = await res.arrayBuffer()
    cache.set(key, bytes)
  }
  return new Response(bytes, {
    headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=31536000, immutable' },
  })
}
