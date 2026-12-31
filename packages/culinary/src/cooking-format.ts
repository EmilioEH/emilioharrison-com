import { amountMeasure, parseIngredientLine } from './ingredient-parse'
import { ingredientKey } from './ingredient-names'
import { findAddedDetails, findLostDetails, readTimes } from './recipe-fidelity'
import type { NormalizeRecipeInput } from './normalize-recipe-core'
import { readNames, tidyAmount, tidyFood, tidyFractions, tidyHeading, tidyTime, tidyTool } from './format-text'
import { convert, normalizeUnit } from './units'
import { weightText } from './ingredient-weights'
import { isPacked } from './cooking-format-split'

/**
 * The cooking format the family asked for on Dec 31, 2026: ingredients by part of the dish with
 * volume, weight and state, and short steps in the order that wastes the least time.
 *
 * The AI only sorts and words things. Everything code can do is done here, so a small model has
 * less to get wrong: steps point at ingredients by number, and the amounts, weights and forgotten
 * prep are filled in from the list. `cooking-format-core.ts` does the asking.
 */

export interface FormatItem {
  id: string
  name: string
  amount: string
  /** Weight as shown: the recipe's own, or worked out from the USDA table. */
  weight?: string
  /** How it goes in: "finely chopped". */
  state?: string
  /** What the cook does to it first: "finely chop". Empty when a step of the recipe says it. */
  prep?: string
  note?: string
  isOptional?: boolean
  /** "½ tsp kosher salt, plus more for seasoning": later steps may ask for more of it. */
  isPlusMore?: boolean
  /** The part of this recipe that makes it. */
  madeIn?: string
  /** Where the shopping list puts it. */
  aisle?: string
}

export interface FormatPart {
  label: string
  items: FormatItem[]
}

export interface FormatUse {
  /** Absent for something made earlier in the recipe, like a sauce. */
  id?: string
  name: string
  amount: string
  weight?: string
  /** Only on prep steps: "finely chop". */
  prep?: string
}

export interface FormatStep {
  action: string
  uses: FormatUse[]
  when?: string
  time?: string
  detail?: string
  /** The recipe's own sentences, shown where the answer could not be trusted. */
  ownWords?: string
  /** Numbers of the recipe's own steps this one comes from. */
  from: number[]
}

export interface FormatPhase {
  title: string
  /** Set when these steps are done during a wait: "2½ hours". */
  during?: string
  steps: FormatStep[]
}

export interface CookingFormat {
  makes?: { amount: string; of: string }
  handsOnMinutes?: number
  totalMinutes?: number
  /** Worked out from the steps. Only ever shown as "about", and never saved as the recipe's time. */
  aboutMinutes?: number
  isIncomplete: boolean
  tools: string[]
  tags: string[]
  allergens: string[]
  /** What the recipe itself leaves out, said plainly instead of filled in. */
  gaps: string[]
  /** Making ahead, freezing, a bigger batch and the source, in the recipe's own words. */
  notes?: string[]
  parts: FormatPart[]
  phases: FormatPhase[]
}

export type FormatIngredients = Pick<
  CookingFormat,
  'makes' | 'handsOnMinutes' | 'totalMinutes' | 'isIncomplete' | 'parts' | 'tags' | 'allergens'
>
export type FormatSteps = Pick<CookingFormat, 'tools' | 'phases'>

export type FormatProblemKind =
  | 'ingredient-missing'
  | 'amount-wrong'
  | 'ingredient-unused'
  | 'used-too-much'
  | 'used-twice'
  | 'unknown-ingredient'
  | 'step-missing'
  | 'detail-added'
  | 'detail-lost'
  | 'prep-late'
  | 'prep-twice'
  | 'step-packed'

export interface FormatProblem {
  kind: FormatProblemKind
  text: string
  /** The ingredient it is about. */
  item?: string
  /** Positions of the steps it is about, counted through all phases. */
  steps?: number[]
  /** Number of the recipe's own step it is about. */
  source?: number
}

// --- Reading what the AI sends back ---

type Raw = Record<string, unknown>
const isRaw = (value: unknown): value is Raw => Boolean(value && typeof value === 'object')
const list = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter(isRaw) : [])
/** Leftover marks, like the {{ }} that once showed up in a step, never reach the page. */
const words = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/[{}*[\]]/g, '').replace(/\s+/g, ' ').trim() : ''
const labels = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.map(words).filter(Boolean))] : []
const minutes = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : undefined

