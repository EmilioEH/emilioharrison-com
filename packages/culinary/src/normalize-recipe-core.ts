import type { Content, GoogleGenAI, ThinkingLevel } from '@google/genai'
import { classifyAisle } from './aisles'
import {
  COOKING_LAYOUT_SCHEMA,
  formatAmountSegmentValue,
  parseStepMarkup,
} from './cooking-layout'
import { readGeminiCall, type GeminiCallOptions, type GeminiSettings } from './gemini-call'
import { amountMeasure } from './ingredient-parse'
import { findAddedDetails, isTipFromRecipe } from './recipe-fidelity'
import { normalizeUnit } from './units'
import type {
  CookingLayout,
  CookingStep,
  IngredientGroupLayout,
  IngredientItem,
  StepPhase,
} from './types'

/**
 * The model that formats recipes and makes the shopping list in Our Table, and that formats recipes
 * in `services/recipe-worker`. Picked in the family's blind test of Dec 30, 2026 (PR #139).
 * Chefboard has its own setting, in `apps/recipes/src/lib/services/ai-model-config.ts`.
 */
export const GEMINI_TEXT_MODEL = 'gemini-3.5-flash-lite'

/**
 * Gemini 3.5 takes a thinking level where older models took a budget. MINIMAL is the least it can
 * do, and is what was tested.
 */
export const GEMINI_TEXT_SETTINGS: GeminiSettings = {
  model: GEMINI_TEXT_MODEL,
  thinkingConfig: { thinkingLevel: 'MINIMAL' as ThinkingLevel },
}

/**
 * Puts a recipe in the cooking format, and only that: reading photos and making the shopping list
 * stay on the model above. Picked in the family's test of Dec 31, 2026, where the smaller model got
 * step amounts wrong in most recipes. About 3.5 cents a recipe.
 */
export const GEMINI_FORMAT_SETTINGS: GeminiSettings = {
  model: 'gemini-helium',
  thinkingConfig: { thinkingLevel: 'LOW' as ThinkingLevel },
  maxOutputTokens: 16_000,
}

/**
 * Lazily creates a `@google/genai` client on the server without pulling the SDK into browser bundles.
 */
export async function createGeminiClient(apiKey: string): Promise<GoogleGenAI> {
  const { GoogleGenAI } = await import('@google/genai')
  return new GoogleGenAI({ apiKey })
}

export function createTimeoutSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController()

  if (externalSignal?.aborted) {
    controller.abort(externalSignal.reason)
    return { signal: controller.signal, cleanup: () => {} }
  }

  const timer = setTimeout(() => {
    controller.abort(new Error(`AI request timed out after ${timeoutMs}ms`))
  }, timeoutMs)

  const onExternalAbort = () => controller.abort(externalSignal?.reason)
  externalSignal?.addEventListener('abort', onExternalAbort)

  const cleanup = () => {
    clearTimeout(timer)
    externalSignal?.removeEventListener('abort', onExternalAbort)
  }

  return { signal: controller.signal, cleanup }
}

function dedupeStrings(values: unknown): string[] {
  if (!Array.isArray(values)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of values) {
    if (typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(trimmed)
  }
  return out
}

interface RawGeminiLayout {
  suggestedTitle?: string
  activeMinutes?: number
  totalMinutes?: number
  servings?: number
  equipment?: string[]
  tags?: string[]
  allergens?: string[]
  ingredientGroups?: Array<{
    label?: string
    items?: Array<{
      name?: string
      amount?: string
      quantity?: number
      unit?: string
      prep?: string
      note?: string
      aisle?: string
      isOptional?: boolean
    }>
  }>
  stepPhases?: Array<{
    title?: string
    steps?: Array<{
      leadIn?: string
      markup?: string
      techniqueNote?: string
    }>
  }>
}

function normalizeIngredient(raw: {
  name?: string
  amount?: string
  quantity?: number
  unit?: string
  prep?: string
  note?: string
  aisle?: string
  isOptional?: boolean
}): IngredientItem | null {
  const name = String(raw.name ?? '').trim()
  if (!name) return null

  const amount = String(raw.amount ?? '').trim()
  let quantity =
    typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) && raw.quantity > 0
      ? raw.quantity
      : undefined
  let unitRaw = typeof raw.unit === 'string' ? raw.unit.trim() : ''

  if (quantity === undefined && amount) {
    const parsed = amountMeasure(amount)
    if (parsed.quantity !== undefined) quantity = parsed.quantity
    if (!unitRaw && parsed.unit) unitRaw = parsed.unit
  }

  const normUnit = unitRaw ? normalizeUnit(unitRaw) : null
  const unit = normUnit ? (normUnit.id ?? unitRaw) : undefined
  const aisle = classifyAisle(name, raw.aisle)
  const prep = typeof raw.prep === 'string' && raw.prep.trim() ? raw.prep.trim() : undefined
  const note = typeof raw.note === 'string' && raw.note.trim() ? raw.note.trim() : undefined

  return {
    name,
    amount,
    ...(quantity !== undefined ? { quantity } : {}),
    ...(unit ? { unit } : {}),
    ...(prep ? { prep } : {}),
    ...(note ? { note } : {}),
    aisle,
    ...(raw.isOptional === true ? { isOptional: true } : {}),
  }
}

