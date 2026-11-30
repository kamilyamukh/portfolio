import { gatherBrief } from '@/app/jarvis/lib/brief-fetch'
import { getRaAccessToken, readRa } from '@/app/jarvis/lib/ra-auth'
import { requireSession } from '@/app/jarvis/lib/session'

export async function GET(req: Request) {
  const no = await requireSession()
  if (no) return no
  const connected = (await readRa()) !== null
  // The page asks this once when it opens: use the moment to read the outreach
  // digest, so the first question finds it ready (it is kept for 90 s).
  const url = process.env.RA_MCP_URL
  if (connected && url) {
    const token = await getRaAccessToken()
    if (token) void gatherBrief(url, token, new URL(req.url).searchParams.get('since') ?? undefined)
  }
  return Response.json({ connected })
}
