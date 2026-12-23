import type { GoogleGenAI } from '@google/genai'
import { classifyAisle } from './aisles'
import {
  COOKING_LAYOUT_SCHEMA,
  formatAmountSegmentValue,
  parseStepMarkup,
} from './cooking-layout'
import { amountMeasure } from './ingredient-parse'
import { normalizeUnit } from './units'
import type {
  CookingLayout,
  CookingStep,
  IngredientGroupLayout,
  IngredientItem,
  StepPhase,
} from './types'

/**
 * Single source of truth for the Gemini text model used across `@emilio/culinary`, `apps/meals`,
 * and `services/recipe-worker`. Matches `apps/recipes/src/lib/services/ai-model-config.ts`.
 */
export const GEMINI_TEXT_MODEL = 'gemini-3.1-flash-lite'

/**
 * Lazily creates a `@google/genai` client on the server without pulling the SDK into browser bundles.
 */
export async function createGeminiClient(apiKey: string): Promise<GoogleGenAI> {
  const { GoogleGenAI } = await import('@google/genai')
  return new GoogleGenAI({ apiKey })
}

function createTimeoutSignal(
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

function buildPrompt(input: {
  title?: string
  sourceText?: string
  ingredients?: Array<{ name: string; amount?: string; original?: string }>
  steps?: string[]
  servings?: number
}): string {
  const parts: string[] = [
    'Convert this recipe into a clean, calm, arm\'s-length editorial CookingLayout JSON.',
    'Rules:',
    '- Preserve every ingredient, measurement, temperature, and cooking duration faithfully. Do not invent ingredients.',
    '- Group ingredients by cooking phase in order of use (`ingredientGroups`).',
    '- Group steps into named editorial cooking phases (`stepPhases`).',
    '- Wrap inline quantities inside step `markup` with double braces, e.g. `{{2 lbs}}` or `{{1/2 tsp}}`.',
    '- Wrap sensory cues (color, aroma, texture doneness) inside step `markup` with single asterisks, e.g. `*golden brown*`.',
    '- Keep each step `leadIn` short (2-5 words). Put optional pro tips in `techniqueNote`.',
    '- Tag common household allergens/dietary categories accurately in `allergens` (Dairy, Gluten, Tree Nuts, Peanuts, Shellfish, Fish, Eggs, Soy, Pork, Red Meat).',
    '- Use canonical aisles (Produce, Meat & Seafood, Dairy & Eggs, Bakery, Pantry, Frozen, Household, Other).',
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

/**
 * Pure Gemini normalization core shared by `services/recipe-worker` and tests.
 * Never mutates caller input; runs every returned ingredient and inline step amount through
 * `normalizeUnit` and `classifyAisle`.
 */
export async function normalizeRecipeCore(
  gemini: GoogleGenAI,
  input: {
    title?: string
    sourceText?: string
    ingredients?: Array<{ name: string; amount?: string; original?: string }>
    steps?: string[]
    servings?: number
  },
  opts: { timeoutMs: number; externalSignal?: AbortSignal },
): Promise<{ cookingLayout: CookingLayout; suggestedTitle?: string }> {
  const { signal, cleanup } = createTimeoutSignal(opts.timeoutMs, opts.externalSignal)
  try {
    const response = await gemini.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: [{ role: 'user', parts: [{ text: buildPrompt(input) }] }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: COOKING_LAYOUT_SCHEMA,
        abortSignal: signal,
        thinkingConfig: { thinkingBudget: 0 },
      },
    })

    const rawText = typeof response.text === 'string' ? response.text.trim() : ''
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
              typeof step.techniqueNote === 'string' && step.techniqueNote.trim()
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
  } finally {
    cleanup()
  }
}