function normalizeStepMarkup(markup: string): CookingStep['segments'] {
  return parseStepMarkup(markup).map((segment) => {
    if (segment.type !== 'amount' || typeof segment.quantity !== 'number') return segment
    const normUnit = segment.unit ? normalizeUnit(segment.unit) : undefined
    const unit = normUnit?.id ?? segment.unit
    const family = normUnit?.family ?? segment.family
    return {
      type: 'amount',
      value: formatAmountSegmentValue(segment.quantity, unit),
      quantity: segment.quantity,
      ...(unit ? { unit } : {}),
      ...(family ? { family } : {}),
    }
  })
}

export interface NormalizeRecipeInput {
  title?: string
  sourceText?: string
  ingredients?: Array<{ name: string; amount?: string; original?: string }>
  steps?: string[]
  servings?: number
}

function buildPrompt(input: NormalizeRecipeInput): string {
  const parts: string[] = [
    'Put this recipe into our household format, as CookingLayout JSON.',
    'You are reformatting it, not improving it.',
    '',
    'What to keep:',
    '- Keep every ingredient, amount, temperature, time, sign of doneness, warning and cooking tip the recipe gives, in its order.',
    '- Say only what the recipe says. Never add an ingredient, tip, reason, time, temperature, pan size, substitution or sign of doneness that it does not mention. If it leaves something out, leave it out too.',
    '',
    'Ingredients (`ingredientGroups`), written the same way in every recipe:',
    '- `name` is the food as you would buy it, in lower case, with no amount and no preparation: "carrots", "yellow onion", "boneless chicken thighs". Keep words that change which food it is, such as kosher, unsalted or all-purpose.',
    '- `amount`, `quantity` and `unit` hold the measure. Use tsp, tbsp, cup, oz, lb, g, kg, ml or l.',
    '- `prep` is what is done to it: "peeled and sliced", "divided". `note` is a package size or an aside.',
    '- Group ingredients by the part of the dish they are for, in order of use.',
    '- Use the amounts for this recipe as it stands. Some recipes also print amounts for a bigger batch or for several recipes together. Leave those out of the list and the steps, so nothing is counted twice.',
    '- Use canonical aisles (Produce, Meat & Seafood, Dairy & Eggs, Bakery, Pantry, Frozen, Household, Other).',
    '',
    'Steps (`stepPhases`):',
    '- Group steps under short headings that say what gets made, such as "Make the sauce".',
    '- Each step is one or two short, plain sentences about one thing to do.',
    '- `markup` is the whole step. Call each ingredient by its `name` from the list. Write an amount right before its ingredient, in double braces: `Melt {{2 tbsp}} unsalted butter`.',
    '- Put single asterisks around signs of doneness that the recipe itself gives, e.g. `*golden brown*`.',
    '- `leadIn` is the first 2 to 5 words of `markup`, copied exactly, without braces.',
    '- `techniqueNote` is only for a tip or warning about cooking or serving that the recipe itself prints. Put it on the step it is about, in the recipe\'s own words, even when the recipe prints it after the last step. Otherwise leave `techniqueNote` out. Notes on storing, freezing or other versions stay out too.',
    '',
    '- Tag common household allergens/dietary categories accurately in `allergens` (Dairy, Gluten, Tree Nuts, Peanuts, Shellfish, Fish, Eggs, Soy, Pork, Red Meat).',
  ]

  if (input.title) parts.push(`\nTitle: ${input.title}`)
  if (input.servings) parts.push(`Base Servings: ${input.servings}`)
  if (input.sourceText) parts.push(`\nSource Text:\n${input.sourceText}`)
  if (input.ingredients?.length) {
    parts.push(
      `\nIngredients:\n${input.ingredients
        .map((i) => `- ${i.original || `${i.amount ?? ''} ${i.name}`.trim()}`)
        .join('\n')}`,
    )
  }
  if (input.steps?.length) {
    parts.push(`\nSteps:\n${input.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}`)
  }

  return parts.join('\n')
}

function recipeText(input: NormalizeRecipeInput): string {
  return [
    input.title,
    input.sourceText,
    ...(input.ingredients ?? []).map((i) => `${i.original ?? ''} ${i.amount ?? ''} ${i.name}`),
    ...(input.steps ?? []),
  ]
    .filter(Boolean)
    .join('\n')
}

