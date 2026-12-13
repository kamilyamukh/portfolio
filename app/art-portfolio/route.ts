import { html } from './html'

export function GET() {
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })
}
