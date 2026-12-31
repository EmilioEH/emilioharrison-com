import { json } from "@sveltejs/kit";
import { g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../chunks/firebase-rest.js";
import "../../../../chunks/cooking-format-core.js";
import { b as buildRecipeIndexEntry } from "../../../../chunks/recipe-index.js";
const RECIPE_INDEX_SELECT_FIELDS = [
  "title",
  "thumbUrl",
  "images",
  "finishedImage",
  "sourceImage",
  "protein",
  "prepTime",
  "cookTime",
  "equipment",
  "tags",
  "ingredients",
  "cookingLayout",
  "normalizationStatus",
  "normalizedAt",
  "createdAt",
  "updatedAt"
];
async function syncFamilyRecipeIndex(db, familyId) {
  const docs = await db.runQuery(
    "recipes",
    { field: "familyId", op: "EQUAL", value: familyId },
    { select: RECIPE_INDEX_SELECT_FIELDS }
  );
  const recipes = {};
  for (const doc of docs) {
    if (!doc?.id) continue;
    recipes[doc.id] = buildRecipeIndexEntry(doc);
  }
  const lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
  const indexDoc = { lastSyncedAt, recipes };
  await db.setDocument(`families/${familyId}/meta`, "recipeIndex", indexDoc);
  return {
    count: Object.keys(recipes).length,
    lastSyncedAt,
    indexDoc
  };
}
const POST = async ({ locals, platform }) => {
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
    const { count, lastSyncedAt } = await syncFamilyRecipeIndex(db, familyId);
    return json({ count, lastSyncedAt });
  } catch (err) {
    console.error("Index sync error:", err);
    return json({ error: "Failed to sync recipe index" }, { status: 500 });
  }
};
export {
  POST
};
