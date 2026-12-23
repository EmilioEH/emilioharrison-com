import { generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { FirebaseRestService } from './firebase-rest'

function createStrictThisFetch(
  handler: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
): typeof fetch {
  return async function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
    if (this !== undefined && this !== globalThis) {
      throw new TypeError('Illegal invocation: function called with incorrect this reference')
    }
    return handler(input, init)
  }
}

describe('FirebaseRestService Cloudflare fetch receiver safety', () => {
  it('invokes fetch without a class instance receiver during token exchange and getDocument', async () => {
    const privateKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({
      type: 'pkcs8',
      format: 'pem',
    }) as string

    const strictFetch = createStrictThisFetch(async (input) => {
      const url = String(input)
      if (url === 'https://oauth.example.test/token') {
        return new Response(JSON.stringify({ access_token: 'tok-123', expires_in: 3600 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (url.includes('/documents/users/user-1')) {
        return new Response(
          JSON.stringify({
            name: 'projects/test-proj/databases/(default)/documents/users/user-1',
            fields: {
              familyId: { stringValue: 'fam-1' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      throw new Error(`Unexpected URL: ${url}`)
    })

    const service = new FirebaseRestService(
      {
        project_id: 'test-proj',
        client_email: 'sa@test-proj.iam.gserviceaccount.com',
        private_key: privateKey,
        token_uri: 'https://oauth.example.test/token',
      },
      { fetchImpl: strictFetch },
    )

    const userDoc = await service.getDocument<{ id: string; familyId: string }>('users', 'user-1')
    expect(userDoc).toEqual({ id: 'user-1', familyId: 'fam-1' })
  })

  it('supports explicit updateMask.fieldPaths, currentDocumentExists, and deleteNulls', async () => {
    const calls: Array<{ url: string; method?: string; body?: unknown }> = []
    const service = new FirebaseRestService(
      {
        project_id: 'test-proj',
        client_email: 'sa@test-proj.iam.gserviceaccount.com',
        private_key: 'unused',
        token_uri: 'https://oauth.example.test/token',
      },
      {
        fetchImpl: async (input, init) => {
          calls.push({
            url: String(input),
            method: init?.method,
            body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
          })
          return new Response(JSON.stringify({ name: String(input) }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        },
      },
    )

    // Inject cached token directly by setting private fields via cast for unit test isolation
    ;(service as unknown as { token: string; tokenExpiresAt: number }).token = 'tok-cached'
    ;(service as unknown as { token: string; tokenExpiresAt: number }).tokenExpiresAt =
      Math.floor(Date.now() / 1000) + 3600

    await service.updateDocument(
      'families/fam-1/meta',
      'recipeIndex',
      {
        lastSyncedAt: '2026-12-23T00:00:00.000Z',
        recipes: { 'rec-1': { id: 'rec-1', title: 'Soup' } },
      },
      {
        fieldPaths: ['lastSyncedAt', 'recipes.`rec-1`'],
        currentDocumentExists: true,
      },
    )

    const indexUrl = new URL(calls[0].url)
    expect(calls[0].method).toBe('PATCH')
    expect(indexUrl.searchParams.getAll('updateMask.fieldPaths')).toEqual([
      'lastSyncedAt',
      'recipes.`rec-1`',
    ])
    expect(indexUrl.searchParams.get('currentDocument.exists')).toBe('true')
    expect(calls[0].body).toEqual({
      fields: {
        lastSyncedAt: { stringValue: '2026-12-23T00:00:00.000Z' },
        recipes: {
          mapValue: {
            fields: {
              'rec-1': {
                mapValue: {
                  fields: {
                    id: { stringValue: 'rec-1' },
                    title: { stringValue: 'Soup' },
                  },
                },
              },
            },
          },
        },
      },
    })

    await service.updateDocument(
      'recipes',
      'rec-1',
      {
        normalizationStatus: 'complete',
        normalizationError: null,
        normalizationClaimedAt: null,
      },
      { deleteNulls: true },
    )

    const recipeUrl = new URL(calls[1].url)
    expect(recipeUrl.searchParams.getAll('updateMask.fieldPaths')).toEqual([
      'normalizationStatus',
      'normalizationError',
      'normalizationClaimedAt',
    ])
    expect(recipeUrl.searchParams.has('currentDocument.exists')).toBe(false)
    expect(calls[1].body).toEqual({
      fields: {
        normalizationStatus: { stringValue: 'complete' },
      },
    })
  })
})
