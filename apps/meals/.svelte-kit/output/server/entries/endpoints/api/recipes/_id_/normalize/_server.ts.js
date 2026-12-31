import { json } from "@sveltejs/kit";
import { g as getEnv } from "../../../../../../chunks/env.js";
import { g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../../../chunks/firebase-rest.js";
import { n as normalizeRecipeForHousehold } from "../../../../../../chunks/normalize-recipe.js";
const POST = async ({ params, request, locals, platform }) => {
  const session = locals.session;
  if (!session) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const db = getFirebaseDb(platform);
    const familyId = await resolveUserFamilyId(db, session.uid, platform);
    if (!familyId) {
      return json({ error: "User does not belong to a household" }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const force = body?.force === true;
    const geminiApiKey = getEnv(platform, "GEMINI_API_KEY");
    const result = await normalizeRecipeForHousehold({
      db,
      familyId,
      recipeId: params.id,
      geminiApiKey,
      force
    });
    return json(result.body, { status: result.status });
  } catch (err) {
    console.error("Recipe normalize endpoint error:", err);
    return json({ error: "Failed to format recipe" }, { status: 500 });
  }
};
export {
  POST
};
