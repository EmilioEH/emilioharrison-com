import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'
import { syncFamilyRecipeIndex } from '$lib/server/sync-index'

export const POST: RequestHandler = async ({ locals, platform }) => {
  const session = locals.session
  if (!session) {
    return json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const db = getFirebaseDb(platform)
    const familyId = await resolveUserFamilyId(db, session.uid, platform)
    if (!familyId) {
      return json({ error: 'User does not belong to a household' }, { status: 403 })
    }

    const { count, lastSyncedAt } = await syncFamilyRecipeIndex(db, familyId)
    return json({ count, lastSyncedAt })
  } catch (err) {
    console.error('Index sync error:', err)
    return json(
      { error: err instanceof Error ? err.message : 'Index sync failed' },
      { status: 500 },
    )
  }
}
