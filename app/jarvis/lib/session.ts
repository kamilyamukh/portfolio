import { createHash, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { COOKIE_SESSION } from './contracts'
import { seal, unseal } from './seal'

// The password session: a sealed cookie, no database. Server only.

export const SESSION_TTL = 60 * 60 * 24 * 30

/** The value for the session cookie. */
export const sessionToken = () => seal({ v: 1 }, SESSION_TTL)

export async function hasSession(): Promise<boolean> {
  // The check reads the clock (the seal's expiry), so it must run per request.
  await connection()
  const store = await cookies()
  return unseal<{ v: number }>(store.get(COOKIE_SESSION)?.value)?.v === 1
}

/** For route handlers: `const no = await requireSession(); if (no) return no`. */
export async function requireSession(): Promise<Response | null> {
  return (await hasSession()) ? null : Response.json({ error: 'unauthorized' }, { status: 401 })
}

/** Constant-time check against JARVIS_PASSWORD. */
export function checkPassword(input: unknown): boolean {
  const expected = process.env.JARVIS_PASSWORD
  if (!expected || typeof input !== 'string') return false
  const digest = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(digest(input), digest(expected))
}

// ponytail: per-instance memory, so on a serverless host each instance counts
// alone and a restart forgets. Enough to slow a casual guesser; a host
// firewall rate rule on /jarvis/api/login is the real limit if this matters.
const WINDOW = 10 * 60 * 1000
const LIMIT = 5
const attempts = new Map<string, number[]>()

/** True while this address has tries left: 5 per 10 minutes. Counts the try. */
export function allowAttempt(ip: string): boolean {
  const now = Date.now()
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < WINDOW)
  if (recent.length >= LIMIT) {
    attempts.set(ip, recent)
    return false
  }
  recent.push(now)
  attempts.set(ip, recent)
  return true
}
