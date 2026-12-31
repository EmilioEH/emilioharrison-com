/* eslint-disable @typescript-eslint/no-explicit-any */
import { getEnv } from './env'

export interface ServiceAccount {
  project_id: string
  client_email: string
  private_key: string
  token_uri: string
}

interface CachedToken {
  token: string
  expiresAt: number
}

const TOKEN_KV_TTL_BUFFER_SECONDS = 300
const TOKEN_KV_MIN_TTL_SECONDS = 60

const base64UrlEncode = (str: string): string =>
  btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const base64UrlEncodeBuffer = (buf: ArrayBuffer): string =>
  base64UrlEncode(String.fromCharCode(...new Uint8Array(buf)))

function parsePrivateKeyBinary(rawPem: string): Uint8Array<ArrayBuffer> {
  const normalized = rawPem.replace(/\\n/g, '\n')
  const pem = normalized
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s/g, '')
  const raw = atob(pem)
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i)
  }
  return out
}

export interface FirebaseRestOptions {
  kv?: KVNamespace | null
  fetchImpl?: typeof fetch
}

/** Thrown when a save asked for an exact document version and someone changed it in between. */
export class FirestoreVersionConflictError extends Error {
  constructor() {
    super('The document changed since it was read')
    this.name = 'FirestoreVersionConflictError'
  }
}

export interface FirestoreWriteOptions {
  deleteNulls?: boolean
  fieldPaths?: readonly string[]
  currentDocumentExists?: boolean
}

/**
 * Lightweight Cloudflare-compatible Firebase REST client (Firestore + Storage + custom tokens).
 * Mirrors `apps/recipes/src/lib/firebase-rest.ts` without global mutable request context.
 */
export class FirebaseRestService {
  private serviceAccount: ServiceAccount
  private kv: KVNamespace | null
  private fetchImpl: typeof fetch
  private token: string | null = null
  private tokenExpiresAt = 0
  public projectId: string

  constructor(serviceAccount: ServiceAccount, options: FirebaseRestOptions = {}) {
    this.serviceAccount = serviceAccount
    this.kv = options.kv ?? null
    const rawFetch = options.fetchImpl ?? fetch
    this.fetchImpl = (input, init) => rawFetch(input, init)
    this.projectId = serviceAccount.project_id
  }

  private tokenCacheKey(): string {
    return `firestore_access_token:${this.projectId}`
  }

  private async signJwt(unsignedToken: string): Promise<string> {
    const key = await crypto.subtle.importKey(
      'pkcs8',
      parsePrivateKeyBinary(this.serviceAccount.private_key),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const signature = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      key,
      new TextEncoder().encode(unsignedToken),
    )
    return `${unsignedToken}.${base64UrlEncodeBuffer(signature)}`
  }

