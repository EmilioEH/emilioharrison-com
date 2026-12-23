import { afterEach, describe, expect, it, vi } from 'vitest'

describe('authStore.initFromSession failure handling', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.resetModules()
    vi.doUnmock('$lib/firebase/client')
    vi.unstubAllGlobals()
  })

  it('settles ready=true, clears user, and preserves error when Firebase Auth is unavailable', async () => {
    const { authStore } = await import('./auth.svelte')
    await authStore.initFromSession({ uid: 'u-prod-1', email: 'emilio@example.com', name: 'Emilio' })

    expect(authStore.ready).toBe(true)
    expect(authStore.loading).toBe(false)
    expect(authStore.user).toBeNull()
    expect(authStore.familyId).toBeNull()
    expect(authStore.error).toBe('Firebase Auth is not configured for this environment.')
  })

  it('settles ready=true and surfaces API error when firebase-token returns 500', async () => {
    vi.resetModules()
    vi.doMock('$lib/firebase/client', () => ({
      auth: { currentUser: null },
      googleProvider: {},
      isTestModeActive: () => false,
      mealsApiUrl: (path: string) => `/protected/meals${path}`,
    }))
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: 'Failed to issue database token' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const { authStore } = await import('./auth.svelte')
    await authStore.initFromSession({
      uid: 'u-prod-2',
      email: 'emilio@example.com',
      name: 'Emilio',
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(authStore.ready).toBe(true)
    expect(authStore.loading).toBe(false)
    expect(authStore.user).toBeNull()
    expect(authStore.familyId).toBeNull()
    expect(authStore.error).toBe('Failed to issue database token')
  })
})
