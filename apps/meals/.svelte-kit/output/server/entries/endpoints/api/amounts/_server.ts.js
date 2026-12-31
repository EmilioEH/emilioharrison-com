import { json } from "@sveltejs/kit";
import { i as isId, c as checkRecipes, a as checkWithWebPage, r as readPhotos, b as isChoice, s as saveAnswer, f as fixRecipe, u as undoFix, v as viewOverview } from "../../../../chunks/run.js";
import { g as getEnv } from "../../../../chunks/env.js";
import { g as getFirebaseDb, r as resolveUserFamilyId, a as getStorageBucketName } from "../../../../chunks/firebase-rest.js";
async function forFamily({ locals, platform }, work) {
  const session = locals.session;
  if (!session) return json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = getFirebaseDb(platform);
    const familyId = await resolveUserFamilyId(db, session.uid, platform);
    if (!familyId) return json({ error: "User does not belong to a household" }, { status: 403 });
    const { status, body } = await work({ db, familyId, uid: session.uid });
    return json(body, { status, headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("Amount check endpoint error:", err);
    return json({ error: "That did not work. Please try again." }, { status: 500 });
  }
}
const isKeys = (value) => Array.isArray(value) && value.length > 0 && value.length <= 2e3 && value.every(isKey);
const isKey = (value) => typeof value === "string" && /^[\w-]{1,160}$/.test(value);
const GET = (event) => forFamily(event, viewOverview);
const POST = (event) => forFamily(event, async (context) => {
  const body = await event.request.json().catch(() => null) ?? {};
  const { action, id, ids, keys, choice, version } = body;
  if (action === "check" && Array.isArray(ids) && ids.every(isId)) return checkRecipes(context, ids);
  if (action === "web" && isId(id)) return checkWithWebPage(context, id);
  if (action === "read" && isId(id) && isKeys(keys)) {
    const reading = readPhotos(context, { id, keys }, {
      apiKey: getEnv(event.platform, "GEMINI_API_KEY"),
      bucketName: getStorageBucketName(context.db.projectId, event.platform)
    });
    event.platform?.context?.waitUntil(reading.catch(() => {
    }));
    return reading;
  }
  if (action === "answer" && isKeys(keys) && (choice === null || isChoice(choice))) return saveAnswer(context, keys, choice);
  if (action === "fix" && isId(id) && isKeys(keys) && typeof version === "string") {
    return fixRecipe(context, { id, version, keys });
  }
  if (action === "undo" && isId(id)) return undoFix(context, id);
  return { status: 400, body: { error: "That request was not complete." } };
});
export {
  GET,
  POST
};
