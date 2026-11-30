import type { AskEvent, AskRequest, Lang, Turn } from '../../lib/contracts'
import { validateBlock, validateScene } from '../../lib/blocks'
import { briefOpening } from '../../lib/brief'
import { gatherBrief } from '../../lib/brief-fetch'
import { datasetsSummary } from '../../lib/datasets'
import { getDatasets } from '../../lib/datasets-fetch'
import { createParser } from '../../lib/parser'
import { RA_READ_TOOLS, buildInput, buildInstructions, isBriefing } from '../../lib/prompt'
import { getRaAccessToken } from '../../lib/ra-auth'
import { requireSession } from '../../lib/session'

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.length <= max ? v : null)

/** The body as an AskRequest, or null when anything is off. */
function parseBody(b: unknown): AskRequest | null {
  if (typeof b !== 'object' || b === null) return null
  const r = b as Record<string, unknown>
  const text = str(r.text, 2000)
  const tz = str(r.tz, 64)
  const now = str(r.now, 40)
  if (!text || !tz || !now || (r.lang !== 'en' && r.lang !== 'ru')) return null
  if (!Array.isArray(r.history) || r.history.length > 12 || !Array.isArray(r.memory) || r.memory.length > 40) return null
  const history: Turn[] = []
  for (const t of r.history) {
    const h = t as Record<string, unknown> | null
    const tt = str(h?.text, 4000)
    if (!tt || (h?.role !== 'user' && h?.role !== 'assistant')) return null
    history.push({ role: h.role, text: tt })
  }
  const memory = r.memory.map((m) => str(m, 300))
  if (memory.some((m) => m === null)) return null
  const lastBriefAt = r.lastBriefAt === undefined ? undefined : str(r.lastBriefAt, 40)
  if (lastBriefAt === null) return null
  return { text, lang: r.lang as Lang, history, memory: memory as string[], tz, now, lastBriefAt }
}

// Development only: one line per upstream event (never the text, a token or
// tool output), so a stalled answer can be read from the dev server's log.
const T0 = { at: 0 }
function trace(d: Record<string, unknown>) {
  if (process.env.NODE_ENV === 'production' || d.type === 'response.output_text.delta') return
  const item = (d.item ?? {}) as Record<string, unknown>
  const resp = (d.response ?? {}) as Record<string, unknown>
  const pick = (o: Record<string, unknown>, keys: string[]) =>
    keys.filter((k) => o[k] != null).map((k) => `${k}=${JSON.stringify(o[k]).slice(0, 220)}`).join(' ')
  console.log(
    `[jarvis ask +${((Date.now() - T0.at) / 1000).toFixed(1)}s] ${d.type}`,
    pick(item, ['type', 'name', 'server_label', 'status', 'error']),
    pick(resp, ['status', 'incomplete_details', 'error']),
    pick(d, ['error', 'message']),
  )
}

/** A short line for a non-message output item. */
function toolLabel(type: string): string {
  if (type.includes('mcp')) return 'Reading outreach'
  if (type.includes('search')) return 'Searching the web'
  return 'Working on it'
}

