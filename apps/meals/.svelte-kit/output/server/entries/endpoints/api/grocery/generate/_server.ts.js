import { json } from "@sveltejs/kit";
import { g as getEnv } from "../../../../../chunks/env.js";
import { g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../../chunks/firebase-rest.js";
import { m as mergeGroceryItemsByKey, D as DEFAULT_PANTRY_STAPLES } from "../../../../../chunks/grocery-coverage.js";
import { c as computeGroceryPlanSignature, i as isGroceryListFreshForPlan, g as generateStoreGroceryList } from "../../../../../chunks/smart-grocery-core.js";
import { c as createGeminiClient } from "../../../../../chunks/normalize-recipe-core.js";
const GROCERY_GENERATE_TIMEOUT_MS = 25e3;
const SAFE_WEEK_ID_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_GROCERY_ITEMS = 500;
const MAX_ERROR_MESSAGE_CHARS = 240;
function isValidCalendarWeekId(value) {
  if (!SAFE_WEEK_ID_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function isTimeoutError(err) {
  if (err && typeof err === "object" && "name" in err && err.name === "AbortError") {
    return true;
  }
  const message = err instanceof Error ? err.message : String(err ?? "");
  return /timed?\s*out|aborted/i.test(message);
}
function toUserErrorMessage(err) {
  if (isTimeoutError(err)) {
    return "Organizing the grocery list took too long. Please tap Refresh list to try again.";
  }
  const raw = err instanceof Error ? err.message.trim() : "";
  if (!raw) {
    return "Could not organize your grocery list right now. Please tap Refresh list.";
  }
  if (/empty grocery list|missing ingredients/i.test(raw)) {
    return "Could not build the store list from your recipes. Please tap Refresh list to try again.";
  }
  if (/JSON/i.test(raw)) {
    return "The AI sent an incomplete grocery list. Please tap Refresh list to try again.";
  }
  const clean = raw.replace(/\s+/g, " ").slice(0, MAX_ERROR_MESSAGE_CHARS);
  return `Could not organize your grocery list: ${clean}`;
}
function clampItemsMap(itemsByKey) {
  const entries = Object.entries(itemsByKey);
  if (entries.length <= MAX_GROCERY_ITEMS) return itemsByKey;
  const manuals = entries.filter(([key, item]) => key.startsWith("manual:") || item.isManual);
  const derived = entries.filter(([key, item]) => !key.startsWith("manual:") && !item.isManual);
  return Object.fromEntries([...manuals, ...derived].slice(0, MAX_GROCERY_ITEMS));
}
async function generateGroceryForHousehold(params) {
  const { db, familyId, weekStartDate, force = false } = params;
  const timeoutMs = params.timeoutMs ?? GROCERY_GENERATE_TIMEOUT_MS;
  const nowFn = params.now ?? (() => /* @__PURE__ */ new Date());
  if (!isValidCalendarWeekId(weekStartDate)) {
    return { status: 400, body: { error: "Invalid week start date. Expected YYYY-MM-DD." } };
  }
  const [weeklyPlan, existingList, familyDoc] = await Promise.all([
    db.getDocument(`families/${familyId}/weeklyPlans`, weekStartDate),
    db.getDocument(`families/${familyId}/groceryLists`, weekStartDate),
    db.getDocument("families", familyId)
  ]);
  const meals = Array.isArray(weeklyPlan?.meals) ? weeklyPlan.meals : [];
  const uniqueUncookedIds = Array.from(
    new Set(meals.filter((meal) => !meal.isCooked && meal.recipeId).map((meal) => meal.recipeId))
  );
  const fetchedRecipes = await Promise.all(
    uniqueUncookedIds.map((id) => db.getDocument("recipes", id))
  );
  const recipesById = {};
  for (const doc of fetchedRecipes) {
    if (doc && doc.familyId === familyId) {
      recipesById[doc.id] = doc;
    }
  }
  const planSignature = computeGroceryPlanSignature(meals, recipesById);
  if (!force && isGroceryListFreshForPlan(existingList?.itemsByKey, planSignature)) {
    return {
      status: 200,
      body: {
        status: "fresh",
        weekStartDate,
        planSignature,
        itemCount: Object.keys(existingList?.itemsByKey ?? {}).length
      }
    };
  }
  if (planSignature === "empty") {
    const { nextItemsByKey, changedKeys, removedKeys } = mergeGroceryItemsByKey(
      existingList?.itemsByKey,
      []
    );
    if (changedKeys.length > 0 || removedKeys.length > 0) {
      const clamped = clampItemsMap(nextItemsByKey);
      await db.setDocument(
        `families/${familyId}/groceryLists`,
        weekStartDate,
        {
          weekStartDate,
          updatedAt: nowFn().toISOString(),
          itemsByKey: clamped
        },
        false
      );
    }
    return {
      status: 200,
      body: {
        status: "complete",
        weekStartDate,
        planSignature,
        itemCount: Object.keys(nextItemsByKey).length
      }
    };
  }
  const apiKey = params.geminiApiKey?.trim() ?? "";
  if (!apiKey) {
    return {
      status: 503,
      body: { error: "Smart grocery list is not configured on the server yet." }
    };
  }
  const householdStaples = Array.isArray(familyDoc?.pantryStaples) && familyDoc.pantryStaples.length > 0 ? familyDoc.pantryStaples : DEFAULT_PANTRY_STAPLES;
  const planMeals = [];
  for (const meal of meals) {
    const recipe = recipesById[meal.recipeId];
    if (!recipe) continue;
    planMeals.push({
      recipe,
      servingsMultiplier: meal.servingsMultiplier,
      isCooked: meal.isCooked
    });
  }
  try {
    const gemini = await (params.createGemini ?? createGeminiClient)(apiKey);
    const derivedItems = await (params.generateCore ?? generateStoreGroceryList)(gemini, planMeals, {
      householdStaples,
      planSignature,
      timeoutMs
    });
    const latestList = await db.getDocument(`families/${familyId}/groceryLists`, weekStartDate) ?? existingList;
    const { nextItemsByKey } = mergeGroceryItemsByKey(latestList?.itemsByKey, derivedItems);
    const clamped = clampItemsMap(nextItemsByKey);
    await db.setDocument(
      `families/${familyId}/groceryLists`,
      weekStartDate,
      {
        weekStartDate,
        updatedAt: nowFn().toISOString(),
        itemsByKey: clamped
      },
      false
    );
    return {
      status: 200,
      body: {
        status: "complete",
        weekStartDate,
        planSignature,
        itemCount: Object.keys(clamped).length
      }
    };
  } catch (err) {
    console.error(`[generate-grocery] Failed for ${familyId}/${weekStartDate}:`, err);
    const timedOut = isTimeoutError(err);
    return {
      status: timedOut ? 504 : 502,
      body: { error: toUserErrorMessage(err) }
    };
  }
}
const POST = async ({ request, locals, platform }) => {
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
    const weekStartDate = typeof body?.weekStartDate === "string" ? body.weekStartDate.trim() : "";
    const force = body?.force === true;
    const geminiApiKey = getEnv(platform, "GEMINI_API_KEY");
    const result = await generateGroceryForHousehold({
      db,
      familyId,
      weekStartDate,
      geminiApiKey,
      force
    });
    return json(result.body, { status: result.status });
  } catch (err) {
    console.error("Grocery generate endpoint error:", err);
    return json({ error: "Failed to organize grocery list" }, { status: 500 });
  }
};
export {
  POST
};
