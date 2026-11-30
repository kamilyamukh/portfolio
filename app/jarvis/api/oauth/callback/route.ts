import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { COOKIE_RA, COOKIE_RA_PENDING } from '@/app/jarvis/lib/contracts'
import { cookieOptions, originOf, RA_TTL, tokenRequest } from '@/app/jarvis/lib/ra-auth'
import { seal, unseal } from '@/app/jarvis/lib/seal'
import { requireSession } from '@/app/jarvis/lib/session'

type Pending = { state: string; verifier: string; clientId: string; redirectUri: string }

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export async function GET(req: Request) {
  const no = await requireSession()
  if (no) return no
  const origin = originOf(req)
  const fail = () => {
    const res = NextResponse.redirect(`${origin}/jarvis?ra=error`)
    res.cookies.delete(COOKIE_RA_PENDING)
    return res
  }
  try {
    const q = new URL(req.url).searchParams
    const raw = req.headers.get('cookie')?.match(new RegExp(`(?:^|; )${COOKIE_RA_PENDING}=([^;]*)`))?.[1]
    const p = unseal<Pending>(raw)
    const code = q.get('code')
    const state = q.get('state')
    if (!p || !code || !state || !same(state, p.state)) return fail()
    const ra = await tokenRequest(
      { grant_type: 'authorization_code', code, code_verifier: p.verifier, redirect_uri: p.redirectUri },
      p.clientId,
    )
    if (!ra) return fail()
    const res = NextResponse.redirect(`${origin}/jarvis`)
    res.cookies.set(COOKIE_RA, seal(ra, RA_TTL), cookieOptions(RA_TTL))
    res.cookies.delete(COOKIE_RA_PENDING)
    return res
  } catch {
    return fail()
  }
}