function readLayout(
  rawText: string,
  source: string,
): { cookingLayout: CookingLayout; suggestedTitle?: string } {
  if (!rawText) {
    throw new Error('Gemini returned an empty normalization response')
  }

  const parsed = JSON.parse(rawText) as RawGeminiLayout

  const ingredientGroups: IngredientGroupLayout[] = (parsed.ingredientGroups ?? [])
    .map((group) => {
      const items = (group.items ?? [])
        .map(normalizeIngredient)
        .filter((item): item is IngredientItem => item !== null)
      return {
        label: String(group.label ?? 'Ingredients').trim() || 'Ingredients',
        items,
      }
    })
    .filter((group) => group.items.length > 0)

  const stepPhases: StepPhase[] = (parsed.stepPhases ?? [])
    .map((phase) => {
      const steps = (phase.steps ?? [])
        .map((step): CookingStep | null => {
          const leadIn = String(step.leadIn ?? '').trim()
          const markup = String(step.markup ?? '').trim()
          if (!markup) return null
          const segments = normalizeStepMarkup(markup)
          const techniqueNote =
            typeof step.techniqueNote === 'string' &&
            isTipFromRecipe(step.techniqueNote, source)
              ? step.techniqueNote.trim()
              : undefined
          return {
            leadIn: leadIn || 'Step',
            segments,
            ...(techniqueNote ? { techniqueNote } : {}),
          }
        })
        .filter((step): step is CookingStep => step !== null)
      return {
        title: String(phase.title ?? 'Cook').trim() || 'Cook',
        steps,
      }
    })
    .filter((phase) => phase.steps.length > 0)

  if (ingredientGroups.length === 0) {
    throw new Error('Normalization output has empty ingredientGroups')
  }
  if (stepPhases.length === 0) {
    throw new Error('Normalization output has empty stepPhases')
  }

  const cookingLayout: CookingLayout = {
    ...(typeof parsed.activeMinutes === 'number' && Number.isFinite(parsed.activeMinutes)
      ? { activeMinutes: parsed.activeMinutes }
      : {}),
    ...(typeof parsed.totalMinutes === 'number' && Number.isFinite(parsed.totalMinutes)
      ? { totalMinutes: parsed.totalMinutes }
      : {}),
    ...(typeof parsed.servings === 'number' && Number.isFinite(parsed.servings)
      ? { servings: parsed.servings }
      : {}),
    equipment: dedupeStrings(parsed.equipment),
    tags: dedupeStrings(parsed.tags),
    allergens: dedupeStrings(parsed.allergens),
    ingredientGroups,
    stepPhases,
  }

  const suggestedTitle =
    typeof parsed.suggestedTitle === 'string' && parsed.suggestedTitle.trim()
      ? parsed.suggestedTitle.trim()
      : undefined

  return {
    cookingLayout,
    ...(suggestedTitle ? { suggestedTitle } : {}),
  }
}

/**
 * Pure Gemini normalization core shared by `services/recipe-worker` and tests.
 * Never mutates caller input; runs every returned ingredient and inline step amount through
 * `normalizeUnit` and `classifyAisle`.
 *
 * The result is checked against the recipe. Tips the recipe doesn't give are dropped. A time or
 * temperature it doesn't give is sent back to be corrected once, and refused after that, because a
 * made-up oven temperature is worse than an unformatted recipe.
 */
export async function normalizeRecipeCore(
  gemini: GoogleGenAI,
  input: NormalizeRecipeInput,
  opts: { timeoutMs: number; externalSignal?: AbortSignal } & GeminiCallOptions,
): Promise<{ cookingLayout: CookingLayout; suggestedTitle?: string }> {
  const { signal, cleanup } = createTimeoutSignal(opts.timeoutMs, opts.externalSignal)
  const source = recipeText(input)
  const prompt = buildPrompt(input)
  const { model, ...settings } = opts.settings ?? GEMINI_TEXT_SETTINGS
  const ask = async (contents: Content[]) => {
    const response = await gemini.models.generateContent({
      model,
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema: COOKING_LAYOUT_SCHEMA,
        abortSignal: signal,
        ...settings,
      },
    })
    opts.onCall?.(readGeminiCall(response))
    return typeof response.text === 'string' ? response.text.trim() : ''
  }

  try {
    const first = await ask([{ role: 'user', parts: [{ text: prompt }] }])
    const result = readLayout(first, source)
    const added = findAddedDetails(result.cookingLayout, source)
    if (added.length === 0) return result

    const second = await ask([
      { role: 'user', parts: [{ text: prompt }] },
      { role: 'model', parts: [{ text: first }] },
      {
        role: 'user',
        parts: [
          {
            text: `The recipe never says: ${added.join('; ')}. Return the whole JSON again without these, and add nothing else.`,
          },
        ],
      },
    ])
    const corrected = readLayout(second, source)
    if (findAddedDetails(corrected.cookingLayout, source).length > 0) {
      throw new Error('Normalization added details the recipe does not have')
    }
    return corrected
  } finally {
    cleanup()
  }
}
