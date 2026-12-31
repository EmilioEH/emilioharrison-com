import { classifyAisle } from './aisles'
import { parseStepMarkup } from './cooking-layout'
import { itemMeasure, type CookingFormat, type FormatItem, type FormatStep } from './cooking-format'
import { weightText } from './ingredient-weights'
import { leastMinutes, minutesIn } from './cooking-format-finish'
import { formatForCooking } from './cooking-format-core'
import type { GeminiCallOptions } from './gemini-call'
import type { NormalizeRecipeInput } from './normalize-recipe-core'
import type { CookingLayout, CookingStep, IngredientItem, RecipeAbout, StepUse } from './types'
import { normalizeUnit } from './units'
import type { GoogleGenAI } from '@google/genai'

/** How the cooking format is saved: as a `CookingLayout`, so lists, search and shopping keep working. */

/** The words of a step in the cooking format, for everything that only wants its text. */
export function stepSentence(step: Pick<CookingStep, 'action' | 'uses' | 'when' | 'time' | 'detail' | 'ownWords'>): string {
  const line = (use: StepUse) => [use.prep, use.amount ? `{{${use.amount}}}` : '', use.name].filter(Boolean).join(' ')
  const start = [step.when, step.action].filter(Boolean).join(': ')
  const uses = (step.uses ?? []).map(line).join(', ')
  return [uses ? `${start}: ${uses}.` : `${start}.`, step.time ? `${step.time}.` : '', step.detail, step.ownWords]
    .filter(Boolean)
    .join(' ')
    .replace(/\.\.(?=\s|$)/g, '.')
}

/** True for a recipe saved in the cooking format. Older ones keep their own look until redone. */
export const isCookingFormat = (layout: CookingLayout | null | undefined): boolean =>
  Boolean(layout?.stepPhases?.some((phase) => phase?.steps?.some((step) => step?.action)))

export const aboutRecipe = (layout: CookingLayout | null | undefined): RecipeAbout =>
  layout?.ingredientGroups?.[0]?.about ?? {}

function toItem(item: FormatItem): IngredientItem {
  const { quantity, unit } = itemMeasure(item)
  const canonical = unit ? (normalizeUnit(unit).id ?? unit) : undefined
  const isOwnWeight = item.weight && item.weight !== weightText(item.name, item.amount, item.state)
  return {
    id: item.id,
    name: item.name,
    amount: item.amount,
    ...(quantity !== undefined ? { quantity } : {}),
    ...(quantity !== undefined && canonical ? { unit: canonical } : {}),
    ...(item.state ? { prep: item.state } : {}),
    ...(item.note ? { note: item.note } : {}),
    ...(isOwnWeight ? { weight: item.weight } : {}),
    ...(item.madeIn ? { madeIn: item.madeIn } : {}),
    aisle: classifyAisle(item.name, item.aisle),
    ...(item.isOptional ? { isOptional: true } : {}),
  }
}

function toStep({ action, uses, when, time, detail, ownWords }: FormatStep): CookingStep {
  const step = {
    action,
    uses: uses.map(({ id, name, amount, prep }) => ({
      ...(id ? { item: id } : {}),
      name,
      ...(amount ? { amount } : {}),
      ...(prep ? { prep } : {}),
    })),
    ...(when ? { when } : {}),
    ...(time ? { time } : {}),
    ...(detail ? { detail } : {}),
    ...(ownWords ? { ownWords } : {}),
  }
  return { leadIn: action, segments: parseStepMarkup(stepSentence(step)), ...step }
}

/** Goes up when the format gets better, so the page can offer to redo a recipe. */
export const FORMAT_VERSION = 2

const PEOPLE = /^(?:servings?|people|persons?|portions?|)$/i

/** `known.minutes` is a total the recipe already has. It counts unless its own steps take longer. */
export function toCookingLayout(
  format: CookingFormat,
  known: { servings?: number; minutes?: number } = {},
): CookingLayout {
  const made = format.makes ? itemMeasure({ amount: format.makes.amount }).quantity : undefined
  const servings = known.servings ?? (made && made <= 500 ? made : undefined)
  const makesOf = format.makes && !PEOPLE.test(format.makes.of) ? format.makes.of : undefined
  const longestWait = Math.max(0, ...format.phases.flatMap((phase) => phase.steps).map(minutesIn))
  // Saved prep and cook times often leave a part out, like the steaming after a braise.
  const saved = known.minutes !== undefined && known.minutes * 1.05 >= leastMinutes(format.phases) ? known.minutes : undefined
  const printed = format.totalMinutes ?? saved
  const isPrinted = printed !== undefined && printed >= longestWait
  const totalMinutes = isPrinted ? printed : format.aboutMinutes
  const about: RecipeAbout = {
    // A family that changed "Serves 6" to 4 still means people.
    ...(makesOf && (known.servings === undefined || known.servings === made) ? { makesOf } : {}),
    ...(!isPrinted && totalMinutes ? { isTotalWorkedOut: true } : {}),
    ...(format.gaps.length > 0 ? { gaps: format.gaps } : {}),
    ...(format.notes?.length ? { notes: format.notes } : {}),
    version: FORMAT_VERSION,
  }
  return {
    ...(format.handsOnMinutes ? { activeMinutes: format.handsOnMinutes } : {}),
    ...(totalMinutes ? { totalMinutes } : {}),
    ...(servings ? { servings } : {}),
    equipment: format.tools,
    tags: format.tags,
    allergens: format.allergens,
    ingredientGroups: format.parts.map(({ label, items }, index) => ({
      label,
      items: items.map(toItem),
      ...(index === 0 && Object.keys(about).length > 0 ? { about } : {}),
    })),
    stepPhases: format.phases.map(({ title, during, steps }) => ({
      title,
      ...(during ? { during } : {}),
      steps: steps.map(toStep),
    })),
  }
}

/** What Our Table and the recipe server call: a recipe in, the household's cooking format out. */
export async function formatRecipeCore(
  gemini: GoogleGenAI,
  input: NormalizeRecipeInput & { knownMinutes?: number },
  opts: { timeoutMs: number; externalSignal?: AbortSignal } & GeminiCallOptions,
): Promise<{ cookingLayout: CookingLayout }> {
  const { knownMinutes, ...recipe } = input
  const { format, left } = await formatForCooking(gemini, recipe, opts)
  if (left.length > 0) console.warn(`[cooking-format] kept the recipe's own words: ${left.map(({ kind }) => kind).join(', ')}`)
  return { cookingLayout: toCookingLayout(format, { servings: recipe.servings, minutes: knownMinutes }) }
}