const PLUS_MORE = /\b(?:plus (?:more|extra|additional)|more (?:to taste|as needed|for))\b/i

export const numbersIn = (text: string) => text.match(/\d+\s+\d+\/\d+|\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?/g) ?? []

/** `source` is everything the recipe says, so a weight the AI worked out itself is dropped. */
export function readIngredients(answer: unknown, source: string): FormatIngredients {
  const raw = isRaw(answer) ? answer : {}
  const names = readNames(source)
  const plusMoreLines = tidyFractions(source).toLowerCase().split('\n').filter((line) => PLUS_MORE.test(line))
  const saysBoth = (line: string, amount: string, name: string) =>
    line.includes(name.toLowerCase().split(' ').at(-1)!) && numbersIn(amount).every((number) => line.includes(number))
  let next = 1
  const parts = list(raw.parts)
    .map((part) => ({
      label: tidyHeading(words(part.label), names) || 'Ingredients',
      items: list(part.items).flatMap((item): FormatItem[] => {
        const name = tidyFood(words(item.name), names)
        if (!name) return []
        const amount = tidyAmount(words(item.amount).replace(/,?\s*plus more\b.*$/i, ''))
        const printed = words(item.weight)
        const isPrinted =
          printed !== '' && numbersIn(printed).length > 0 && numbersIn(printed).every((n) => source.includes(n))
        const weight = isPrinted ? printed : weightText(name, amount, words(item.state))
        const [state, prep, note, aisle] = [item.state, item.prep, item.note, item.aisle].map(words)
        const isPlusMore =
          PLUS_MORE.test([words(item.amount), state, note].join(', ')) || plusMoreLines.some((line) => saysBoth(line, amount, name))
        return [
          {
            id: `i${next++}`,
            name,
            amount,
            ...(weight ? { weight } : {}),
            ...(state ? { state } : {}),
            ...(prep ? { prep } : {}),
            ...(note ? { note } : {}),
            ...(item.isOptional === true ? { isOptional: true } : {}),
            ...(isPlusMore ? { isPlusMore } : {}),
            ...(aisle ? { aisle } : {}),
          },
        ]
      }),
    }))
    .filter((part) => part.items.length > 0)
  if (parts.length === 0) throw new Error('Format answer has no ingredients')

  const makes = isRaw(raw.makes) ? { amount: words(raw.makes.amount), of: words(raw.makes.of) } : null
  const handsOnMinutes = minutes(raw.handsOnMinutes)
  const totalMinutes = minutes(raw.totalMinutes)
  return {
    ...(makes?.amount ? { makes } : {}),
    ...(handsOnMinutes ? { handsOnMinutes } : {}),
    ...(totalMinutes ? { totalMinutes } : {}),
    isIncomplete: raw.isIncomplete === true,
    tags: labels(raw.tags),
    allergens: labels(raw.allergens),
    parts: markMadeHere(parts),
  }
}

/** Words that say what happened to something since it was made: "stale cornbread" is cornbread. */
const SINCE_MADE = /\b(?:stale|day-old|cooled|cooked|baked|prepared|homemade|leftover|reserved|chilled|warm|cubed?|the)\b/gi

/**
 * "8 cups stale cornbread", in a recipe with a part that bakes the cornbread, is made here. It
 * points back to that part instead of saying "recipe below", and isn't something to buy.
 */
function markMadeHere(parts: FormatPart[]): FormatPart[] {
  return parts.map((part) => ({
    ...part,
    items: part.items.map((item) => {
      const plain = ingredientKey(item.name.replace(SINCE_MADE, ' '))
      const maker = parts.find((other) => other !== part && plain !== '' && ingredientKey(other.label) === plain)
      const isBuyable = maker?.items.some((other) => ingredientKey(other.name) === plain)
      if (!maker || isBuyable) return item
      const { note, ...rest } = item
      const isPointer = !note || /\b(?:below|above|follows?|recipe|instructions|page)\b/i.test(note)
      return { ...rest, ...(isPointer ? {} : { note }), madeIn: maker.label }
    }),
  }))
}

