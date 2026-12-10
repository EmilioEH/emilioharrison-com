/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ServiceAccount } from './types'
import { getRequestContext } from './request-context'

// Helper to base64url encode
const base64UrlEncode = (str: string) => {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const base64UrlEncodeBuffer = (buf: ArrayBuffer) => {
  return base64UrlEncode(String.fromCharCode(...new Uint8Array(buf)))
}

/**
 * OAuth access tokens minted for the service account are valid for `expires_in` seconds
 * (Google's Firestore/Storage tokens are typically ~3600s) — this buffer makes the *KV* cache
 * entry expire well before the token's real expiry, so a Worker isolate can never read back a
 * token from KV that Google has already invalidated (or is about to, mid-request). The in-memory
 * check in `getAccessToken` uses a much smaller 30s buffer since it's re-checked on every call
 * within the same isolate; KV reads cross isolate/region boundaries and can be briefly stale
 * (eventual consistency), so this buffer is intentionally larger.
 */
const TOKEN_KV_TTL_BUFFER_SECONDS = 300
const TOKEN_KV_MIN_TTL_SECONDS = 60 // Cloudflare KV's own floor for `expirationTtl`.

interface CachedToken {
  token: string
  expiresAt: number
}

/**
 * CUSTOM FIREBASE REST SERVICE
 *
 * IMPORTANT FOR AGENTS: This is NOT the standard 'firebase-admin' or 'firebase' SDK.
 * It is a lightweight REST implementation for Cloudflare Compatibility.
 *
 * - Use 'uploadFile(bucket, path, data, type)' NOT 'file().save()'.
 * - Use 'getCollection()', 'getDocument()', 'createDocument()', etc.
 * - Always check the method signatures below before using.
 */
export class FirebaseRestService {
  private serviceAccount: ServiceAccount
  private token: string | null = null
  private tokenExpiresAt: number = 0
  public projectId: string

  constructor(serviceAccount: ServiceAccount) {
    this.serviceAccount = serviceAccount
    this.projectId = serviceAccount.project_id
  }

  private async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000)
    if (this.token && this.tokenExpiresAt > now + 30) {
      return this.token
    }

    // Cross-isolate cache (see PERFORMANCE-PLAN.md P6+P7): a cold Worker isolate has no
    // in-memory token, but a *different* isolate may have minted one recently. Check the
    // `SESSION` KV binding before paying for a fresh JWT-sign + OAuth-exchange round trip.
    const kv = this.getSessionKv()
    if (kv) {
      try {
        const cached = await kv.get<CachedToken>(this.tokenCacheKey(), 'json')
        if (cached?.token && cached.expiresAt > now + 30) {
          this.token = cached.token
          this.tokenExpiresAt = cached.expiresAt
          return this.token
        }
      } catch (e) {
        // KV unavailable/misconfigured (e.g. local dev without the binding) — fall through to
        // minting a fresh token exactly as before this cache existed.
        console.warn('[FirebaseRestService] KV token cache read failed, minting a new token', e)
      }
    }

    const alg = 'RS256'
    const header = { alg, typ: 'JWT' }
    const claimSet = {
      iss: this.serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: this.serviceAccount.token_uri,
      exp: now + 3600,
      iat: now,
    }

    const encodedHeader = base64UrlEncode(JSON.stringify(header))
    const encodedClaimSet = base64UrlEncode(JSON.stringify(claimSet))
    const unsignedToken = `${encodedHeader}.${encodedClaimSet}`

    // Parse Private Key (PEM to CryptoKey)
    // Basic PEM parsing
    const pem = this.serviceAccount.private_key
      .replace(/-----BEGIN PRIVATE KEY-----/, '')
      .replace(/-----END PRIVATE KEY-----/, '')
      .replace(/\s/g, '')

    const binaryKey = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0))

    const key = await crypto.subtle.importKey(
      'pkcs8',
      binaryKey,
      {
        name: 'RSASSA-PKCS1-v1_5',
        hash: 'SHA-256',
      },
      false,
      ['sign'],
    )

    const signature = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      key,
      new TextEncoder().encode(unsignedToken),
    )

    const jwt = `${unsignedToken}.${base64UrlEncodeBuffer(signature)}`

    // Exchange JWT for Access Token
    const params = new URLSearchParams()
    params.append('grant_type', 'urn:ietf:params:oauth:grant-type:jwt-bearer')
    params.append('assertion', jwt)

    const res = await fetch(this.serviceAccount.token_uri, {
      method: 'POST',
      body: params,
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Failed to get access token: ${text}`)
    }

    const data = await res.json()
    this.token = data.access_token
    this.tokenExpiresAt = now + data.expires_in

    if (kv && this.token) {
      // TTL is deliberately shorter than the token's real remaining lifetime (see
      // TOKEN_KV_TTL_BUFFER_SECONDS above) — never log `this.token`/`data` here.
      const ttl = Math.max(TOKEN_KV_MIN_TTL_SECONDS, data.expires_in - TOKEN_KV_TTL_BUFFER_SECONDS)
      try {
        await kv.put(
          this.tokenCacheKey(),
          JSON.stringify({ token: this.token, expiresAt: this.tokenExpiresAt } as CachedToken),
          { expirationTtl: ttl },
        )
      } catch (e) {
        console.warn('[FirebaseRestService] Failed to write token to KV cache', e)
      }
    }

    return this.token!
  }

  /** Reads the `SESSION` KV binding from the current request context, if any (see
   * `firebase-server.ts`'s `getServiceAccount()` for the same request-context-fallback pattern).
   * Returns `null` in any environment where it isn't available (local dev without the binding,
   * a request that never set the context, etc.) so callers can gracefully skip the cache. */
  private getSessionKv(): import('@cloudflare/workers-types').KVNamespace | null {
    try {
      const context = getRequestContext()
      const env = (context as any)?.locals?.runtime?.env
      return env?.SESSION ?? null
    } catch {
      return null
    }
  }

  private tokenCacheKey(): string {
    return `firestore_access_token:${this.projectId}`
  }

  // --- Firestore ---

  async getCollection<T = any>(
    collection: string,
    orderByField?: string,
    direction: 'ASC' | 'DESC' = 'DESC',
  ) {
    const token = await this.getAccessToken()
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}`

    let allDocuments: any[] = []
    let nextPageToken: string | undefined = undefined
    let pageCount = 0
    const MAX_PAGES = 50 // Safety limit ~1000-10000 docs depending on pageSize default

    let effectiveOrderByField = orderByField
    let orderedQueryFailed = false

    do {
      let result: { documents: any[]; nextPageToken?: string } | null = null

      try {
        result = await this.fetchCollectionPage(
          baseUrl,
          token,
          effectiveOrderByField,
          direction,
          nextPageToken,
        )
      } catch (e) {
        // If the ordered query fails on the first page, fall back to unordered.
        // This handles missing Firestore indexes or unsupported orderBy formats.
        if (orderByField && !orderedQueryFailed && !nextPageToken) {
          console.warn(
            `Firestore ordered query failed for '${collection}' (orderBy: ${orderByField} ${direction}), retrying without ordering:`,
            e,
          )
          effectiveOrderByField = undefined
          orderedQueryFailed = true
          result = await this.fetchCollectionPage(baseUrl, token, undefined, direction, undefined)
        } else {
          throw e
        }
      }

      if (result === null) return [] // 404 - empty collection

      allDocuments = allDocuments.concat(result.documents)
      nextPageToken = result.nextPageToken
      pageCount++
    } while (nextPageToken && pageCount < MAX_PAGES)

    if (nextPageToken) {
      console.warn(
        `getCollection hit safety limit of ${MAX_PAGES} pages. Some results may be missing.`,
      )
    }

    return allDocuments.map((doc) => this.mapFirestoreDoc(doc)) as T[]
  }

  /** Helper to fetch a single page of collection results */
  private async fetchCollectionPage(
    baseUrl: string,
    token: string,
    orderByField?: string,
    direction: 'ASC' | 'DESC' = 'DESC',
    pageToken?: string,
  ): Promise<{ documents: any[]; nextPageToken?: string } | null> {
    const params = new URLSearchParams()

    if (orderByField) {
      const dir = direction === 'DESC' ? 'desc' : 'asc'
      params.append('orderBy', `${orderByField} ${dir}`)
    }

    if (pageToken) {
      params.append('pageToken', pageToken)
    }

    params.append('pageSize', '300')

    // Replace + with %20 for spaces to ensure RFC 3986 compliant URL encoding
    const queryString = params.toString().replace(/\+/g, '%20')
    const url = queryString ? `${baseUrl}?${queryString}` : baseUrl

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.status === 404) return null
    if (!res.ok) {
      let errorDetail = res.statusText
      try {
        const body = await res.text()
        if (body) errorDetail = `${res.statusText} - ${body}`
      } catch {
        // ignore body read errors
      }
      throw new Error(`Firestore GET failed: ${errorDetail}`)
    }

    const data = await res.json()
    return {
      documents: data.documents && Array.isArray(data.documents) ? data.documents : [],
      nextPageToken: data.nextPageToken,
    }
  }

  /**
   * Scoped Firestore query via the REST `:runQuery` endpoint (structured query), instead of
   * paging through an entire collection and filtering in worker memory (see `getCollection`).
   *
   * Only supports a single top-level field filter for now (`EQUAL` or `IN`) — that's all
   * `GET /api/recipes` needs (`createdBy IN [...]` / `createdBy == null`). Extend with
   * `compositeFilter`/`OR` support if a future caller needs more.
   *
   * NOTE: Firestore cannot filter for "field does not exist" server-side (not even via `!=` —
   * documents missing a field are excluded from every filter type, including inequality/not-in).
   * Callers relying on `EQUAL` against `null` need documents to have that field explicitly set to
   * `null` (legacy "field is simply absent" recipes must be backfilled to `createdBy: null` first).
   *
   * Firestore's structured query API also rejects a plain `fieldFilter`/`EQUAL` comparison
   * against `null` (and `NaN`) — the REST API 400s unless it's expressed as a dedicated
   * `unaryFilter` (`IS_NULL`/`IS_NAN`). `EQUAL` against `null` is special-cased below for that
   * reason; a mocked-fetch unit test wouldn't have caught the wire-format difference.
   */
  async runQuery<T = any>(
    collectionId: string,
    filter: { field: string; op: 'EQUAL' | 'IN'; value: unknown },
    options?: { limit?: number },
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

    const structuredQuery: any = { from: [{ collectionId }], where }
    if (options?.limit) structuredQuery.limit = options.limit

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ structuredQuery }),
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Firestore QUERY failed: ${text}`)
    }

    const data = (await res.json()) as Array<{ document?: any }>
    if (!Array.isArray(data)) return []

    return data.filter((r) => r.document).map((r) => this.mapFirestoreDoc(r.document)) as T[]
  }

  async getDocument<T = any>(collection: string, id: string) {
    const token = await this.getAccessToken()
    const url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Firestore GET DOC failed: ${res.statusText}`)

    const data = await res.json()
    return this.mapFirestoreDoc(data) as T
  }

  async createDocument(collection: string, id: string | null, data: any) {
    const token = await this.getAccessToken()
    let url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}`

    // If ID is provided, use patch (upsert-like behavior) or explicit ID creation
    // To support set() behavior we can use PATCH with documentId if we want to name it
    // But standard REST API for named doc creation is:
    // POST .../collection?documentId=ID

    // NOTE: Creating user_favorites subcollections requires correctly constructing path
    // Firestore REST path: documents/users/{userId}/favorites

    // Handle deep paths vs simple collections
    // If collection contains slashes, we assume it's a full path relative to 'documents'

    const fields = this.toFirestoreFields(data)

    if (id) {
      url += `?documentId=${id}`
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Firestore CREATE failed: ${text}`)
    }

    return await res.json()
  }

  async setDocument(
    collection: string,
    id: string,
    data: any,
    _merge = false,
    options: { deleteNulls?: boolean } = {},
  ) {
    // Uses PATCH to update/create
    const token = await this.getAccessToken()
    let url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`

    // A field named in the updateMask but absent from the body is deleted by Firestore. With
    // `deleteNulls`, a top-level `null` means "remove this field" rather than "store null".
    const body =
      _merge && options.deleteNulls
        ? Object.fromEntries(Object.entries(data ?? {}).filter(([, v]) => v !== null))
        : data
    const fields = this.toFirestoreFields(body)

    // Construct updateMask if merging
    if (_merge) {
      const params = new URLSearchParams()
      // We must specify which fields to update to avoid replacing the document
      Object.keys(data).forEach((key) => {
        params.append('updateMask.fieldPaths', key)
      })

      // If there are fields to update, append to URL
      const queryString = params.toString()
      if (queryString) {
        url += `?${queryString}`
      }
    }

    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    })

    if (!res.ok) {
      const text = await res.text()
      try {
        const errorBody = JSON.parse(text)
        console.error('Firestore SET failed JSON:', JSON.stringify(errorBody, null, 2))
      } catch {
        console.error('Firestore SET failed TEXT:', text)
      }
      throw new Error(`Firestore SET failed: ${text}`)
    }

    return await res.json()
  }

  async updateDocument(
    collection: string,
    id: string,
    data: any,
    options?: { deleteNulls?: boolean },
  ) {
    return this.setDocument(collection, id, data, true, options)
  }

  async deleteDocument(collection: string, id: string) {
    const token = await this.getAccessToken()
    const url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`

    const res = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!res.ok) {
      throw new Error(`Firestore DELETE failed: ${res.statusText}`)
    }
  }

  // --- Sub-collection Helpers ---

  async getSubCollection<T = any>(
    collection: string,
    id: string,
    subCollection: string,
    orderByField?: string,
    direction: 'ASC' | 'DESC' = 'DESC',
  ) {
    return this.getCollection<T>(`${collection}/${id}/${subCollection}`, orderByField, direction)
  }

  async getSubDocument<T = any>(
    collection: string,
    id: string,
    subCollection: string,
    subId: string,
  ) {
    return this.getDocument<T>(`${collection}/${id}/${subCollection}`, subId)
  }

  async addSubDocument(
    collection: string,
    id: string,
    subCollection: string,
    subId: string,
    data: any,
  ) {
    return this.setDocument(`${collection}/${id}/${subCollection}`, subId, data)
  }

  // --- Storage ---

  async uploadFile(
    bucketName: string,
    path: string,
    data: Uint8Array | ArrayBuffer,
    contentType: string,
  ) {
    const token = await this.getAccessToken()
    const url = `https://storage.googleapis.com/upload/storage/v1/b/${bucketName}/o?uploadType=media&name=${encodeURIComponent(path)}`

    const res = await fetch(url, {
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

  async downloadFile(bucketName: string, path: string) {
    const token = await this.getAccessToken()
    const url = `https://storage.googleapis.com/storage/v1/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media`

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Storage DOWNLOAD failed: ${res.statusText}`)

    return await res.arrayBuffer()
  }

  async getFileMetadata(bucketName: string, path: string) {
    const token = await this.getAccessToken()
    const url = `https://storage.googleapis.com/storage/v1/b/${bucketName}/o/${encodeURIComponent(path)}`

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.status === 404) return null
    return await res.json()
  }

  // --- Auth ---

  /**
   * Creates a custom token for Firebase Auth client-side sign-in.
   * This allows syncing server-side session auth with client-side Firebase Auth.
   */
  async createCustomToken(uid: string, claims?: Record<string, any>): Promise<string> {
    const now = Math.floor(Date.now() / 1000)

    const header = { alg: 'RS256', typ: 'JWT' }
    const payload: Record<string, any> = {
      iss: this.serviceAccount.client_email,
      sub: this.serviceAccount.client_email,
      aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      iat: now,
      exp: now + 3600, // 1 hour
      uid,
    }

    if (claims) {
      payload.claims = claims
    }

    const encodedHeader = base64UrlEncode(JSON.stringify(header))
    const encodedPayload = base64UrlEncode(JSON.stringify(payload))
    const unsignedToken = `${encodedHeader}.${encodedPayload}`

    // Parse Private Key (PEM to CryptoKey)
    const pem = this.serviceAccount.private_key
      .replace(/-----BEGIN PRIVATE KEY-----/, '')
      .replace(/-----END PRIVATE KEY-----/, '')
      .replace(/\s/g, '')

    const binaryKey = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0))

    const key = await crypto.subtle.importKey(
      'pkcs8',
      binaryKey,
      {
        name: 'RSASSA-PKCS1-v1_5',
        hash: 'SHA-256',
      },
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

  // --- Helpers ---

  private mapFirestoreDoc(doc: any) {
    const id = doc.name.split('/').pop()
    const data = this.fromFirestoreFields(doc.fields)
    return { id, ...data }
  }

  private fromFirestoreFields(fields: any): any {
    if (!fields) return {}

    const obj: any = {}
    for (const key in fields) {
      const val = fields[key]
      if (val.stringValue !== undefined) obj[key] = val.stringValue
      else if (val.integerValue !== undefined) obj[key] = Number(val.integerValue)
      else if (val.doubleValue !== undefined) obj[key] = Number(val.doubleValue)
      else if (val.booleanValue !== undefined) obj[key] = val.booleanValue
      else if (val.timestampValue !== undefined) obj[key] = val.timestampValue
      else if (val.arrayValue !== undefined) {
        obj[key] = (val.arrayValue.values || []).map((v: any) => this.fromFirestoreValue(v))
      } else if (val.mapValue !== undefined) {
        obj[key] = this.fromFirestoreFields(val.mapValue.fields)
      } else if (val.nullValue !== undefined) obj[key] = null
    }
    return obj
  }

  private fromFirestoreValue(val: any): any {
    if (val.stringValue !== undefined) return val.stringValue
    else if (val.integerValue !== undefined) return Number(val.integerValue)
    // ... recurse as needed. Keeping it simple for array values.
    if (val.mapValue) return this.fromFirestoreFields(val.mapValue.fields)
    return Object.values(val)[0]
  }

  private toFirestoreFields(obj: any, inArray = false): any {
    const fields: any = {}
    for (const key in obj) {
      const val = obj[key]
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
    if (typeof val === 'number') {
      return this.toFirestoreNumber(val)
    }
    if (typeof val === 'boolean') return { booleanValue: val }
    if (Array.isArray(val)) {
      if (inArray) {
        // Reachable only for a literal array-of-arrays (Array -> Array with no intervening
        // Map) — Firestore genuinely forbids that specific shape. Array -> Map -> Array is
        // fine and does NOT reach here; see the reset in the map branch below.
        // Fallback: Stringify nested arrays to preserve data without crashing.
        return { stringValue: JSON.stringify(val) }
      }

      const values = val.map((v: any) => this.toFirestoreValue(v, true))
      return { arrayValue: { values } }
    }
    if (typeof val === 'object') {
      // Handle Date objects
      if (val instanceof Date) {
        return { timestampValue: val.toISOString() }
      }
      // A map creates a fresh nesting context: Firestore's real restriction is only that an
      // array value cannot directly contain another array value. Array -> Map -> Array is the
      // officially-supported workaround for what would otherwise be a nested array (see
      // stepIngredients: Array<{ indices: number[] }> in types.ts) and must NOT be stringified —
      // only reset `inArray` here would previously stay `true` once set from an outer array,
      // causing every array-valued field on any object nested inside an array (e.g. each
      // recipe's own `ingredients`/`structuredIngredients` when writing an array of recipes) to
      // be silently flattened to a JSON string instead of a real Firestore array.
      return { mapValue: { fields: this.toFirestoreFields(val, false) } }
    }
    return { stringValue: String(val) }
  }
}
