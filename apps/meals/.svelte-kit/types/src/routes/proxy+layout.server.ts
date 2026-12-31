// @ts-nocheck
import type { LayoutServerLoad } from './$types'
import { getEnv } from '$lib/server/env'

export const load = async ({ locals, platform }: Parameters<LayoutServerLoad>[0]) => {
  const apiKey = getEnv(platform, 'PUBLIC_FIREBASE_API_KEY')
  const firebaseConfig = apiKey
    ? {
        apiKey,
        authDomain: getEnv(platform, 'PUBLIC_FIREBASE_AUTH_DOMAIN') || undefined,
        projectId: getEnv(platform, 'PUBLIC_FIREBASE_PROJECT_ID') || undefined,
        storageBucket: getEnv(platform, 'PUBLIC_FIREBASE_STORAGE_BUCKET') || undefined,
        messagingSenderId: getEnv(platform, 'PUBLIC_FIREBASE_MESSAGING_SENDER_ID') || undefined,
        appId: getEnv(platform, 'PUBLIC_FIREBASE_APP_ID') || undefined,
      }
    : null

  return {
    session: locals.session,
    testMode: getEnv(platform, 'PUBLIC_TEST_MODE') === 'true',
    firebaseConfig,
  }
}