export const itemsOf = (parts: readonly FormatPart[]) => parts.flatMap((part) => part.items)

export function readSteps(
  answer: unknown,
  parts: readonly FormatPart[],
  source = '',
): FormatSteps & { unknown: string[]; unclear: string[]; asNotes: number[] } {
  const raw = isRaw(answer) ? answer : {}
  const foodNames = readNames(source)
  const byId = new Map(itemsOf(parts).map((item) => [item.id, item]))
  const unknown: string[] = []
  const phases = list(raw.phases)
    .map((phase): FormatPhase => {
      const during = tidyTime(words(phase.during))
      return {
        title: tidyHeading(words(phase.title), foodNames) || 'Cook',
        ...(during ? { during } : {}),
        steps: list(phase.steps).flatMap((step): FormatStep[] => {
          const action = words(step.action)
          if (!action) return []
          const seen = new Set<string>()
          const uses = list(step.uses).flatMap((use): FormatUse[] => {
            const id = words(use.id).toLowerCase()
            const item = byId.get(id)
            if (!item) {
              if (id) unknown.push(id)
              const made = id ? '' : words(use.made).replace(/^the /i, '')
              // Something made earlier, like the masa. Its name has to be the recipe's own.
              const isKnown = made !== '' && names(source, { name: made }) && !names(action, { name: made })
              return isKnown ? [{ name: tidyFood(made, foodNames), amount: '' }] : []
            }
            if (seen.has(id)) return []
            seen.add(id)
            const part = tidyAmount(words(use.amount))
            const amount = part || item.amount
            const weight = part && part !== item.amount ? weightText(item.name, part, item.state) : item.weight
            return [{ id, name: item.name, amount, ...(weight ? { weight } : {}) }]
          })
          const [when, time, detail] = [words(step.when), tidyTime(words(step.time)), words(step.detail)]
          return [
            {
              action,
              uses,
              ...(when && when !== words(phase.title) ? { when } : {}),
              ...(time ? { time } : {}),
              ...(detail ? { detail } : {}),
              from: Array.isArray(step.from) ? step.from.filter((n): n is number => Number.isInteger(n)) : [],
            },
          ]
        }),
      }
    })
    .filter((phase) => phase.steps.length > 0)
  if (phases.length === 0) throw new Error('Format answer has no steps')

  const isFromRecipe = (text: string) =>
    text.length <= 200 && !/https?:|www\./i.test(text) && numbersIn(text).every((number) => source.includes(number))
  return {
    tools: labels(raw.tools).map(tidyTool),
    phases,
    unknown,
    asNotes: Array.isArray(raw.notes) ? raw.notes.filter((n): n is number => Number.isInteger(n)) : [],
    unclear: labels(raw.unclear).filter(isFromRecipe).slice(0, 2),
  }
}

// --- Checking it against the recipe ---

function likeness(a: string, b: string): number {
  const left = ingredientKey(a).split(' ').filter(Boolean)
  const right = ingredientKey(b).split(' ').filter(Boolean)
  const shared = left.filter((word) => right.includes(word)).length
  return shared === 0 ? 0 : shared / Math.min(left.length, right.length)
}

interface Measure {
  quantity?: number
  unit?: string
}
const isCount = (unit?: string) => {
  const family = unit ? normalizeUnit(unit).family : null
  return family !== 'volume' && family !== 'weight'
}
const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * 0.04

function sameAmount(a: Measure, b: Measure): boolean {
  if (a.quantity === undefined || b.quantity === undefined) return false
  if (isCount(a.unit) && isCount(b.unit)) return near(a.quantity, b.quantity)
  const converted = convert(a.quantity, a.unit ?? '', b.unit ?? '')
  return converted !== null && near(converted, b.quantity)
}

function addUp(measures: Measure[]): Measure {
  const [first] = measures
  if (!first) return {}
  let quantity = 0
  for (const { quantity: q, unit } of measures) {
    const same = isCount(unit) && isCount(first.unit) ? q : convert(q ?? NaN, unit ?? '', first.unit ?? '')
    if (same === undefined || same === null || !Number.isFinite(same)) return {}
    quantity += same
  }
  return { quantity, unit: first.unit }
}

