import type { ListenResponse } from '../../lib/contracts'
import { fishHeaders, fishUrl } from '../../lib/fish'
import { requireSession } from '../../lib/session'

const MAX = 10 * 1024 * 1024

export async function POST(request: Request) {
  const no = await requireSession()
  if (no) return no

  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > MAX) return Response.json({ error: 'too large' }, { status: 413 })
  const audio = await request.arrayBuffer()
  if (audio.byteLength > MAX) return Response.json({ error: 'too large' }, { status: 413 })
  if (!audio.byteLength) return Response.json({ error: 'no audio' }, { status: 422 })

  const form = new FormData()
  form.append('audio', new Blob([audio], { type: request.headers.get('content-type') ?? 'audio/webm' }), 'audio')
  form.append('ignore_timestamps', 'true')

  let res: Response
  try {
    res = await fetch(fishUrl('/v1/asr'), { method: 'POST', headers: fishHeaders('transcribe-1'), body: form, signal: request.signal })
  } catch {
    return Response.json({ error: 'transcription unavailable' }, { status: 502 })
  }
  if (!res.ok) return Response.json({ error: 'transcription failed' }, { status: 502 })

  const data = (await res.json()) as { text?: string; language_code?: string; language?: string }
  const text = (data.text ?? '').trim()
  if (!text) return Response.json({ error: 'nothing heard' }, { status: 422 })
  // The owner speaks English or Russian only. Fish sometimes tags accented
  // Russian as Czech or Ukrainian (seen on the test clip), so anything not
  // reported as English, or containing Cyrillic, counts as Russian.
  const code = (data.language_code ?? '').toLowerCase()
  const lang = /[\u0400-\u04FF]/.test(text) || (code !== '' && !code.startsWith('en')) ? 'ru' : 'en'
  return Response.json({ text, lang } satisfies ListenResponse)
}
