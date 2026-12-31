import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot, FieldPath, deleteField, query, collection, where, runTransaction } from "firebase/firestore";
import { D as DEFAULT_PANTRY_STAPLES, F as DEFAULT_AISLE_ORDER, g as parseStepMarkup, w as withMeasuredIngredients, q as classifyAisle, I as usableGroceryItems } from "./cooking-format-core.js";
import { b as buildRecipeIndexEntry } from "./recipe-index.js";
import { w as withVerdict, r as readReviews } from "./family-verdict.js";
const TEST_FAMILY_ID = "test-family";
const TEST_USER = {
  id: "test-user",
  email: "test@emilioharrison.com",
  displayName: "Emilio Test",
  photoURL: "",
  familyId: TEST_FAMILY_ID,
  role: "admin",
  joinedAt: "2026-01-01T00:00:00.000Z"
};
const TEST_PARTNER = {
  id: "test-partner",
  email: "partner@emilioharrison.com",
  displayName: "Lieffort Test",
  photoURL: "",
  familyId: TEST_FAMILY_ID,
  role: "user",
  joinedAt: "2026-01-02T00:00:00.000Z"
};
function createInitialTestHousehold() {
  return {
    id: TEST_FAMILY_ID,
    name: "Lieffort Harrison",
    members: [TEST_USER.id, TEST_PARTNER.id],
    createdBy: TEST_USER.id,
    createdAt: "2026-01-01T00:00:00.000Z",
    lastUpdated: "2026-12-22T00:00:00.000Z",
    dietaryExclusions: [],
    aisleOrder: [...DEFAULT_AISLE_ORDER],
    pantryStaples: [...DEFAULT_PANTRY_STAPLES]
  };
}
function createPotPieRecipe() {
  const item = (amount, name, prep) => {
    const [measured] = withMeasuredIngredients([{ name, amount, ...prep ? { prep } : {} }]);
    return { ...measured, aisle: classifyAisle(name) };
  };
  const step = (leadIn, markup) => ({ leadIn, segments: parseStepMarkup(markup) });
  const filling = [
    item("5 tbsp", "unsalted butter", "divided"),
    item("1", "yellow onion", "diced"),
    item("3", "carrots", "peeled and sliced"),
    item("2 stalks", "celery", "sliced"),
    item("3 cloves", "garlic", "minced"),
    item("1 tbsp", "fresh thyme", "leaves only"),
    item("1/3 cup", "all-purpose flour"),
    item("2 cups", "chicken broth"),
    item("1/2 cup", "heavy cream"),
    item("1 tsp", "kosher salt"),
    item("1/2 tsp", "black pepper"),
    item("3 cups", "cooked chicken", "shredded"),
    item("1 cup", "frozen peas")
  ];
  const top = [item("1 sheet", "puff pastry", "thawed"), item("1", "egg", "beaten")];
  const steps = [
    "Preheat the oven to 400°F and put a rack in the middle.",
    "Melt 4 tbsp of the butter in a Dutch oven over medium heat. Add the onion, carrots, celery and salt and cook until soft but not browned, about 8 minutes.",
    "Stir in the garlic and thyme until fragrant, about 1 minute.",
    "Sprinkle in the flour and stir until it smells a little nutty, about 2 minutes.",
    "Pour in the broth a little at a time, stirring. Add the cream and pepper and simmer until it coats the back of a spoon, about 5 minutes.",
    "Take the pot off the heat. Fold in the chicken, the peas and the remaining butter.",
    "Lay the puff pastry over the pot, tuck in the edges and cut three slits in the top.",
    "Brush with the egg and bake until deep golden, 30 to 35 minutes.",
    "Rest for 10 minutes before serving."
  ];
  const line = (i) => `- ${i.amount} ${i.name}${i.prep ? `, ${i.prep}` : ""}`;
  return {
    id: "recipe-potpie",
    familyId: TEST_FAMILY_ID,
    createdBy: TEST_USER.id,
    title: "Sunday Chicken Pot Pie",
    subtitle: "Puff pastry lid, thyme cream sauce",
    protein: "Chicken",
    servings: 6,
    prepTime: 35,
    cookTime: 45,
    equipment: ["Dutch Oven"],
    tags: ["Comfort Food"],
    ingredients: [...filling, ...top],
    steps,
    sourceText: [
      "Sunday Chicken Pot Pie",
      "Serves 6 | Prep 35 min | Cook 45 min",
      "Ingredients:",
      ...[...filling, ...top].map(line),
      "Directions:",
      ...steps.map((text, index) => `${index + 1}. ${text}`)
    ].join("\n"),
    normalizationStatus: "complete",
    createdAt: "2026-12-09T12:00:00.000Z",
    updatedAt: "2026-12-19T12:00:00.000Z",
    cookingLayout: {
      activeMinutes: 35,
      totalMinutes: 80,
      servings: 6,
      equipment: ["Dutch Oven"],
      tags: ["Comfort Food"],
      allergens: ["Dairy", "Gluten", "Eggs"],
      ingredientGroups: [
        { label: "Filling", items: filling },
        { label: "Pastry top", items: top }
      ],
      stepPhases: [
        {
          title: "Make the filling",
          steps: [
            step("Preheat the oven", "Preheat the oven to 400°F and put a rack in the middle."),
            step(
              "Melt the butter",
              "Melt {{4 tbsp}} unsalted butter in a Dutch oven over medium heat. Add the yellow onion, carrots, celery and kosher salt and cook until *soft but not browned*, about 8 minutes."
            ),
            step("Stir in the garlic", "Stir in the garlic and fresh thyme until *fragrant*, about 1 minute."),
            step(
              "Sprinkle in the flour",
              "Sprinkle in the all-purpose flour and stir until it *smells a little nutty*, about 2 minutes."
            ),
            step(
              "Pour in the broth",
              "Pour in the chicken broth a little at a time, stirring. Add the heavy cream and black pepper and simmer until it *coats the back of a spoon*, about 5 minutes."
            ),
            step(
              "Take the pot off the heat",
              "Take the pot off the heat. Fold in the cooked chicken, frozen peas and the remaining butter."
            )
          ]
        },
        {
          title: "Top and bake",
          steps: [
            step(
              "Lay the puff pastry",
              "Lay the puff pastry over the pot, tuck in the edges and cut three slits in the top."
            ),
            step("Brush with the egg", "Brush with the egg and bake until *deep golden*, 30 to 35 minutes."),
            step("Rest for 10 minutes", "Rest for 10 minutes before serving.")
          ]
        }
      ]
    }
  };
}
function createInitialTestRecipes() {
  return [
    {
      id: "recipe-chicken",
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: "Skillet Lemon Herb Chicken Thighs",
      subtitle: "Crisp weeknight chicken with softened sweet onion",
      description: "Dredged chicken thighs seared golden in a cast-iron skillet with sliced yellow onion.",
      protein: "Chicken",
      images: [
        "/protected/meals/api/uploads/fixture-chicken-1.png",
        "/protected/meals/api/uploads/fixture-chicken-2.png"
      ],
      thumbUrl: "/protected/meals/api/uploads/fixture-chicken-1.png",
      servings: 4,
      prepTime: 20,
      cookTime: 20,
      equipment: ["Skillet", "Mixing Bowl"],
      tags: ["Weeknight", "Kid-Friendly"],
      ingredients: [
        {
          id: "c1",
          name: "boneless chicken thighs",
          amount: "1 lb",
          quantity: 1,
          unit: "lb",
          aisle: "Meat & Seafood",
          original: "1 lb boneless chicken thighs"
        },
        {
          id: "c2",
          name: "all-purpose flour",
          amount: "1 cup",
          quantity: 1,
          unit: "cup",
          aisle: "Pantry",
          original: "1 cup all-purpose flour"
        },
        {
          id: "c3",
          name: "yellow onion",
          amount: "1",
          quantity: 1,
          unit: "piece",
          prep: "thinly sliced",
          aisle: "Produce",
          original: "1 yellow onion, thinly sliced"
        },
        {
          id: "c4",
          name: "olive oil",
          amount: "2 tbsp",
          quantity: 2,
          unit: "tbsp",
          aisle: "Pantry",
          original: "2 tbsp olive oil"
        },
        {
          id: "c5",
          name: "kosher salt",
          amount: "1/2 tsp",
          quantity: 0.5,
          unit: "tsp",
          aisle: "Pantry",
          original: "1/2 tsp kosher salt"
        }
      ],
      steps: [
        "Pat 1 lb boneless chicken thighs dry and toss with 1 cup all-purpose flour and 1/2 tsp kosher salt.",
        "Warm 2 tbsp olive oil over medium-high heat and sear the chicken until deep golden brown, about 5 minutes per side.",
        "Add 1 sliced yellow onion and cook until fragrant and translucent, about 4 minutes."
      ],
      sourceText: [
        "Skillet Lemon Herb Chicken Thighs",
        "Serves 4 | Prep 20 min | Cook 20 min",
        "Ingredients:",
        "- 1 lb boneless chicken thighs",
        "- 1 cup all-purpose flour",
        "- 1 yellow onion, thinly sliced",
        "- 2 tbsp olive oil",
        "- 1/2 tsp kosher salt",
        "Directions:",
        "1. Pat chicken thighs dry and dredge in flour and kosher salt.",
        "2. Sear in olive oil until deep golden brown, about 5 minutes per side.",
        "3. Cook sliced yellow onion until fragrant and translucent."
      ].join("\n"),
      normalizationStatus: "complete",
      normalizedAt: "2026-12-20T12:00:00.000Z",
      createdAt: "2026-12-10T12:00:00.000Z",
      updatedAt: "2026-12-20T12:00:00.000Z",
      cookingLayout: {
        activeMinutes: 20,
        totalMinutes: 40,
        servings: 4,
        equipment: ["Skillet", "Mixing Bowl"],
        tags: ["Weeknight", "Kid-Friendly"],
        allergens: ["gluten"],
        ingredientGroups: [
          {
            label: "For the Chicken",
            items: [
              {
                name: "boneless chicken thighs",
                amount: "1 lb",
                quantity: 1,
                unit: "lb",
                aisle: "Meat & Seafood"
              },
              {
                name: "all-purpose flour",
                amount: "1 cup",
                quantity: 1,
                unit: "cup",
                aisle: "Pantry"
              },
              {
                name: "yellow onion",
                amount: "1",
                quantity: 1,
                unit: "piece",
                prep: "thinly sliced",
                aisle: "Produce"
              },
              {
                name: "olive oil",
                amount: "2 tbsp",
                quantity: 2,
                unit: "tbsp",
                aisle: "Pantry"
              },
              {
                name: "kosher salt",
                amount: "1/2 tsp",
                quantity: 0.5,
                unit: "tsp",
                aisle: "Pantry"
              }
            ]
          }
        ],
        stepPhases: [
          {
            title: "Prepare & Dredge",
            steps: [
              {
                leadIn: "Coat the chicken",
                segments: parseStepMarkup(
                  "Pat {{1 lb}} boneless chicken thighs dry and toss with {{1 cup}} all-purpose flour and {{1/2 tsp}} kosher salt."
                ),
                techniqueNote: "Drying the thighs first keeps the crust crisp instead of steaming."
              }
            ]
          },
          {
            title: "Sear & Finish",
            steps: [
              {
                leadIn: "Sear until golden",
                segments: parseStepMarkup(
                  "Warm {{2 tbsp}} olive oil over medium-high heat and sear the chicken until *deep golden brown*, about 5 minutes per side."
                ),
                techniqueNote: "Avoid crowding the skillet so the exterior browns evenly."
              },
              {
                leadIn: "Soften the onion",
                segments: parseStepMarkup(
                  "Add {{1}} yellow onion and cook until *fragrant and translucent*, about 4 minutes."
                )
              }
            ]
          }
        ]
      }
    },
    {
      id: "recipe-pasta",
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_PARTNER.id,
      title: "Garlicky Chicken & Cilantro Pasta",
      subtitle: "Bright weeknight skillet pasta with fresh herbs",
      description: "Quick pasta tossed with browned chicken thighs, diced onion, olive oil, and cilantro.",
      protein: "Chicken",
      servings: 4,
      prepTime: 25,
      cookTime: 10,
      equipment: ["Dutch Oven", "Skillet"],
      tags: ["Weeknight"],
      ingredients: [
        {
          id: "p1",
          name: "boneless chicken thighs",
          amount: "1 lb",
          quantity: 1,
          unit: "lb",
          aisle: "Meat & Seafood",
          original: "1 lb boneless chicken thighs"
        },
        {
          id: "p2",
          name: "yellow onion",
          amount: "1/2",
          quantity: 0.5,
          unit: "piece",
          prep: "diced",
          aisle: "Produce",
          original: "1/2 yellow onion, diced"
        },
        {
          id: "p3",
          name: "olive oil",
          amount: "1/4 cup",
          quantity: 0.25,
          unit: "cup",
          aisle: "Pantry",
          original: "1/4 cup olive oil"
        },
        {
          id: "p4",
          name: "fresh cilantro",
          amount: "1 bunch",
          quantity: 1,
          unit: "bunch",
          aisle: "Produce",
          original: "1 bunch fresh cilantro"
        },
        {
          id: "p5",
          name: "dried pasta",
          amount: "8 oz",
          quantity: 8,
          unit: "oz",
          aisle: "Pantry",
          original: "8 oz dried pasta"
        }
      ],
      steps: [
        "Boil 8 oz dried pasta in salted water until al dente, reserving half a cup of pasta water.",
        "Warm 1/4 cup olive oil in a skillet, cook 1 lb chicken thighs with 1/2 yellow onion until browned, then fold in pasta and 1 bunch fresh cilantro."
      ],
      sourceText: [
        "Garlicky Chicken & Cilantro Pasta",
        "Serves 4 | Prep 25 min | Cook 10 min",
        "Ingredients:",
        "- 1 lb boneless chicken thighs",
        "- 1/2 yellow onion, diced",
        "- 1/4 cup olive oil",
        "- 1 bunch fresh cilantro",
        "- 8 oz dried pasta",
        "Directions:",
        "1. Boil dried pasta until al dente.",
        "2. Cook chicken and onion in olive oil, then toss with pasta and fresh cilantro."
      ].join("\n"),
      normalizationStatus: "complete",
      normalizedAt: "2026-12-21T12:00:00.000Z",
      createdAt: "2026-12-12T12:00:00.000Z",
      updatedAt: "2026-12-21T12:00:00.000Z",
      cookingLayout: {
        activeMinutes: 25,
        totalMinutes: 35,
        servings: 4,
        equipment: ["Dutch Oven", "Skillet"],
        tags: ["Weeknight"],
        allergens: ["gluten"],
        ingredientGroups: [
          {
            label: "Pasta & Skillet",
            items: [
              {
                name: "boneless chicken thighs",
                amount: "1 lb",
                quantity: 1,
                unit: "lb",
                aisle: "Meat & Seafood"
              },
              {
                name: "yellow onion",
                amount: "1/2",
                quantity: 0.5,
                unit: "piece",
                prep: "diced",
                aisle: "Produce"
              },
              {
                name: "olive oil",
                amount: "1/4 cup",
                quantity: 0.25,
                unit: "cup",
                aisle: "Pantry"
              },
              {
                name: "fresh cilantro",
                amount: "1 bunch",
                quantity: 1,
                unit: "bunch",
                aisle: "Produce"
              },
              {
                name: "dried pasta",
                amount: "8 oz",
                quantity: 8,
                unit: "oz",
                aisle: "Pantry"
              }
            ]
          }
        ],
        stepPhases: [
          {
            title: "Boil & Toss",
            steps: [
              {
                leadIn: "Cook the pasta",
                segments: parseStepMarkup(
                  "Boil {{8 oz}} dried pasta in salted water until *al dente*, reserving half a cup of pasta water."
                )
              },
              {
                leadIn: "Brown chicken & aromatics",
                segments: parseStepMarkup(
                  "Warm {{1/4 cup}} olive oil in a skillet, cook {{1 lb}} boneless chicken thighs with {{1/2}} yellow onion until cooked through, then fold in pasta and {{1 bunch}} fresh cilantro."
                )
              }
            ]
          }
        ]
      }
    },
    createPotPieRecipe(),
    {
      id: "recipe-legacy",
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: "Sheet Pan Roasted Sausage & Peppers",
      description: "An un-normalized legacy recipe ready to read, plan, and shop immediately.",
      protein: "Pork",
      servings: 4,
      prepTime: 15,
      cookTime: 30,
      equipment: ["Sheet Pan"],
      tags: ["Leftovers"],
      ingredients: [
        {
          id: "l1",
          name: "italian sausage",
          amount: "1 lb",
          quantity: 1,
          unit: "lb",
          aisle: "Meat & Seafood",
          original: "1 lb italian sausage"
        },
        {
          id: "l2",
          name: "bell pepper",
          amount: "2",
          quantity: 2,
          unit: "piece",
          prep: "sliced",
          aisle: "Produce",
          original: "2 bell peppers, sliced"
        },
        {
          id: "l3",
          name: "olive oil",
          amount: "2 tbsp",
          quantity: 2,
          unit: "tbsp",
          aisle: "Pantry",
          original: "2 tbsp olive oil"
        }
      ],
      structuredIngredients: [
        {
          original: "1 lb italian sausage",
          name: "italian sausage",
          amount: 1,
          unit: "lb",
          category: "Meat & Seafood"
        },
        {
          original: "2 bell peppers, sliced",
          name: "bell pepper",
          amount: 2,
          unit: "piece",
          category: "Produce"
        },
        {
          original: "2 tbsp olive oil",
          name: "olive oil",
          amount: 2,
          unit: "tbsp",
          category: "Pantry"
        }
      ],
      steps: [
        "Preheat the oven to 425°F and line a sheet pan.",
        "Toss sliced bell peppers and Italian sausage with olive oil and roast 25 to 30 minutes until browned."
      ],
      normalizationStatus: "idle",
      createdAt: "2026-12-01T12:00:00.000Z",
      updatedAt: "2026-12-01T12:00:00.000Z"
    }
  ];
}
function clone(value) {
  return structuredClone(value);
}
function notify(listeners, value) {
  for (const listener of listeners) {
    listener(clone(value));
  }
}
function createMockBackend() {
  const households = /* @__PURE__ */ new Map([[TEST_FAMILY_ID, createInitialTestHousehold()]]);
  const membersByFamily = /* @__PURE__ */ new Map([
    [TEST_FAMILY_ID, [clone(TEST_USER), clone(TEST_PARTNER)]]
  ]);
  const recipes = new Map(
    createInitialTestRecipes().map((recipe) => [recipe.id, recipe])
  );
  const recipeData = /* @__PURE__ */ new Map();
  const weeklyPlans = /* @__PURE__ */ new Map();
  const groceryLists = /* @__PURE__ */ new Map();
  function buildIndexDoc(familyId) {
    const entries = {};
    for (const recipe of recipes.values()) {
      if (recipe.familyId === familyId) {
        entries[recipe.id] = buildRecipeIndexEntry(recipe);
      }
    }
    return {
      lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
      recipes: entries
    };
  }
  const indexDocs = /* @__PURE__ */ new Map([[TEST_FAMILY_ID, buildIndexDoc(TEST_FAMILY_ID)]]);
  const householdListeners = /* @__PURE__ */ new Map();
  const memberListeners = /* @__PURE__ */ new Map();
  const indexListeners = /* @__PURE__ */ new Map();
  const recipeListeners = /* @__PURE__ */ new Map();
  const recipeDataListeners = /* @__PURE__ */ new Map();
  const planListeners = /* @__PURE__ */ new Map();
  const groceryListeners = /* @__PURE__ */ new Map();
  function addListener(map, key, cb, initial) {
    let set = map.get(key);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      map.set(key, set);
    }
    set.add(cb);
    cb(clone(initial));
    return () => {
      set?.delete(cb);
      if (set && set.size === 0) map.delete(key);
    };
  }
  function emit(map, key, val) {
    const set = map.get(key);
    if (!set) return;
    notify(set, val);
  }
  const compositeKey = (familyId, id) => `${familyId}::${id}`;
  return {
    subscribeHousehold(familyId, onNext) {
      return addListener(householdListeners, familyId, onNext, households.get(familyId) ?? null);
    },
    async updateHouseholdSettings(familyId, patch) {
      const current = households.get(familyId);
      if (!current) throw new Error(`Household ${familyId} not found`);
      const next = {
        ...current,
        ...patch.name !== void 0 ? { name: patch.name } : {},
        ...patch.dietaryExclusions !== void 0 ? { dietaryExclusions: [...patch.dietaryExclusions] } : {},
        ...patch.aisleOrder !== void 0 ? { aisleOrder: [...patch.aisleOrder] } : {},
        ...patch.pantryStaples !== void 0 ? { pantryStaples: [...patch.pantryStaples] } : {},
        lastUpdated: (/* @__PURE__ */ new Date()).toISOString()
      };
      households.set(familyId, next);
      emit(householdListeners, familyId, next);
    },
    subscribeMembers(familyId, onNext) {
      return addListener(memberListeners, familyId, onNext, membersByFamily.get(familyId) ?? []);
    },
    async getIndexDoc(familyId) {
      const doc2 = indexDocs.get(familyId);
      return doc2 ? clone(doc2) : null;
    },
    subscribeIndexDoc(familyId, onNext) {
      return addListener(indexListeners, familyId, onNext, indexDocs.get(familyId) ?? null);
    },
    async setIndexDoc(familyId, doc2) {
      const next = {
        lastSyncedAt: doc2.lastSyncedAt || (/* @__PURE__ */ new Date()).toISOString(),
        recipes: clone(doc2.recipes)
      };
      indexDocs.set(familyId, next);
      emit(indexListeners, familyId, next);
    },
    async upsertIndexEntry(familyId, entry) {
      const current = indexDocs.get(familyId) ?? {
        lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
        recipes: {}
      };
      const next = {
        lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
        recipes: {
          ...current.recipes,
          [entry.id]: clone(entry)
        }
      };
      indexDocs.set(familyId, next);
      emit(indexListeners, familyId, next);
    },
    async removeIndexEntry(familyId, recipeId) {
      const current = indexDocs.get(familyId);
      if (!current) return;
      const nextRecipes = { ...current.recipes };
      delete nextRecipes[recipeId];
      const next = {
        lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
        recipes: nextRecipes
      };
      indexDocs.set(familyId, next);
      emit(indexListeners, familyId, next);
    },
    async syncIndexNow(familyId) {
      const next = buildIndexDoc(familyId);
      indexDocs.set(familyId, next);
      emit(indexListeners, familyId, next);
      return { count: Object.keys(next.recipes).length, lastSyncedAt: next.lastSyncedAt };
    },
    async getRecipeDoc(recipeId) {
      const doc2 = recipes.get(recipeId);
      return doc2 ? clone(doc2) : null;
    },
    subscribeRecipe(recipeId, onNext) {
      return addListener(recipeListeners, recipeId, onNext, recipes.get(recipeId) ?? null);
    },
    async saveRecipeDoc(recipeId, patch, options) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const existing = recipes.get(recipeId);
      const isCreate = options?.isCreate ?? !existing;
      let next;
      if (isCreate) {
        next = {
          ...clone(patch),
          id: recipeId,
          familyId: options?.familyId ?? patch.familyId ?? TEST_FAMILY_ID,
          createdBy: options?.createdBy ?? patch.createdBy ?? TEST_USER.id,
          title: patch.title?.trim() || "Untitled Recipe",
          createdAt: patch.createdAt ?? now,
          updatedAt: now
        };
      } else {
        if (!existing) throw new Error(`Recipe ${recipeId} not found`);
        const preservedSourceText = typeof existing.sourceText === "string" && existing.sourceText.length > 0 ? existing.sourceText : patch.sourceText;
        next = {
          ...clone(existing),
          ...clone(patch),
          id: existing.id,
          familyId: existing.familyId,
          createdBy: existing.createdBy,
          createdAt: existing.createdAt,
          ...preservedSourceText !== void 0 ? { sourceText: preservedSourceText } : {},
          updatedAt: now
        };
      }
      recipes.set(recipeId, next);
      emit(recipeListeners, recipeId, next);
      return clone(next);
    },
    async getRecipeData(familyId, recipeId) {
      const doc2 = recipeData.get(compositeKey(familyId, recipeId));
      return doc2 ? clone(doc2) : null;
    },
    subscribeRecipeData(familyId, recipeId, onNext) {
      const key = compositeKey(familyId, recipeId);
      return addListener(recipeDataListeners, key, onNext, recipeData.get(key) ?? null);
    },
    async saveRecipeData(familyId, recipeId, patch) {
      const key = compositeKey(familyId, recipeId);
      const existing = recipeData.get(key);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const next = {
        ...existing ? clone(existing) : { id: recipeId },
        ...patch.pinnedNote !== void 0 ? { pinnedNote: patch.pinnedNote } : {},
        updatedAt: now
      };
      recipeData.set(key, next);
      emit(recipeDataListeners, key, next);
    },
    async saveVerdict(familyId, recipeId, verdict) {
      const key = compositeKey(familyId, recipeId);
      const existing = recipeData.get(key);
      const next = {
        ...existing ? clone(existing) : { id: recipeId },
        reviews: withVerdict(readReviews(existing?.reviews), {
          recipeId,
          userId: TEST_USER.id,
          userName: TEST_USER.displayName,
          verdict,
          now: (/* @__PURE__ */ new Date()).toISOString()
        })
      };
      recipeData.set(key, next);
      emit(recipeDataListeners, key, next);
    },
    subscribeWeeklyPlan(familyId, weekId, onNext) {
      const key = compositeKey(familyId, weekId);
      return addListener(planListeners, key, onNext, weeklyPlans.get(key) ?? null);
    },
    async updateWeeklyPlan(familyId, weekId, change) {
      const key = compositeKey(familyId, weekId);
      const current = clone(weeklyPlans.get(key)?.meals ?? []);
      const meals = change(current);
      if (meals === null) return current;
      const next = {
        weekStartDate: weekId,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        meals: clone(meals)
      };
      weeklyPlans.set(key, next);
      emit(planListeners, key, next);
      return clone(next.meals);
    },
    subscribeGroceryList(familyId, weekId, onNext) {
      const key = compositeKey(familyId, weekId);
      return addListener(groceryListeners, key, onNext, groceryLists.get(key) ?? null);
    },
    async saveGroceryList(familyId, weekId, itemsByKey) {
      const key = compositeKey(familyId, weekId);
      const next = {
        weekStartDate: weekId,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        itemsByKey: clone(itemsByKey)
      };
      groceryLists.set(key, next);
      emit(groceryListeners, key, next);
    },
    async applyGroceryPatch(familyId, weekId, patch, fallbackDoc) {
      const key = compositeKey(familyId, weekId);
      const existingDoc = groceryLists.get(key);
      const baseItems = clone(existingDoc?.itemsByKey ?? fallbackDoc?.itemsByKey ?? {});
      const now = (/* @__PURE__ */ new Date()).toISOString();
      let mutated = false;
      if (patch.set) {
        for (const [itemKey, item] of Object.entries(patch.set)) {
          baseItems[itemKey] = clone(item);
          mutated = true;
        }
      }
      if (patch.fields) {
        for (const entry of patch.fields) {
          const target = baseItems[entry.key];
          if (!target) continue;
          const updated = { ...target };
          for (const [field, val] of Object.entries(entry.fields)) {
            if (val === void 0) {
              delete updated[field];
            } else {
              updated[field] = clone(val);
            }
          }
          baseItems[entry.key] = updated;
          mutated = true;
        }
      }
      if (patch.remove) {
        for (const removeKey of patch.remove) {
          delete baseItems[removeKey];
          mutated = true;
        }
      }
      if (existingDoc && !mutated) return;
      const next = {
        weekStartDate: weekId,
        updatedAt: now,
        itemsByKey: baseItems
      };
      groceryLists.set(key, next);
      emit(groceryListeners, key, next);
    }
  };
}
const __vite_import_meta_env__ = {};
const MEALS_BASE = "/protected/meals";
function mealsApiUrl(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${MEALS_BASE}${normalized}`;
}
const WEEK_ID_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
function isValidWeekId(value) {
  return WEEK_ID_PATTERN.test(value);
}
function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item));
  }
  if (value !== null && typeof value === "object") {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (val !== void 0) {
        out[key] = stripUndefined(val);
      }
    }
    return out;
  }
  return value;
}
const ALLOWED_RECIPE_CREATE_KEYS = /* @__PURE__ */ new Set([
  "id",
  "familyId",
  "createdBy",
  "title",
  "subtitle",
  "description",
  "servings",
  "prepTime",
  "cookTime",
  "equipment",
  "tags",
  "dietary",
  "protein",
  "mealType",
  "dishType",
  "cuisine",
  "difficulty",
  "creationMethod",
  "ingredients",
  "structuredIngredients",
  "ingredientGroups",
  "steps",
  "stepGroups",
  "sourceUrl",
  "sourceLabel",
  "sourceText",
  "sourceImage",
  "finishedImage",
  "images",
  "thumbUrl",
  "normalizationStatus",
  "cookingLayout",
  "createdAt",
  "updatedAt"
]);
const ALLOWED_RECIPE_UPDATE_KEYS = /* @__PURE__ */ new Set([
  "title",
  "subtitle",
  "description",
  "servings",
  "prepTime",
  "cookTime",
  "equipment",
  "tags",
  "dietary",
  "protein",
  "mealType",
  "dishType",
  "cuisine",
  "difficulty",
  "ingredients",
  "structuredIngredients",
  "ingredientGroups",
  "steps",
  "stepGroups",
  "sourceUrl",
  "sourceLabel",
  "sourceText",
  "sourceImage",
  "finishedImage",
  "images",
  "thumbUrl",
  "normalizationStatus",
  "cookingLayout",
  "updatedAt"
]);
function pickAllowedKeys(source, allowed) {
  const out = {};
  for (const [key, val] of Object.entries(source)) {
    if (allowed.has(key) && val !== void 0) {
      out[key] = stripUndefined(val);
    }
  }
  return out;
}
function toError(err) {
  return err instanceof Error ? err : new Error(String(err));
}
function isTestModeActive() {
  return __vite_import_meta_env__?.PUBLIC_TEST_MODE === "true";
}
const isTestMode = __vite_import_meta_env__?.PUBLIC_TEST_MODE === "true";
const firebaseConfig = {
  apiKey: "",
  authDomain: void 0,
  projectId: void 0,
  storageBucket: void 0,
  messagingSenderId: void 0,
  appId: void 0
};
let isFirebaseConfigured = Boolean(firebaseConfig.apiKey);
const shouldInitFirebase = typeof window !== "undefined" && !isTestMode && isFirebaseConfigured;
let app = shouldInitFirebase ? getApps()[0] ?? initializeApp(firebaseConfig) : null;
let auth = app ? getAuth(app) : null;
let db = app ? getFirestore(app) : null;
new GoogleAuthProvider();
function requireDb() {
  if (!db) {
    throw new Error("Firebase Firestore is not initialized in this environment");
  }
  return db;
}
const PLAN_NOT_SAVED_MESSAGE = "Couldn't save to your meal plan. Check your signal and try again.";
const PLAN_UPDATE_TIMEOUT_MS = 12e3;
const NO_CONNECTION_CODES = /* @__PURE__ */ new Set(["unavailable", "deadline-exceeded", "cancelled", "aborted"]);
async function updateWeeklyPlanInFirestore(database, familyId, weekId, change, timeoutMs = PLAN_UPDATE_TIMEOUT_MS) {
  if (!isValidWeekId(weekId)) throw new Error(`Invalid week ID: ${weekId}`);
  const ref = doc(database, "families", familyId, "weeklyPlans", weekId);
  let gaveUp = false;
  let timer;
  const save = runTransaction(database, async (tx) => {
    const snap = await tx.get(ref);
    if (gaveUp) throw new Error(PLAN_NOT_SAVED_MESSAGE);
    const stored = snap.exists() ? snap.data().meals : void 0;
    const current = Array.isArray(stored) ? stored : [];
    const next = change(current);
    if (next === null) return current;
    const meals = next.map(
      (meal) => stripUndefined({
        recipeId: meal.recipeId,
        day: meal.day ?? null,
        servingsMultiplier: meal.servingsMultiplier,
        isCooked: meal.isCooked,
        addedAt: meal.addedAt
      })
    );
    tx.set(ref, { weekStartDate: weekId, updatedAt: (/* @__PURE__ */ new Date()).toISOString(), meals });
    return meals;
  });
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      gaveUp = true;
      reject(new Error(PLAN_NOT_SAVED_MESSAGE));
    }, timeoutMs);
  });
  try {
    return await Promise.race([save, timeout]);
  } catch (err) {
    const code = String(err?.code ?? "");
    if (NO_CONNECTION_CODES.has(code)) {
      throw new Error(PLAN_NOT_SAVED_MESSAGE);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    save.catch(() => {
    });
  }
}
const firestoreBackend = {
  subscribeHousehold(familyId, onNext, onError) {
    const ref = doc(requireDb(), "families", familyId);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onNext(null);
          return;
        }
        onNext({ id: snap.id, ...snap.data() });
      },
      (err) => onError?.(toError(err))
    );
  },
  async updateHouseholdSettings(familyId, patch) {
    const ref = doc(requireDb(), "families", familyId);
    const allowedPatch = {
      lastUpdated: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (patch.name !== void 0) allowedPatch.name = patch.name;
    if (patch.dietaryExclusions !== void 0) {
      allowedPatch.dietaryExclusions = [...patch.dietaryExclusions];
    }
    if (patch.aisleOrder !== void 0) allowedPatch.aisleOrder = [...patch.aisleOrder];
    if (patch.pantryStaples !== void 0) allowedPatch.pantryStaples = [...patch.pantryStaples];
    await updateDoc(ref, allowedPatch);
  },
  subscribeMembers(familyId, onNext, onError) {
    const q = query(collection(requireDb(), "users"), where("familyId", "==", familyId));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((memberSnap) => {
          const data = memberSnap.data();
          return {
            id: memberSnap.id,
            email: typeof data.email === "string" ? data.email : void 0,
            displayName: typeof data.displayName === "string" && data.displayName || typeof data.email === "string" && data.email || memberSnap.id,
            photoURL: typeof data.photoURL === "string" ? data.photoURL : void 0,
            familyId: typeof data.familyId === "string" ? data.familyId : null,
            role: typeof data.role === "string" ? data.role : void 0,
            joinedAt: typeof data.joinedAt === "string" ? data.joinedAt : void 0
          };
        });
        onNext(list);
      },
      (err) => onError?.(toError(err))
    );
  },
  async getIndexDoc(familyId) {
    const ref = doc(requireDb(), "families", familyId, "meta", "recipeIndex");
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data();
  },
  subscribeIndexDoc(familyId, onNext, onError) {
    const ref = doc(requireDb(), "families", familyId, "meta", "recipeIndex");
    return onSnapshot(
      ref,
      (snap) => onNext(snap.exists() ? snap.data() : null),
      (err) => onError?.(toError(err))
    );
  },
  async setIndexDoc(familyId, indexDoc) {
    const ref = doc(requireDb(), "families", familyId, "meta", "recipeIndex");
    await setDoc(ref, {
      lastSyncedAt: indexDoc.lastSyncedAt || (/* @__PURE__ */ new Date()).toISOString(),
      recipes: stripUndefined(indexDoc.recipes)
    });
  },
  async upsertIndexEntry(familyId, entry) {
    const ref = doc(requireDb(), "families", familyId, "meta", "recipeIndex");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const cleanEntry = stripUndefined(entry);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        lastSyncedAt: now,
        recipes: { [entry.id]: cleanEntry }
      });
      return;
    }
    await updateDoc(ref, new FieldPath("recipes", entry.id), cleanEntry, "lastSyncedAt", now);
  },
  async removeIndexEntry(familyId, recipeId) {
    const ref = doc(requireDb(), "families", familyId, "meta", "recipeIndex");
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, new FieldPath("recipes", recipeId), deleteField(), "lastSyncedAt", (/* @__PURE__ */ new Date()).toISOString());
  },
  async syncIndexNow(_familyId) {
    const res = await fetch(mealsApiUrl("/api/sync-index"), {
      method: "POST",
      credentials: "include"
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => null);
      throw new Error(payload?.error || `Failed to sync library index (${res.status})`);
    }
    return await res.json();
  },
  async getRecipeDoc(recipeId) {
    const ref = doc(requireDb(), "recipes", recipeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  },
  subscribeRecipe(recipeId, onNext, onError) {
    const ref = doc(requireDb(), "recipes", recipeId);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onNext(null);
          return;
        }
        onNext({ id: snap.id, ...snap.data() });
      },
      (err) => onError?.(toError(err))
    );
  },
  async saveRecipeDoc(recipeId, patch, options) {
    const ref = doc(requireDb(), "recipes", recipeId);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (options?.isCreate) {
      const familyId = options.familyId ?? patch.familyId;
      const createdBy = options.createdBy ?? patch.createdBy ?? auth?.currentUser?.uid;
      if (!familyId || !createdBy) {
        throw new Error("Creating a recipe requires familyId and createdBy");
      }
      const createPayload = pickAllowedKeys(
        {
          ...patch,
          id: recipeId,
          familyId,
          createdBy,
          title: patch.title?.trim() || "Untitled Recipe",
          createdAt: patch.createdAt ?? now,
          updatedAt: now
        },
        ALLOWED_RECIPE_CREATE_KEYS
      );
      await setDoc(ref, createPayload);
      return createPayload;
    }
    const updatePayload = pickAllowedKeys(
      { ...patch, updatedAt: now },
      ALLOWED_RECIPE_UPDATE_KEYS
    );
    if ("sourceText" in updatePayload) {
      const existingSnap = await getDoc(ref);
      const existingSource = existingSnap.exists() ? existingSnap.data()?.sourceText : void 0;
      if (typeof existingSource === "string" && existingSource.length > 0) {
        delete updatePayload.sourceText;
      }
    }
    await updateDoc(ref, updatePayload);
    const updatedSnap = await getDoc(ref);
    if (!updatedSnap.exists()) {
      return { id: recipeId, ...patch, updatedAt: now };
    }
    return { id: updatedSnap.id, ...updatedSnap.data() };
  },
  async getRecipeData(familyId, recipeId) {
    const ref = doc(requireDb(), "families", familyId, "recipeData", recipeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  },
  subscribeRecipeData(familyId, recipeId, onNext, onError) {
    const ref = doc(requireDb(), "families", familyId, "recipeData", recipeId);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onNext(null);
          return;
        }
        onNext({ id: snap.id, ...snap.data() });
      },
      (err) => onError?.(toError(err))
    );
  },
  async saveRecipeData(familyId, recipeId, patch) {
    const ref = doc(requireDb(), "families", familyId, "recipeData", recipeId);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const payload = { updatedAt: now };
    if (patch.pinnedNote !== void 0) {
      payload.pinnedNote = patch.pinnedNote;
    }
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { id: recipeId, ...payload });
      return;
    }
    await updateDoc(ref, payload);
  },
  async saveVerdict(_familyId, recipeId, verdict) {
    const res = await fetch(mealsApiUrl(`/api/recipes/${encodeURIComponent(recipeId)}/verdict`), {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verdict })
    });
    if (res.ok) return;
    const payload = await res.json().catch(() => null);
    throw new Error(payload?.error || "Could not save your answer. Please try again.");
  },
  subscribeWeeklyPlan(familyId, weekId, onNext, onError) {
    const ref = doc(requireDb(), "families", familyId, "weeklyPlans", weekId);
    return onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snap) => snap.exists() ? onNext(snap.data(), { confirmed: true }) : onNext(null, { confirmed: !snap.metadata.fromCache }),
      (err) => onError?.(toError(err))
    );
  },
  async updateWeeklyPlan(familyId, weekId, change) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error(PLAN_NOT_SAVED_MESSAGE);
    }
    return updateWeeklyPlanInFirestore(requireDb(), familyId, weekId, change);
  },
  subscribeGroceryList(familyId, weekId, onNext, onError) {
    const ref = doc(requireDb(), "families", familyId, "groceryLists", weekId);
    return onSnapshot(
      ref,
      (snap) => onNext(snap.exists() ? snap.data() : null),
      (err) => onError?.(toError(err))
    );
  },
  async saveGroceryList(familyId, weekId, itemsByKey) {
    if (!isValidWeekId(weekId)) throw new Error(`Invalid week ID: ${weekId}`);
    const ref = doc(requireDb(), "families", familyId, "groceryLists", weekId);
    await setDoc(ref, {
      weekStartDate: weekId,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      itemsByKey: stripUndefined(itemsByKey)
    });
  },
  async applyGroceryPatch(familyId, weekId, patch, fallbackDoc) {
    if (!isValidWeekId(weekId)) throw new Error(`Invalid week ID: ${weekId}`);
    const ref = doc(requireDb(), "families", familyId, "groceryLists", weekId);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const itemsByKey = fallbackDoc?.itemsByKey ? stripUndefined(structuredClone(fallbackDoc.itemsByKey)) : {};
      if (patch.set) {
        for (const [key, item] of Object.entries(patch.set)) {
          itemsByKey[key] = stripUndefined(item);
        }
      }
      if (patch.fields) {
        for (const entry of patch.fields) {
          const current = itemsByKey[entry.key];
          if (!current) continue;
          const updated = { ...current };
          for (const [field, val] of Object.entries(entry.fields)) {
            if (val === void 0) delete updated[field];
            else updated[field] = stripUndefined(val);
          }
          itemsByKey[entry.key] = updated;
        }
      }
      if (patch.remove) {
        for (const key of patch.remove) {
          delete itemsByKey[key];
        }
      }
      await setDoc(ref, {
        weekStartDate: weekId,
        updatedAt: now,
        itemsByKey
      });
      return;
    }
    const existingItemsByKey = snap.data()?.itemsByKey;
    const updateEntries = buildGroceryUpdateArgs(existingItemsByKey, patch);
    if (updateEntries.length === 0) return;
    const args = [];
    for (const [fieldPath, value] of updateEntries) {
      args.push(fieldPath, value);
    }
    args.push("weekStartDate", weekId, "updatedAt", now);
    const [firstField, firstValue, ...rest] = args;
    await updateDoc(ref, firstField, firstValue, ...rest);
  }
};
function buildGroceryUpdateArgs(existingItemsByKey, patch) {
  const existing = usableGroceryItems(existingItemsByKey);
  const removedKeys = new Set(patch.remove ?? []);
  const entries = [];
  if (patch.set) {
    for (const [key, item] of Object.entries(patch.set)) {
      if (removedKeys.has(key)) continue;
      entries.push([new FieldPath("itemsByKey", key), stripUndefined(item)]);
    }
  }
  if (patch.fields) {
    for (const entry of patch.fields) {
      if (removedKeys.has(entry.key)) continue;
      const existsInRemote = Object.prototype.hasOwnProperty.call(existing, entry.key) && existing[entry.key] != null;
      if (!existsInRemote) continue;
      for (const [field, val] of Object.entries(entry.fields)) {
        entries.push([
          new FieldPath("itemsByKey", entry.key, field),
          val === void 0 ? deleteField() : stripUndefined(val)
        ]);
      }
    }
  }
  if (patch.remove) {
    for (const key of patch.remove) {
      entries.push([new FieldPath("itemsByKey", key), deleteField()]);
    }
  }
  return entries;
}
let cachedMockBackend = null;
function getMealsBackend() {
  if (isTestModeActive()) {
    if (!cachedMockBackend) {
      cachedMockBackend = createMockBackend();
    }
    return cachedMockBackend;
  }
  return firestoreBackend;
}
export {
  isTestModeActive as a,
  getMealsBackend as g,
  isValidWeekId as i,
  mealsApiUrl as m
};
