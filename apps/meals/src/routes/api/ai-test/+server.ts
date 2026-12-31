import { json } from '@sveltejs/kit'
import type { RequestEvent, RequestHandler } from './$types'
import { SLOTS, type Slot } from '$lib/model-test/types'
import { getEnv } from '$lib/server/env'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'
import { readVote, runOne, saveVote, startTest, viewTest } from '$lib/server/model-test/run'

async function forFamily(
  { locals, platform }: RequestEvent,
  work: (context: {
    db: ReturnType<typeof getFirebaseDb>
    familyId: string
    uid: string
  }) => Promise<{ status: number; body: unknown }>,
) {
  const session = locals.session
  if (!session) return json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const db = getFirebaseDb(platform)
    const familyId = await resolveUserFamilyId(db, session.uid, platform)
    if (!familyId) return json({ error: 'User does not belong to a household' }, { status: 403 })
    const { status, body } = await work({ db, familyId, uid: session.uid })
    return json(body, { status, headers: { 'cache-control': 'no-store' } })
  } catch (err) {
    console.error('AI test endpoint error:', err)
    return json({ error: 'That did not work. Please try again.' }, { status: 500 })
  }
}

export const GET: RequestHandler = (event) => forFamily(event, viewTest)

export const POST: RequestHandler = (event) =>
  forFamily(event, async (context) => {
    const body = ((await event.request.json().catch(() => null)) ?? {}) as Record<string, unknown>
    const item = typeof body.item === 'string' ? body.item : ''
    const bad = { status: 400, body: { error: 'That request was not complete.' } }

    if (body.action === 'start') {
      const picks = Array.isArray(body.picks) ? body.picks : []
      const isPick = (pick: unknown): pick is { id: string; why: string } => {
        const { id, why } = (pick ?? {}) as { id?: unknown; why?: unknown }
        return typeof id === 'string' && /^[\w-]{1,128}$/.test(id) && typeof why === 'string'
      }
      if (!picks.every(isPick)) return bad
      return startTest(context, picks.map(({ id, why }) => ({ id, why: why.slice(0, 80) })))
    }
    if (body.action === 'run' && SLOTS.includes(body.slot as Slot)) {
      const run = runOne(context, item, body.slot as Slot, {
        geminiApiKey: getEnv(event.platform, 'GEMINI_API_KEY'),
      })
      // Locking the phone drops the connection. This gives an answer that was paid for time to land.
      event.platform?.context?.waitUntil(run.catch(() => {}))
      return run
    }
    if (body.action === 'vote') {
      const vote = readVote(body.vote)
      return vote ? saveVote(context, item, vote) : bad
    }
    return bad
  })
