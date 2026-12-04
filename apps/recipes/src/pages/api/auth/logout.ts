import type { APIRoute } from 'astro'
import { clearSessionCookies } from '../../../lib/session'

export const POST: APIRoute = async ({ cookies }) => {
  clearSessionCookies(cookies)
  return new Response(JSON.stringify({ success: true }), { status: 200 })
}
