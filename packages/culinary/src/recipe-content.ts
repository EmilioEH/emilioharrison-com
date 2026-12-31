import { withMeasuredIngredients } from './ingredient-parse'
import type { IngredientItem, RecipeDoc } from './types'
import { normalizeUnit } from './units'

/** The parts of a recipe that a person can edit and that AI formatting reads or replaces. */
type RecipeContent = Partial<
  Pick<
    RecipeDoc,
    | 'servings'
    | 'prepTime'
    | 'cookTime'
    | 'equipment'
    | 'tags'
    | 'ingredients'
    | 'ingredientGroups'
    | 'steps'
    | 'stepGroups'
    | 'cookingLayout'
  >
>

/** A saved ingredient as one line, always with what is done to it: "½ cup onion, chopped". */
export function ingredientText(item: Partial<IngredientItem>): string {
  const line = item.original?.trim() || [item.amount?.trim(), item.name?.trim()].filter(Boolean).join(' ')
  const prep = item.prep?.trim()
  const isSaid = !prep || line.toLowerCase().includes(prep.toLowerCase())
  return isSaid ? line : [line, prep].filter(Boolean).join(', ')
}

/** The whole time a saved recipe already has, in minutes. */
export function knownMinutes(recipe: Pick<RecipeDoc, 'prepTime' | 'cookTime'>): number | undefined {
  const total = [recipe.prepTime, recipe.cookTime].reduce<number>(
    (sum, minutes) => sum + (typeof minutes === 'number' && Number.isFinite(minutes) ? minutes : 0),
    0,
  )
  return total > 0 ? total : undefined
}

function words(value: unknown): string {
  return typeof value === 'string' ? value.toLowerCase().replace(/\s+/g, ' ').trim() : ''
}

/** Compares the food, not the spelling: "1/2 cup" and "½ cup" are the same amount. */
function ingredientFingerprints(items: unknown): string[] {
  if (!Array.isArray(items)) return []
  const rows = items
    .map((raw): Partial<IngredientItem> => (typeof raw === 'string' ? { name: raw } : (raw ?? {})))
    .filter((item) => words(item.name) || words(item.amount))
  return withMeasuredIngredients(rows).map((item) => {
    const amount =
      typeof item.quantity === 'number' && Number.isFinite(item.quantity)
        ? `${Math.round(item.quantity * 100) / 100} ${normalizeUnit(item.unit ?? 'piece').id ?? words(item.unit)}`
        : words(item.amount)
    return [words(item.name), amount, words(item.prep), words(item.note), item.isOptional === true].join('|')
  })
}

function labels(groups: unknown, defaultLabel: string): string[] {
  if (!Array.isArray(groups) || groups.length === 0) return [words(defaultLabel)]
  return groups.map((group) => `${words(group?.header)}@${Number(group?.startIndex) || 0}`)
}

function sameAsDefault(found: string[], defaultLabel: string): string[] {
  return found.length === 1 && found[0] === `${words(defaultLabel)}@0` ? [words(defaultLabel)] : found
}

function list(values: unknown): string[] {
  return Array.isArray(values) ? values.map(words).filter(Boolean) : []
}

/**
 * A short text that changes only when a person changed the recipe itself: its ingredients, steps,
 * servings, times, equipment, tags or grouping. Title, photo and source edits don't count, and
 * neither do AI results, which never touch these fields.
 */
export function recipeContentFingerprint(recipe: RecipeContent): string {
  return JSON.stringify([
    recipe.servings || 0,
    recipe.prepTime || 0,
    recipe.cookTime || 0,
    list(recipe.equipment),
    list(recipe.tags),
    ingredientFingerprints(recipe.ingredients),
    sameAsDefault(labels(recipe.ingredientGroups, 'Ingredients'), 'Ingredients'),
    list(recipe.steps),
    sameAsDefault(labels(recipe.stepGroups, 'Method'), 'Method'),
  ])
}

/**
 * True when the cooking layout is a person's own version rather than the AI's. The edit form saves
 * the same ingredients in both places, while the AI only ever writes the layout.
 */
export function isLayoutWrittenByPerson(recipe: RecipeContent): boolean {
  const layout = recipe.cookingLayout
  if (!layout?.ingredientGroups?.length || !layout.stepPhases?.length) return false
  const own = ingredientFingerprints(recipe.ingredients)
  const shown = ingredientFingerprints(layout.ingredientGroups.flatMap((group) => group?.items ?? []))
  return own.length > 0 && own.join('\n') === shown.join('\n')
}
