import type { DataResponse } from '@/app/jarvis/lib/contracts'
import { getDatasets } from '@/app/jarvis/lib/datasets-fetch'
import { getRaAccessToken } from '@/app/jarvis/lib/ra-auth'
import { requireSession } from '@/app/jarvis/lib/session'

export async function GET(req: Request) {
  const no = await requireSession()
  if (no) return no
  const url = process.env.RA_MCP_URL
  const token = url ? await getRaAccessToken() : null
  if (!url || !token) return Response.json({ connected: false, data: null } satisfies DataResponse)
  const data = await getDatasets(url, token, AbortSignal.any([req.signal, AbortSignal.timeout(10_000)]))
  return Response.json({ connected: true, data } satisfies DataResponse)
}
