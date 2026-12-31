const __vite_import_meta_env__ = { "BASE_URL": "/", "DEV": false, "MODE": "production", "PROD": true, "SSR": true };
function getEnv(platform, key) {
  const cfEnv = platform?.env?.[key];
  if (typeof cfEnv === "string" && cfEnv.length > 0) {
    return cfEnv;
  }
  if (typeof process !== "undefined" && process.env?.[key]) {
    return process.env[key];
  }
  if (key === "PUBLIC_TEST_MODE") {
    return __vite_import_meta_env__?.PUBLIC_TEST_MODE || "";
  }
  if (key === "PUBLIC_FIREBASE_API_KEY") return "";
  if (key === "PUBLIC_FIREBASE_AUTH_DOMAIN") return "";
  if (key === "PUBLIC_FIREBASE_PROJECT_ID") return "";
  if (key === "PUBLIC_FIREBASE_STORAGE_BUCKET") {
    return "";
  }
  if (key === "PUBLIC_FIREBASE_MESSAGING_SENDER_ID") {
    return "";
  }
  if (key === "PUBLIC_FIREBASE_APP_ID") return "";
  const dynamicEnv = __vite_import_meta_env__?.[key];
  if (typeof dynamicEnv === "string" && dynamicEnv.length > 0) {
    return dynamicEnv;
  }
  return "";
}
function getEmailList(platform, key) {
  const raw = getEnv(platform, key);
  if (!raw) return [];
  return raw.split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean);
}
export {
  getEmailList as a,
  getEnv as g
};