/** Reads "½ plus ⅛ teaspoon pepper" as one amount: a number without a unit shares the next one. */
function wholeMeasure(text: string, read: (part: string) => Measure): Measure {
  const parts = text.split(/\s+(?:plus|and|\+)\s+(?=[\d¼½¾⅓⅔⅛⅜⅝⅞])/i)
  const measures = parts.map(read)
  if (measures.length === 1) return measures[0]
  for (let i = measures.length - 2; i >= 0; i--) measures[i] = { ...measures[i], unit: measures[i].unit ?? measures[i + 1].unit }
  return addUp(measures)
}
export const itemMeasure = (item: { amount: string }) => wholeMeasure(item.amount, amountMeasure)

export const ingredientLines = (input: NormalizeRecipeInput) =>
  (input.ingredients ?? []).map((i) => i.original || `${i.amount ?? ''} ${i.name}`.trim())

/** Every line of the recipe's list has to come back, with an amount that adds up. */
export function checkIngredients(parts: readonly FormatPart[], input: NormalizeRecipeInput): FormatProblem[] {
  const items = itemsOf(parts)
  return ingredientLines(input).flatMap((line): FormatProblem[] => {
    const wanted = parseIngredientLine(line)
    const scored = items.map((item) => ({ item, like: likeness(item.name, wanted.name) }))
    const best = Math.max(0, ...scored.map(({ like }) => like))
    if (best < 0.5) return [{ kind: 'ingredient-missing', text: line }]
    if (wanted.quantity === undefined) return []
    const whole = wholeMeasure(line, parseIngredientLine)
    const total = whole.quantity === undefined || whole.quantity === wanted.quantity ? wanted : whole

    const found = scored.filter(({ like }) => like >= 0.5).map(({ item }) => item)
    const isRight =
      found.some((item) => sameAmount(itemMeasure(item), total)) ||
      found.some((item) => {
        const twins = found.filter((other) => ingredientKey(other.name) === ingredientKey(item.name))
        return twins.length > 1 && sameAmount(addUp(twins.map(itemMeasure)), total)
      }) ||
      // "35 to 40" reads as printed.
      total === wanted && found.some((item) => {
        const numbers = numbersIn(item.amount)
        return numbers.length > 0 && numbers.join() === numbersIn(line).slice(0, numbers.length).join()
      })
    return isRight
      ? []
      : [{ kind: 'amount-wrong', item: found[0].id, text: `"${line}" became "${`${found[0].amount} ${found[0].name}`.trim()}"` }]
  })
}

export const allSteps = (phases: readonly FormatPhase[]) => phases.flatMap((phase) => phase.steps)
const stem = (word: string) => word.toLowerCase().replace(/(?:ing|ed|es|s|e)$/, '')
const wordsIn = (text: string) => text.match(/\p{L}{3,}/gu) ?? []

/** Different words for the same knife work, so bread that was cut into squares isn't cubed again. */
const CUT = new Set(['cut', 'cube', 'dice', 'chop', 'slice', 'halve', 'quarter', 'square', 'piece', 'chunk'].map(stem))
const sameWork = (word: string) => (CUT.has(stem(word)) ? 'cut' : stem(word))

/** True when this step tells the cook to do the prep: "Finely chop the onion". */
function doesPrep(step: FormatStep, prep: string, asIs = stem): boolean {
  const said = new Set(wordsIn(`${step.action} ${step.detail ?? ''}`).map(asIs))
  return wordsIn(prep).filter((word) => !/ly$|^and$|^into$/.test(word)).some((word) => said.has(asIs(word)))
}

const PREP_WORK =
  /^(?:chop|mince|slice|dice|cut|peel|trim|grate|shred|zest|juice|rinse|wash|soak|drain|pat|measure|prep|prepare|halve|quarter|cube|crush|smash|toast|soften|melt|separate|pit|core|seed|thaw|crumble|gather)\b/i

/** Getting an ingredient ready isn't using it up: its whole amount may come back in a later step. */
const isPrepFor = (step: FormatStep, item: FormatItem) =>
  step.from.length === 0 || (PREP_WORK.test(step.action) && names(step.action, item))

/** Cooked first and handled again later, so listing the whole amount twice is no mistake. */
const STAYS_WHOLE = /\b(?:rice|pasta|noodles?|quinoa|couscous|farro|barley|beans?|lentils?|chickpeas?|orzo)$/i

