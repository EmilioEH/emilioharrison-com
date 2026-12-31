import {
  isTipFromRecipe,
  listStepIngredients,
  roundQuantity,
  formatQuantity,
  unitLabel,
  type RecipeDoc,
  type StepIngredientUse,
  type StepSegment,
} from '@emilio/culinary'
import type { RenderableIngredient, RenderableRecipe, RenderableStep } from './recipe-view-model'

export interface CookingStepIngredient {
  id: string
  amount: string
  name: string
}

export interface CookingStepView {
  id: string
  number: number
  /** The opening words, shown in bold so the eye finds its place again. */
  opening: string
  segments: StepSegment[]
  tip: string | null
  ingredients: CookingStepIngredient[]
}

export interface CookingPhaseView {
  title: string | null
  steps: CookingStepView[]
}

const SMALL_WORDS = new Set(['the', 'a', 'an'])

const wordsIn = (text: string) => [...text.matchAll(/[\p{L}\p{N}]+/gu)]

/**
 * The short label the AI writes for a step often repeats how the step starts ("Melt the butter" and
 * "Melt the unsalted butter in…"). Then the step's own first words are made bold and the label is
 * left out. Otherwise the label goes in front.
 */
export function splitOpening(
  leadIn: string | undefined,
  segments: readonly StepSegment[],
): { opening: string; segments: StepSegment[] } {
  const parts = segments.map((segment) => ({ ...segment }))
  const label = leadIn?.trim().replace(/[.:]+$/, '') ?? ''
  const wanted = wordsIn(label.toLowerCase())
    .map(([word]) => word)
    .filter((word) => !SMALL_WORDS.has(word))
  if (wanted.length === 0 || label.toLowerCase() === 'step') return { opening: '', segments: parts }

  const first = parts[0]
  if (first?.type === 'text') {
    const words = wordsIn(first.value.split(/[.,;:]/)[0]).filter(
      ([word]) => !SMALL_WORDS.has(word.toLowerCase()),
    )
    let found = 0
    for (const word of words.slice(0, wanted.length + 2)) {
      if (word[0].toLowerCase() === wanted[found]) found += 1
      else if (found === 0) break
      if (found === wanted.length) {
        const end = word.index + word[0].length
        const opening = first.value.slice(0, end)
        first.value = first.value.slice(end)
        return { opening, segments: parts }
      }
    }
  }
  return { opening: `${label}.`, segments: [{ type: 'text', value: ' ' }, ...parts] }
}

/**
 * True when the steps on the page were last saved from the Edit page, which writes the same words
 * in both places. The AI only ever writes the formatted version.
 */
function isSavedByPerson(recipe: RecipeDoc): boolean {
  const squash = (text: string) => wordsIn(text.toLowerCase()).join(' ')
  const own = (recipe.steps ?? []).map(squash)
  const shown = (recipe.cookingLayout?.stepPhases ?? []).flatMap((phase) =>
    phase.steps.map((step) => {
      const body = squash(step.segments.map((segment) => segment.value).join(''))
      const label = squash(step.leadIn ?? '')
      return body.startsWith(label) ? body : `${label} ${body}`
    }),
  )
  return own.length > 0 && own.join('\n') === shown.join('\n')
}

/** Tells a tip from the recipe, or from someone who edited it, apart from one the AI made up. */
export function tipCheck(recipe: RecipeDoc): (tip: string | undefined) => boolean {
  const ownWords = isSavedByPerson(recipe)
  const source = [recipe.sourceText, recipe.description, ...(recipe.steps ?? [])]
    .filter(Boolean)
    .join('\n')
  return (tip) => Boolean(tip && (ownWords || isTipFromRecipe(tip, source)))
}

function amountFor(use: StepIngredientUse, item: RenderableIngredient, scale: number): string {
  if (use.mode === 'all') return item.amountText
  if (use.mode === 'rest') return 'the rest of the'
  if (use.mode === 'some' || use.quantity === undefined) return ''
  const quantity = roundQuantity(use.quantity * scale)
  return [formatQuantity(quantity), unitLabel(use.unit, quantity)].filter(Boolean).join(' ')
}

/** "onion, diced" is said as "onion", but "chicken, beef, or vegetable broth" is all one name. */
const shortName = (name: string) => (/,.*\bor\b/i.test(name) ? name : name.split(',')[0])

/**
 * The steps as the recipe page shows them: ingredients listed under each step, and no tips that
 * the recipe itself doesn't give. Nothing here is saved.
 */
export function buildCookingPhases(view: RenderableRecipe, recipe: RecipeDoc): CookingPhaseView[] {
  const items = view.ingredientGroups.flatMap((group) => group.items)
  const steps = view.stepPhases.flatMap((phase) => phase.steps)
  const listed = listStepIngredients(
    items,
    steps.map((step) => step.segments),
  )
  const readings = new Map<RenderableStep, (typeof listed)[number]>(
    steps.map((step, index) => [step, listed[index]]),
  )

  // Amounts in formatted steps are already for the chosen number of people. In plain steps they
  // are the recipe's own words, so only the list under the step can follow.
  const scale = view.isNormalized ? 1 : view.multiplier
  const isTipShown = tipCheck(recipe)

  const onlyDefaultHeading =
    view.stepPhases.length === 1 && /^(method|cook|instructions)$/i.test(view.stepPhases[0].title)

  return view.stepPhases.map((phase) => ({
    title: onlyDefaultHeading ? null : phase.title,
    steps: phase.steps.map((step) => {
      const reading = readings.get(step)!
      return {
        id: step.id,
        number: step.number,
        ...splitOpening(step.leadIn, reading.segments),
        tip: isTipShown(step.techniqueNote) ? step.techniqueNote! : null,
        ingredients: reading.uses.map((use) => ({
          id: items[use.ingredient].id,
          amount: amountFor(use, items[use.ingredient], scale),
          name: shortName(items[use.ingredient].name),
        })),
      }
    }),
  }))
}
