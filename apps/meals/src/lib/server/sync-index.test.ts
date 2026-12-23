import { describe, expect, it, vi } from 'vitest'
import { FirebaseRestService } from './firebase-rest'
import { RECIPE_INDEX_SELECT_FIELDS, syncFamilyRecipeIndex } from './sync-index'

describe('sync-index', () => {
  it('queries only familyId == userFamilyId with field projection omitting versions and writes recipeIndex', async () => {
    const recorded: Array<{ url: string; method: string; body?: unknown }> = []

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
      recorded.push({ url, method, body })

      if (url.endsWith(':runQuery')) {
        return new Response(
          JSON.stringify([
            {
              document: {
                name: 'projects/test-proj/databases/(default)/documents/recipes/r1',
                fields: {
                  title: { stringValue: 'Weeknight Dal' },
                  protein: { stringValue: 'Vegetarian' },
                  prepTime: { integerValue: '10' },
                  cookTime: { integerValue: '25' },
                  thumbUrl: { stringValue: '/protected/meals/api/uploads/dal-thumb.jpg' },
                  equipment: { arrayValue: { values: [{ stringValue: 'Dutch oven' }] } },
                  tags: { arrayValue: { values: [{ stringValue: 'Vegetarian' }] } },
                  ingredients: {
                    arrayValue: {
                      values: [
                        {
                          mapValue: {
                            fields: {
                              name: { stringValue: 'Red Lentils' },
                              amount: { stringValue: '1 cup' },
                            },
                          },
                        },
                      ],
                    },
                  },
                  normalizationStatus: { stringValue: 'complete' },
                  updatedAt: { stringValue: '2026-12-20T00:00:00.000Z' },
                },
              },
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }

      if (url.includes('/families/fam-42/meta/recipeIndex') && method === 'PATCH') {
        return new Response(JSON.stringify({ name: url }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }

      return new Response('unexpected', { status: 500 })
    })

    const db = new FirebaseRestService(
      {
        project_id: 'test-proj',
        client_email: 'svc@test-proj.iam.gserviceaccount.com',
        private_key: 'unused-with-preloaded-token',
        token_uri: 'https://oauth2.googleapis.com/token',
      },
      { fetchImpl: fetchMock },
    )
    // Inject an active cached token so unit tests do not perform RSA OAuth exchange.
    vi.spyOn(db as unknown as { getAccessToken: () => Promise<string> }, 'getAccessToken').mockResolvedValue(
      'fake-token',
    )

    const result = await syncFamilyRecipeIndex(db, 'fam-42')

    expect(result.count).toBe(1)
    expect(result.lastSyncedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)

    const queryCall = recorded.find((r) => r.url.endsWith(':runQuery'))
    expect(queryCall).toBeDefined()
    const sq = (queryCall!.body as { structuredQuery: Record<string, unknown> }).structuredQuery
    expect(sq.from).toEqual([{ collectionId: 'recipes' }])
    expect(sq.where).toEqual({
      fieldFilter: {
        field: { fieldPath: 'familyId' },
        op: 'EQUAL',
        value: { stringValue: 'fam-42' },
      },
    })

    // Firestore REST :runQuery uses structuredQuery.select.fields for field projection
    // (equivalent to mask.fieldPaths on documents.get/list).
    const projectedFields = (sq.select as { fields: Array<{ fieldPath: string }> }).fields.map(
      (f) => f.fieldPath,
    )
    expect(projectedFields).not.toContain('versions')
    expect(projectedFields).toContain('protein')
    expect(projectedFields).toEqual([...RECIPE_INDEX_SELECT_FIELDS])

    const patchCall = recorded.find(
      (r) => r.method === 'PATCH' && r.url.includes('/families/fam-42/meta/recipeIndex'),
    )
    expect(patchCall).toBeDefined()
    const writtenFields = (patchCall!.body as { fields: Record<string, unknown> }).fields
    expect(writtenFields.lastSyncedAt).toEqual({ stringValue: result.lastSyncedAt })
    const recipesMap = (
      writtenFields.recipes as { mapValue: { fields: Record<string, { mapValue: { fields: Record<string, unknown> } }> } }
    ).mapValue.fields
    expect(recipesMap.r1.mapValue.fields.title).toEqual({ stringValue: 'Weeknight Dal' })
    expect(recipesMap.r1.mapValue.fields.protein).toEqual({ stringValue: 'Vegetarian' })
    expect(recipesMap.r1.mapValue.fields.totalMinutes).toEqual({ integerValue: '35' })
    expect(recipesMap.r1.mapValue.fields.ingredientNames).toEqual({
      arrayValue: { values: [{ stringValue: 'red lentils' }] },
    })
  })

  it('writes an empty recipeIndex map when a household has no recipes', async () => {
    const db = {
      runQuery: vi.fn(async () => []),
      setDocument: vi.fn(async () => ({})),
    } as unknown as FirebaseRestService

    const result = await syncFamilyRecipeIndex(db, 'fam-empty')
    expect(result.count).toBe(0)
    expect(db.setDocument).toHaveBeenCalledWith(
      'families/fam-empty/meta',
      'recipeIndex',
      expect.objectContaining({
        lastSyncedAt: result.lastSyncedAt,
        recipes: {},
      }),
    )
  })
})
