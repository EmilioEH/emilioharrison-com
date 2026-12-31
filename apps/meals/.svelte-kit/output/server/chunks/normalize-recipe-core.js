import { a as findAddedDetails, H as COOKING_LAYOUT_SCHEMA, b as isTipFromRecipe, B as amountMeasure, n as normalizeUnit, h as classifyAisle, d as parseStepMarkup, I as formatAmountSegmentValue } from "./grocery-coverage.js";
function readGeminiCall(response) {
  const usage = response.usageMetadata;
  return {
    text: typeof response.text === "string" ? response.text : "",
    inputTokens: usage?.promptTokenCount ?? 0,
    outputTokens: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0)
  };
}
const GEMINI_TEXT_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TEXT_SETTINGS = {
  model: GEMINI_TEXT_MODEL,
  thinkingConfig: { thinkingLevel: "MINIMAL" }
};
async function createGeminiClient(apiKey) {
  const { GoogleGenAI } = await import("@google/genai");
  return new GoogleGenAI({ apiKey });
}
function createTimeoutSignal(timeoutMs, externalSignal) {
  const controller = new AbortController();
  if (externalSignal?.aborted) {
    controller.abort(externalSignal.reason);
    return { signal: controller.signal, cleanup: () => {
    } };
  }
  const timer = setTimeout(() => {
    controller.abort(new Error(`AI request timed out after ${timeoutMs}ms`));
  }, timeoutMs);
  const onExternalAbort = () => controller.abort(externalSignal?.reason);
  externalSignal?.addEventListener("abort", onExternalAbort);
  const cleanup = () => {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  };
  return { signal: controller.signal, cleanup };
}
function dedupeStrings(values) {
  if (!Array.isArray(values)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const raw of values) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}
