import {
  convert,
  findAddedDetails,
  findLostDetails,
  ingredientKey,
  isTipFromRecipe,
  normalizeUnit,
  parseIngredientLine,
  sharedWords,
  withMeasuredIngredients,
  type CookingLayout,
  type IngredientItem,
  type NormalizeRecipeInput,
} from '@emilio/culinary'
import type { Problem } from '$lib/model-test/types'

/**
 * Compares a formatted recipe with the recipe it came from. On a recipe with an answer key these
 * are mistakes. On any other recipe they are things to look at: the checks compare words and
 * numbers, so now and then they will flag something that is fine.
 */

interface Wanted {
  line: string
  name: string
  quantity?: number
  unit?: string
}

export interface RecipeFacts {
  /** Ingredient lines as the recipe has them. Empty when they were never written down separately. */
  ingredients: string[]
  steps: string[]
  /** Everything the AI was shown. */
  source: string
  /** With an answer key, anything outside the list is wrong, even if a note mentions it. */
  isAnswerKey: boolean
  order?: readonly RegExp[]
}

const nameWords = (name: string) => ingredientKey(name).split(' ').filter(Boolean)

/** 1 when the names are the same food, 0 when they share nothing. */
function likeness(a: string, b: string): number {
  const left = nameWords(a)
  const right = nameWords(b)
  const shared = left.filter((word) => right.includes(word)).length
  if (shared === 0) return 0
  const all = shared / Math.min(left.length, right.length)
  // Prefer "garlic powder" over "garlic" when looking for garlic powder.
  return all > 0.5 ? all / 2 + shared / Math.max(left.length, right.length) / 2 : 0
}

const isPlainCount = (unit: string | undefined) =>
  !unit || normalizeUnit(unit).family === 'count' || normalizeUnit(unit).family === null

function sameAmount(
  a: { quantity?: number; unit?: string },
  b: { quantity?: number; unit?: string },
): boolean {
  if (a.quantity === undefined || b.quantity === undefined) return false
  const close = (x: number, y: number) => Math.abs(x - y) <= Math.max(x, y) * 0.04
  if (isPlainCount(a.unit) && isPlainCount(b.unit)) return close(a.quantity, b.quantity)
  const converted = convert(a.quantity, a.unit ?? '', b.unit ?? '')
  return converted !== null && close(converted, b.quantity)
}

const NUMBERS = /\d+\s+\d+\/\d+|\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?/g

/** "35 to 40 corn husks" is right as 35 or as 40, and "1 lb (450 g)" as either one. */
function isPrintedOnLine(item: IngredientItem, wanted: Wanted): boolean {
  if (item.quantity === undefined) return false
  const printed = [...wanted.line.matchAll(NUMBERS)].map(
    ([number]) => parseIngredientLine(`${number} cup x`).quantity,
  )
  const hasNumber = printed.some((n) => n !== undefined && Math.abs(n - item.quantity!) < 0.02)
  const unitsOnLine = wanted.line
    .toLowerCase()
    .split(/[^a-z]+/)
    .map((word) => normalizeUnit(word).id)
  return hasNumber && (isPlainCount(item.unit) || unitsOnLine.includes(normalizeUnit(item.unit).id))
}

const describe = (item: IngredientItem) => [item.amount, item.name].filter(Boolean).join(' ').trim()

function ingredientProblems(layout: CookingLayout, facts: RecipeFacts): Problem[] {
  const items = withMeasuredIngredients(layout.ingredientGroups.flatMap((group) => group.items))
  const wanted: Wanted[] = facts.ingredients.map((line) => {
    const parsed = parseIngredientLine(line)
    return { line, name: parsed.name, quantity: parsed.quantity, unit: parsed.unit }
  })
  if (wanted.length === 0) return []

  const pairs = wanted
    .flatMap((want, w) =>
      items.map((item, i) => {
        const like = likeness(want.name, item.name)
        return { w, i, score: like === 0 ? 0 : like + (sameAmount(item, want) ? 0.4 : 0) }
      }),
    )
    .filter((pair) => pair.score > 0)
    .sort((a, b) => b.score - a.score)

  const itemFor = new Map<number, number>()
  const used = new Set<number>()
  for (const { w, i } of pairs) {
    if (itemFor.has(w) || used.has(i)) continue
    itemFor.set(w, i)
    used.add(i)
  }

  const problems: Problem[] = []
  const addUp = (parts: Array<{ quantity?: number; unit?: string }>) => {
    const unit = parts[0].unit
    const amounts = parts.map((part) =>
      part.quantity === undefined
        ? null
        : isPlainCount(part.unit) && isPlainCount(unit)
          ? part.quantity
          : convert(part.quantity, part.unit ?? '', unit ?? ''),
    )
    return amounts.includes(null)
      ? {}
      : { quantity: amounts.reduce<number>((sum, amount) => sum + amount!, 0), unit }
  }

  wanted.forEach((want, w) => {
    const index = itemFor.get(w)
    if (index === undefined) {
      // The recipe lists butter twice and the AI added both up into one line.
      const twin = items.findIndex((item) => likeness(want.name, item.name) >= 0.99)
      const twins = wanted.filter((other) => likeness(other.name, want.name) >= 0.99)
      if (twin >= 0 && (want.quantity === undefined || sameAmount(addUp(twins), items[twin]))) return
      problems.push({ kind: 'missing', text: want.line })
      return
    }

    const item = items[index]
    if (want.quantity === undefined || sameAmount(item, want) || isPrintedOnLine(item, want)) return

    const twins = wanted.filter((other) => likeness(other.name, want.name) >= 0.99)
    if (twins.length > 1 && sameAmount(addUp(twins), item)) return
    // One line of the recipe may be split over two parts of the dish.
    const parts = items
      .map((other, i) => ({ other, i }))
      .filter(({ other, i }) => i === index || (!used.has(i) && likeness(other.name, item.name) >= 0.99))
    if (parts.length > 1 && sameAmount(addUp(parts.map(({ other }) => other)), want)) {
      parts.forEach(({ i }) => used.add(i))
      return
    }
    problems.push({ kind: 'amount', text: `"${want.line}" became "${describe(item)}"` })
  })

  const sourceWords = new Set(nameWords(facts.source.replace(/[(),\n]/g, ' ')))
  items.forEach((item, i) => {
    if (used.has(i)) return
    const words = nameWords(item.name)
    const isRepeat = items.some((other, o) => used.has(o) && likeness(other.name, item.name) >= 0.99)
    const isInRecipe = words.length > 0 && words.every((word) => sourceWords.has(word))
    if (facts.isAnswerKey || (!isInRecipe && !isRepeat)) {
      problems.push({ kind: 'added', text: describe(item) })
    }
  })
  return problems
}