export async function POST(req: Request) {
  const no = await requireSession()
  if (no) return no
  const body = parseBody(await req.json().catch(() => null))
  if (!body) return Response.json({ error: 'bad request' }, { status: 400 })

  const token = await getRaAccessToken()
  const raUrl = process.env.RA_MCP_URL
  const briefing = isBriefing(body.text)
  // Perplexity's own web search on its fast path (lower latency).
  let tools: unknown[] = [{ type: 'web_search', search_type: 'fast', max_results: 6 }]
  if (token && raUrl) {
    tools.push({ type: 'mcp', server_label: 'ra', server_url: raUrl, authorization: token, allowed_tools: RA_READ_TOOLS, require_approval: 'never' })
  }

  const upstreamAbort = new AbortController()
  req.signal.addEventListener('abort', () => upstreamAbort.abort())
  const enc = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    async start(ctl) {
      let closed = false
      const send = (e: AskEvent) => {
        if (!closed) ctl.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`))
      }
      // Long speech is the owner's second anti-goal, so the limit does not rest
      // on the prompt alone: only the first sentences are spoken (one more than
      // the prompt allows), and a block that hung on a dropped sentence shows
      // with the last one kept.
      const cap = briefing ? 6 : 4
      let spoken = 0 // sentences sent to the page
      let afterTool = 0 // of those, the ones that came after the last tool call
      let toolSeen = false
      let sceneSent = false
      let base = 0 // sentences the server has already spoken itself (a briefing's opening)
      const limited = (ev: AskEvent) => {
        // The parser numbers sentences from 0; shift them past the opening.
        const e: AskEvent = ev.type === 'speech' ? { ...ev, id: ev.id + base } : ev.type === 'show' || ev.type === 'scene' ? { ...ev, after: ev.after + base } : ev
        if (e.type === 'scene') {
          if (sceneSent) return // one scene per answer
          sceneSent = true
        }
        if (e.type === 'speech') {
          if (e.id >= cap) return
          spoken++
          afterTool++
        }
        if (e.type === 'show') afterTool++
        if ((e.type === 'show' || e.type === 'scene') && e.after >= cap) return send({ ...e, after: cap - 1 })
        send(e)
      }
      const parser = createParser(limited, validateBlock, validateScene)
      let finished = false
      const finish = (cut = false) => {
        if (finished) return
        finished = true
        parser.end()
        // Never end in silence: when the answer was cut short, or tools ran and
        // nothing came back after them, say so in one line.
        if (spoken < cap && (cut || spoken === 0 || (toolSeen && afterTool === 0))) {
          const text =
            body.lang === 'ru'
              ? 'Не смог собрать ответ целиком, сэр. Спросите, пожалуйста, чуть уже.'
              : 'I could not put that answer together in one piece, sir. Try a narrower question.'
          send({ type: 'speech', id: spoken, text })
        }
        send({ type: 'done' })
      }
      const fail = (message: string) => {
        if (finished) return
        finished = true
        send({ type: 'error', message })
      }
      try {
        T0.at = Date.now()
        // A briefing reads a small fixed digest itself (one SQL query), so the
        // model has nothing to fetch and starts talking at once.
        let digest: string | null = null
        let scenes: string | null = null
        if (token && raUrl) {
          if (briefing) send({ type: 'tool', label: 'Reading outreach' })
          // The scene datasets load beside the digest. They never hold the answer
          // up for long: past 3 s the model goes without them (they still cache).
          const datasets = Promise.race([getDatasets(raUrl, token, upstreamAbort.signal), new Promise<null>((r) => setTimeout(r, 3000, null))])
          digest = await gatherBrief(raUrl, token, body.lastBriefAt, AbortSignal.any([upstreamAbort.signal, AbortSignal.timeout(8000)]))
          const ds = await datasets
          scenes = ds ? datasetsSummary(ds) : null
          if (process.env.NODE_ENV !== 'production') console.log(`[jarvis ask +${((Date.now() - T0.at) / 1000).toFixed(1)}s] brief digest ${digest ? `${digest.length} chars` : 'FAILED, falling back to tools'}`)
          if (digest && briefing) tools = []
        }
        // The opening is said and shown at once, straight from the digest; the
        // model continues from the second sentence while it plays.
        let brief: { data: string; said: string } | null = null
        if (digest && briefing) {
          const opening = briefOpening(JSON.parse(digest) as Record<string, unknown>, body.lang, body.tz)
          send({ type: 'speech', id: 0, text: opening.text })
          for (const block of opening.blocks) send({ type: 'show', after: 0, block })
          sceneSent = true
          send({ type: 'scene', after: 0, scene: { name: 'day' } })
          base = 1
          spoken = 1
          brief = { data: digest, said: opening.text }
        }
        const res = await fetch('https://api.perplexity.ai/v1/agent', {
          method: 'POST',
          headers: { authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}`, 'content-type': 'application/json' },
          body: JSON.stringify({
            model: 'anthropic/claude-sonnet-5-5',
            stream: true,
            max_output_tokens: 2500,
            instructions: buildInstructions(body, token !== null, brief, digest, scenes),
            // Low effort roughly halves the wait for the first token (measured: about 10 s to 5 s on a briefing).
            reasoning: { effort: 'low' },
            input: buildInput(body),
            tools,
          }),
          signal: upstreamAbort.signal,
        })
        if (!res.ok || !res.body) {
          fail('I could not reach my reasoning service just now, sir.')
        } else {
          const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
          let buf = ''
          const handle = (chunk: string) => {
            const line = chunk.split('\n').find((l) => l.startsWith('data:'))
            if (!line) return
            let d: { type?: string; delta?: string; item?: { type?: string } }
            try {
              d = JSON.parse(line.slice(5))
            } catch {
              return
            }
            trace(d)
            if (d.type === 'response.output_text.delta' && typeof d.delta === 'string') parser.push(d.delta)
            else if (d.type === 'response.output_item.added' && d.item?.type && d.item.type !== 'message') {
              parser.push('\n') // a tool call ends the sentence before it, so speech starts while the tool runs
              toolSeen = true
              afterTool = 0
              send({ type: 'tool', label: toolLabel(d.item.type) })
            } else if (d.type === 'response.completed') finish()
            else if (d.type === 'response.incomplete') finish(true)
            else if (d.type === 'response.failed' || d.type === 'error') fail('Something went wrong while I was thinking, sir.')
          }
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            buf += value.replace(/\r\n/g, '\n')
            let at: number
            while ((at = buf.indexOf('\n\n')) >= 0) {
              handle(buf.slice(0, at))
              buf = buf.slice(at + 2)
            }
          }
          if (buf.trim()) handle(buf)
          finish() // the stream ended without response.completed: still close cleanly
        }
      } catch {
        if (!upstreamAbort.signal.aborted) fail('I lost the connection while thinking, sir.')
      } finally {
        closed = true
        try {
          ctl.close()
        } catch {
          // already closed by the client leaving
        }
      }
    },
    cancel() {
      upstreamAbort.abort()
    },
  })

  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } })
}
