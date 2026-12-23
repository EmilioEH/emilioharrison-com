import type { SessionPayload } from '$lib/server/session'

declare global {
  namespace App {
    interface Locals {
      session: SessionPayload | null
    }

    interface Platform {
      env: {
        SESSION?: KVNamespace
        SESSION_SECRET?: string
        FIREBASE_SERVICE_ACCOUNT?: string
        FIREBASE_STORAGE_BUCKET?: string
        GEMINI_API_KEY?: string
        PUBLIC_FIREBASE_API_KEY?: string
        ALLOWED_EMAILS?: string
        ADMIN_EMAILS?: string
        PUBLIC_TEST_MODE?: string
        [key: string]: unknown
      }
      cf?: IncomingRequestCfProperties
      context?: ExecutionContext
    }
  }
}

export {}
