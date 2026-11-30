import { createHash } from 'node:crypto'

// A minimal MCP client over Streamable HTTP: initialize once per token, then
// tools/call. It exists so the server can fetch a small, fixed digest itself
// (one SQL query) instead of letting the model pull whole tables through its
// own tool calls. Server only.

type Json = Record<string, unknown>
type Session = { id: string | null; at: number }

const PROTOCOL = '2025-06-18'
const SESSION_TTL = 10 * 60 * 1000
const sessions = new Map<string, Promise<Session>>()
let nextId = 1

async function post(url: string, token: string, session: string | null, body: Json, signal?: AbortSignal) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': PROTOCOL,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok) throw new Error(`mcp ${res.status}`)
  const sid = res.headers.get('mcp-session-id')
  const type = res.headers.get('content-type') ?? ''
  let reply: Json | null = null
  if (type.includes('text/event-stream')) {
    // The reply is the event whose JSON carries our request id.
    for (const line of (await res.text()).split('\n')) {
      if (!line.startsWith('data:')) continue
      try {
        const j = JSON.parse(line.slice(5)) as Json
        if (j.id === body.id) reply = j
      } catch {
        // a keep-alive or partial line
      }
    }
  } else if (type.includes('json')) {
    reply = (await res.json()) as Json
  }
  return { reply, sid }
}

async function open(url: string, token: string, signal?: AbortSignal): Promise<Session> {
  const init = await post(
    url,
    token,
    null,
    { jsonrpc: '2.0', id: nextId++, method: 'initialize', params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'jarvis', version: '1' } } },
    signal,
  )
  await post(url, token, init.sid, { jsonrpc: '2.0', method: 'notifications/initialized' }, signal).catch(() => {})
  return { id: init.sid, at: Date.now() }
}

/** Calls one tool and returns its result: structured content, parsed JSON text, or the raw text. */
export async function mcpCall(url: string, token: string, name: string, args: Json, signal?: AbortSignal): Promise<unknown> {
  const key = createHash('sha256').update(`${url}\n${token}`).digest('hex')
  const call = async () => {
    const cached = sessions.get(key)
    const live = cached ? await cached.catch(() => null) : null
    let s = cached
    if (!s || !live || live.at < Date.now() - SESSION_TTL) {
      s = open(url, token, signal)
      sessions.set(key, s)
    }
    const session = await s
    return post(url, token, session.id, { jsonrpc: '2.0', id: nextId++, method: 'tools/call', params: { name, arguments: args } }, signal)
  }
  let out: Awaited<ReturnType<typeof post>>
  try {
    out = await call()
  } catch (e) {
    // A stale session answers 400 or 404: open a fresh one, once.
    sessions.delete(key)
    if (signal?.aborted) throw e
    out = await call()
  }
  const result = (out.reply?.result ?? null) as { content?: { type?: string; text?: string }[]; structuredContent?: unknown; isError?: boolean } | null
  if (!result || result.isError) throw new Error('mcp tool failed')
  if (result.structuredContent !== undefined) return result.structuredContent
  const text = result.content?.find((c) => c.type === 'text')?.text ?? ''
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
