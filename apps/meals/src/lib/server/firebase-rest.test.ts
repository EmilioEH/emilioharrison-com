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
})