  private async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000)
    if (this.token && this.tokenExpiresAt > now + 30) {
      return this.token
    }

    if (this.kv) {
      try {
        const cached = await this.kv.get<CachedToken>(this.tokenCacheKey(), 'json')
        if (cached?.token && cached.expiresAt > now + 30) {
          this.token = cached.token
          this.tokenExpiresAt = cached.expiresAt
          return this.token
        }
      } catch {
        // Fall through to minting a fresh token
      }
    }

    const header = { alg: 'RS256', typ: 'JWT' }
    const claimSet = {
      iss: this.serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: this.serviceAccount.token_uri || 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    }

    const unsignedToken = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(claimSet))}`
    const jwt = await this.signJwt(unsignedToken)

    const params = new URLSearchParams()
    params.append('grant_type', 'urn:ietf:params:oauth:grant-type:jwt-bearer')
    params.append('assertion', jwt)

    const res = await this.fetchImpl(
      this.serviceAccount.token_uri || 'https://oauth2.googleapis.com/token',
      { method: 'POST', body: params },
    )
    if (!res.ok) {
      throw new Error(`Failed to get access token: ${await res.text()}`)
    }

    const data = (await res.json()) as { access_token: string; expires_in: number }
    this.token = data.access_token
    this.tokenExpiresAt = now + data.expires_in

    if (this.kv && this.token) {
      const ttl = Math.max(TOKEN_KV_MIN_TTL_SECONDS, data.expires_in - TOKEN_KV_TTL_BUFFER_SECONDS)
      try {
        await this.kv.put(
          this.tokenCacheKey(),
          JSON.stringify({ token: this.token, expiresAt: this.tokenExpiresAt }),
          { expirationTtl: ttl },
        )
      } catch {
        // Non-fatal cache write failure
      }
    }

    return this.token
  }

  /**
   * Executes a Firestore structured query via `:runQuery`.
   *
   * Note: Firestore REST `:runQuery` projects fields via `structuredQuery.select.fields`
   * (whereas `documents.get`/`list` use `mask.fieldPaths`).
   */
  async runQuery<T = any>(
    collectionId: string,
    filter: { field: string; op: 'EQUAL' | 'IN'; value: unknown },
    options?: { limit?: number; select?: readonly string[] },
  ): Promise<T[]> {
    const token = await this.getAccessToken()
    const url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents:runQuery`

    const where =
      filter.op === 'EQUAL' && filter.value === null
        ? { unaryFilter: { field: { fieldPath: filter.field }, op: 'IS_NULL' } }
        : {
            fieldFilter: {
              field: { fieldPath: filter.field },
              op: filter.op,
              value: this.toFirestoreValue(filter.value),
            },
          }

    const structuredQuery: Record<string, any> = { from: [{ collectionId }], where }
    if (options?.limit) {
      structuredQuery.limit = options.limit
    }
    if (options?.select && options.select.length > 0) {
      structuredQuery.select = {
        fields: options.select.map((fieldPath) => ({ fieldPath })),
      }
    }

    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ structuredQuery }),
    })

    if (!res.ok) {
      throw new Error(`Firestore QUERY failed: ${await res.text()}`)
    }

    const data = (await res.json()) as Array<{ document?: any }>
    if (!Array.isArray(data)) return []

    return data.filter((row) => row.document).map((row) => this.mapFirestoreDoc(row.document)) as T[]
  }

  async getDocument<T = any>(collection: string, id: string): Promise<T | null> {
    const found = await this.getDocumentWithVersion<T>(collection, id)
    return found ? found.data : null
  }

  /** Like `getDocument`, plus the version stamp that `updateDocumentIfUnchanged` needs. */
  async getDocumentWithVersion<T = any>(
    collection: string,
    id: string,
  ): Promise<{ data: T; updateTime: string } | null> {
    const token = await this.getAccessToken()
    const url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`

    const res = await this.fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Firestore GET DOC failed: ${res.statusText}`)

    const doc = (await res.json()) as { updateTime?: string }
    return { data: this.mapFirestoreDoc(doc) as T, updateTime: doc.updateTime ?? '' }
  }

  /** Reads several documents at once, with their versions. Ones that don't exist are left out. */
  async getDocumentsWithVersion<T = any>(
    collection: string,
    ids: readonly string[],
    fieldPaths?: readonly string[],
  ): Promise<Array<{ data: T; updateTime: string }>> {
    if (ids.length === 0) return []
    const token = await this.getAccessToken()
    const root = `projects/${this.projectId}/databases/(default)/documents`
    const res = await this.fetchImpl(`https://firestore.googleapis.com/v1/${root}:batchGet`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documents: ids.map((id) => `${root}/${collection}/${id}`),
        ...(fieldPaths ? { mask: { fieldPaths } } : {}),
      }),
    })
    if (!res.ok) throw new Error(`Firestore BATCH GET failed: ${await res.text()}`)

    const rows = (await res.json()) as Array<{ found?: any }>
    return rows
      .filter((row) => row.found)
      .map(({ found }) => ({ data: this.mapFirestoreDoc(found) as T, updateTime: found.updateTime ?? '' }))
  }

  /** Removes one document. Fine when it is already gone. */
  async deleteDocument(collection: string, id: string): Promise<void> {
    const token = await this.getAccessToken()
    const url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`
    const res = await this.fetchImpl(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok && res.status !== 404) throw new Error(`Firestore DELETE failed: ${await res.text()}`)
  }

  async setDocument(
    collection: string,
    id: string,
    data: any,
    merge = false,
    options: FirestoreWriteOptions = {},
  ): Promise<any> {
    const token = await this.getAccessToken()
    let url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`

    const body =
      merge && options.deleteNulls
        ? Object.fromEntries(Object.entries(data ?? {}).filter(([, v]) => v !== null))
        : data
    const fields = this.toFirestoreFields(body)

    if (merge) {
      const params = new URLSearchParams()
      const maskPaths = options.fieldPaths ?? Object.keys(data ?? {})
      maskPaths.forEach((key) => params.append('updateMask.fieldPaths', key))
      if (options.currentDocumentExists === true) {
        params.append('currentDocument.exists', 'true')
      }
      const qs = params.toString()
      if (qs) url += `?${qs}`
    }

    const res = await this.fetchImpl(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    })

    if (!res.ok) {
      throw new Error(`Firestore SET failed: ${await res.text()}`)
    }

    return await res.json()
  }

  async updateDocument(
    collection: string,
    id: string,
    data: any,
    options?: FirestoreWriteOptions,
  ): Promise<any> {
    return this.setDocument(collection, id, data, true, options)
  }

  /**
   * Updates the given fields only when the document is still the version that
   * `getDocumentWithVersion` returned, and throws `FirestoreVersionConflictError` when somebody
   * saved in between. `null` removes a field. Without a version, the document must not exist yet.
   *
   * `alsoSave` documents are written in the same go: either everything is saved or nothing is.
   */
  async updateDocumentIfUnchanged(
    collection: string,
    id: string,
    data: Record<string, unknown>,
    updateTime: string | null,
    alsoSave: ReadonlyArray<{ collection: string; id: string; data: Record<string, unknown> }> = [],
  ): Promise<void> {
    const token = await this.getAccessToken()
    const root = `projects/${this.projectId}/databases/(default)/documents`
    const present = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== null))

    const res = await this.fetchImpl(`https://firestore.googleapis.com/v1/${root}:commit`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        writes: [
          {
            update: { name: `${root}/${collection}/${id}`, fields: this.toFirestoreFields(present) },
            updateMask: { fieldPaths: Object.keys(data) },
            currentDocument: updateTime === null ? { exists: false } : { updateTime },
          },
          ...alsoSave.map((other) => ({
            update: {
              name: `${root}/${other.collection}/${other.id}`,
              fields: this.toFirestoreFields(other.data),
            },
          })),
        ],
      }),
    })
    if (res.ok) return

    const message = await res.text()
    if (/FAILED_PRECONDITION|ABORTED|ALREADY_EXISTS/.test(message)) throw new FirestoreVersionConflictError()
    throw new Error(`Firestore COMMIT failed: ${message}`)
  }

  async uploadFile(
    bucketName: string,
    path: string,
    data: Uint8Array | ArrayBuffer,
    contentType: string,
  ): Promise<any> {
    const token = await this.getAccessToken()
    const url = `https://storage.googleapis.com/upload/storage/v1/b/${bucketName}/o?uploadType=media&name=${encodeURIComponent(path)}`

    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': contentType,
      },
      body: data as BodyInit,
    })

    if (!res.ok) throw new Error(`Storage UPLOAD failed: ${res.statusText}`)
    return await res.json()
  }

  async downloadFile(bucketName: string, path: string): Promise<ArrayBuffer | null> {
    const token = await this.getAccessToken()
    const url = `https://storage.googleapis.com/storage/v1/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media`

    const res = await this.fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Storage DOWNLOAD failed: ${res.statusText}`)
    return await res.arrayBuffer()
  }

  async getFileMetadata(bucketName: string, path: string): Promise<any | null> {
    const token = await this.getAccessToken()
    const url = `https://storage.googleapis.com/storage/v1/b/${bucketName}/o/${encodeURIComponent(path)}`

    const res = await this.fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Storage METADATA failed: ${res.statusText}`)
    return await res.json()
  }

  async createCustomToken(uid: string, claims?: Record<string, any>): Promise<string> {
    const now = Math.floor(Date.now() / 1000)
    const header = { alg: 'RS256', typ: 'JWT' }
    const payload: Record<string, any> = {
      iss: this.serviceAccount.client_email,
      sub: this.serviceAccount.client_email,
      aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      iat: now,
      exp: now + 3600,
      uid,
      ...(claims ? { claims } : {}),
    }

    const unsignedToken = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`
    return this.signJwt(unsignedToken)
  }

  private mapFirestoreDoc(doc: any): any {
    const id = doc.name.split('/').pop()
    const data = this.fromFirestoreFields(doc.fields)
    return { id, ...data }
  }

  private fromFirestoreFields(fields: any): any {
    if (!fields) return {}
    const obj: Record<string, any> = {}
    for (const [key, val] of Object.entries(fields)) {
      obj[key] = this.fromFirestoreValue(val)
    }
    return obj
  }

  private fromFirestoreValue(val: any): any {
    if (!val || typeof val !== 'object') return undefined
    if (val.stringValue !== undefined) return val.stringValue
    if (val.integerValue !== undefined) return Number(val.integerValue)
    if (val.doubleValue !== undefined) return Number(val.doubleValue)
    if (val.booleanValue !== undefined) return val.booleanValue
    if (val.timestampValue !== undefined) return val.timestampValue
    if (val.arrayValue !== undefined) {
      return (val.arrayValue.values || []).map((entry: any) => this.fromFirestoreValue(entry))
    }
    if (val.mapValue !== undefined) {
      return this.fromFirestoreFields(val.mapValue.fields)
    }
    if (val.nullValue !== undefined) return null
    return Object.values(val)[0]
  }

  private toFirestoreFields(obj: any, inArray = false): Record<string, any> {
    const fields: Record<string, any> = {}
    for (const [key, val] of Object.entries(obj ?? {})) {
      if (val === undefined) continue
      fields[key] = this.toFirestoreValue(val, inArray)
    }
    return fields
  }

  private toFirestoreNumber(val: number): any {
    if (Number.isNaN(val)) return { doubleValue: 'NaN' }
    if (val === Infinity) return { doubleValue: 'Infinity' }
    if (val === -Infinity) return { doubleValue: '-Infinity' }
    if (Number.isInteger(val)) return { integerValue: String(val) }
    return { doubleValue: val }
  }

  private toFirestoreValue(val: any, inArray = false): any {
    if (val === null || val === undefined) return { nullValue: null }
    if (typeof val === 'string') return { stringValue: val }
    if (typeof val === 'number') return this.toFirestoreNumber(val)
    if (typeof val === 'boolean') return { booleanValue: val }
    if (Array.isArray(val)) {
      if (inArray) {
        return { stringValue: JSON.stringify(val) }
      }
      return { arrayValue: { values: val.map((entry: any) => this.toFirestoreValue(entry, true)) } }
    }
    if (typeof val === 'object') {
      if (val instanceof Date) return { timestampValue: val.toISOString() }
      return { mapValue: { fields: this.toFirestoreFields(val, false) } }
    }
    return { stringValue: String(val) }
  }
}

export function getFirebaseDb(platform?: App.Platform): FirebaseRestService {
  const raw = getEnv(platform, 'FIREBASE_SERVICE_ACCOUNT')
  if (!raw) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured')
  }
  let serviceAccount: ServiceAccount
  try {
    serviceAccount = JSON.parse(raw) as ServiceAccount
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT contains invalid JSON')
  }
  return new FirebaseRestService(serviceAccount, { kv: platform?.env?.SESSION ?? null })
}

export function getStorageBucketName(projectId: string, platform?: App.Platform): string {
  return getEnv(platform, 'FIREBASE_STORAGE_BUCKET') || `${projectId}.firebasestorage.app`
}

export async function resolveUserFamilyId(
  db: FirebaseRestService,
  uid: string,
  platform?: App.Platform,
): Promise<string | null> {
  const isTestMode =
    import.meta.env?.PUBLIC_TEST_MODE === 'true' ||
    getEnv(platform, 'PUBLIC_TEST_MODE') === 'true'
  if (isTestMode && uid === 'TestUser') {
    return 'test-family-id'
  }
  const userDoc = await db.getDocument<{ familyId?: string | null }>('users', uid)
  return userDoc?.familyId ?? null
}
