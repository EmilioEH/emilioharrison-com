import { json } from '@sveltejs/kit'
import type { RequestEvent, RequestHandler } from './$types'
import { getEnv } from '$lib/server/env'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'
import { readResults, runOne, startTest, viewTest, type Context, type Keys } from '$lib/server/format-test/run'

async function forFamily(
  { locals, platform }: RequestEvent,
  work: (context: Context, keys: Keys) => Promise<{ status: number; body: unknown }>,
) {
  const session = locals.session
  if (!session) return json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const db = getFirebaseDb(platform)
    const familyId = await resolveUserFamilyId(db, session.uid, platform)
    if (!familyId) return json({ error: 'User does not belong to a household' }, { status: 403 })
    const { status, body } = await work(
      { db, familyId },
      { geminiApiKey: getEnv(platform, 'GEMINI_API_KEY'), anthropicApiKey: getEnv(platform, 'ANTHROPIC_API_KEY') },
    )
    return json(body, { status, headers: { 'cache-control': 'no-store' } })
  } catch (err) {
    console.error('Format test endpoint error:', err)
    return json({ error: 'That did not work. Please try again.' }, { status: 500 })
  }
}

export const GET: RequestHandler = (event) =>
  forFamily(event, event.url.searchParams.has('results') ? readResults : viewTest)

export const POST: RequestHandler = (event) =>
  forFamily(event, async (context, keys) => {
    const body = ((await event.request.json().catch(() => null)) ?? {}) as Record<string, unknown>
    if (body.action === 'start') return startTest(context, keys)
    if (body.action === 'run' && typeof body.key === 'string') {
      const run = runOne(context, body.key, keys)
      // Locking the phone drops the connection. This gives an answer that was paid for time to land.
      event.platform?.context?.waitUntil(run.catch(() => {}))
      return run
    }
    return { status: 400, body: { error: 'That request was not complete.' } }
  })
