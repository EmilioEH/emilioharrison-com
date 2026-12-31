import { json } from "@sveltejs/kit";
import { w as withVerdict, r as readReviews, m as memberVerdicts, i as isVerdict } from "../../../../../../chunks/family-verdict.js";
import { F as FirestoreVersionConflictError, g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../../../chunks/firebase-rest.js";
const SAFE_RECIPE_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_ATTEMPTS = 4;
async function saveVerdict(params) {
  const { db, familyId, recipeId, user, verdict } = params;
  const now = (params.now ?? (() => /* @__PURE__ */ new Date()))().toISOString();
  if (!SAFE_RECIPE_ID_RE.test(recipeId)) {
    return { status: 400, body: { error: "Invalid recipe ID." } };
  }
  const recipe = await db.getDocument("recipes", recipeId);
  if (!recipe) return { status: 404, body: { error: "Recipe not found." } };
  if (recipe.familyId !== familyId) {
    return { status: 403, body: { error: "You do not have access to this recipe." } };
  }
  const profile = await db.getDocument("users", user.uid);
  const userName = profile?.displayName?.trim() || user.name?.trim() || "Family member";
  const collection = `families/${familyId}/recipeData`;
  for (let attempt = 1; ; attempt++) {
    const found = await db.getDocumentWithVersion(collection, recipeId);
    const reviews = withVerdict(readReviews(found?.data.reviews), {
      recipeId,
      userId: user.uid,
      userName,
      verdict,
      now
    });
    try {
      if (found) {
        await db.updateDocumentIfUnchanged(collection, recipeId, { reviews }, found.updateTime);
      } else {
        await db.setDocument(collection, recipeId, { id: recipeId, reviews }, true);
      }
      return { status: 200, body: { verdicts: memberVerdicts(reviews) } };
    } catch (err) {
      if (err instanceof FirestoreVersionConflictError && attempt < MAX_ATTEMPTS) continue;
      throw err;
    }
  }
}
const POST = async ({ params, request, locals, platform }) => {
  const session = locals.session;
  if (!session) return json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const verdict = body?.verdict;
  if (verdict !== null && !isVerdict(verdict)) {
    return json({ error: "Pick one of the three answers." }, { status: 400 });
  }
  try {
    const db = getFirebaseDb(platform);
    const familyId = await resolveUserFamilyId(db, session.uid, platform);
    if (!familyId) {
      return json({ error: "User does not belong to a household" }, { status: 403 });
    }
    const result = await saveVerdict({
      db,
      familyId,
      recipeId: params.id,
      user: { uid: session.uid, ...session.name ? { name: session.name } : {} },
      verdict
    });
    return json(result.body, { status: result.status });
  } catch (err) {
    console.error("Recipe verdict endpoint error:", err);
    return json({ error: "Could not save your answer. Please try again." }, { status: 500 });
  }
};
export {
  POST
};
