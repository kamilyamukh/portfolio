import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

// Sealed cookies: AES-256-GCM under a key derived from JARVIS_SECRET, so a
// cookie can carry a session or OAuth tokens without a database. A value that
// was altered, sealed with another secret or has expired unseals to null.
// Server only (node:crypto).

const key = (secret?: string) => {
  const s = secret ?? process.env.JARVIS_SECRET
  if (!s) throw new Error('JARVIS_SECRET is not set')
  return createHash('sha256').update(s).digest()
}

/** Seals `data` (JSON) for `ttlSeconds`. Returns a base64url token. */
export function seal(data: unknown, ttlSeconds: number, secret?: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(secret), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify({ d: data, e: Date.now() + ttlSeconds * 1000 }), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

/** Returns the sealed data, or null when the token is missing, forged or expired. */
export function unseal<T>(token: string | undefined | null, secret?: string): T | null {
  if (!token) return null
  try {
    const raw = Buffer.from(token, 'base64url')
    if (raw.length < 29) return null
    const decipher = createDecipheriv('aes-256-gcm', key(secret), raw.subarray(0, 12))
    decipher.setAuthTag(raw.subarray(12, 28))
    const { d, e } = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8'))
    return typeof e === 'number' && e > Date.now() ? (d as T) : null
  } catch {
    return null
  }
}
