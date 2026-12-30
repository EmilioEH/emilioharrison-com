import { describe, expect, it, vi } from 'vitest'
import { memberVerdicts, withVerdict, type StoredReview } from '$lib/recipes/family-verdict'
import { FirestoreVersionConflictError, type FirebaseRestService } from './firebase-rest'
import { saveVerdict } from './save-verdict'

const NOW = '2026-12-30T18:00:00.000Z'
const chefboardReview: StoredReview = {
  id: 'megan-1',
  recipeId: 'pie',
  userId: 'megan',
  userName: 'Megan',
  outcome: 'ok',
  rating: 4,
  comment: 'Less thyme next time',
  source: 'detail',
  createdAt: '2026-11-01T00:00:00.000Z',
}

function fakeDb(familyData: Record<string, unknown> | null, familyId = 'fam') {
  const docs: Record<string, unknown> = {
    'recipes/pie': { id: 'pie', familyId },
    'users/emilio': { displayName: 'Emilio' },
  }
  const db = {
    getDocument: vi.fn(async (collection: string, id: string) => docs[`${collection}/${id}`] ?? null),
    getDocumentWithVersion: vi.fn(async () =>
      familyData ? { data: familyData, updateTime: 'v1' } : null,
    ),
    updateDocumentIfUnchanged: vi.fn(async () => {}),
    setDocument: vi.fn(async () => {}),
  }
  return { db, service: db as unknown as FirebaseRestService }
}
const ask = (service: FirebaseRestService, verdict: 'loved' | 'ok' | 'disliked' | null, uid = 'emilio') =>
  saveVerdict({ db: service, familyId: 'fam', recipeId: 'pie', user: { uid }, verdict, now: () => new Date(NOW) })

describe('saveVerdict', () => {
  it('adds an answer in the shape Chefboard reads and touches nothing else', async () => {
    const { db, service } = fakeDb({ reviews: [chefboardReview], weekPlan: { isPlanned: true } })
    const result = await ask(service, 'loved')

    expect(result.status).toBe(200)
    const [collection, id, patch, version] = db.updateDocumentIfUnchanged.mock.calls[0] as unknown as [
      string, string, { reviews: StoredReview[] }, string,
    ]
    expect([collection, id, version]).toEqual(['families/fam/recipeData', 'pie', 'v1'])
    expect(Object.keys(patch)).toEqual(['reviews'])
    expect(patch.reviews[0]).toEqual(chefboardReview)
    expect(patch.reviews[1]).toMatchObject({
      recipeId: 'pie', userId: 'emilio', userName: 'Emilio', outcome: 'loved', rating: 5, source: 'detail', createdAt: NOW,
    })
  })

  it('starts the family notes when the recipe has none', async () => {
    const { db, service } = fakeDb(null)
    await ask(service, 'ok')
    expect(db.setDocument).toHaveBeenCalledWith(
      'families/fam/recipeData', 'pie',
      { id: 'pie', reviews: [expect.objectContaining({ outcome: 'ok', rating: 4 })] },
      true,
    )
  })

  it('reads again when someone else answered at the same moment', async () => {
    const { db, service } = fakeDb({ reviews: [] })
    db.updateDocumentIfUnchanged.mockRejectedValueOnce(new FirestoreVersionConflictError())
    expect((await ask(service, 'loved')).status).toBe(200)
    expect(db.getDocumentWithVersion).toHaveBeenCalledTimes(2)
  })

  it('refuses another family’s recipe', async () => {
    const { db, service } = fakeDb({ reviews: [] }, 'someone-else')
    expect((await ask(service, 'loved')).status).toBe(403)
    expect(db.updateDocumentIfUnchanged).not.toHaveBeenCalled()
  })
})

describe('withVerdict', () => {
  const change = (verdict: 'loved' | null, userId = 'megan') =>
    withVerdict([chefboardReview], { recipeId: 'pie', userId, userName: 'Megan', verdict, now: NOW })

  it('changes an answer without losing its comment', () => {
    expect(change('loved')).toEqual([
      { ...chefboardReview, outcome: 'loved', rating: 5, updatedAt: NOW },
    ])
  })

  it('takes an answer back only when nothing else is on it', () => {
    expect(change(null)).toEqual([chefboardReview])
    const { comment: _comment, ...plain } = chefboardReview
    expect(
      withVerdict([plain], { recipeId: 'pie', userId: 'megan', userName: 'Megan', verdict: null, now: NOW }),
    ).toEqual([])
  })
})

describe('memberVerdicts', () => {
  it('counts each person once, by their latest answer, and reads old star ratings', () => {
    const older = { ...chefboardReview, id: 'x', outcome: 'disliked', createdAt: '2026-01-01T00:00:00.000Z' }
    const stars = { id: 's', userId: 'emilio', userName: 'Emilio', rating: 4, createdAt: '2026-02-01T00:00:00.000Z' }
    expect(memberVerdicts([older, chefboardReview, stars, null, 'junk'])).toEqual([
      { userId: 'megan', userName: 'Megan', verdict: 'ok' },
      { userId: 'emilio', userName: 'Emilio', verdict: 'ok' },
    ])
    expect(memberVerdicts(undefined)).toEqual([])
  })
})
