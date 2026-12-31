import { g as getEnv } from "./env.js";
const __vite_import_meta_env__ = {};
const TOKEN_KV_TTL_BUFFER_SECONDS = 300;
const TOKEN_KV_MIN_TTL_SECONDS = 60;
const base64UrlEncode = (str) => btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const base64UrlEncodeBuffer = (buf) => base64UrlEncode(String.fromCharCode(...new Uint8Array(buf)));
function parsePrivateKeyBinary(rawPem) {
  const normalized = rawPem.replace(/\\n/g, "\n");
  const pem = normalized.replace(/-----BEGIN PRIVATE KEY-----/, "").replace(/-----END PRIVATE KEY-----/, "").replace(/\s/g, "");
  const raw = atob(pem);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}
class FirestoreVersionConflictError extends Error {
  constructor() {
    super("The document changed since it was read");
    this.name = "FirestoreVersionConflictError";
  }
}
class FirebaseRestService {
  serviceAccount;
  kv;
  fetchImpl;
  token = null;
  tokenExpiresAt = 0;
  projectId;
  constructor(serviceAccount, options = {}) {
    this.serviceAccount = serviceAccount;
    this.kv = options.kv ?? null;
    const rawFetch = options.fetchImpl ?? fetch;
    this.fetchImpl = (input, init) => rawFetch(input, init);
    this.projectId = serviceAccount.project_id;
  }
  tokenCacheKey() {
    return `firestore_access_token:${this.projectId}`;
  }
  async signJwt(unsignedToken) {
    const key = await crypto.subtle.importKey(
      "pkcs8",
      parsePrivateKeyBinary(this.serviceAccount.private_key),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      key,
      new TextEncoder().encode(unsignedToken)
    );
    return `${unsignedToken}.${base64UrlEncodeBuffer(signature)}`;
  }
  async getAccessToken() {
    const now = Math.floor(Date.now() / 1e3);
    if (this.token && this.tokenExpiresAt > now + 30) {
      return this.token;
    }
    if (this.kv) {
      try {
        const cached = await this.kv.get(this.tokenCacheKey(), "json");
        if (cached?.token && cached.expiresAt > now + 30) {
          this.token = cached.token;
          this.tokenExpiresAt = cached.expiresAt;
          return this.token;
        }
      } catch {
      }
    }
    const header = { alg: "RS256", typ: "JWT" };
    const claimSet = {
      iss: this.serviceAccount.client_email,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: this.serviceAccount.token_uri || "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now
    };
    const unsignedToken = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(claimSet))}`;
    const jwt = await this.signJwt(unsignedToken);
    const params = new URLSearchParams();
    params.append("grant_type", "urn:ietf:params:oauth:grant-type:jwt-bearer");
    params.append("assertion", jwt);
    const res = await this.fetchImpl(
      this.serviceAccount.token_uri || "https://oauth2.googleapis.com/token",
      { method: "POST", body: params }
    );
    if (!res.ok) {
      throw new Error(`Failed to get access token: ${await res.text()}`);
    }
    const data = await res.json();
    this.token = data.access_token;
    this.tokenExpiresAt = now + data.expires_in;
    if (this.kv && this.token) {
      const ttl = Math.max(TOKEN_KV_MIN_TTL_SECONDS, data.expires_in - TOKEN_KV_TTL_BUFFER_SECONDS);
      try {
        await this.kv.put(
          this.tokenCacheKey(),
          JSON.stringify({ token: this.token, expiresAt: this.tokenExpiresAt }),
          { expirationTtl: ttl }
        );
      } catch {
      }
    }
    return this.token;
  }
  /**
   * Executes a Firestore structured query via `:runQuery`.
   *
   * Note: Firestore REST `:runQuery` projects fields via `structuredQuery.select.fields`
   * (whereas `documents.get`/`list` use `mask.fieldPaths`).
   */
  async runQuery(collectionId, filter, options) {
    const token = await this.getAccessToken();
    const url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents:runQuery`;
    const where = filter.op === "EQUAL" && filter.value === null ? { unaryFilter: { field: { fieldPath: filter.field }, op: "IS_NULL" } } : {
      fieldFilter: {
        field: { fieldPath: filter.field },
        op: filter.op,
        value: this.toFirestoreValue(filter.value)
      }
    };
    const structuredQuery = { from: [{ collectionId }], where };
    if (options?.limit) {
      structuredQuery.limit = options.limit;
    }
    if (options?.select && options.select.length > 0) {
      structuredQuery.select = {
        fields: options.select.map((fieldPath) => ({ fieldPath }))
      };
    }
    const res = await this.fetchImpl(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ structuredQuery })
    });
    if (!res.ok) {
      throw new Error(`Firestore QUERY failed: ${await res.text()}`);
    }
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data.filter((row) => row.document).map((row) => this.mapFirestoreDoc(row.document));
  }
  async getDocument(collection, id) {
    const found = await this.getDocumentWithVersion(collection, id);
    return found ? found.data : null;
  }
  /** Like `getDocument`, plus the version stamp that `updateDocumentIfUnchanged` needs. */
  async getDocumentWithVersion(collection, id) {
    const token = await this.getAccessToken();
    const url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`;
    const res = await this.fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Firestore GET DOC failed: ${res.statusText}`);
    const doc = await res.json();
    return { data: this.mapFirestoreDoc(doc), updateTime: doc.updateTime ?? "" };
  }
  /** Reads several documents at once, with their versions. Ones that don't exist are left out. */
  async getDocumentsWithVersion(collection, ids, fieldPaths) {
    if (ids.length === 0) return [];
    const token = await this.getAccessToken();
    const root = `projects/${this.projectId}/databases/(default)/documents`;
    const res = await this.fetchImpl(`https://firestore.googleapis.com/v1/${root}:batchGet`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        documents: ids.map((id) => `${root}/${collection}/${id}`),
        ...fieldPaths ? { mask: { fieldPaths } } : {}
      })
    });
    if (!res.ok) throw new Error(`Firestore BATCH GET failed: ${await res.text()}`);
    const rows = await res.json();
    return rows.filter((row) => row.found).map(({ found }) => ({ data: this.mapFirestoreDoc(found), updateTime: found.updateTime ?? "" }));
  }
  async setDocument(collection, id, data, merge = false, options = {}) {
    const token = await this.getAccessToken();
    let url = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents/${collection}/${id}`;
    const body = merge && options.deleteNulls ? Object.fromEntries(Object.entries(data ?? {}).filter(([, v]) => v !== null)) : data;
    const fields = this.toFirestoreFields(body);
    if (merge) {
      const params = new URLSearchParams();
      const maskPaths = options.fieldPaths ?? Object.keys(data ?? {});
      maskPaths.forEach((key) => params.append("updateMask.fieldPaths", key));
      if (options.currentDocumentExists === true) {
        params.append("currentDocument.exists", "true");
      }
      const qs = params.toString();
      if (qs) url += `?${qs}`;
    }
    const res = await this.fetchImpl(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ fields })
    });
    if (!res.ok) {
      throw new Error(`Firestore SET failed: ${await res.text()}`);
    }
    return await res.json();
  }
  async updateDocument(collection, id, data, options) {
    return this.setDocument(collection, id, data, true, options);
  }
  /**
   * Updates the given fields only when the document is still the version that
   * `getDocumentWithVersion` returned, and throws `FirestoreVersionConflictError` when somebody
   * saved in between. `null` removes a field. Without a version, the document must not exist yet.
   *
   * `alsoSave` documents are written in the same go: either everything is saved or nothing is.
   */
  async updateDocumentIfUnchanged(collection, id, data, updateTime, alsoSave = []) {
    const token = await this.getAccessToken();
    const root = `projects/${this.projectId}/databases/(default)/documents`;
    const present = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== null));
    const res = await this.fetchImpl(`https://firestore.googleapis.com/v1/${root}:commit`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        writes: [
          {
            update: { name: `${root}/${collection}/${id}`, fields: this.toFirestoreFields(present) },
            updateMask: { fieldPaths: Object.keys(data) },
            currentDocument: updateTime === null ? { exists: false } : { updateTime }
          },
          ...alsoSave.map((other) => ({
            update: {
              name: `${root}/${other.collection}/${other.id}`,
              fields: this.toFirestoreFields(other.data)
            }
          }))
        ]
      })
    });
    if (res.ok) return;
    const message = await res.text();
    if (/FAILED_PRECONDITION|ABORTED|ALREADY_EXISTS/.test(message)) throw new FirestoreVersionConflictError();
    throw new Error(`Firestore COMMIT failed: ${message}`);
  }
  async uploadFile(bucketName, path, data, contentType) {
    const token = await this.getAccessToken();
    const url = `https://storage.googleapis.com/upload/storage/v1/b/${bucketName}/o?uploadType=media&name=${encodeURIComponent(path)}`;
    const res = await this.fetchImpl(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": contentType
      },
      body: data
    });
    if (!res.ok) throw new Error(`Storage UPLOAD failed: ${res.statusText}`);
    return await res.json();
  }
  async downloadFile(bucketName, path) {
    const token = await this.getAccessToken();
    const url = `https://storage.googleapis.com/storage/v1/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media`;
    const res = await this.fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Storage DOWNLOAD failed: ${res.statusText}`);
    return await res.arrayBuffer();
  }
  async getFileMetadata(bucketName, path) {
    const token = await this.getAccessToken();
    const url = `https://storage.googleapis.com/storage/v1/b/${bucketName}/o/${encodeURIComponent(path)}`;
    const res = await this.fetchImpl(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Storage METADATA failed: ${res.statusText}`);
    return await res.json();
  }
  async createCustomToken(uid, claims) {
    const now = Math.floor(Date.now() / 1e3);
    const header = { alg: "RS256", typ: "JWT" };
    const payload = {
      iss: this.serviceAccount.client_email,
      sub: this.serviceAccount.client_email,
      aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
      iat: now,
      exp: now + 3600,
      uid,
      ...claims ? { claims } : {}
    };
    const unsignedToken = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`;
    return this.signJwt(unsignedToken);
  }
  mapFirestoreDoc(doc) {
    const id = doc.name.split("/").pop();
    const data = this.fromFirestoreFields(doc.fields);
    return { id, ...data };
  }
  fromFirestoreFields(fields) {
    if (!fields) return {};
    const obj = {};
    for (const [key, val] of Object.entries(fields)) {
      obj[key] = this.fromFirestoreValue(val);
    }
    return obj;
  }
  fromFirestoreValue(val) {
    if (!val || typeof val !== "object") return void 0;
    if (val.stringValue !== void 0) return val.stringValue;
    if (val.integerValue !== void 0) return Number(val.integerValue);
    if (val.doubleValue !== void 0) return Number(val.doubleValue);
    if (val.booleanValue !== void 0) return val.booleanValue;
    if (val.timestampValue !== void 0) return val.timestampValue;
    if (val.arrayValue !== void 0) {
      return (val.arrayValue.values || []).map((entry) => this.fromFirestoreValue(entry));
    }
    if (val.mapValue !== void 0) {
      return this.fromFirestoreFields(val.mapValue.fields);
    }
    if (val.nullValue !== void 0) return null;
    return Object.values(val)[0];
  }
  toFirestoreFields(obj, inArray = false) {
    const fields = {};
    for (const [key, val] of Object.entries(obj ?? {})) {
      if (val === void 0) continue;
      fields[key] = this.toFirestoreValue(val, inArray);
    }
    return fields;
  }
  toFirestoreNumber(val) {
    if (Number.isNaN(val)) return { doubleValue: "NaN" };
    if (val === Infinity) return { doubleValue: "Infinity" };
    if (val === -Infinity) return { doubleValue: "-Infinity" };
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  toFirestoreValue(val, inArray = false) {
    if (val === null || val === void 0) return { nullValue: null };
    if (typeof val === "string") return { stringValue: val };
    if (typeof val === "number") return this.toFirestoreNumber(val);
    if (typeof val === "boolean") return { booleanValue: val };
    if (Array.isArray(val)) {
      if (inArray) {
        return { stringValue: JSON.stringify(val) };
      }
      return { arrayValue: { values: val.map((entry) => this.toFirestoreValue(entry, true)) } };
    }
    if (typeof val === "object") {
      if (val instanceof Date) return { timestampValue: val.toISOString() };
      return { mapValue: { fields: this.toFirestoreFields(val, false) } };
    }
    return { stringValue: String(val) };
  }
}
function getFirebaseDb(platform) {
  const raw = getEnv(platform, "FIREBASE_SERVICE_ACCOUNT");
  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured");
  }
  let serviceAccount;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT contains invalid JSON");
  }
  return new FirebaseRestService(serviceAccount, { kv: platform?.env?.SESSION ?? null });
}
function getStorageBucketName(projectId, platform) {
  return getEnv(platform, "FIREBASE_STORAGE_BUCKET") || `${projectId}.firebasestorage.app`;
}
async function resolveUserFamilyId(db, uid, platform) {
  const isTestMode = __vite_import_meta_env__?.PUBLIC_TEST_MODE === "true" || getEnv(platform, "PUBLIC_TEST_MODE") === "true";
  if (isTestMode && uid === "TestUser") {
    return "test-family-id";
  }
  const userDoc = await db.getDocument("users", uid);
  return userDoc?.familyId ?? null;
}
export {
  FirestoreVersionConflictError as F,
  getStorageBucketName as a,
  getFirebaseDb as g,
  resolveUserFamilyId as r
};