const sentencesIn = (text: string) =>
  text
    .split(/(?<=[.!?])\s+(?=[\p{Lu}\d])/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean)

function stepProblems(layout: CookingLayout, facts: RecipeFacts): Problem[] {
  const steps = layout.stepPhases.flatMap((phase) => phase.steps)
  const texts = steps.map((step) => step.segments.map((segment) => segment.value).join(''))
  const withTips = steps.map((step, i) => `${texts[i]} ${step.techniqueNote ?? ''}`)
  const given = facts.steps.join('\n')
  const cooking = facts.isAnswerKey ? [given, ...facts.ingredients].join('\n') : facts.source

  const problems: Problem[] = []
  for (const text of findLostDetails(layout, given)) problems.push({ kind: 'time-lost', text })
  for (const text of findAddedDetails(layout, cooking)) problems.push({ kind: 'time-added', text })

  const nearby = withTips.map((_, i) => withTips.slice(Math.max(0, i - 1), i + 2).join(' '))
  for (const sentence of facts.steps.flatMap(sentencesIn)) {
    const kept = nearby.map((text) => sharedWords(sentence, text)).filter((s) => s !== null)
    if (kept.length > 0 && Math.max(...kept) < 0.5) problems.push({ kind: 'step-lost', text: sentence })
  }

  if (facts.order) {
    const all = withTips.join('\n')
    let from = 0
    for (const mark of facts.order) {
      const at = all.slice(from).search(mark)
      if (at < 0) {
        const kind = mark.test(all) ? 'step-order' : 'step-lost'
        problems.push({ kind, text: `The part about "${mark.source}"` })
      } else {
        from += at
      }
    }
  }

  texts.forEach((text) => {
    const known = sharedWords(text, cooking)
    if (known !== null && known < 0.6) problems.push({ kind: 'step-added', text })
    if (sentencesIn(text).length > 2 || text.split(/\s+/).length > 45) {
      problems.push({ kind: 'step-long', text })
    }
  })
  for (const segment of steps.flatMap((step) => step.segments)) {
    if (segment.type === 'cue' && !isTipFromRecipe(segment.value, cooking)) {
      problems.push({ kind: 'tip-added', text: `"${segment.value}"` })
    }
  }
  return problems
}

/** Tips are dropped before anyone sees them, so they are read from the AI's own answer. */
function madeUpTips(rawAnswer: string, source: string): Problem[] {
  try {
    const raw = JSON.parse(rawAnswer) as {
      stepPhases?: Array<{ steps?: Array<{ techniqueNote?: unknown }> }>
    }
    return (raw.stepPhases ?? [])
      .flatMap((phase) => phase.steps ?? [])
      .map((step) => step.techniqueNote)
      .filter((tip): tip is string => typeof tip === 'string' && tip.trim() !== '')
      .filter((tip) => !isTipFromRecipe(tip, source))
      .map((tip) => ({ kind: 'tip-added', text: tip.trim() }))
  } catch {
    return []
  }
}

export function checkRecipe(
  layout: CookingLayout,
  facts: RecipeFacts,
  rawAnswer = '',
): Problem[] {
  return [
    ...ingredientProblems(layout, facts),
    ...stepProblems(layout, facts),
    ...madeUpTips(rawAnswer, facts.source),
  ]
}

/** What a saved recipe says about itself, in the words it was saved with. */
export function factsFromInput(input: NormalizeRecipeInput): RecipeFacts {
  const ingredients = (input.ingredients ?? []).map(
    (item) => item.original ?? [item.amount, item.name].filter(Boolean).join(' '),
  )
  const steps = input.steps ?? []
  return {
    ingredients,
    steps,
    source: [input.title, input.sourceText, ...ingredients, ...steps].filter(Boolean).join('\n'),
    isAnswerKey: false,
  }
}
