import { cookies } from 'next/headers'
import { COOKIE_RA } from './contracts'
import { seal, unseal } from './seal'

// ra-outreach OAuth: dynamic client registration, PKCE, tokens in a sealed
// httpOnly cookie. Server only. Never log or return a token.

export type RaCookie = { clientId: string; access: string; refresh?: string; exp: number }
type Meta = { authorization_endpoint: string; token_endpoint: string; registration_endpoint: string }

export const RA_TTL = 60 * 60 * 24 * 90

let meta: Promise<Meta> | undefined
export function discover(): Promise<Meta> {
  meta ??= fetch(`${process.env.RA_ISSUER}/.well-known/oauth-authorization-server`)
    .then((r) => (r.ok ? (r.json() as Promise<Meta>) : Promise.reject(new Error('discovery failed'))))
    .catch((e) => {
      meta = undefined // do not cache a failure
      throw e
    })
  return meta
}

/** Public origin of this request, behind a proxy too. */
export function originOf(req: Request): string {
  const url = new URL(req.url)
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim() ?? url.protocol.slice(0, -1)
  const host = req.headers.get('x-forwarded-host')?.split(',')[0].trim() ?? req.headers.get('host') ?? url.host
  return `${proto}://${host}`
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
})

/** Posts a token request; returns a cookie payload or null. */
export async function tokenRequest(params: Record<string, string>, clientId: string, oldRefresh?: string): Promise<RaCookie | null> {
  const { token_endpoint } = await discover()
  const res = await fetch(token_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({ ...params, client_id: clientId, resource: process.env.RA_MCP_URL ?? '' }),
  })
  if (!res.ok) return null
  const t = await res.json()
  if (typeof t.access_token !== 'string') return null
  return {
    clientId,
    access: t.access_token,
    refresh: typeof t.refresh_token === 'string' ? t.refresh_token : oldRefresh,
    exp: Date.now() + (Number(t.expires_in) || 3600) * 1000,
  }
}

export async function readRa(): Promise<RaCookie | null> {
  const store = await cookies()
  return unseal<RaCookie>(store.get(COOKIE_RA)?.value)
}

/** A valid access token, refreshed when it ends within 60 s; null when not linked. */
export async function getRaAccessToken(): Promise<string | null> {
  try {
    const ra = await readRa()
    if (!ra) return null
    if (ra.exp - Date.now() > 60_000) return ra.access
    if (!ra.refresh) return null
    const next = await tokenRequest({ grant_type: 'refresh_token', refresh_token: ra.refresh }, ra.clientId, ra.refresh)
    if (!next) return null
    try {
      ;(await cookies()).set(COOKIE_RA, seal(next, RA_TTL), cookieOptions(RA_TTL))
    } catch {
      // ponytail: cookies are read-only outside a route handler; the token still works this once
    }
    return next.access
  } catch {
    return null
  }
}