/** Things measured by the spoon or cup, where the same amount twice means twice as much in the food. */
function isMeasuredOut(item: FormatItem): boolean {
  if (STAYS_WHOLE.test(item.name)) return false
  const { unit } = itemMeasure(item)
  return normalizeUnit(unit ?? '').family === 'volume' || /\b(?:butter|oil|salt|sugar|flour|cream|chocolate|cheese)$/.test(ingredientKey(item.name))
}

/** Steps that use this ingredient for cooking, not only get it ready. */
export function cookingUses(item: FormatItem, steps: readonly FormatStep[]) {
  return steps.flatMap((step, index) => {
    const use = isPrepFor(step, item) ? undefined : step.uses.find(({ id }) => id === item.id)
    return use ? [{ step, index, use }] : []
  })
}

/** Ingredients whose prep no step mentions in time. */
export function missingPrep(parts: readonly FormatPart[], phases: readonly FormatPhase[]): FormatItem[] {
  const steps = allSteps(phases)
  return itemsOf(parts).filter((item) => {
    if (!item.prep) return false
    const firstUse = steps.findIndex((step) => step.uses.some((use) => use.id === item.id))
    return firstUse >= 0 && !doesPrep(steps[firstUse], item.prep) && !isPrepDone(item, steps, firstUse)
  })
}

/** True when an earlier step already did this: "cut the cornbread into squares", then "cube". */
function isPrepDone(item: FormatItem, steps: readonly FormatStep[], before: number): boolean {
  return Boolean(item.madeIn && item.prep) && steps.slice(0, before).some((step) => names(step.action, item) && doesPrep(step, item.prep!, sameWork))
}

/** Prep steps that do again what an earlier step did. */
export function repeatedPrep(parts: readonly FormatPart[], phases: readonly FormatPhase[]) {
  const steps = allSteps(phases)
  return itemsOf(parts).flatMap((item) => {
    if (!item.prep || !item.madeIn) return []
    return steps.flatMap((step, index) =>
      step.from.length === 0 && step.uses.some((use) => use.id === item.id) && isPrepDone(item, steps, index) ? [{ item, index }] : [],
    )
  })
}

/** True when the text says this food by name: "scallops" for "sea scallops". */
export function names(text: string, item: { name: string }): boolean {
  const said = new Set(ingredientKey(text.replace(/[.,;]/g, ' ')).split(' '))
  // "chicken, beef, or vegetable broth" is "the broth".
  const name = ingredientKey(item.name.split(/,?\s+or\s+/).at(-1)!).split(' ')
  return said.has(name.at(-1)!) || (name.length > 1 && VAGUE_LAST.has(name.at(-1)!) && said.has(name.at(-2)!))
}
/** Last words people leave out: "Parmesan" for Parmesan cheese, "halibut" for halibut fillets. */
const VAGUE_LAST = new Set(['cheese', 'fillet', 'filet', 'seasoning', 'breast', 'thigh', 'powder', 'extract', 'steak', 'chop', 'leave'])

