// POST /jarvis/api/ask and read its Server-Sent Events.
import type { AskEvent, AskRequest } from '../lib/contracts'

export async function ask(req: AskRequest, onEvent: (e: AskEvent) => void, signal: AbortSignal): Promise<void> {
  try {
    const res = await fetch('/jarvis/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal,
    })
    if (!res.ok || !res.body) {
      const message = res.status === 401 ? 'The session expired. Reload the page.' : 'The request failed. Try again.'
      onEvent({ type: 'error', message })
      return
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    const flush = (chunk: string) => {
      const data = chunk
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => l.slice(5).trimStart())
        .join('\n')
      if (!data) return
      try {
        onEvent(JSON.parse(data) as AskEvent)
      } catch {
        // a malformed message is skipped
      }
    }
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
      let i
      while ((i = buf.indexOf('\n\n')) >= 0) {
        flush(buf.slice(0, i))
        buf = buf.slice(i + 2)
      }
    }
    if (buf.trim()) flush(buf)
  } catch (err) {
    if (signal.aborted) return
    throw err
  }
}
