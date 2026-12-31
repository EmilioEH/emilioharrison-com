import { w as withMeasuredIngredients, n as normalizeUnit } from "./grocery-coverage.js";
import { c as createGeminiClient, n as normalizeRecipeCore } from "./normalize-recipe-core.js";
import { b as buildRecipeIndexEntry } from "./recipe-index.js";
import { b as buildLegacySourceText } from "./recipe-view-model.js";
import { F as FirestoreVersionConflictError } from "./firebase-rest.js";
function words(value) {
  return typeof value === "string" ? value.toLowerCase().replace(/\s+/g, " ").trim() : "";
}
function ingredientFingerprints(items) {
  if (!Array.isArray(items)) return [];
  const rows = items.map((raw) => typeof raw === "string" ? { name: raw } : raw ?? {}).filter((item) => words(item.name) || words(item.amount));
  return withMeasuredIngredients(rows).map((item) => {
    const amount = typeof item.quantity === "number" && Number.isFinite(item.quantity) ? `${Math.round(item.quantity * 100) / 100} ${normalizeUnit(item.unit ?? "piece").id ?? words(item.unit)}` : words(item.amount);
    return [words(item.name), amount, words(item.prep), words(item.note), item.isOptional === true].join("|");
  });
}
function labels(groups, defaultLabel) {
  if (!Array.isArray(groups) || groups.length === 0) return [words(defaultLabel)];
  return groups.map((group) => `${words(group?.header)}@${Number(group?.startIndex) || 0}`);
}
function sameAsDefault(found, defaultLabel) {
  return found.length === 1 && found[0] === `${words(defaultLabel)}@0` ? [words(defaultLabel)] : found;
}
function list(values) {
  return Array.isArray(values) ? values.map(words).filter(Boolean) : [];
}
function recipeContentFingerprint(recipe) {
  return JSON.stringify([
    recipe.servings || 0,
    recipe.prepTime || 0,
    recipe.cookTime || 0,
    list(recipe.equipment),
    list(recipe.tags),
    ingredientFingerprints(recipe.ingredients),
    sameAsDefault(labels(recipe.ingredientGroups, "Ingredients"), "Ingredients"),
    list(recipe.steps),
    sameAsDefault(labels(recipe.stepGroups, "Method"), "Method")
  ]);
}
function isLayoutWrittenByPerson(recipe) {
  const layout = recipe.cookingLayout;
  if (!layout?.ingredientGroups?.length || !layout.stepPhases?.length) return false;
  const own = ingredientFingerprints(recipe.ingredients);
  const shown = ingredientFingerprints(layout.ingredientGroups.flatMap((group) => group?.items ?? []));
  return own.length > 0 && own.join("\n") === shown.join("\n");
}
const NORMALIZE_TIMEOUT_MS = 25e3;
const STALE_CLAIM_MS = 9e4;
const SAFE_RECIPE_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_METADATA_ITEMS = 50;
const MAX_METADATA_JOINED_CHARS = 3e3;
const MAX_SOURCE_TEXT_CHARS = 1e5;
const MAX_ERROR_MESSAGE_CHARS = 280;
const MAX_FINISH_ATTEMPTS = 4;
function capStringList(values, maxItems, maxJoinedChars) {
  const out = [];
  let joinedLength = 0;
  for (const raw of values) {
    if (out.length >= maxItems) break;
    const value = typeof raw === "string" ? raw.trim() : String(raw ?? "").trim();
    if (!value) continue;
    const addedLength = out.length === 0 ? value.length : 1 + value.length;
    if (joinedLength + addedLength > maxJoinedChars) {
      if (out.length === 0 && maxJoinedChars > 0) {
        out.push(value.slice(0, maxJoinedChars));
      }
      break;
    }
    out.push(value);
    joinedLength += addedLength;
  }
  return out;
}
function clampMinutes(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return void 0;
  return Math.min(Math.round(value), 10080);
}
function clampServings(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return void 0;
  return Math.min(Math.round(value * 4) / 4, 500);
}
function clampCookingLayout(layout) {
  const activeMinutes = clampMinutes(layout.activeMinutes);
  const totalMinutes = clampMinutes(layout.totalMinutes);
  const servings = clampServings(layout.servings);
  return {
    ...activeMinutes !== void 0 ? { activeMinutes } : {},
    ...totalMinutes !== void 0 ? { totalMinutes } : {},
    ...servings !== void 0 ? { servings } : {},
    equipment: capStringList(layout.equipment ?? [], MAX_METADATA_ITEMS, MAX_METADATA_JOINED_CHARS),
    tags: capStringList(layout.tags ?? [], MAX_METADATA_ITEMS, MAX_METADATA_JOINED_CHARS),
    allergens: capStringList(layout.allergens ?? [], MAX_METADATA_ITEMS, MAX_METADATA_JOINED_CHARS),
    ingredientGroups: (layout.ingredientGroups ?? []).slice(0, 30),
    stepPhases: (layout.stepPhases ?? []).slice(0, 30)
  };
}
function hasCompleteCookingLayout(recipe) {
  const layout = recipe.cookingLayout;
  return Boolean(
    layout && Array.isArray(layout.ingredientGroups) && layout.ingredientGroups.length > 0 && Array.isArray(layout.stepPhases) && layout.stepPhases.length > 0
  );
}
function sanitizeIngredients(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const name2 = item.trim();
      if (name2) out.push({ name: name2 });
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const record = item;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    const amount = typeof record.amount === "string" ? record.amount.trim() : "";
    const original = typeof record.original === "string" ? record.original.trim() : "";
    if (!name && !original) continue;
    out.push({
      name: name || original,
      ...amount ? { amount } : {},
      ...original ? { original } : {}
    });
  }
  return out;
}
function sanitizeSteps(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry) => typeof entry === "string" ? entry.trim() : "").filter(Boolean);
}
function buildFormattingInput(recipe) {
  const existingSourceText = typeof recipe.sourceText === "string" ? recipe.sourceText.trim() : "";
  const hasExistingSourceText = existingSourceText.length > 0;
  const ingredients = sanitizeIngredients(recipe.ingredients);
  const steps = sanitizeSteps(recipe.steps);
  const sourceText = hasExistingSourceText ? existingSourceText.slice(0, MAX_SOURCE_TEXT_CHARS) : buildLegacySourceText(recipe).trim().slice(0, MAX_SOURCE_TEXT_CHARS);
  const aiSourceText = isLayoutWrittenByPerson(recipe) ? buildLegacySourceText(recipe).trim().slice(0, MAX_SOURCE_TEXT_CHARS) : sourceText;
  const hasRecipeBody = hasExistingSourceText || ingredients.length > 0 || steps.length > 0;
  const input = hasRecipeBody ? {
    ...recipe.title?.trim() ? { title: recipe.title.trim() } : {},
    ...aiSourceText ? { sourceText: aiSourceText } : {},
    ...ingredients.length > 0 ? { ingredients } : {},
    ...steps.length > 0 ? { steps } : {},
    ...typeof recipe.servings === "number" && Number.isFinite(recipe.servings) ? { servings: recipe.servings } : {}
  } : null;
  return { input, sourceText, hasExistingSourceText };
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
    return "Formatting took too long. Please tap Retry to try again.";
  }
  const raw = err instanceof Error ? err.message.trim() : "";
  if (!raw) {
    return "Could not format this recipe right now. Please tap Retry.";
  }
  if (/empty normalization|ingredientGroups|stepPhases/i.test(raw)) {
    return "The AI could not organize this recipe cleanly. Please tap Retry.";
  }
  if (/added details/i.test(raw)) {
    return "The AI kept adding times or temperatures this recipe doesn't have, so nothing was changed. Tap Retry to try again.";
  }
  if (/JSON/i.test(raw)) {
    return "The AI sent an incomplete response. Please tap Retry.";
  }
  const clean = raw.replace(/\s+/g, " ").slice(0, MAX_ERROR_MESSAGE_CHARS);
  return `Could not format this recipe: ${clean}`;
}
async function updateIndexEntryNonFatal(db, familyId, recipeId, recipeSnapshot, lastSyncedAt) {
  try {
    const indexEntry = buildRecipeIndexEntry(recipeSnapshot);
    await db.updateDocument(
      `families/${familyId}/meta`,
      "recipeIndex",
      {
        lastSyncedAt,
        recipes: { [recipeId]: indexEntry }
      },
      {
        fieldPaths: ["lastSyncedAt", `recipes.\`${recipeId}\``],
        currentDocumentExists: true
      }
    );
  } catch (err) {
    console.warn(`[normalize-recipe] Non-fatal recipeIndex update skipped for ${recipeId}:`, err);
  }
}
async function finishNormalization(db, familyId, recipeId, finishedAt, decide) {
  for (let attempt = 1; ; attempt++) {
    const found = await db.getDocumentWithVersion("recipes", recipeId);
    if (!found) throw new Error("Recipe was removed while it was being formatted");
    const patch = decide(found.data);
    try {
      await db.updateDocumentIfUnchanged(
        "recipes",
        recipeId,
        { normalizationError: null, ...patch, normalizationClaimedAt: null },
        found.updateTime
      );
    } catch (err) {
      if (err instanceof FirestoreVersionConflictError && attempt < MAX_FINISH_ATTEMPTS) continue;
      throw err;
    }
    const saved = { ...found.data };
    delete saved.normalizationClaimedAt;
    delete saved.normalizationError;
    Object.assign(saved, patch);
    await updateIndexEntryNonFatal(db, familyId, recipeId, saved, finishedAt);
    return saved;
  }
}
function isStaleNormalizationClaim(claimedAt, nowMs = Date.now(), staleMs = STALE_CLAIM_MS) {
  if (!claimedAt || typeof claimedAt !== "string") return true;
  const parsed = Date.parse(claimedAt);
  if (!Number.isFinite(parsed)) return true;
  return nowMs - parsed >= staleMs;
}
async function normalizeRecipeForHousehold(params) {
  const { db, familyId, recipeId, force = false } = params;
  const timeoutMs = params.timeoutMs ?? NORMALIZE_TIMEOUT_MS;
  const nowFn = params.now ?? (() => /* @__PURE__ */ new Date());
  const nowDate = nowFn();
  const nowMs = nowDate.getTime();
  const nowIso = nowDate.toISOString();
  if (!SAFE_RECIPE_ID_RE.test(recipeId)) {
    return { status: 400, body: { error: "Invalid recipe ID." } };
  }
  const recipe = await db.getDocument("recipes", recipeId);
  if (!recipe) {
    return { status: 404, body: { error: "Recipe not found." } };
  }
  if (recipe.familyId !== familyId) {
    return { status: 403, body: { error: "You do not have access to this recipe." } };
  }
  if (!force && recipe.normalizationStatus === "complete" && hasCompleteCookingLayout(recipe)) {
    return {
      status: 200,
      body: { recipe, status: "complete", alreadyNormalized: true }
    };
  }
  if (recipe.normalizationStatus === "processing" && !isStaleNormalizationClaim(recipe.normalizationClaimedAt, nowMs)) {
    return { status: 202, body: { status: "processing" } };
  }
  const { input, sourceText, hasExistingSourceText } = buildFormattingInput(recipe);
  if (!input) {
    const message = "This recipe has no written ingredients or steps to format yet. Tap Edit to add them.";
    await db.updateDocument(
      "recipes",
      recipeId,
      {
        normalizationStatus: "error",
        normalizationError: message,
        normalizationClaimedAt: null
      },
      { deleteNulls: true }
    ).catch(() => {
    });
    await updateIndexEntryNonFatal(
      db,
      familyId,
      recipeId,
      { ...recipe, normalizationStatus: "error", normalizationError: message },
      nowIso
    );
    return { status: 400, body: { error: message } };
  }
  const apiKey = params.geminiApiKey?.trim() ?? "";
  if (!apiKey) {
    const message = "Recipe formatting is not configured on the server yet.";
    await db.updateDocument(
      "recipes",
      recipeId,
      {
        normalizationStatus: "error",
        normalizationError: message,
        normalizationClaimedAt: null
      },
      { deleteNulls: true }
    ).catch(() => {
    });
    await updateIndexEntryNonFatal(
      db,
      familyId,
      recipeId,
      { ...recipe, normalizationStatus: "error", normalizationError: message },
      nowIso
    );
    return { status: 503, body: { error: message } };
  }
  const claimPatch = {
    normalizationStatus: "processing",
    normalizationClaimedAt: nowIso,
    normalizationError: null,
    ...!hasExistingSourceText && sourceText ? { sourceText } : {}
  };
  await db.updateDocument("recipes", recipeId, claimPatch, { deleteNulls: true });
  const contentBefore = recipeContentFingerprint(recipe);
  const wasEditedMeanwhile = (latest) => recipeContentFingerprint(latest) !== contentBefore;
  try {
    const gemini = await (params.createGemini ?? createGeminiClient)(apiKey);
    const result = await (params.normalizeCore ?? normalizeRecipeCore)(
      gemini,
      input,
      { timeoutMs }
    );
    const cookingLayout = clampCookingLayout(result.cookingLayout);
    const normalizedAt = nowFn().toISOString();
    const saved = await finishNormalization(db, familyId, recipeId, normalizedAt, (latest) => {
      if (wasEditedMeanwhile(latest)) return { normalizationStatus: "idle" };
      const backfills = {};
      if (!latest.title?.trim() && result.suggestedTitle?.trim()) {
        backfills.title = result.suggestedTitle.trim().slice(0, 300);
      }
      if ((!Array.isArray(latest.equipment) || latest.equipment.length === 0) && cookingLayout.equipment.length > 0) {
        backfills.equipment = cookingLayout.equipment;
      }
      if ((typeof latest.prepTime !== "number" || !Number.isFinite(latest.prepTime)) && cookingLayout.activeMinutes !== void 0) {
        backfills.prepTime = cookingLayout.activeMinutes;
      }
      if ((typeof latest.cookTime !== "number" || !Number.isFinite(latest.cookTime)) && cookingLayout.totalMinutes !== void 0) {
        backfills.cookTime = cookingLayout.activeMinutes !== void 0 ? Math.max(0, cookingLayout.totalMinutes - cookingLayout.activeMinutes) : cookingLayout.totalMinutes;
      }
      return { cookingLayout, normalizationStatus: "complete", normalizedAt, ...backfills };
    });
    return {
      status: 200,
      body: { recipe: saved, status: "complete" }
    };
  } catch (err) {
    console.error(`[normalize-recipe] Failed to normalize recipe ${recipeId}:`, err);
    const timedOut = isTimeoutError(err);
    const userMessage = toUserErrorMessage(err);
    const failedAt = nowFn().toISOString();
    await finishNormalization(
      db,
      familyId,
      recipeId,
      failedAt,
      (latest) => wasEditedMeanwhile(latest) ? { normalizationStatus: "idle" } : { normalizationStatus: "error", normalizationError: userMessage }
    ).catch((writeErr) => {
      console.error(`[normalize-recipe] Failed to persist error state for ${recipeId}:`, writeErr);
    });
    return {
      status: timedOut ? 504 : 502,
      body: { error: userMessage }
    };
  }
}
export {
  buildFormattingInput as b,
  clampCookingLayout as c,
  isLayoutWrittenByPerson as i,
  normalizeRecipeForHousehold as n,
  updateIndexEntryNonFatal as u
};
