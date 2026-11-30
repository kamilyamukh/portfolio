import { COOKIE_SESSION } from '../../lib/contracts'
import { SESSION_TTL, allowAttempt, checkPassword, sessionToken } from '../../lib/session'

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  if (!allowAttempt(ip)) return Response.json({ error: 'rate_limited' }, { status: 429 })

  const body = await request.json().catch(() => null)
  if (!checkPassword(body?.password)) {
    await new Promise((r) => setTimeout(r, 1000))
    return Response.json({ error: 'denied' }, { status: 401 })
  }

  const res = Response.json({ ok: true })
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.headers.append(
    'Set-Cookie',
    `${COOKIE_SESSION}=${sessionToken()}; Path=/; Max-Age=${SESSION_TTL}; HttpOnly; SameSite=Lax${secure}`,
  )
  return res
}
