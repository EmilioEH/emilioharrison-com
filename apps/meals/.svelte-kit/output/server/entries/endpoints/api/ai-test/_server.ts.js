import { json } from "@sveltejs/kit";
import { S as SLOTS } from "../../../../chunks/types.js";
import { g as getEnv } from "../../../../chunks/env.js";
import { F as FirestoreVersionConflictError, g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../chunks/firebase-rest.js";
import { w as withMeasuredIngredients, p as parseIngredientLine, i as ingredientKey, f as findLostDetails, a as findAddedDetails, s as sharedWords, b as isTipFromRecipe, c as convert, n as normalizeUnit } from "../../../../chunks/grocery-coverage.js";
import { e as extractScaledRecipeLines, g as generateStoreGroceryList } from "../../../../chunks/smart-grocery-core.js";
import { c as createGeminiClient, n as normalizeRecipeCore } from "../../../../chunks/normalize-recipe-core.js";
import { b as buildFormattingInput, c as clampCookingLayout } from "../../../../chunks/normalize-recipe.js";
const nameWords = (name) => ingredientKey(name).split(" ").filter(Boolean);
function likeness(a, b) {
  const left = nameWords(a);
  const right = nameWords(b);
  const shared = left.filter((word) => right.includes(word)).length;
  if (shared === 0) return 0;
  const all = shared / Math.min(left.length, right.length);
  return all > 0.5 ? all / 2 + shared / Math.max(left.length, right.length) / 2 : 0;
}
const isPlainCount = (unit) => !unit || normalizeUnit(unit).family === "count" || normalizeUnit(unit).family === null;
function sameAmount(a, b) {
  if (a.quantity === void 0 || b.quantity === void 0) return false;
  const close = (x, y) => Math.abs(x - y) <= Math.max(x, y) * 0.04;
  if (isPlainCount(a.unit) && isPlainCount(b.unit)) return close(a.quantity, b.quantity);
  const converted = convert(a.quantity, a.unit ?? "", b.unit ?? "");
  return converted !== null && close(converted, b.quantity);
}
const NUMBERS = /\d+\s+\d+\/\d+|\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?/g;
function isPrintedOnLine(item, wanted) {
  if (item.quantity === void 0) return false;
  const printed = [...wanted.line.matchAll(NUMBERS)].map(
    ([number]) => parseIngredientLine(`${number} cup x`).quantity
  );
  const hasNumber = printed.some((n) => n !== void 0 && Math.abs(n - item.quantity) < 0.02);
  const unitsOnLine = wanted.line.toLowerCase().split(/[^a-z]+/).map((word) => normalizeUnit(word).id);
  return hasNumber && (isPlainCount(item.unit) || unitsOnLine.includes(normalizeUnit(item.unit).id));
}
const describe = (item) => [item.amount, item.name].filter(Boolean).join(" ").trim();
function ingredientProblems(layout, facts) {
  const items = withMeasuredIngredients(layout.ingredientGroups.flatMap((group) => group.items));
  const wanted = facts.ingredients.map((line) => {
    const parsed = parseIngredientLine(line);
    return { line, name: parsed.name, quantity: parsed.quantity, unit: parsed.unit };
  });
  if (wanted.length === 0) return [];
  const pairs = wanted.flatMap(
    (want, w) => items.map((item, i) => {
      const like = likeness(want.name, item.name);
      return { w, i, score: like === 0 ? 0 : like + (sameAmount(item, want) ? 0.4 : 0) };
    })
  ).filter((pair) => pair.score > 0).sort((a, b) => b.score - a.score);
  const itemFor = /* @__PURE__ */ new Map();
  const used = /* @__PURE__ */ new Set();
  for (const { w, i } of pairs) {
    if (itemFor.has(w) || used.has(i)) continue;
    itemFor.set(w, i);
    used.add(i);
  }
  const problems = [];
  const addUp = (parts) => {
    const unit = parts[0].unit;
    const amounts = parts.map(
      (part) => part.quantity === void 0 ? null : isPlainCount(part.unit) && isPlainCount(unit) ? part.quantity : convert(part.quantity, part.unit ?? "", unit ?? "")
    );
    return amounts.includes(null) ? {} : { quantity: amounts.reduce((sum, amount) => sum + amount, 0), unit };
  };
  wanted.forEach((want, w) => {
    const index = itemFor.get(w);
    if (index === void 0) {
      const twin = items.findIndex((item2) => likeness(want.name, item2.name) >= 0.99);
      const twins2 = wanted.filter((other) => likeness(other.name, want.name) >= 0.99);
      if (twin >= 0 && (want.quantity === void 0 || sameAmount(addUp(twins2), items[twin]))) return;
      problems.push({ kind: "missing", text: want.line });
      return;
    }
    const item = items[index];
    if (want.quantity === void 0 || sameAmount(item, want) || isPrintedOnLine(item, want)) return;
    const twins = wanted.filter((other) => likeness(other.name, want.name) >= 0.99);
    if (twins.length > 1 && sameAmount(addUp(twins), item)) return;
    const parts = items.map((other, i) => ({ other, i })).filter(({ other, i }) => i === index || !used.has(i) && likeness(other.name, item.name) >= 0.99);
    if (parts.length > 1 && sameAmount(addUp(parts.map(({ other }) => other)), want)) {
      parts.forEach(({ i }) => used.add(i));
      return;
    }
    problems.push({ kind: "amount", text: `"${want.line}" became "${describe(item)}"` });
  });
  const sourceWords = new Set(nameWords(facts.source.replace(/[(),\n]/g, " ")));
  items.forEach((item, i) => {
    if (used.has(i)) return;
    const words = nameWords(item.name);
    const isRepeat = items.some((other, o) => used.has(o) && likeness(other.name, item.name) >= 0.99);
    const isInRecipe = words.length > 0 && words.every((word) => sourceWords.has(word));
    if (facts.isAnswerKey || !isInRecipe && !isRepeat) {
      problems.push({ kind: "added", text: describe(item) });
    }
  });
  return problems;
}
const sentencesIn = (text) => text.split(/(?<=[.!?])\s+(?=[\p{Lu}\d])/u).map((sentence) => sentence.trim()).filter(Boolean);
function stepProblems(layout, facts) {
  const steps = layout.stepPhases.flatMap((phase) => phase.steps);
  const texts = steps.map((step) => step.segments.map((segment) => segment.value).join(""));
  const withTips = steps.map((step, i) => `${texts[i]} ${step.techniqueNote ?? ""}`);
  const given = facts.steps.join("\n");
  const cooking = facts.isAnswerKey ? [given, ...facts.ingredients].join("\n") : facts.source;
  const problems = [];
  for (const text of findLostDetails(layout, given)) problems.push({ kind: "time-lost", text });
  for (const text of findAddedDetails(layout, cooking)) problems.push({ kind: "time-added", text });
  const nearby = withTips.map((_, i) => withTips.slice(Math.max(0, i - 1), i + 2).join(" "));
  for (const sentence of facts.steps.flatMap(sentencesIn)) {
    const kept = nearby.map((text) => sharedWords(sentence, text)).filter((s) => s !== null);
    if (kept.length > 0 && Math.max(...kept) < 0.5) problems.push({ kind: "step-lost", text: sentence });
  }
  if (facts.order) {
    const all = withTips.join("\n");
    let from = 0;
    for (const mark of facts.order) {
      const at = all.slice(from).search(mark);
      if (at < 0) {
        const kind = mark.test(all) ? "step-order" : "step-lost";
        problems.push({ kind, text: `The part about "${mark.source}"` });
      } else {
        from += at;
      }
    }
  }
  texts.forEach((text) => {
    const known = sharedWords(text, cooking);
    if (known !== null && known < 0.6) problems.push({ kind: "step-added", text });
    if (sentencesIn(text).length > 2 || text.split(/\s+/).length > 45) {
      problems.push({ kind: "step-long", text });
    }
  });
  for (const segment of steps.flatMap((step) => step.segments)) {
    if (segment.type === "cue" && !isTipFromRecipe(segment.value, cooking)) {
      problems.push({ kind: "tip-added", text: `"${segment.value}"` });
    }
  }
  return problems;
}
function madeUpTips(rawAnswer, source) {
  try {
    const raw = JSON.parse(rawAnswer);
    return (raw.stepPhases ?? []).flatMap((phase) => phase.steps ?? []).map((step) => step.techniqueNote).filter((tip) => typeof tip === "string" && tip.trim() !== "").filter((tip) => !isTipFromRecipe(tip, source)).map((tip) => ({ kind: "tip-added", text: tip.trim() }));
  } catch {
    return [];
  }
}
function checkRecipe(layout, facts, rawAnswer = "") {
  return [
    ...ingredientProblems(layout, facts),
    ...stepProblems(layout, facts),
    ...madeUpTips(rawAnswer, facts.source)
  ];
}
function factsFromInput(input) {
  const ingredients = (input.ingredients ?? []).map(
    (item) => item.original ?? [item.amount, item.name].filter(Boolean).join(" ")
  );
  const steps = input.steps ?? [];
  return {
    ingredients,
    steps,
    source: [input.title, input.sourceText, ...ingredients, ...steps].filter(Boolean).join("\n"),
    isAnswerKey: false
  };
}
const HAND_PIES = {
  key: "k1",
  title: "Chicken and Corn Hand Pies",
  why: "Made up for this test: two columns run together, and notes that must stay out.",
  input: {
    title: "Chicken and Corn Hand Pies",
    sourceText: `WEEKEND BAKING
Chicken and Corn Hand Pies
MAKES 12 pies     HANDS-ON 45 min     TOTAL 1 hr 50 min

Notes on our changes
Makes 12 pies instead of 8. We swapped the lard for cold butter, and the cream for whole milk.

Ingredients
FILLING                                        DOUGH
1¼ lb boneless chicken thighs, cut             3 cups all-purpose flour
  into ½-inch pieces                           1½ tsp fine salt
2 tbsp olive oil                               1 cup cold unsalted butter, cubed
1 small yellow onion, finely diced             ½ cup ice water
1½ cups corn kernels                           TO FINISH
¾ tsp smoked paprika                           1 large egg, beaten
1 tsp kosher salt                              1 tbsp sesame seeds (optional)
2 tsp cornstarch
⅓ cup whole milk

Instructions
1 Make the dough. Rub the cold butter into the flour and fine salt until it looks like coarse crumbs.
  Stir in the ice water, press into a disk, wrap and chill for 1 hour.
2 Cook the filling. Heat the olive oil in a large skillet over medium-high heat. Brown the chicken
  for 6 minutes. Add the onion, corn, smoked paprika and kosher salt and cook 5 minutes until the
  onion is soft.
3 Thicken it. Whisk the cornstarch into the milk, pour it into the skillet and simmer 2 minutes until
  thick. Let the filling cool completely.
4 Shape the pies. Heat the oven to 400°F. Roll the dough out and cut 12 circles. Spoon filling onto
  each one, fold and crimp the edges with a fork.
5 Bake. Brush with the beaten egg, scatter over the sesame seeds and bake 25 minutes until deep
  golden. Rest 10 minutes before eating.

MAKE-AHEAD                          FREEZING                          REHEATING
The filling keeps 2 days in         Freeze baked pies for up          Reheat from frozen at 325°F
the refrigerator.                   to 3 months.                      for 18 minutes.

DOUBLE BATCH OF DOUGH: 6 cups all-purpose flour, 1 tbsp fine salt, 2 cups cold unsalted butter, 1 cup ice water.`
  },
  ingredients: [
    "1¼ lb boneless chicken thighs",
    "2 tbsp olive oil",
    "1 small yellow onion",
    "1½ cups corn kernels",
    "¾ tsp smoked paprika",
    "1 tsp kosher salt",
    "2 tsp cornstarch",
    "⅓ cup whole milk",
    "3 cups all-purpose flour",
    "1½ tsp fine salt",
    "1 cup unsalted butter",
    "½ cup ice water",
    "1 large egg",
    "1 tbsp sesame seeds"
  ],
  steps: [
    "Rub the cold butter into the flour and fine salt until it looks like coarse crumbs. Stir in the ice water, press into a disk, wrap and chill for 1 hour.",
    "Heat the olive oil in a large skillet over medium-high heat. Brown the chicken for 6 minutes. Add the onion, corn, smoked paprika and kosher salt and cook 5 minutes until the onion is soft.",
    "Whisk the cornstarch into the milk, pour it into the skillet and simmer 2 minutes until thick. Let the filling cool completely.",
    "Heat the oven to 400°F. Roll the dough out and cut 12 circles. Spoon filling onto each one, fold and crimp the edges with a fork.",
    "Brush with the beaten egg, scatter over the sesame seeds and bake 25 minutes until deep golden. Rest 10 minutes before eating."
  ],
  order: [/crumbs/i, /chill/i, /brown/i, /paprika/i, /cornstarch/i, /cool/i, /crimp/i, /brush/i, /rest/i]
};
const BRAISED_BEEF = {
  key: "k2",
  title: "Braised Beef with Polenta and Green Sauce",
  why: "Made up for this test: long, three parts, and the recipe leaves out the oven heat.",
  input: {
    title: "Braised Beef with Polenta and Green Sauce",
    sourceText: `Braised Beef with Polenta and Green Sauce
Serves 6

A slow Sunday dinner. My aunt always made it with short ribs, and it is just as good with lamb.

For the beef
3 lb beef chuck, cut into 2-inch pieces
2½ tsp kosher salt, divided
1 tbsp canola oil
2 yellow onions, sliced
6 cloves garlic, 4 smashed and 2 grated
2 tbsp tomato paste
1 cup dry red wine
2 cups beef stock
3 sprigs thyme
1 bay leaf

For the polenta
5 cups water
1¼ cups coarse polenta
3 tbsp unsalted butter
¾ cup grated Parmesan

For the green sauce
1 cup parsley leaves, chopped
2 tbsp capers, drained
½ cup olive oil
1 tbsp red wine vinegar

Method
Season the beef with 2 teaspoons of the salt. Heat the canola oil in a heavy pot over medium-high heat and brown the beef in two batches, about 8 minutes each. Set it aside.
Turn the heat down to medium. Cook the onions in the same pot for 10 to 12 minutes until soft and brown. Add the smashed garlic and the tomato paste and stir for 1 minute.
Pour in the wine and let it bubble until almost gone. Return the beef with the stock, thyme and bay leaf. Cover and move the pot to a low oven until a fork slides in with no effort.
About 45 minutes before you want to eat, bring the water to a boil. Pour in the polenta slowly, whisking all the time. Lower the heat and cook 35 minutes, stirring often. Take it off the heat and beat in the butter and Parmesan.
While the polenta cooks, stir together the parsley, capers, olive oil, vinegar, the grated garlic and the last ½ teaspoon of salt.
Take out the thyme and bay leaf. Spoon the beef over the polenta and finish with the green sauce.

Tip: If the polenta gets stiff while it waits, whisk in a splash of hot water.
Leftovers keep 4 days in the refrigerator.`,
    servings: 6
  },
  ingredients: [
    "3 lb beef chuck",
    "2½ tsp kosher salt",
    "1 tbsp canola oil",
    "2 yellow onions",
    "6 cloves garlic",
    "2 tbsp tomato paste",
    "1 cup dry red wine",
    "2 cups beef stock",
    "3 sprigs thyme",
    "1 bay leaf",
    "5 cups water",
    "1¼ cups coarse polenta",
    "3 tbsp unsalted butter",
    "¾ cup Parmesan",
    "1 cup parsley leaves",
    "2 tbsp capers",
    "½ cup olive oil",
    "1 tbsp red wine vinegar"
  ],
  steps: [
    "Season the beef with 2 teaspoons of the salt. Heat the canola oil in a heavy pot over medium-high heat and brown the beef in two batches, about 8 minutes each. Set it aside.",
    "Turn the heat down to medium. Cook the onions in the same pot for 10 to 12 minutes until soft and brown. Add the smashed garlic and the tomato paste and stir for 1 minute.",
    "Pour in the wine and let it bubble until almost gone. Return the beef with the stock, thyme and bay leaf. Cover and move the pot to a low oven until a fork slides in with no effort.",
    "About 45 minutes before you want to eat, bring the water to a boil. Pour in the polenta slowly, whisking all the time. Lower the heat and cook 35 minutes, stirring often. Take it off the heat and beat in the butter and Parmesan.",
    "While the polenta cooks, stir together the parsley, capers, olive oil, vinegar, the grated garlic and the last ½ teaspoon of salt.",
    "Take out the thyme and bay leaf. Spoon the beef over the polenta and finish with the green sauce.",
    "If the polenta gets stiff while it waits, whisk in a splash of hot water."
  ],
  // The green sauce is made while the polenta cooks, so either may come first.
  order: [/batches/i, /tomato paste/i, /wine/i, /oven/i, /polenta/i, /spoon/i]
};
const KNOWN_RECIPES = [HAND_PIES, BRAISED_BEEF];
const MAX_OUTPUT_TOKENS = 12e3;
const TESTED_MODELS = {
  /** What the app used when the test was made. Written out, so a switch can't rename the results. */
  today: {
    price: { input: 0.25, output: 1.5 },
    settings: {
      model: "gemini-3.1-flash-lite",
      thinkingConfig: { thinkingBudget: 0 },
      maxOutputTokens: MAX_OUTPUT_TOKENS
    }
  },
  next: {
    price: { input: 0.3, output: 2.5 },
    settings: {
      model: "gemini-3.5-flash-lite",
      thinkingConfig: { thinkingLevel: "MINIMAL" },
      maxOutputTokens: MAX_OUTPUT_TOKENS
    }
  },
  strong: {
    price: { input: 1.5, output: 7.5 },
    settings: {
      model: "gemini-helium",
      thinkingConfig: { thinkingLevel: "LOW" },
      maxOutputTokens: MAX_OUTPUT_TOKENS
    }
  }
};
const LIMIT_USD = 1;
const EXPECTED_USD = 0.4;
const usd = (role, inputTokens, outputTokens) => (inputTokens * TESTED_MODELS[role].price.input + outputTokens * TESTED_MODELS[role].price.output) / 1e6;
const costOf = (role, calls) => calls.reduce((sum, call) => sum + usd(role, call.inputTokens, call.outputTokens), 0);
function mostItCanCost(role, inputCharacters) {
  const instructions = 5e3;
  const read = Math.ceil(inputCharacters / 2) + instructions;
  return usd(role, read * 2 + MAX_OUTPUT_TOKENS, MAX_OUTPUT_TOKENS * 2);
}
const PASS_MARK = {
  /** The app stops waiting after 25 seconds (NORMALIZE_TIMEOUT_MS), so a slower answer is an error. */
  maxSeconds: 25,
  maxCentsPerRecipe: 2,
  /** The stronger model costs about three times as much, so it has to win by this many picks. */
  extraPicksForStrong: 2
};
const PASS_MARK_TEXT = [
  "Every recipe comes out, and within 25 seconds.",
  "On the two recipes with an answer key: no ingredient, amount, time or step is missing, wrong or made up.",
  "On your own recipes: no more possible mistakes than today's AI.",
  "You turn it down no more often than today's AI.",
  "It costs 2 cents or less per recipe."
];
const SERIOUS = /* @__PURE__ */ new Set([
  "missing",
  "amount",
  "added",
  "time-lost",
  "time-added",
  "step-lost",
  "step-order",
  "step-added",
  "list-lost"
]);
const isSerious = (problem) => SERIOUS.has(problem.kind);
function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const NAMES = {
  today: "Gemini 3.1 Flash-Lite",
  next: "Gemini 3.5 Flash-Lite",
  strong: "Gemini Helium"
};
function tally(role, allRuns, votes) {
  const runs = allRuns.filter((run) => run.role === role);
  return {
    runs,
    failed: runs.filter((run) => run.failure || (run.seconds ?? 0) > PASS_MARK.maxSeconds).length,
    serious: (kind) => runs.filter((run) => run.kind === kind).flatMap((run) => run.problems).filter(isSerious).length,
    no: votes.filter((vote) => vote.no.includes(role)).length,
    picked: votes.filter((vote) => vote.best === role).length
  };
}
function report(role, runs, votes) {
  const mine = tally(role, runs, votes);
  const today = tally("today", runs, votes);
  const recipeRuns = mine.runs.filter((run) => run.kind !== "list");
  const seconds = mine.runs.map((run) => run.seconds).filter((s) => s !== null);
  const cents = recipeRuns.length ? recipeRuns.reduce((sum, run) => sum + run.costUsd, 0) / recipeRuns.length * 100 : null;
  const own = mine.serious("recipe") + mine.serious("list");
  const ownToday = today.serious("recipe") + today.serious("list");
  const problems = mine.runs.flatMap((run) => run.problems);
  const marks = [
    {
      label: "Comes out in time",
      passed: mine.runs.length > 0 && mine.failed === 0,
      detail: mine.failed === 0 ? "every time" : `failed ${mine.failed} of ${mine.runs.length}`
    },
    {
      label: "Matches the answer key",
      passed: mine.serious("known") === 0 && !recipeRuns.some((r) => r.kind === "known" && r.failure),
      detail: recipeRuns.some((r) => r.kind === "known" && r.failure) ? "one did not come out" : count(mine.serious("known"), "mistake")
    },
    {
      label: "Your own recipes",
      passed: own <= ownToday,
      detail: role === "today" ? count(own, "possible mistake") : `${count(own, "possible mistake")}, today's AI has ${ownToday}`
    },
    {
      label: "Turned down",
      passed: mine.no <= today.no,
      detail: role === "today" ? count(mine.no, "time") : `${count(mine.no, "time")}, today's AI ${today.no}`
    },
    {
      label: "Cost per recipe",
      passed: cents !== null && cents <= PASS_MARK.maxCentsPerRecipe,
      detail: cents === null ? "not known" : `${cents.toFixed(1)} cents`
    }
  ];
  return {
    role,
    name: NAMES[role],
    picked: mine.picked,
    turnedDown: mine.no,
    answers: votes.length,
    medianSeconds: median(seconds),
    slowestSeconds: seconds.length ? Math.max(...seconds) : null,
    centsPerRecipe: cents,
    seriousProblems: problems.filter(isSerious).length,
    smallProblems: problems.filter((problem) => !isSerious(problem)).length,
    marks,
    passed: marks.every((mark) => mark.passed),
    incomplete: mine.runs.some((run) => run.failure === "service")
  };
}
function judge(runs, votes) {
  const models = ["today", "next", "strong"].map((role) => report(role, runs, votes));
  const [today, next, strong] = models;
  if (today.incomplete || next.incomplete || strong.incomplete) {
    const names = models.filter((model) => model.incomplete).map((model) => model.name);
    return {
      models,
      headline: "The test is not complete",
      explanation: `Some versions from ${names.join(" and ")} never came in, so this can't pick a winner fairly. Google did not answer, or the test reached its spending limit.`
    };
  }
  if (strong.passed && (!next.passed || strong.picked >= next.picked + PASS_MARK.extraPicksForStrong)) {
    return {
      models,
      headline: `${strong.name} did best`,
      explanation: next.passed ? `It passed every mark and was picked ${count(strong.picked - next.picked, "more time")} than ${next.name}, which is what its higher price asked for.` : `It is the only new one that passed every mark. ${next.name} did not.`
    };
  }
  if (next.passed) {
    return {
      models,
      headline: `${next.name} is good enough to switch to`,
      explanation: `It passed every mark. ${strong.name} costs more and did not win by enough to be worth it.`
    };
  }
  return {
    models,
    headline: "Stay with today's AI for now",
    explanation: "Neither new one passed every mark. Google keeps the one you have until at least May 7, 2027, so there is time to improve the instructions and test again."
  };
}
const PICK_COUNT = 5;
const MAX_SOURCE_CHARACTERS = 12e3;
const PICK_FIELDS = ["title", "ingredients", "ingredientGroups", "steps", "sourceText"];
const lengthOf = (recipe) => (recipe.sourceText ?? "").length + JSON.stringify([recipe.ingredients, recipe.steps]).length;
function canBeTested(recipe) {
  return Boolean(
    recipe.title?.trim() && (recipe.ingredients?.length ?? 0) >= 3 && (recipe.steps?.length ?? 0) >= 2 && lengthOf(recipe) <= MAX_SOURCE_CHARACTERS * 2 && (recipe.sourceText ?? "").length <= MAX_SOURCE_CHARACTERS
  );
}
const timesIn = (recipe) => ((recipe.steps ?? []).join(" ").match(/\d+\s*(?:minutes?|mins?|hours?|hrs?|seconds?|°|degrees)/gi) ?? []).length;
function suggestRecipes(all) {
  const left = all.filter(canBeTested).sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const picks = [];
  const take = (why, score) => {
    if (picks.length >= PICK_COUNT) return;
    let best = null;
    let bestScore = 0;
    for (const recipe of left) {
      if (picks.some((pick) => pick.id === recipe.id || pick.title === recipe.title.trim())) continue;
      const value = score(recipe);
      if (value > bestScore) [best, bestScore] = [recipe, value];
    }
    if (best) picks.push({ id: best.id, title: best.title.trim(), why });
  };
  const size = (recipe) => recipe.ingredients?.length ?? 0;
  const tamales = (recipe) => /tamale/i.test(recipe.title) ? 1 + lengthOf(recipe) : 0;
  take("Hard: one of your tamale recipes", tamales);
  take("Hard: one of your tamale recipes", tamales);
  take("Long, with several parts", (r) => (r.ingredientGroups?.length ?? 0) > 1 ? size(r) : 0);
  take("Short and simple", (r) => size(r) >= 4 ? 1 / size(r) : 0);
  take("Lots of times and temperatures", timesIn);
  take("An everyday length", (r) => 1 / (1 + Math.abs(size(r) - 10)));
  while (picks.length < PICK_COUNT) {
    const before = picks.length;
    take("One more from your list", () => 1);
    if (picks.length === before) break;
  }
  return picks;
}
const COLLECTION = "model_tests";
const TEST_ID = "current";
const RUN_TIMEOUT_MS = 6e4;
const STALE_RUN_MS = 1e5;
const MAX_TRIES = 2;
const MAX_WRITE_ATTEMPTS = 12;
const LIST_RECIPES = 3;
const runKey = (item, slot) => `${item}_${slot}`;
const resultField = (slot) => `result_${slot}`;
const refuse = (status, error) => ({ status, body: { error } });
const parse = (value) => {
  if (typeof value !== "string") return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};
async function readTest(db) {
  const found = await db.getDocumentWithVersion(COLLECTION, TEST_ID);
  const test = parse(found?.data.json);
  return found && test ? { test, version: found.updateTime } : null;
}
async function changeTest(db, change) {
  for (let attempt = 1; ; attempt++) {
    const found = await readTest(db);
    if (!found) throw new Error("The AI test has not been started");
    const { save, result } = change(found.test);
    if (!save) return result;
    try {
      const json2 = JSON.stringify(found.test);
      await db.updateDocumentIfUnchanged(COLLECTION, TEST_ID, { json: json2 }, found.version);
      return result;
    } catch (err) {
      if (!(err instanceof FirestoreVersionConflictError) || attempt >= MAX_WRITE_ATTEMPTS) throw err;
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 120));
    }
  }
}
function shuffled(random) {
  const left = ["today", "next", "strong"];
  const out = [];
  while (left.length) out.push(...left.splice(Math.floor(random() * left.length), 1));
  return out;
}
const secureRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
async function suggest(db, familyId) {
  const all = await db.runQuery(
    "recipes",
    { field: "familyId", op: "EQUAL", value: familyId },
    { select: PICK_FIELDS }
  );
  return suggestRecipes(all);
}
async function startTest({ db, familyId, now = () => /* @__PURE__ */ new Date() }, picks, random = secureRandom) {
  const existing = await readTest(db);
  if (existing) {
    return existing.test.familyId === familyId ? { status: 200, body: { started: true } } : refuse(403, "This test belongs to another family.");
  }
  const ids = [...new Set(picks.map((pick) => pick.id))];
  if (ids.length !== PICK_COUNT || ids.length !== picks.length) {
    return refuse(400, `Pick ${PICK_COUNT} different recipes.`);
  }
  const recipes = await Promise.all(ids.map((id) => db.getDocument("recipes", id)));
  const items = [];
  const contents = {};
  const add = (item, content) => {
    items.push({ ...item, order: shuffled(random) });
    contents[item.key] = content;
  };
  for (const [index, recipe] of recipes.entries()) {
    if (!recipe || recipe.familyId !== familyId) return refuse(404, "One of the recipes is gone.");
    const { input } = buildFormattingInput(recipe);
    if (!input || !canBeTested(recipe)) {
      return refuse(400, `${recipe.title} is too long or has nothing written down. Pick another one.`);
    }
    add(
      { key: `r${index + 1}`, kind: "recipe", title: recipe.title.trim(), why: picks[index].why },
      {
        original: input.sourceText ?? "",
        input,
        facts: factsFromInput(input)
      }
    );
  }
  const meals = recipes.slice(0, LIST_RECIPES).map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    ingredients: recipe.ingredients ?? [],
    ...recipe.cookingLayout ? { cookingLayout: recipe.cookingLayout } : {}
  }));
  add(
    {
      key: "list",
      kind: "list",
      title: "Shopping list",
      why: `For ${meals.map((meal) => meal.title).join(", ")}`
    },
    {
      original: meals.map((meal) => [meal.title, ...extractScaledRecipeLines(meal, 1).map((l) => `- ${l.text}`)].join("\n")).join("\n\n"),
      meals
    }
  );
  for (const known of KNOWN_RECIPES) {
    add({ key: known.key, kind: "known", title: known.title, why: known.why }, {
      original: known.input.sourceText,
      input: known.input,
      facts: {
        ingredients: known.ingredients,
        steps: known.steps,
        source: known.input.sourceText ?? "",
        isAnswerKey: true
      }
    });
  }
  await Promise.all(
    items.map(
      (item) => db.setDocument(COLLECTION, `item-${item.key}`, { familyId, content: JSON.stringify(contents[item.key]) })
    )
  );
  const test = {
    familyId,
    startedAt: now().toISOString(),
    items,
    runs: {},
    votes: {},
    spentUsd: 0
  };
  await db.setDocument(COLLECTION, TEST_ID, { familyId, json: JSON.stringify(test) });
  return { status: 200, body: { started: true } };
}
const isGoogleError = (err) => Boolean(err && typeof err === "object" && "status" in err);
function failureOf(err, timedOut) {
  if (timedOut) return "slow";
  if (isGoogleError(err)) return "service";
  const message = err instanceof Error ? err.message : String(err ?? "");
  if (/normalization|JSON|empty grocery list|missing ingredients array/i.test(message)) return "answer";
  return "service";
}
const toRows = (items) => items.map((item) => ({ aisle: item.aisle, name: item.displayName, amount: item.amountText }));
function leftOff(items, rawAnswer) {
  let names = [];
  try {
    const raw = JSON.parse(rawAnswer);
    names = (raw.ingredients ?? []).map((row) => String(row.name ?? "").toLowerCase());
  } catch {
    return [];
  }
  const known = names.join("\n");
  return items.filter((item) => !item.name.split(" ").some((word) => word.length > 2 && known.includes(word))).map((item) => ({ kind: "list-lost", text: item.displayName }));
}
async function runOne({ db, familyId, now = () => /* @__PURE__ */ new Date() }, itemKey, slot, opts) {
  if (!opts.geminiApiKey) return refuse(503, "The AI is not set up on the server.");
  const found = await readTest(db);
  if (!found) return refuse(404, "The test has not been started.");
  if (found.test.familyId !== familyId) return refuse(403, "This test belongs to another family.");
  const item = found.test.items.find((entry) => entry.key === itemKey);
  if (!item) return refuse(404, "That recipe is not in the test.");
  const stored = await db.getDocument(COLLECTION, `item-${itemKey}`);
  const content = parse(stored?.content);
  if (!content) return refuse(404, "That recipe is not in the test.");
  const role = item.order[SLOTS.indexOf(slot)];
  const key = runKey(itemKey, slot);
  const reserved = mostItCanCost(
    role,
    JSON.stringify(content.input ?? "").length + (content.meals ? (content.original ?? "").length * 4 : 0)
  );
  const claim = await changeTest(db, (test) => {
    const run = test.runs[key];
    const isStale = run?.status === "running" && now().getTime() - Date.parse(run.startedAt) >= STALE_RUN_MS;
    if (run && run.status !== "again" && !isStale) return { save: false, result: "taken" };
    if ((run?.tries ?? 0) >= MAX_TRIES) {
      test.runs[key] = { ...run, status: "failed" };
      return { save: true, result: "taken" };
    }
    if (test.spentUsd + reserved > LIMIT_USD) {
      const isAnyRunning = Object.values(test.runs).some(
        (other) => other.status === "running" && now().getTime() - Date.parse(other.startedAt) < STALE_RUN_MS
      );
      if (isAnyRunning) return { save: false, result: "taken" };
      test.runs[key] = { status: "failed", tries: run?.tries ?? 0, startedAt: now().toISOString() };
      return { save: true, result: "taken" };
    }
    test.spentUsd += reserved;
    test.runs[key] = { status: "running", tries: (run?.tries ?? 0) + 1, startedAt: now().toISOString() };
    return { save: true, result: "mine" };
  });
  if (claim === "taken") {
    return { status: 200, body: { slot: await readSlot(db, itemKey, slot) } };
  }
  const calls = [];
  const settings = TESTED_MODELS[role].settings;
  const timeoutMs = opts.timeoutMs ?? RUN_TIMEOUT_MS;
  const started = Date.now();
  let result;
  let isBillKnown = true;
  try {
    const gemini = await (opts.createGemini ?? createGeminiClient)(opts.geminiApiKey);
    const shared = { timeoutMs, settings, onCall: (call) => void calls.push(call) };
    if (content.meals) {
      const items = await generateStoreGroceryList(
        gemini,
        content.meals.map((recipe) => ({ recipe, servingsMultiplier: 1, isCooked: false })),
        { ...shared, householdStaples: [], planSignature: "ai-test" }
      );
      result = {
        seconds: null,
        costUsd: 0,
        rows: toRows(items),
        problems: leftOff(items, calls.at(-1)?.text ?? "")
      };
    } else {
      const { cookingLayout } = await normalizeRecipeCore(gemini, content.input, shared);
      const layout = clampCookingLayout(cookingLayout);
      const order = KNOWN_RECIPES.find((known) => known.key === itemKey)?.order;
      result = {
        seconds: null,
        costUsd: 0,
        layout,
        problems: checkRecipe(layout, { ...content.facts, ...order ? { order } : {} }, calls.at(-1)?.text)
      };
    }
  } catch (err) {
    console.error(`[ai-test] ${settings.model} failed on ${itemKey}:`, err);
    const failure = failureOf(err, Date.now() - started >= timeoutMs);
    result = { seconds: null, costUsd: 0, failure, problems: [] };
    isBillKnown = failure === "answer" || isGoogleError(err);
  }
  result.seconds = Math.round((Date.now() - started) / 100) / 10;
  result.costUsd = costOf(role, calls);
  await db.updateDocument(COLLECTION, `item-${itemKey}`, { [resultField(slot)]: JSON.stringify(result) });
  await changeTest(db, (test) => {
    const run = test.runs[key];
    if (isBillKnown) test.spentUsd += result.costUsd - reserved;
    const canRetry = result.failure === "service" && run.tries < MAX_TRIES;
    test.runs[key] = { ...run, status: result.failure ? canRetry ? "again" : "failed" : "done" };
    return { save: true, result: null };
  });
  return { status: 200, body: { slot: await readSlot(db, itemKey, slot) } };
}
function toSlotView(run, result, now) {
  if (!run || run.status === "again") return { status: "waiting" };
  if (run.status === "running") {
    return { status: now - Date.parse(run.startedAt) >= STALE_RUN_MS ? "waiting" : "running" };
  }
  if (run.status === "failed" || !result) return { status: "failed" };
  return {
    status: "done",
    ...result.layout ? { layout: result.layout } : {},
    ...result.rows ? { rows: result.rows } : {}
  };
}
async function readSlot(db, itemKey, slot) {
  const [found, stored] = await Promise.all([
    readTest(db),
    db.getDocument(COLLECTION, `item-${itemKey}`)
  ]);
  return toSlotView(
    found?.test.runs[runKey(itemKey, slot)],
    parse(stored?.[resultField(slot)]),
    Date.now()
  );
}
const isJudged = (item) => item.kind !== "known";
async function viewTest({ db, familyId, uid, now = () => /* @__PURE__ */ new Date() }) {
  const shared = {
    limitCents: LIMIT_USD * 100,
    expectedCents: Math.round(EXPECTED_USD * 100),
    passMark: PASS_MARK_TEXT
  };
  const found = await readTest(db);
  if (!found) {
    const picks = await suggest(db, familyId);
    return { status: 200, body: { ...shared, phase: "setup", picks, items: [] } };
  }
  const { test } = found;
  if (test.familyId !== familyId) return refuse(403, "This test belongs to another family.");
  const stored = await Promise.all(
    test.items.map((item) => db.getDocument(COLLECTION, `item-${item.key}`))
  );
  const mine = test.votes[uid] ?? {};
  const results = test.items.map(
    (_, index) => SLOTS.map((slot) => parse(stored[index]?.[resultField(slot)]))
  );
  const items = test.items.map((item, index) => {
    const content = parse(stored[index]?.content);
    const slots = Object.fromEntries(
      SLOTS.map((slot, s) => {
        const view2 = toSlotView(test.runs[runKey(item.key, slot)], results[index][s], now().getTime());
        return [slot, isJudged(item) ? view2 : { status: view2.status }];
      })
    );
    return {
      key: item.key,
      kind: item.kind,
      title: item.title,
      why: item.why,
      ...content?.original ? { original: content.original } : {},
      slots,
      ...mine[item.key] ? { vote: mine[item.key] } : {}
    };
  });
  const isFinished = items.every(
    (item) => SLOTS.every((slot) => ["done", "failed"].includes(item.slots[slot].status))
  );
  const hasAnswered = items.filter(isJudged).every((item) => item.vote);
  const view = { ...shared, phase: "started", picks: [], items };
  if (!isFinished || !hasAnswered) return { status: 200, body: view };
  const runs = test.items.flatMap(
    (item, index) => SLOTS.map((_, s) => {
      const result = results[index][s];
      return {
        role: item.order[s],
        itemKey: item.key,
        kind: item.kind,
        seconds: result?.seconds ?? null,
        costUsd: result?.costUsd ?? 0,
        // A run that was cut off twice, or stopped by the limit, never wrote a result.
        ...result?.failure || !result ? { failure: result?.failure ?? "service" } : {},
        problems: result?.problems ?? []
      };
    })
  );
  const votes = Object.values(test.votes).flatMap(
    (person) => test.items.flatMap((item) => {
      const vote = person[item.key];
      if (!vote) return [];
      const roleOf = (slot) => item.order[SLOTS.indexOf(slot)];
      return [
        {
          itemKey: item.key,
          best: vote.best === "same" ? "same" : roleOf(vote.best),
          no: vote.no.map(roleOf)
        }
      ];
    })
  );
  const verdict = judge(runs, votes);
  return {
    status: 200,
    body: {
      ...view,
      results: {
        ...verdict,
        spentCents: Math.round(runs.reduce((sum, run) => sum + run.costUsd, 0) * 1e3) / 10,
        items: test.items.map((item, index) => ({
          key: item.key,
          slots: Object.fromEntries(
            SLOTS.map((slot, s) => {
              const run = runs[index * SLOTS.length + s];
              return [
                slot,
                {
                  role: run.role,
                  seconds: run.seconds,
                  cents: Math.round(run.costUsd * 1e3) / 10,
                  ...run.failure ? { failure: run.failure } : {},
                  problems: run.problems
                }
              ];
            })
          )
        }))
      }
    }
  };
}
function readVote(value) {
  if (!value || typeof value !== "object") return null;
  const { best, no } = value;
  const isSlot = (entry) => SLOTS.includes(entry);
  if (best !== "same" && !isSlot(best)) return null;
  if (!Array.isArray(no) || !no.every(isSlot)) return null;
  return { best, no: SLOTS.filter((slot) => no.includes(slot)) };
}
async function saveVote({ db, familyId, uid }, itemKey, vote) {
  const found = await readTest(db);
  if (!found) return refuse(404, "The test has not been started.");
  if (found.test.familyId !== familyId) return refuse(403, "This test belongs to another family.");
  const judged = found.test.items.filter(isJudged);
  if (!judged.some((item) => item.key === itemKey)) return refuse(404, "That recipe is not in the test.");
  const isSaved = await changeTest(db, (test) => {
    const mine = test.votes[uid] ??= {};
    const hasSeenNames = judged.every((item) => mine[item.key]);
    if (hasSeenNames) return { save: false, result: false };
    mine[itemKey] = vote;
    return { save: true, result: true };
  });
  return isSaved ? { status: 200, body: { saved: true } } : refuse(409, "You have finished the test, so your answers are fixed.");
}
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
    console.error("AI test endpoint error:", err);
    return json({ error: "That did not work. Please try again." }, { status: 500 });
  }
}
const GET = (event) => forFamily(event, viewTest);
const POST = (event) => forFamily(event, async (context) => {
  const body = await event.request.json().catch(() => null) ?? {};
  const item = typeof body.item === "string" ? body.item : "";
  const bad = { status: 400, body: { error: "That request was not complete." } };
  if (body.action === "start") {
    const picks = Array.isArray(body.picks) ? body.picks : [];
    const isPick = (pick) => {
      const { id, why } = pick ?? {};
      return typeof id === "string" && /^[\w-]{1,128}$/.test(id) && typeof why === "string";
    };
    if (!picks.every(isPick)) return bad;
    return startTest(context, picks.map(({ id, why }) => ({ id, why: why.slice(0, 80) })));
  }
  if (body.action === "run" && SLOTS.includes(body.slot)) {
    const run = runOne(context, item, body.slot, {
      geminiApiKey: getEnv(event.platform, "GEMINI_API_KEY")
    });
    event.platform?.context?.waitUntil(run.catch(() => {
    }));
    return run;
  }
  if (body.action === "vote") {
    const vote = readVote(body.vote);
    return vote ? saveVote(context, item, vote) : bad;
  }
  return bad;
});
export {
  GET,
  POST
};
