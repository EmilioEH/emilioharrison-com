import {
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { invalidateAll } from '$app/navigation'
import {
  auth,
  googleProvider,
  isTestModeActive,
  mealsApiUrl,
  type AuthUser,
} from '$lib/firebase/client'
import { TEST_FAMILY_ID, TEST_USER } from '$lib/firebase/test-fixtures'

export interface SessionSnapshot {
  uid: string
  email?: string
  name?: string
}

function formatAuthError(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = String((err as { code?: unknown }).code ?? '')
    if (code === 'auth/popup-closed-by-user') return 'Sign-in was canceled before finishing.'
    if (code === 'auth/popup-blocked') {
      return 'Your browser blocked the sign-in window. Please allow pop-ups and try again.'
    }
    if (code === 'auth/network-request-failed') {
      return 'Could not reach the sign-in service. Check your connection and try again.'
    }
  }
  return err instanceof Error ? err.message : 'Sign-in failed. Please try again.'
}

function waitForFirebaseUser(expectedUid: string, timeoutMs = 8000): Promise<void> {
  if (!auth) return Promise.resolve()
  if (auth.currentUser?.uid === expectedUid) return Promise.resolve()
  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      unsubscribe()
      reject(new Error('Timed out finishing sign-in. Please refresh and try again.'))
    }, timeoutMs)
    const unsubscribe = onAuthStateChanged(auth!, (fbUser) => {
      if (!settled && fbUser?.uid === expectedUid) {
        settled = true
        clearTimeout(timer)
        unsubscribe()
        resolve()
      }
    })
  })
}

let user = $state<AuthUser | null>(null)
let familyId = $state<string | null>(null)
let ready = $state<boolean>(false)
let loading = $state<boolean>(false)
let error = $state<string | null>(null)

let syncingForUid: string | null = null
let activeSyncPromise: Promise<void> | null = null

async function initFromSession(session: SessionSnapshot | null): Promise<void> {
  error = null

  if (!session) {
    user = null
    familyId = null
    ready = true
    syncingForUid = null
    return
  }

  if (isTestModeActive()) {
    user = {
      uid: session.uid,
      email: session.email ?? TEST_USER.email,
      name: session.name ?? TEST_USER.displayName,
      photoURL: TEST_USER.photoURL,
      familyId: TEST_FAMILY_ID,
    }
    familyId = TEST_FAMILY_ID
    ready = true
    return
  }

  // Already initialized and authenticated for this exact user.
  if (ready && user?.uid === session.uid && auth?.currentUser?.uid === session.uid) {
    return
  }

  // Deduplicate concurrent init calls for the same session UID.
  if (activeSyncPromise && syncingForUid === session.uid) {
    return activeSyncPromise
  }

  syncingForUid = session.uid
  ready = false
  loading = true

  activeSyncPromise = (async () => {
    try {
      if (!auth) {
        throw new Error('Firebase Auth is not configured for this environment.')
      }

      const response = await fetch(mealsApiUrl('/api/auth/firebase-token'), {
        credentials: 'include',
      })

      if (response.status === 401) {
        user = null
        familyId = null
        ready = true
        return
      }

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(body?.error || `Failed to authorize session (${response.status})`)
      }

      const payload = (await response.json()) as {
        token: string
        uid: string
        familyId: string | null
      }

      if (auth.currentUser?.uid !== payload.uid) {
        await signInWithCustomToken(auth, payload.token)
        await waitForFirebaseUser(payload.uid)
      }

      user = {
        uid: payload.uid,
        email: session.email,
        name: session.name || session.email || 'Household Member',
        photoURL: auth.currentUser?.photoURL ?? undefined,
        familyId: payload.familyId ?? null,
      }
      familyId = payload.familyId ?? null
      ready = true
    } catch (err) {
      error = formatAuthError(err)
      user = null
      familyId = null
      ready = true
    } finally {
      loading = false
      if (syncingForUid === session.uid) {
        activeSyncPromise = null
        syncingForUid = null
      }
    }
  })()

  return activeSyncPromise
}

async function signInWithGoogle(): Promise<void> {
  error = null
  loading = true

  try {
    if (isTestModeActive()) {
      if (typeof document !== 'undefined') {
        document.cookie = `site_user=${TEST_USER.id}; path=/; max-age=86400; SameSite=Lax`
        document.cookie = `site_username=${encodeURIComponent(TEST_USER.displayName)}; path=/; max-age=86400; SameSite=Lax`
      }
      user = {
        uid: TEST_USER.id,
        email: TEST_USER.email,
        name: TEST_USER.displayName,
        familyId: TEST_FAMILY_ID,
      }
      familyId = TEST_FAMILY_ID
      ready = true
      await invalidateAll()
      return
    }

    if (!auth) {
      throw new Error('Firebase Auth is not configured for this environment.')
    }

    const credential = await signInWithPopup(auth, googleProvider)
    const idToken = await credential.user.getIdToken()

    const response = await fetch(mealsApiUrl('/api/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ idToken }),
    })

    const data = (await response.json().catch(() => null)) as {
      user?: { uid: string; email?: string; name: string; familyId: string | null }
      details?: string
      error?: string
    } | null

    if (!response.ok || !data?.user) {
      await firebaseSignOut(auth).catch(() => {})
      throw new Error(data?.details || data?.error || 'Could not complete sign-in.')
    }

    user = {
      uid: data.user.uid,
      email: data.user.email,
      name: data.user.name,
      photoURL: credential.user.photoURL ?? undefined,
      familyId: data.user.familyId ?? null,
    }
    familyId = data.user.familyId ?? null
    ready = true

    await invalidateAll()
  } catch (err) {
    error = formatAuthError(err)
  } finally {
    loading = false
  }
}

async function signOut(): Promise<void> {
  error = null
  loading = true

  try {
    await fetch(mealsApiUrl('/api/auth/logout'), {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {})

    if (isTestModeActive() && typeof document !== 'undefined') {
      document.cookie = 'site_user=; path=/; max-age=0; SameSite=Lax'
      document.cookie = 'site_username=; path=/; max-age=0; SameSite=Lax'
    }

    if (auth && !isTestModeActive()) {
      await firebaseSignOut(auth).catch(() => {})
    }

    user = null
    familyId = null
    ready = true
    await invalidateAll()
  } finally {
    loading = false
  }
}

export const authStore = {
  get user() {
    return user
  },
  get familyId() {
    return familyId
  },
  get ready() {
    return ready
  },
  get loading() {
    return loading
  },
  get error() {
    return error
  },
  initFromSession,
  signInWithGoogle,
  signOut,
}
