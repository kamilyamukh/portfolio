// Local memory: the last turns and remembered facts, kept in this browser only.
import type { Turn } from '../lib/contracts'

export type Memory = { history: Turn[]; facts: string[]; lastBriefAt?: string }

const KEY = 'jv_memory_v1'
const MAX_TURNS = 8
const MAX_FACTS = 40

const empty = (): Memory => ({ history: [], facts: [] })

export function loadMemory(): Memory {
  if (typeof window === 'undefined') return empty()
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!raw || typeof raw !== 'object') return empty()
    return {
      history: Array.isArray(raw.history) ? raw.history.slice(-MAX_TURNS) : [],
      facts: Array.isArray(raw.facts) ? raw.facts.filter((f: unknown) => typeof f === 'string').slice(-MAX_FACTS) : [],
      lastBriefAt: typeof raw.lastBriefAt === 'string' ? raw.lastBriefAt : undefined,
    }
  } catch {
    return empty()
  }
}

function save(m: Memory) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m))
  } catch {
    // storage full or blocked: memory is best effort
  }
}

/** One turn is a user line and an assistant line; history keeps the last 8 turns (16 lines). */
export function saveTurn(user: string, assistant: string) {
  const m = loadMemory()
  m.history = [...m.history, { role: 'user' as const, text: user }, { role: 'assistant' as const, text: assistant }].slice(-MAX_TURNS * 2)
  save(m)
}

export function addFact(text: string) {
  const t = text.trim()
  if (!t) return
  const m = loadMemory()
  m.facts = [...m.facts.filter((f) => f !== t), t].slice(-MAX_FACTS)
  save(m)
}

export function markBrief(iso: string) {
  const m = loadMemory()
  m.lastBriefAt = iso
  save(m)
}

export function clearMemory() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // nothing to clear
  }
}
