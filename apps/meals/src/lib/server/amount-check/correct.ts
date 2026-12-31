import {
  ingredientFromLine,
  listStepIngredients,
  normalizeUnit,
  parseStepMarkup,
  type IngredientItem,
  type StructuredIngredient,
} from '@emilio/culinary'
import type { FixedAmount } from '$lib/amount-check/types'
import { markStep } from '$lib/recipes/step-text'
import { tidy } from './clean-up'
import { isSameAmount, isSameFood, measureOf, showAmount, type Measure, type SavedRecipe, type Suspect } from './evidence'

/**
 * Puts the number back, everywhere the recipe keeps that amount:
 *
 * - `ingredients`: what Chefboard shows and shops from;
 * - `cookingLayout`: the formatted version, which Our Table shows and shops from;
 * - `structuredIngredients`: Chefboard's fallback for its shopping list;
 * - `sourceText`: Our Table copied the old recipes' lines into it. The AI reads it when it formats a
 *   recipe again, so a wrong line left there would bring the mistake back.
 */

/** The only fields a correction may write. */
export const CORRECTED_FIELDS = ['ingredients', 'cookingLayout', 'structuredIngredients', 'sourceText'] as const
export type CorrectedFields = Partial<Pick<SavedRecipe, (typeof CORRECTED_FIELDS)[number]>>

export interface Correction {
  changes: CorrectedFields
  items: FixedAmount[]
  notInFormatted: string[]
}

const isWholeLine = ({ kind }: Suspect) => kind === 'size' || kind === 'part'

function correctItem(item: IngredientItem, suspect: Suspect): IngredientItem {
  const right = ingredientFromLine(suspect.before)
  // "1 and 1/2 cups flour" left "and 1/2 cups flour" as the name.
  const isNameBroken = isWholeLine(suspect) || /^(?:and\b|[&⁄/–—-]|\d)/i.test(tidy(item.name))
  const note = isWholeLine(suspect) ? right.note : undefined
  const prep = isWholeLine(suspect) ? (item.prep ?? right.prep) : undefined
  return {
    ...item,
    amount: right.amount,
    quantity: right.quantity,
    ...(right.unit ? { unit: right.unit } : {}),
    ...(isNameBroken ? { name: right.name } : {}),
    ...(note ? { note } : {}),
    ...(prep ? { prep } : {}),
    ...(item.original ? { original: suspect.before } : {}),
  }
}

/** Finds the same line in the formatted recipe and corrects it. Null when it isn't there. */
function correctLayout(
  layout: NonNullable<SavedRecipe['cookingLayout']>,
  suspect: Suspect,
  recipe: SavedRecipe,
): NonNullable<SavedRecipe['cookingLayout']> | null {
  const items = layout.ingredientGroups.flatMap((group) => group.items)
  const food = ingredientFromLine(suspect.before).name
  const isFood = (item: IngredientItem) => isSameFood(item.name, food) || isSameFood(item.name, suspect.row.name)
  const has = (item: IngredientItem, measure: Measure) => {
    const own = measureOf(item)
    return Boolean(own && isSameAmount(own, measure))
  }
  const isLine = (item: IngredientItem) => tidy(item.original).toLowerCase() === suspect.saved.toLowerCase()

  // A size that was read as the amount can be "14" here and "14 oz" there.
  const isWrong = (item: IngredientItem) =>
    has(item, suspect.now) || (isWholeLine(suspect) && measureOf(item)?.quantity === suspect.now.quantity)

  const wrong = items.filter((item) => (isLine(item) || isFood(item)) && isWrong(item))
  const alreadyRight = items.some((item) => isFood(item) && has(item, suspect.was))
  if (wrong.length === 0) return alreadyRight ? layout : null

  // The same food twice in the same amount: take the one at the same place in the list.
  const twins = (recipe.ingredients ?? []).filter(
    (row, index) => index < suspect.index && isSameFood(row.name, suspect.row.name) && has(row, suspect.now),
  ).length
  const target = wrong.find(isLine) ?? wrong[Math.min(twins, wrong.length - 1)]
  const at = items.indexOf(target)

  let position = 0
  const ingredientGroups = layout.ingredientGroups.map((group) => ({
    ...group,
    items: group.items.map((item) => (position++ === at ? correctItem(item, suspect) : item)),
  }))
  return { ...layout, ingredientGroups, stepPhases: correctSteps(layout, suspect, items, at, recipe) }
}

/**
 * The AI writes amounts from the ingredient list into the steps ("add {{½ lb}} beef"). Those are as
 * wrong as the list. An amount that the recipe's own steps have is the recipe's, and stays.
 */
