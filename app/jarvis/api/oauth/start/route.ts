import { randomBytes, createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { COOKIE_RA_PENDING } from '@/app/jarvis/lib/contracts'
import { cookieOptions, discover, originOf } from '@/app/jarvis/lib/ra-auth'
import { seal } from '@/app/jarvis/lib/seal'
import { requireSession } from '@/app/jarvis/lib/session'

export async function GET(req: Request) {
  const no = await requireSession()
  if (no) return no
  try {
    const m = await discover()
    const redirectUri = `${originOf(req)}/jarvis/api/oauth/callback`
    const reg = await fetch(m.registration_endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Jarvis',
        redirect_uris: [redirectUri],
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: 'ra',
      }),
    })
    if (!reg.ok) throw new Error('registration failed')
    const clientId: string = (await reg.json()).client_id
    const state = randomBytes(16).toString('base64url')
    const verifier = randomBytes(32).toString('base64url')
    const url = new URL(m.authorization_endpoint)
    url.search = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'ra',
      state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      resource: process.env.RA_MCP_URL ?? '',
    }).toString()
    const res = NextResponse.redirect(url)
    res.cookies.set(COOKIE_RA_PENDING, seal({ state, verifier, clientId, redirectUri }, 600), cookieOptions(600))
    return res
  } catch {
    return NextResponse.redirect(`${originOf(req)}/jarvis?ra=error`)
  }
}
