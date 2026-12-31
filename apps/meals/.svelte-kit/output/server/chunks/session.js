import { createHmac, timingSafeEqual } from "node:crypto";
import { g as getEnv } from "./env.js";
const __vite_import_meta_env__ = {};
const SESSION_COOKIE_NAME = "site_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const readCookieValue = (cookies, name) => {
  const raw = cookies.get(name);
  if (typeof raw === "string") return raw;
  return raw?.value;
};
const toBase64Url = (input) => Buffer.from(input, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (input) => {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
};
function getSessionSecret(platform) {
  const explicit = getEnv(platform, "SESSION_SECRET");
  if (explicit) return explicit;
  const serviceAccount = getEnv(platform, "FIREBASE_SERVICE_ACCOUNT");
  if (serviceAccount) {
    try {
      const parsed = JSON.parse(serviceAccount);
      if (parsed.private_key) return parsed.private_key;
    } catch {
    }
  }
  return null;
}
function createSessionToken(secret, identity, maxAgeSeconds = SESSION_MAX_AGE_SECONDS) {
  const payload = {
    uid: identity.uid,
    ...identity.email ? { email: identity.email } : {},
    ...identity.name ? { name: identity.name } : {},
    exp: Math.floor(Date.now() / 1e3) + maxAgeSeconds
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const signature = createHmac("sha256", secret).update(encoded).digest("hex");
  return `${encoded}.${signature}`;
}
function verifySessionToken(secret, token) {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!/^[0-9a-f]+$/i.test(signature) || signature.length % 2 !== 0) return null;
  const expected = createHmac("sha256", secret).update(encoded).digest();
  const given = Buffer.from(signature, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(fromBase64Url(encoded));
    if (!payload || typeof payload.uid !== "string" || !payload.uid) return null;
    if (typeof payload.exp !== "number" || payload.exp * 1e3 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
function getSessionFromCookies(cookies, platform) {
  const token = readCookieValue(cookies, SESSION_COOKIE_NAME);
  if (token) {
    const secret = getSessionSecret(platform);
    if (secret) {
      const payload = verifySessionToken(secret, token);
      if (payload) return payload;
    }
  }
  const isTestMode = __vite_import_meta_env__?.PUBLIC_TEST_MODE === "true" || getEnv(platform, "PUBLIC_TEST_MODE") === "true";
  if (isTestMode) {
    const uid = readCookieValue(cookies, "site_user");
    if (uid) {
      return {
        uid,
        email: readCookieValue(cookies, "site_email"),
        name: readCookieValue(cookies, "site_username") || uid,
        exp: Math.floor(Date.now() / 1e3) + SESSION_MAX_AGE_SECONDS
      };
    }
  }
  return null;
}
function clearSessionCookies(cookies) {
  cookies.delete(SESSION_COOKIE_NAME, { path: "/" });
  cookies.delete("site_user", { path: "/" });
  cookies.delete("site_username", { path: "/" });
  cookies.delete("site_auth", { path: "/" });
  cookies.delete("site_email", { path: "/" });
}
export {
  SESSION_MAX_AGE_SECONDS as S,
  SESSION_COOKIE_NAME as a,
  clearSessionCookies as b,
  createSessionToken as c,
  getSessionFromCookies as d,
  getSessionSecret as g
};
