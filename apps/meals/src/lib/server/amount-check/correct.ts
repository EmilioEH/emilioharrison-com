import {
  ingredientFromLine,
  listStepIngredients,
  normalizeUnit,
  parseStepMarkup,
  type IngredientItem,
  type StepSegment,
  type StructuredIngredient,
} from '@emilio/culinary'
import type { FixedAmount } from '$lib/amount-check/types'
import { markStep } from '$lib/recipes/step-text'
import { tidy } from './clean-up'
import {
  isExactFood,
  isLooseFood,
  isSameAmount,
  measureOf,
  showAmount,
  type Measure,
  type SavedRecipe,
  type Suspect,
} from './evidence'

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

interface Entry {
  name: string
  line: string
  measure: Measure | null
}

/**
 * Where a list keeps this amount: its position, 'right' when the list already has the right one, or
 * null when it can't be told for certain. Then nothing is changed there.
 */
function findEntry(
  entries: readonly Entry[],
  suspect: Suspect,
  rows: readonly IngredientItem[],
): number | 'right' | null {
  const has = (measure: Measure | null, other: Measure) => Boolean(measure && isSameAmount(measure, other))
  // A size that was read as the amount can be "14" here and "14 oz" there.
  const isWrong = ({ measure }: Entry) =>
    has(measure, suspect.now) || (isWholeLine(suspect) && measure?.quantity === suspect.now.quantity)
  const positions = (keep: (entry: Entry) => boolean) =>
    entries.flatMap((entry, index) => (keep(entry) ? [index] : []))

  const byLine = positions((entry) => entry.line.toLowerCase() === suspect.saved.toLowerCase() && isWrong(entry))
  if (byLine.length === 1) return byLine[0]

  const isExact = (name: string) => isExactFood(name, suspect.food)
  const twins = rows.filter((row, index) => index === suspect.index || isExact(row.name))
  const exact = positions((entry) => isExact(entry.name))
  if (exact.length > 0) {
    const right = exact.filter((index) => has(entries[index].measure, suspect.was)).length
    const othersRight = twins.filter((row) => row !== rows[suspect.index] && has(measureOf(row), suspect.was)).length
    if (right > othersRight) return 'right'
    const wrong = exact.filter((index) => isWrong(entries[index]))
    if (wrong.length === 1 && exact.length === twins.length) return wrong[0]
    if (wrong.length === 1 && twins.length === 1) return wrong[0]
    // The same food twice in the same amount: the one at the same place in the list.
    const same = twins.filter((row) => has(measureOf(row), suspect.now))
    return wrong.length === same.length ? (wrong[same.indexOf(rows[suspect.index])] ?? null) : null
  }

  const loose = positions(({ name }) => isLooseFood(name, suspect, rows))
  if (loose.length !== 1) return null
  return has(entries[loose[0]].measure, suspect.was) ? 'right' : isWrong(entries[loose[0]]) ? loose[0] : null
}

type Layout = NonNullable<SavedRecipe['cookingLayout']>

/** Corrects the formatted recipe. `isDone` is false when part of it still has the old amount. */
function correctLayout(
  layout: Layout,
  suspect: Suspect,
  rows: readonly IngredientItem[],
  recipe: SavedRecipe,
): { layout: Layout; isDone: boolean } {
  const items = layout.ingredientGroups.flatMap((group) => group.items)
  const at = findEntry(
    items.map((item) => ({ name: tidy(item.name), line: tidy(item.original), measure: measureOf(item) })),
    suspect,
    rows,
  )
  if (typeof at !== 'number') return { layout, isDone: at === 'right' }

  let position = 0
  const ingredientGroups = layout.ingredientGroups.map((group) => ({
    ...group,
    items: group.items.map((item) => (position++ === at ? correctItem(item, suspect) : item)),
  }))
  const { stepPhases, isDone } = correctSteps(layout, suspect, items, at, recipe)
  return { layout: { ...layout, ingredientGroups, stepPhases }, isDone }
}

/** Never in a recipe, so it can only come back when it belongs to the food right after it. */
const MARK = 9731

/**
 * The AI writes amounts from the ingredient list into the steps ("add {{½ lb}} beef"). Those are as
 * wrong as the list. An amount that the recipe's own steps have is the recipe's, and stays.
 */
function correctSteps(
  layout: Layout,
  suspect: Suspect,
  items: readonly IngredientItem[],
  at: number,
  recipe: SavedRecipe,
): { stepPhases: Layout['stepPhases']; isDone: boolean } {
  const unchanged = { stepPhases: layout.stepPhases, isDone: true }
  const isOld = (part: StepSegment) =>
    part.type === 'amount' &&
    typeof part.quantity === 'number' &&
    isSameAmount({ quantity: part.quantity, unit: part.unit }, suspect.now)
  if (suspect.kind !== 'fraction' && suspect.kind !== 'joined') return unchanged
  if (parseStepMarkup(markStep((recipe.steps ?? []).join(' '))).some(isOld)) return unchanged

  const steps = layout.stepPhases.flatMap((phase) => phase.steps)
  const uses = listStepIngredients(items, steps.map((step) => step.segments ?? []))
  let index = 0
  let isDone = true
  const stepPhases = layout.stepPhases.map((phase) => ({
    ...phase,
    steps: phase.steps.map((step) => {
      const usesIt = uses[index++].uses.some(({ ingredient }) => ingredient === at)
      if (!usesIt || !step.segments.some(isOld)) return step
      let isChanged = false
      const segments = step.segments.map((part, i) => {
        if (!isOld(part) || part.type !== 'amount') return part
        const marked: StepSegment[] = [{ ...part, quantity: MARK }, step.segments[i + 1] ?? { type: 'text', value: '' }]
        const [{ uses: owner }] = listStepIngredients(items, [marked])
        if (!owner.some(({ ingredient, quantity }) => ingredient === at && quantity === MARK)) return part
        isChanged = true
        return { ...part, value: showAmount(suspect.was), quantity: suspect.was.quantity, unit: suspect.was.unit }
      })
      if (!isChanged) isDone = false
      return isChanged ? { ...step, segments } : step
    }),
  }))
  return { stepPhases, isDone }
}

function correctShopping(
  list: StructuredIngredient[],
  suspect: Suspect,
  rows: readonly IngredientItem[],
): StructuredIngredient[] {
  const at = findEntry(
    list.map((row) => {
      const quantity = Number(row.amount)
      const unit = normalizeUnit(tidy(row.unit)).id ?? undefined
      return { name: tidy(row.name), line: tidy(row.original), measure: quantity > 0 ? { quantity, unit } : null }
    }),
    suspect,
    rows,
  )
  if (typeof at !== 'number') return list
  return list.map((row, index) => {
    if (index !== at) return row
    // Its own unit stays, so "0.5 pounds" becomes "1.5 pounds".
    const amount = isWholeLine(suspect)
      ? suspect.was.quantity
      : Math.round((Number(row.amount) * suspect.was.quantity * 1000) / suspect.now.quantity) / 1000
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
    const { food } = suspect
    // The other lists are compared with the ingredients as they are before this one is corrected.
    const rows = next.ingredients ?? []
    if (next.cookingLayout?.ingredientGroups?.length) {
      const { layout, isDone } = correctLayout(next.cookingLayout, suspect, rows, recipe)
      next.cookingLayout = layout
      if (!isDone) notInFormatted.push(food)
    }
    if (next.structuredIngredients) {
      next.structuredIngredients = correctShopping(next.structuredIngredients, suspect, rows)
    }
    next.ingredients = rows.map((row, index) => (index === suspect.index ? correctItem(row, suspect) : row))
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
