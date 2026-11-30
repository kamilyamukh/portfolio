import type { SpeakEvent, SpeakRequest, Word } from '../../lib/contracts'
import { fishHeaders, fishUrl, ttsBody } from '../../lib/fish'
import { requireSession } from '../../lib/session'

// Live shape of POST /v1/tts/stream/with-timestamp (the docs' path with
// "stream-with-timestamps" returns 404; the real one is stream/with-timestamp).
// SSE, each message is `event: message` + `data: {json}`:
//   { audio_base64, content, chunk_seq, chunk_audio_offset_sec,
//     alignment: null | { segments: [{ text, start, end }], audio_duration } }
// The first event has alignment null. Each later alignment is the cumulative
// snapshot for its chunk_seq (it replaces the previous one for that chunk).
// A segment is one word without punctuation; start/end are seconds local to the
// chunk, so global time = chunk_audio_offset_sec + start.
type Upstream = {
  audio_base64?: string
  chunk_seq?: number
  chunk_audio_offset_sec?: number
  alignment?: { segments?: { text: string; start: number; end: number }[] } | null
}

const sse = (e: SpeakEvent) => `data: ${JSON.stringify(e)}\n\n`

export async function POST(request: Request) {
  const no = await requireSession()
  if (no) return no

  const body = (await request.json().catch(() => null)) as Partial<SpeakRequest> | null
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  if (!text || text.length > 600) return Response.json({ error: 'bad text' }, { status: 400 })

  const upstream = new AbortController()
  request.signal.addEventListener('abort', () => upstream.abort())

  const res = await fetch(fishUrl('/v1/tts/stream/with-timestamp'), {
    method: 'POST',
    headers: { ...fishHeaders('s2.1-pro'), 'Content-Type': 'application/json' },
    body: ttsBody(text, { mp3_bitrate: 128, chunk_length: 100, normalize: true }),
    signal: upstream.signal,
  }).catch(() => null)
  if (!res?.ok || !res.body) return Response.json({ error: 'speech unavailable' }, { status: 502 })

  const upstreamBody = res.body
  const enc = new TextEncoder()
  const byChunk = new Map<number, Word[]>()

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: SpeakEvent) => controller.enqueue(enc.encode(sse(e)))
      const handle = (raw: string) => {
        const line = raw.split('\n').find((l) => l.startsWith('data:'))
        if (!line) return
        let ev: Upstream
        try { ev = JSON.parse(line.slice(5)) } catch { return }
        if (ev.audio_base64) send({ type: 'audio', b64: ev.audio_base64 })
        const segs = ev.alignment?.segments
        if (segs) {
          const off = ev.chunk_audio_offset_sec ?? 0
          byChunk.set(ev.chunk_seq ?? 0, segs.map((s) => ({ text: s.text, start: off + s.start, end: off + s.end })))
          const words = [...byChunk.keys()].sort((a, b) => a - b).flatMap((k) => byChunk.get(k)!)
          send({ type: 'words', words })
        }
      }
      try {
        const reader = upstreamBody.getReader()
        const dec = new TextDecoder()
        let buf = ''
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buf += dec.decode(value, { stream: true })
          let i
          while ((i = buf.indexOf('\n\n')) >= 0) {
            handle(buf.slice(0, i))
            buf = buf.slice(i + 2)
          }
        }
        if (buf.trim()) handle(buf)
        send({ type: 'end' })
      } catch {
        if (!request.signal.aborted) {
          try { send({ type: 'error', message: 'Speech was interrupted.' }) } catch {}
        }
      }
      try { controller.close() } catch {}
    },
    cancel() {
      upstream.abort()
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' },
  })
}