function normalizeIngredient(raw) {
  const name = String(raw.name ?? "").trim();
  if (!name) return null;
  const amount = String(raw.amount ?? "").trim();
  let quantity = typeof raw.quantity === "number" && Number.isFinite(raw.quantity) && raw.quantity > 0 ? raw.quantity : void 0;
  let unitRaw = typeof raw.unit === "string" ? raw.unit.trim() : "";
  if (quantity === void 0 && amount) {
    const parsed = amountMeasure(amount);
    if (parsed.quantity !== void 0) quantity = parsed.quantity;
    if (!unitRaw && parsed.unit) unitRaw = parsed.unit;
  }
  const normUnit = unitRaw ? normalizeUnit(unitRaw) : null;
  const unit = normUnit ? normUnit.id ?? unitRaw : void 0;
  const aisle = classifyAisle(name, raw.aisle);
  const prep = typeof raw.prep === "string" && raw.prep.trim() ? raw.prep.trim() : void 0;
  const note = typeof raw.note === "string" && raw.note.trim() ? raw.note.trim() : void 0;
  return {
    name,
    amount,
    ...quantity !== void 0 ? { quantity } : {},
    ...unit ? { unit } : {},
    ...prep ? { prep } : {},
    ...note ? { note } : {},
    aisle,
    ...raw.isOptional === true ? { isOptional: true } : {}
  };
}
function normalizeStepMarkup(markup) {
  return parseStepMarkup(markup).map((segment) => {
    if (segment.type !== "amount" || typeof segment.quantity !== "number") return segment;
    const normUnit = segment.unit ? normalizeUnit(segment.unit) : void 0;
    const unit = normUnit?.id ?? segment.unit;
    const family = normUnit?.family ?? segment.family;
    return {
      type: "amount",
      value: formatAmountSegmentValue(segment.quantity, unit),
      quantity: segment.quantity,
      ...unit ? { unit } : {},
      ...family ? { family } : {}
    };
  });
}
function buildPrompt(input) {
  const parts = [
    "Put this recipe into our household format, as CookingLayout JSON.",
    "You are reformatting it, not improving it.",
    "",
    "What to keep:",
    "- Keep every ingredient, amount, temperature, time, sign of doneness, warning and cooking tip the recipe gives, in its order.",
    "- Say only what the recipe says. Never add an ingredient, tip, reason, time, temperature, pan size, substitution or sign of doneness that it does not mention. If it leaves something out, leave it out too.",
    "",
    "Ingredients (`ingredientGroups`), written the same way in every recipe:",
    '- `name` is the food as you would buy it, in lower case, with no amount and no preparation: "carrots", "yellow onion", "boneless chicken thighs". Keep words that change which food it is, such as kosher, unsalted or all-purpose.',
    "- `amount`, `quantity` and `unit` hold the measure. Use tsp, tbsp, cup, oz, lb, g, kg, ml or l.",
    '- `prep` is what is done to it: "peeled and sliced", "divided". `note` is a package size or an aside.',
    "- Group ingredients by the part of the dish they are for, in order of use.",
    "- Use canonical aisles (Produce, Meat & Seafood, Dairy & Eggs, Bakery, Pantry, Frozen, Household, Other).",
    "",
    "Steps (`stepPhases`):",
    '- Group steps under short headings that say what gets made, such as "Make the sauce".',
    "- Each step is one or two short, plain sentences about one thing to do.",
    "- `markup` is the whole step. Call each ingredient by its `name` from the list. Write an amount right before its ingredient, in double braces: `Melt {{2 tbsp}} unsalted butter`.",
    "- Put single asterisks around signs of doneness that the recipe itself gives, e.g. `*golden brown*`.",
    "- `leadIn` is the first 2 to 5 words of `markup`, copied exactly, without braces.",
    "- `techniqueNote` is only for a tip or warning about cooking or serving that the recipe itself prints. Put it on the step it is about, in the recipe's own words, even when the recipe prints it after the last step. Otherwise leave `techniqueNote` out. Notes on storing, freezing or other versions stay out too.",
    "",
    "- Tag common household allergens/dietary categories accurately in `allergens` (Dairy, Gluten, Tree Nuts, Peanuts, Shellfish, Fish, Eggs, Soy, Pork, Red Meat)."
  ];
  if (input.title) parts.push(`
Title: ${input.title}`);
  if (input.servings) parts.push(`Base Servings: ${input.servings}`);
  if (input.sourceText) parts.push(`
Source Text:
${input.sourceText}`);
  if (input.ingredients?.length) {
    parts.push(
      `
Ingredients:
${input.ingredients.map((i) => `- ${i.original || `${i.amount ?? ""} ${i.name}`.trim()}`).join("\n")}`
    );
  }
  if (input.steps?.length) {
    parts.push(`
Steps:
${input.steps.map((s, idx) => `${idx + 1}. ${s}`).join("\n")}`);
  }
  return parts.join("\n");
}
function recipeText(input) {
  return [
    input.title,
    input.sourceText,
    ...(input.ingredients ?? []).map((i) => `${i.original ?? ""} ${i.amount ?? ""} ${i.name}`),
    ...input.steps ?? []
  ].filter(Boolean).join("\n");
}
function readLayout(rawText, source) {
  if (!rawText) {
    throw new Error("Gemini returned an empty normalization response");
  }
  const parsed = JSON.parse(rawText);
  const ingredientGroups = (parsed.ingredientGroups ?? []).map((group) => {
    const items = (group.items ?? []).map(normalizeIngredient).filter((item) => item !== null);
    return {
      label: String(group.label ?? "Ingredients").trim() || "Ingredients",
      items
    };
  }).filter((group) => group.items.length > 0);
  const stepPhases = (parsed.stepPhases ?? []).map((phase) => {
    const steps = (phase.steps ?? []).map((step) => {
      const leadIn = String(step.leadIn ?? "").trim();
      const markup = String(step.markup ?? "").trim();
      if (!markup) return null;
      const segments = normalizeStepMarkup(markup);
      const techniqueNote = typeof step.techniqueNote === "string" && isTipFromRecipe(step.techniqueNote, source) ? step.techniqueNote.trim() : void 0;
      return {
        leadIn: leadIn || "Step",
        segments,
        ...techniqueNote ? { techniqueNote } : {}
      };
    }).filter((step) => step !== null);
    return {
      title: String(phase.title ?? "Cook").trim() || "Cook",
      steps
    };
  }).filter((phase) => phase.steps.length > 0);
  if (ingredientGroups.length === 0) {
    throw new Error("Normalization output has empty ingredientGroups");
  }
  if (stepPhases.length === 0) {
    throw new Error("Normalization output has empty stepPhases");
  }
  const cookingLayout = {
    ...typeof parsed.activeMinutes === "number" && Number.isFinite(parsed.activeMinutes) ? { activeMinutes: parsed.activeMinutes } : {},
    ...typeof parsed.totalMinutes === "number" && Number.isFinite(parsed.totalMinutes) ? { totalMinutes: parsed.totalMinutes } : {},
    ...typeof parsed.servings === "number" && Number.isFinite(parsed.servings) ? { servings: parsed.servings } : {},
    equipment: dedupeStrings(parsed.equipment),
    tags: dedupeStrings(parsed.tags),
    allergens: dedupeStrings(parsed.allergens),
    ingredientGroups,
    stepPhases
  };
  const suggestedTitle = typeof parsed.suggestedTitle === "string" && parsed.suggestedTitle.trim() ? parsed.suggestedTitle.trim() : void 0;
  return {
    cookingLayout,
    ...suggestedTitle ? { suggestedTitle } : {}
  };
}
async function normalizeRecipeCore(gemini, input, opts) {
  const { signal, cleanup } = createTimeoutSignal(opts.timeoutMs, opts.externalSignal);
  const source = recipeText(input);
  const prompt = buildPrompt(input);
  const { model, ...settings } = opts.settings ?? GEMINI_TEXT_SETTINGS;
  const ask = async (contents) => {
    const response = await gemini.models.generateContent({
      model,
      contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: COOKING_LAYOUT_SCHEMA,
        abortSignal: signal,
        ...settings
      }
    });
    opts.onCall?.(readGeminiCall(response));
    return typeof response.text === "string" ? response.text.trim() : "";
  };
  try {
    const first = await ask([{ role: "user", parts: [{ text: prompt }] }]);
    const result = readLayout(first, source);
    const added = findAddedDetails(result.cookingLayout, source);
    if (added.length === 0) return result;
    const second = await ask([
      { role: "user", parts: [{ text: prompt }] },
      { role: "model", parts: [{ text: first }] },
      {
        role: "user",
        parts: [
          {
            text: `The recipe never says: ${added.join("; ")}. Return the whole JSON again without these, and add nothing else.`
          }
        ]
      }
    ]);
    const corrected = readLayout(second, source);
    if (findAddedDetails(corrected.cookingLayout, source).length > 0) {
      throw new Error("Normalization added details the recipe does not have");
    }
    return corrected;
  } finally {
    cleanup();
  }
}
export {
  GEMINI_TEXT_SETTINGS as G,
  createGeminiClient as c,
  normalizeRecipeCore as n,
  readGeminiCall as r
};