export function checkSteps(
  { phases, unknown = [], asNotes = [] }: FormatSteps & { unknown?: string[]; asNotes?: number[] },
  parts: readonly FormatPart[],
  sourceSteps: readonly string[],
  source: string,
): FormatProblem[] {
  const steps = allSteps(phases)
  const problems: FormatProblem[] = unknown.map((id) => ({ kind: 'unknown-ingredient', text: id }))

  for (const item of itemsOf(parts)) {
    const uses = steps.flatMap((step) => step.uses.filter((use) => use.id === item.id))
    const said = steps.some((step) => {
      const text = ingredientKey(`${step.action} ${step.detail ?? ''}`).split(' ')
      return ingredientKey(item.name).split(' ').some((word) => word.length > 2 && text.includes(word))
    })
    const label = `${item.id} ${item.amount} ${item.name}`.replace(/\s+/g, ' ')
    if (uses.length === 0 && (item.amount || !said)) problems.push({ kind: 'ingredient-unused', text: label, item: item.id })

    const cooking = cookingUses(item, steps)
    const whole = cooking.filter(({ use }) => use.amount === item.amount)
    const has = itemMeasure(item)
    // "Plus more" allows more later, but then as "to taste", which code fills in.
    if (item.amount && !item.isPlusMore && isMeasuredOut(item) && whole.length > 0 && cooking.length > 1) {
      problems.push({ kind: 'used-twice', text: label, item: item.id, steps: cooking.map(({ index }) => index) })
      continue
    }
    // Parts that go in at different times can't be more than there is.
    const portions = cooking.filter(({ use }) => use.amount !== item.amount)
    const used = addUp(portions.map(({ use }) => itemMeasure(use)))
    if (used.quantity !== undefined && has.quantity !== undefined) {
      const total = isCount(used.unit) && isCount(has.unit) ? used.quantity : convert(used.quantity, used.unit ?? '', has.unit ?? '')
      if (total !== null && total > has.quantity * 1.05) {
        problems.push({ kind: 'used-too-much', text: label, item: item.id, steps: portions.map(({ index }) => index) })
      }
    }
  }

  const covered = new Set(steps.flatMap((step) => step.from))
  sourceSteps.forEach((text, index) => {
    if (!covered.has(index + 1) && !asNotes.includes(index + 1)) {
      problems.push({ kind: 'step-missing', text: `${index + 1}. ${text.slice(0, 80)}`, source: index + 1 })
    }
  })

  // "When the braise has 23 minutes left" may be 18 plus 5 of the recipe's own minutes.
  const printed = readTimes(source).flatMap(({ values }) => values)
  const isWorkedOut = (when = '') => {
    const times = readTimes(when).flatMap(({ values }) => values)
    return (
      times.length > 0 &&
      times.every((time) => printed.some((a) => a === time || printed.some((b) => a + b === time || a - b === time)))
    )
  }

  const asLayout = (chosen: readonly FormatStep[]) => ({
    equipment: [],
    tags: [],
    allergens: [],
    ingredientGroups: [],
    stepPhases: [
      {
        title: '',
        steps: chosen.map((step) => ({
          leadIn: '',
          segments: [
            {
              type: 'text' as const,
              value: [isWorkedOut(step.when) ? '' : step.when, step.action, step.time, step.detail].filter(Boolean).join('. '),
            },
          ],
        })),
      },
    ],
  })
  const plain = (text: string) => text.replace(/\banother (minute|hour)\b/gi, '1 $1')
  steps.forEach((step, index) => {
    for (const text of findAddedDetails(asLayout([step]), plain(source))) {
      problems.push({ kind: 'detail-added', text, steps: [index] })
    }
  })
  const seen = new Set<string>()
  sourceSteps.forEach((step, index) => {
    if (!covered.has(index + 1)) return
    for (const text of findLostDetails(asLayout(steps), plain(step))) {
      if (!seen.has(text)) problems.push({ kind: 'detail-lost', text, source: index + 1 })
      seen.add(text)
    }
  })
  for (const item of missingPrep(parts, phases)) {
    problems.push({ kind: 'prep-late', text: `${item.id}: ${item.prep} ${item.name}`, item: item.id })
  }
  steps.forEach((step, index) => {
    if (isPacked(step)) problems.push({ kind: 'step-packed', text: step.action, steps: [index] })
  })
  for (const { item, index } of repeatedPrep(parts, phases)) {
    problems.push({ kind: 'prep-twice', text: `${item.id}: ${item.prep} ${item.name}`, item: item.id, steps: [index] })
  }
  return problems
}

/** Prep that no step mentions goes into one step at the start, so it is never found out too late. */
export function addMissingPrep(parts: readonly FormatPart[], phases: readonly FormatPhase[]): FormatPhase[] {
  const missing = missingPrep(parts, phases)
  if (missing.length === 0) return [...phases]
  const step: FormatStep = {
    action: missing.length === 1 ? 'Prep this first' : 'Prep these first',
    uses: missing.map(({ id, name, amount, weight, prep }) => ({ id, name, amount, prep, ...(weight ? { weight } : {}) })),
    from: [],
  }
  const [first, ...rest] = phases
  return first && !first.during && /ready|prep/i.test(first.title)
    ? [{ ...first, steps: [...first.steps, step] }, ...rest]
    : [{ title: 'Get ready', steps: [step] }, ...phases]
}