function correctSteps(
  layout: NonNullable<SavedRecipe['cookingLayout']>,
  suspect: Suspect,
  items: readonly IngredientItem[],
  at: number,
  recipe: SavedRecipe,
) {
  if (suspect.kind !== 'fraction' && suspect.kind !== 'joined') return layout.stepPhases
  const isInOwnSteps = parseStepMarkup(markStep((recipe.steps ?? []).join(' '))).some(
    (part) =>
      part.type === 'amount' &&
      typeof part.quantity === 'number' &&
      isSameAmount({ quantity: part.quantity, unit: part.unit }, suspect.now),
  )
  if (isInOwnSteps) return layout.stepPhases

  const steps = layout.stepPhases.flatMap((phase) => phase.steps)
  const uses = listStepIngredients(items, steps.map((step) => step.segments ?? []))
  let index = 0
  return layout.stepPhases.map((phase) => ({
    ...phase,
    steps: phase.steps.map((step) => {
      const isUsed = uses[index++].uses.some(({ ingredient, mode }) => ingredient === at && mode === 'all')
      const same = (step.segments ?? []).filter(
        (part) =>
          part.type === 'amount' &&
          typeof part.quantity === 'number' &&
          isSameAmount({ quantity: part.quantity, unit: part.unit }, suspect.now),
      )
      if (!isUsed || same.length !== 1) return step
      return {
        ...step,
        segments: step.segments.map((part) =>
          part === same[0] && part.type === 'amount'
            ? { ...part, value: showAmount(suspect.was), quantity: suspect.was.quantity, unit: suspect.was.unit }
            : part,
        ),
      }
    }),
  }))
}

function correctShopping(rows: StructuredIngredient[], suspect: Suspect): StructuredIngredient[] {
  let isDone = false
  return rows.map((row) => {
    const isLine = tidy(row.original).toLowerCase() === suspect.saved.toLowerCase()
    if (isDone || (!isLine && !isSameFood(row.name, suspect.row.name))) return row
    const measure = { quantity: Number(row.amount), unit: normalizeUnit(row.unit).id ?? undefined }
    if (!(measure.quantity > 0) || !isSameAmount(measure, suspect.now)) return row
    isDone = true
    // Its own unit stays, so "0.5 pounds" becomes "1.5 pounds".
    const amount = isWholeLine(suspect)
      ? suspect.was.quantity
      : Math.round((measure.quantity * suspect.was.quantity * 1000) / suspect.now.quantity) / 1000
    return {
      ...row,
      amount,
      ...(suspect.kind === 'size' && suspect.was.unit ? { unit: suspect.was.unit } : {}),
      ...(row.original ? { original: suspect.before } : {}),
    }
  })
}

/** Our Table writes a line as "- 1/2 pounds beef". Only that exact line is replaced, once. */
function correctText(text: string, suspect: Suspect): string {
  const lines = text.split('\n')
  const at = lines.findIndex((line) => line.trim() === `- ${suspect.saved}`)
  if (at !== -1) lines[at] = lines[at].replace(suspect.saved, () => suspect.before)
  return lines.join('\n')
}

export function correctRecipe(recipe: SavedRecipe, suspects: readonly Suspect[]): Correction {
  const items: FixedAmount[] = []
  const notInFormatted: string[] = []
  const next: CorrectedFields = {
    ingredients: recipe.ingredients,
    ...(recipe.cookingLayout ? { cookingLayout: recipe.cookingLayout } : {}),
    ...(Array.isArray(recipe.structuredIngredients) ? { structuredIngredients: recipe.structuredIngredients } : {}),
    ...(typeof recipe.sourceText === 'string' ? { sourceText: recipe.sourceText } : {}),
  }

  for (const suspect of suspects) {
    const food = ingredientFromLine(suspect.before).name
    next.ingredients = (next.ingredients ?? []).map((row, index) =>
      index === suspect.index ? correctItem(row, suspect) : row,
    )
    if (next.cookingLayout?.ingredientGroups?.length) {
      const layout = correctLayout(next.cookingLayout, suspect, recipe)
      if (layout) next.cookingLayout = layout
      else notInFormatted.push(food)
    }
    if (next.structuredIngredients) {
      next.structuredIngredients = correctShopping(next.structuredIngredients, suspect)
    }
    if (next.sourceText) next.sourceText = correctText(next.sourceText, suspect)
    items.push(
      isWholeLine(suspect)
        ? { food, now: suspect.saved, was: suspect.before }
        : { food, now: showAmount(suspect.now), was: showAmount(suspect.was) },
    )
  }

  const changes: CorrectedFields = Object.fromEntries(
    CORRECTED_FIELDS.filter((field) => JSON.stringify(next[field]) !== JSON.stringify(recipe[field])).map(
      (field) => [field, next[field]],
    ),
  )
  return { changes, items, notInFormatted }
}
