import { g as getEnv } from "../../chunks/env.js";
const load = async ({ locals, platform }) => {
  const apiKey = getEnv(platform, "PUBLIC_FIREBASE_API_KEY");
  const firebaseConfig = apiKey ? {
    apiKey,
    authDomain: getEnv(platform, "PUBLIC_FIREBASE_AUTH_DOMAIN") || void 0,
    projectId: getEnv(platform, "PUBLIC_FIREBASE_PROJECT_ID") || void 0,
    storageBucket: getEnv(platform, "PUBLIC_FIREBASE_STORAGE_BUCKET") || void 0,
    messagingSenderId: getEnv(platform, "PUBLIC_FIREBASE_MESSAGING_SENDER_ID") || void 0,
    appId: getEnv(platform, "PUBLIC_FIREBASE_APP_ID") || void 0
  } : null;
  return {
    session: locals.session,
    testMode: getEnv(platform, "PUBLIC_TEST_MODE") === "true",
    firebaseConfig
  };
};
export {
  load
};
