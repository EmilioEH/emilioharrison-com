import { d as derived } from "./root.js";
import { H as consolidateGroceryList, o as mergeGroceryItemsByKey, I as usableGroceryItems, q as classifyAisle, i as ingredientKey } from "./cooking-format-core.js";
import { g as getMealsBackend, i as isValidWeekId, a as isTestModeActive, m as mealsApiUrl } from "./client.js";
import { e as extractScaledRecipeLines } from "./smart-grocery-core.js";
function buildGroceryPatch(previousItemsByKey, meals, recipesById, householdStaples) {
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
  const derived2 = consolidateGroceryList(planMeals, { householdStaples });
  const { nextItemsByKey, changedKeys, removedKeys } = mergeGroceryItemsByKey(
    previousItemsByKey,
    derived2
  );
  const set = {};
  for (const key of changedKeys) {
    set[key] = nextItemsByKey[key];
  }
  const hasChanges = changedKeys.length > 0 || removedKeys.length > 0;
  return {
    ...changedKeys.length > 0 ? { set } : {},
    ...removedKeys.length > 0 ? { remove: removedKeys } : {},
    nextItemsByKey,
    changedKeys,
    removedKeys,
    hasChanges
  };
}
async function fetchPlannedRecipes(meals, backend = getMealsBackend()) {
  const uniqueIds = Array.from(
    new Set(meals.filter((meal) => !meal.isCooked).map((meal) => meal.recipeId))
  );
  if (uniqueIds.length === 0) return {};
  const docs = await Promise.all(uniqueIds.map((id) => backend.getRecipeDoc(id)));
  const recipesById = {};
  for (const doc of docs) {
    if (doc) recipesById[doc.id] = doc;
  }
  return recipesById;
}
function findMealsNotOnList(meals, recipesById, resolvedIds) {
  const out = [];
  for (const meal of meals) {
    if (meal.isCooked || !resolvedIds.includes(meal.recipeId)) continue;
    const recipe = recipesById[meal.recipeId];
    if (!recipe) {
      out.push({ recipeId: meal.recipeId, title: "", reason: "not-found" });
      continue;
    }
    if (extractScaledRecipeLines(recipe, 1).length > 0) continue;
    const isFormatting = recipe.normalizationStatus === "pending" || recipe.normalizationStatus === "processing";
    out.push({
      recipeId: meal.recipeId,
      title: recipe.title?.trim() || "Untitled Recipe",
      reason: isFormatting ? "formatting" : "no-ingredients"
    });
  }
  return out;
}
function parseIsoDateLocal(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Expected YYYY-MM-DD date, got: ${isoDate}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day);
}
function formatIsoDateLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function shiftWeekIso(weekStartIso, deltaWeeks) {
  const date = parseIsoDateLocal(weekStartIso);
  date.setDate(date.getDate() + deltaWeeks * 7);
  return formatIsoDateLocal(date);
}
function groupGroceryItemsByAisle(items, aisleOrder) {
  if (items.length === 0) return [];
  const canonicalByLower = /* @__PURE__ */ new Map();
  const orderedAisles = [];
  for (const aisle of aisleOrder) {
    const trimmed = aisle.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (canonicalByLower.has(lower)) continue;
    canonicalByLower.set(lower, trimmed);
    orderedAisles.push(trimmed);
  }
  const otherLabel = canonicalByLower.get("other") ?? "Other";
  const buckets = /* @__PURE__ */ new Map();
  for (const item of items) {
    const rawAisle = item.aisle?.trim() ?? "";
    const resolved = canonicalByLower.get(rawAisle.toLowerCase()) ?? otherLabel;
    let bucket = buckets.get(resolved);
    if (!bucket) {
      bucket = [];
      buckets.set(resolved, bucket);
    }
    bucket.push(item);
  }
  const groups = [];
  const seen = /* @__PURE__ */ new Set();
  for (const aisle of orderedAisles) {
    const bucket = buckets.get(aisle);
    if (!bucket || bucket.length === 0) continue;
    bucket.sort((a, b) => a.displayName.localeCompare(b.displayName));
    groups.push({ aisle, items: bucket });
    seen.add(aisle);
  }
  if (!seen.has(otherLabel)) {
    const fallback = buckets.get(otherLabel);
    if (fallback && fallback.length > 0) {
      fallback.sort((a, b) => a.displayName.localeCompare(b.displayName));
      groups.push({ aisle: otherLabel, items: fallback });
    }
  }
  return groups;
}
function describeGroceryItem(item, shortName = (title) => title) {
  const amount = item.amountText?.trim() ?? "";
  if (item.isManual) return amount;
  const byDinner = /* @__PURE__ */ new Map();
  for (const source of item.sourceBreakdown) {
    const title = source.recipeTitle?.trim();
    if (!title) continue;
    const amounts = byDinner.get(title) ?? [];
    const needed = source.amountText?.trim();
    if (needed && !amounts.includes(needed)) amounts.push(needed);
    byDinner.set(title, amounts);
  }
  const dinners = [...byDinner].map(
    ([title, amounts]) => item.isStoreOptimized && amounts.length > 0 ? `${shortName(title)} (${amounts.join(" + ")})` : shortName(title)
  );
  return [amount, dinners.join(", ")].filter(Boolean).join(" · ");
}
const PLAN_UNREACHABLE_MESSAGE = "Can't reach your meal plan yet. It will show up here as soon as there's a signal.";
function getMondayIso(date = /* @__PURE__ */ new Date()) {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayOfWeek = local.getDay();
  const delta = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  local.setDate(local.getDate() + delta);
  const year = local.getFullYear();
  const month = String(local.getMonth() + 1).padStart(2, "0");
  const day = String(local.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function createWeeklyPlanStore(getBackend = getMealsBackend) {
  let activeFamilyId = null;
  let weekStartDate = getMondayIso();
  let plan = null;
  let loading = false;
  let error = null;
  const meals = derived(() => plan?.meals ?? []);
  let unsubPlan = null;
  let mutationChain = Promise.resolve();
  let mutationEpoch = 0;
  function clearListener() {
    unsubPlan?.();
    unsubPlan = null;
  }
  function resetQueueState() {
    mutationEpoch += 1;
  }
  function subscribe() {
    clearListener();
    resetQueueState();
    error = null;
    plan = null;
    if (!activeFamilyId) {
      loading = false;
      return;
    }
    loading = true;
    unsubPlan = getBackend().subscribeWeeklyPlan(
      activeFamilyId,
      weekStartDate,
      (doc, meta) => {
        if (!doc && meta?.confirmed === false) {
          error = PLAN_UNREACHABLE_MESSAGE;
          return;
        }
        plan = doc;
        loading = false;
        error = null;
      },
      (err) => {
        error = err.message;
        loading = false;
      }
    );
  }
  function bind(familyId, isoMonday) {
    const nextWeek = isoMonday && isValidWeekId(isoMonday) ? isoMonday : weekStartDate;
    if (familyId === activeFamilyId && nextWeek === weekStartDate && (familyId === null || unsubPlan !== null)) {
      return;
    }
    activeFamilyId = familyId;
    weekStartDate = nextWeek;
    subscribe();
  }
  function reset() {
    clearListener();
    resetQueueState();
    activeFamilyId = null;
    weekStartDate = getMondayIso();
    plan = null;
    loading = false;
    error = null;
  }
  function setWeek(isoMonday) {
    if (!isValidWeekId(isoMonday)) {
      throw new Error(`Expected Monday ISO date (YYYY-MM-DD), got: ${isoMonday}`);
    }
    if (isoMonday === weekStartDate && (activeFamilyId === null || unsubPlan !== null)) return;
    weekStartDate = isoMonday;
    subscribe();
  }
  function enqueueMutation(change) {
    const familyId = activeFamilyId;
    const targetWeek = weekStartDate;
    if (!familyId) {
      return Promise.reject(new Error("Cannot save weekly plan without an active household."));
    }
    const epoch = mutationEpoch;
    const isCurrent = () => epoch === mutationEpoch && activeFamilyId === familyId && weekStartDate === targetWeek;
    const run = async () => {
      if (!isCurrent()) return plan?.meals ?? [];
      try {
        const saved = await getBackend().updateWeeklyPlan(familyId, targetWeek, change);
        if (isCurrent()) {
          plan = {
            weekStartDate: targetWeek,
            updatedAt: plan?.updatedAt ?? /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString(),
            meals: saved
          };
          loading = false;
          error = null;
        }
        return saved;
      } catch (err) {
        if (isCurrent()) {
          error = err instanceof Error ? err.message : "Failed to save weekly plan.";
        }
        throw err;
      }
    };
    const resultPromise = mutationChain.then(run, run);
    mutationChain = resultPromise.then(() => void 0, () => void 0);
    return resultPromise;
  }
  function addMeal(recipeId, day = null, servingsMultiplier = 1) {
    const safeMultiplier = Number.isFinite(servingsMultiplier) && servingsMultiplier > 0 ? Math.min(servingsMultiplier, 100) : 1;
    return enqueueMutation((current) => {
      const existing = current.find((meal) => meal.recipeId === recipeId);
      if (existing) {
        if (day !== null && existing.day !== day) {
          return current.map((meal) => meal.recipeId === recipeId ? { ...meal, day } : meal);
        }
        return null;
      }
      return [
        ...current,
        {
          recipeId,
          day,
          servingsMultiplier: safeMultiplier,
          isCooked: false,
          addedAt: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
        }
      ];
    });
  }
  function removeMeal(recipeId) {
    return enqueueMutation((current) => {
      const next = current.filter((meal) => meal.recipeId !== recipeId);
      return next.length === current.length ? null : next;
    });
  }
  function setDay(recipeId, day) {
    return enqueueMutation((current) => {
      if (!current.some((meal) => meal.recipeId === recipeId)) return null;
      return current.map((meal) => meal.recipeId === recipeId ? { ...meal, day } : meal);
    });
  }
  function setMultiplier(recipeId, multiplier) {
    const safeMultiplier = Number.isFinite(multiplier) && multiplier > 0 ? Math.min(multiplier, 100) : 1;
    return enqueueMutation((current) => {
      if (!current.some((meal) => meal.recipeId === recipeId)) return null;
      return current.map((meal) => meal.recipeId === recipeId ? { ...meal, servingsMultiplier: safeMultiplier } : meal);
    });
  }
  function toggleCooked(recipeId) {
    const shown = meals().find((meal) => meal.recipeId === recipeId);
    return enqueueMutation((current) => {
      const stored = current.find((meal) => meal.recipeId === recipeId);
      if (!stored) return null;
      const isCooked = !(shown ?? stored).isCooked;
      if (stored.isCooked === isCooked) return null;
      return current.map((meal) => meal.recipeId === recipeId ? { ...meal, isCooked } : meal);
    });
  }
  return {
    get weekStartDate() {
      return weekStartDate;
    },
    get plan() {
      return plan;
    },
    get meals() {
      return meals();
    },
    get loading() {
      return loading;
    },
    get error() {
      return error;
    },
    bind,
    reset,
    setWeek,
    addMeal,
    removeMeal,
    setDay,
    setMultiplier,
    toggleCooked
  };
}
const weeklyPlanStore = createWeeklyPlanStore();
function createGroceryListStore(getBackend = getMealsBackend, options = {}) {
  let activeFamilyId = null;
  let weekStartDate = getMondayIso();
  let list = null;
  let loading = false;
  let error = null;
  let generating = false;
  let generationError = null;
  const shouldUseSmartStoreUnits = options.useSmartStoreUnits ?? (() => getBackend === getMealsBackend && !isTestModeActive());
  const items = derived(() => Object.values(list?.itemsByKey ?? {}).sort((a, b) => (a.displayName ?? "").localeCompare(b.displayName ?? "")));
  let unsubList = null;
  let syncRequestSeq = 0;
  let generateRequestSeq = 0;
  let inFlightGenerateWeek = null;
  let queuedGenerate = null;
  function clearListener() {
    unsubList?.();
    unsubList = null;
  }
  function subscribe() {
    clearListener();
    error = null;
    generationError = null;
    generating = false;
    inFlightGenerateWeek = null;
    queuedGenerate = null;
    list = null;
    syncRequestSeq += 1;
    generateRequestSeq += 1;
    if (!activeFamilyId) {
      loading = false;
      return;
    }
    loading = true;
    unsubList = getBackend().subscribeGroceryList(
      activeFamilyId,
      weekStartDate,
      (doc) => {
        list = doc ? { ...doc, itemsByKey: usableGroceryItems(doc.itemsByKey) } : null;
        loading = false;
      },
      (err) => {
        error = err.message;
        loading = false;
      }
    );
  }
  function bind(familyId, isoMonday) {
    const nextWeek = isoMonday && isValidWeekId(isoMonday) ? isoMonday : weekStartDate;
    if (familyId === activeFamilyId && nextWeek === weekStartDate && (familyId === null || unsubList !== null)) {
      return;
    }
    activeFamilyId = familyId;
    weekStartDate = nextWeek;
    subscribe();
  }
  function reset() {
    clearListener();
    syncRequestSeq += 1;
    generateRequestSeq += 1;
    inFlightGenerateWeek = null;
    queuedGenerate = null;
    activeFamilyId = null;
    weekStartDate = getMondayIso();
    list = null;
    loading = false;
    error = null;
    generating = false;
    generationError = null;
  }
  function setWeek(isoMonday) {
    if (!isValidWeekId(isoMonday)) {
      throw new Error(`Expected Monday ISO date (YYYY-MM-DD), got: ${isoMonday}`);
    }
    if (isoMonday === weekStartDate && (activeFamilyId === null || unsubList !== null)) return;
    weekStartDate = isoMonday;
    subscribe();
  }
  async function setChecked(key, checked) {
    if (!activeFamilyId) {
      throw new Error("Cannot update grocery item without an active household.");
    }
    const existing = list?.itemsByKey[key];
    if (!existing) return;
    error = null;
    try {
      await getBackend().applyGroceryPatch(
        activeFamilyId,
        weekStartDate,
        {
          fields: [
            {
              key,
              fields: {
                isChecked: checked,
                ...checked && existing.addedDeltaText ? { addedDeltaText: void 0 } : {},
                updatedAt: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
              }
            }
          ]
        },
        list
      );
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to update grocery item.";
      throw err;
    }
  }
  async function setPantrySkipped(key, skipped) {
    if (!activeFamilyId) {
      throw new Error("Cannot update pantry status without an active household.");
    }
    if (!list?.itemsByKey[key]) return;
    error = null;
    try {
      await getBackend().applyGroceryPatch(
        activeFamilyId,
        weekStartDate,
        {
          fields: [
            {
              key,
              fields: {
                isPantrySkipped: skipped,
                pantrySweepReviewed: true,
                updatedAt: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
              }
            }
          ]
        },
        list
      );
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to update pantry item.";
      throw err;
    }
  }
  async function setPantrySweepBatch(updates) {
    if (!activeFamilyId) {
      throw new Error("Cannot update pantry status without an active household.");
    }
    const now = /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString();
    const fields = updates.filter((entry) => Boolean(list?.itemsByKey[entry.key])).map((entry) => ({
      key: entry.key,
      fields: {
        isPantrySkipped: entry.skipped,
        pantrySweepReviewed: true,
        updatedAt: now
      }
    }));
    if (fields.length === 0) return;
    error = null;
    try {
      await getBackend().applyGroceryPatch(activeFamilyId, weekStartDate, { fields }, list);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to update pantry items.";
      throw err;
    }
  }
  function createManualKey(name) {
    const slug = ingredientKey(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
    const suffix = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
    return `manual:${slug}-${suffix}`;
  }
  async function addManualItem(name, amountText, aisle) {
    if (!activeFamilyId) {
      throw new Error("Cannot add grocery item without an active household.");
    }
    const cleanName = name.trim();
    if (!cleanName) return;
    const key = createManualKey(cleanName);
    const resolvedAisle = aisle?.trim() || classifyAisle(cleanName);
    const item = {
      key,
      name: ingredientKey(cleanName) || cleanName.toLowerCase(),
      displayName: cleanName,
      aisle: resolvedAisle,
      amountText: amountText.trim(),
      sourceRecipeIds: [],
      sourceBreakdown: [],
      isPantryStaple: false,
      pantrySweepReviewed: false,
      isPantrySkipped: false,
      isChecked: false,
      isManual: true,
      updatedAt: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    error = null;
    try {
      await getBackend().applyGroceryPatch(activeFamilyId, weekStartDate, { set: { [key]: item } }, list);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to add manual item.";
      throw err;
    }
  }
  async function removeManualItem(key) {
    if (!activeFamilyId) {
      throw new Error("Cannot remove grocery item without an active household.");
    }
    const existing = list?.itemsByKey[key];
    if (!existing && !key.startsWith("manual:")) return;
    if (existing && !existing.isManual && !key.startsWith("manual:")) return;
    error = null;
    try {
      await getBackend().applyGroceryPatch(activeFamilyId, weekStartDate, { remove: [key] }, list);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to remove manual item.";
      throw err;
    }
  }
  async function syncDerivedFromPlan(meals, recipesById, staples, expectedWeekStartDate) {
    if (!activeFamilyId) {
      throw new Error("Cannot sync grocery list without an active household.");
    }
    if (loading) return;
    if (expectedWeekStartDate && expectedWeekStartDate !== weekStartDate) return;
    if (list !== null && list.weekStartDate !== weekStartDate) return;
    const patch = buildGroceryPatch(list?.itemsByKey, meals, recipesById, staples);
    if (!patch.hasChanges) {
      return;
    }
    error = null;
    try {
      await getBackend().applyGroceryPatch(
        activeFamilyId,
        weekStartDate,
        {
          ...patch.set ? { set: patch.set } : {},
          ...patch.remove ? { remove: patch.remove } : {}
        },
        list
      );
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to sync grocery list.";
      throw err;
    }
  }
  function clearGenerationError() {
    generationError = null;
  }
  async function generateStoreList(targetWeekStartDate, opts = {}) {
    const familyId = activeFamilyId;
    const targetWeek = targetWeekStartDate ?? weekStartDate;
    if (!familyId) return;
    if (!isValidWeekId(targetWeek) || weekStartDate !== targetWeek) return;
    if (inFlightGenerateWeek === targetWeek) {
      queuedGenerate = {
        weekStartDate: targetWeek,
        force: Boolean(opts.force || queuedGenerate?.force)
      };
      return;
    }
    const requestId = ++generateRequestSeq;
    inFlightGenerateWeek = targetWeek;
    generating = true;
    generationError = null;
    const fetchImpl = options.fetchImpl ?? fetch;
    try {
      const response = await fetchImpl(mealsApiUrl("/api/grocery/generate"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekStartDate: targetWeek,
          ...opts.force ? { force: true } : {}
        })
      });
      if (requestId !== generateRequestSeq || activeFamilyId !== familyId || weekStartDate !== targetWeek) {
        return;
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message = body?.error || "Could not organize your grocery list right now. Please tap Refresh list.";
        generationError = message;
        throw new Error(message);
      }
    } catch (err) {
      if (requestId === generateRequestSeq && activeFamilyId === familyId && weekStartDate === targetWeek && !generationError) {
        generationError = err instanceof Error ? err.message : "Could not organize your grocery list right now. Please tap Refresh list.";
      }
      throw err;
    } finally {
      if (requestId === generateRequestSeq) {
        inFlightGenerateWeek = null;
        const pending = queuedGenerate;
        queuedGenerate = null;
        if (pending && pending.weekStartDate === weekStartDate && activeFamilyId === familyId) {
          void generateStoreList(pending.weekStartDate, { force: pending.force }).catch(() => {
          });
        } else {
          generating = false;
        }
      }
    }
  }
  async function syncFromPlan(meals, staples, expectedWeekStartDate) {
    const familyId = activeFamilyId;
    const targetWeek = expectedWeekStartDate ?? weekStartDate;
    if (!familyId) return;
    if (weekStartDate !== targetWeek) return;
    if (shouldUseSmartStoreUnits()) {
      await generateStoreList(targetWeek, { force: false });
      return;
    }
    if (loading) return;
    if (list !== null && list.weekStartDate !== targetWeek) return;
    const requestId = ++syncRequestSeq;
    const recipesById = await fetchPlannedRecipes(meals, getBackend());
    if (requestId !== syncRequestSeq || activeFamilyId !== familyId || weekStartDate !== targetWeek || loading || list !== null && list.weekStartDate !== targetWeek) {
      return;
    }
    await syncDerivedFromPlan(meals, recipesById, staples, targetWeek);
  }
  return {
    get weekStartDate() {
      return weekStartDate;
    },
    get list() {
      return list;
    },
    get items() {
      return items();
    },
    get loading() {
      return loading;
    },
    get error() {
      return error;
    },
    get generating() {
      return generating;
    },
    get generationError() {
      return generationError;
    },
    get smartStoreUnitsEnabled() {
      return shouldUseSmartStoreUnits();
    },
    bind,
    reset,
    setWeek,
    setChecked,
    setPantrySkipped,
    setPantrySweepBatch,
    addManualItem,
    removeManualItem,
    syncDerivedFromPlan,
    syncFromPlan,
    generateStoreList,
    clearGenerationError
  };
}
const groceryListStore = createGroceryListStore();
export {
  getMondayIso as a,
  groupGroceryItemsByAisle as b,
  describeGroceryItem as d,
  findMealsNotOnList as f,
  groceryListStore as g,
  shiftWeekIso as s,
  weeklyPlanStore as w
};
