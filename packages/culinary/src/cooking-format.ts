import { amountMeasure, parseIngredientLine } from './ingredient-parse'
import { ingredientKey } from './ingredient-names'
import { findAddedDetails, findLostDetails, readTimes } from './recipe-fidelity'
import type { NormalizeRecipeInput } from './normalize-recipe-core'
import { convert, normalizeUnit } from './units'
import { GRAMS_PER_CUP } from './weight-table.generated'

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
}

export interface FormatPart {
  label: string
  items: FormatItem[]
}

export interface FormatUse {
  id: string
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
  /** The AI's own guess. Only ever shown as "about", and never saved as the recipe's time. */
  guessedMinutes?: number
  isIncomplete: boolean
  tools: string[]
  parts: FormatPart[]
  phases: FormatPhase[]
}

export type FormatIngredients = Pick<
  CookingFormat,
  'makes' | 'handsOnMinutes' | 'totalMinutes' | 'isIncomplete' | 'parts'
>
export type FormatSteps = Pick<CookingFormat, 'guessedMinutes' | 'tools' | 'phases'>

export type FormatProblemKind =
  | 'ingredient-missing'
  | 'amount-wrong'
  | 'ingredient-unused'
  | 'used-too-much'
  | 'unknown-ingredient'
  | 'step-missing'
  | 'detail-added'
  | 'detail-lost'
  | 'prep-late'

export interface FormatProblem {
  kind: FormatProblemKind
  text: string
}

// --- Reading what the AI sends back ---

type Raw = Record<string, unknown>
const isRaw = (value: unknown): value is Raw => Boolean(value && typeof value === 'object')
const list = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter(isRaw) : [])
/** Leftover marks, like the {{ }} that once showed up in a step, never reach the page. */
const words = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/[{}*[\]]/g, '').replace(/\s+/g, ' ').trim() : ''
const minutes = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : undefined

const numbersIn = (text: string) => text.match(/\d+\s+\d+\/\d+|\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?/g) ?? []

const roundGrams = (grams: number) =>
  `${grams < 100 ? Math.max(1, Math.round(grams)) : Math.round(grams / 5) * 5} g`

/** Unlike `gramsForIngredient`, small spoons count too: the family wants a weight on every line. */
export function weightText(name: string, amount: string): string | undefined {
  const { quantity, unit } = amountMeasure(amount)
  if (!quantity || !unit) return undefined
  const family = normalizeUnit(unit).family
  if (family === 'weight') {
    const grams = convert(quantity, unit, 'g')
    return grams === null ? undefined : roundGrams(grams)
  }
  const perCup = family === 'volume' ? GRAMS_PER_CUP[ingredientKey(name)] : undefined
  const cups = perCup ? convert(quantity, unit, 'cup') : null
  return perCup && cups !== null ? roundGrams(cups * perCup) : undefined
}

/** `source` is everything the recipe says, so a weight the AI worked out itself is dropped. */
export function readIngredients(answer: unknown, source: string): FormatIngredients {
  const raw = isRaw(answer) ? answer : {}
  let next = 1
  const parts = list(raw.parts)
    .map((part) => ({
      label: words(part.label) || 'Ingredients',
      items: list(part.items).flatMap((item): FormatItem[] => {
        const name = words(item.name)
        if (!name) return []
        const amount = words(item.amount)
        const printed = words(item.weight)
        const isPrinted =
          printed !== '' && numbersIn(printed).length > 0 && numbersIn(printed).every((n) => source.includes(n))
        const weight = isPrinted ? printed : weightText(name, amount)
        const [state, prep, note] = [words(item.state), words(item.prep), words(item.note)]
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
    parts,
  }
}

const itemsOf = (parts: readonly FormatPart[]) => parts.flatMap((part) => part.items)

export function readSteps(answer: unknown, parts: readonly FormatPart[]): FormatSteps & { unknown: string[] } {
  const raw = isRaw(answer) ? answer : {}
  const byId = new Map(itemsOf(parts).map((item) => [item.id, item]))
  const unknown: string[] = []
  const phases = list(raw.phases)
    .map((phase): FormatPhase => {
      const during = words(phase.during)
      return {
        title: words(phase.title) || 'Cook',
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
              return []
            }
            if (seen.has(id)) return []
            seen.add(id)
            const part = words(use.amount)
            const amount = part || item.amount
            const weight = part && part !== item.amount ? weightText(item.name, part) : item.weight
            return [{ id, name: item.name, amount, ...(weight ? { weight } : {}) }]
          })
          const [when, time, detail] = [words(step.when), words(step.time), words(step.detail)]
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

  const guessedMinutes = minutes(raw.guessedMinutes)
  return {
    ...(guessedMinutes ? { guessedMinutes } : {}),
    tools: Array.isArray(raw.tools) ? [...new Set(raw.tools.map(words).filter(Boolean))] : [],
    phases,
    unknown,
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
const itemMeasure = (item: { amount: string }) => wholeMeasure(item.amount, amountMeasure)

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
      : [{ kind: 'amount-wrong', text: `"${line}" became "${`${found[0].amount} ${found[0].name}`.trim()}"` }]
  })
}

const allSteps = (phases: readonly FormatPhase[]) => phases.flatMap((phase) => phase.steps)
const stem = (word: string) => word.toLowerCase().replace(/(?:ing|ed|es|s|e)$/, '')

/** True when this step tells the cook to do the prep: "Finely chop the onion". */
function doesPrep(step: FormatStep, prep: string): boolean {
  const said = new Set((`${step.action} ${step.detail ?? ''}`.match(/\p{L}{3,}/gu) ?? []).map(stem))
  return (prep.match(/\p{L}{3,}/gu) ?? []).filter((word) => !/ly$|^and$|^into$/.test(word)).some((w) => said.has(stem(w)))
}

/** Ingredients whose prep no step mentions in time. */
export function missingPrep(parts: readonly FormatPart[], phases: readonly FormatPhase[]): FormatItem[] {
  const steps = allSteps(phases)
  return itemsOf(parts).filter((item) => {
    if (!item.prep) return false
    const firstUse = steps.findIndex((step) => step.uses.some((use) => use.id === item.id))
    return firstUse >= 0 && !doesPrep(steps[firstUse], item.prep)
  })
}

export function checkSteps(
  { phases, unknown = [] }: FormatSteps & { unknown?: string[] },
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
    if (uses.length === 0 && (item.amount || !said)) {
      problems.push({ kind: 'ingredient-unused', text: `${item.id} ${item.amount} ${item.name}`.replace(/\s+/g, ' ') })
    }
    // Parts that go in at different times can't be more than there is.
    const portions = uses.filter((use) => use.amount !== item.amount).map(itemMeasure)
    const used = addUp(portions)
    const has = itemMeasure(item)
    if (used.quantity !== undefined && has.quantity !== undefined) {
      const total = isCount(used.unit) && isCount(has.unit) ? used.quantity : convert(used.quantity, used.unit ?? '', has.unit ?? '')
      if (total !== null && total > has.quantity * 1.05) {
        problems.push({ kind: 'used-too-much', text: `${item.id} ${item.amount} ${item.name}` })
      }
    }
  }

  const covered = new Set(steps.flatMap((step) => step.from))
  sourceSteps.forEach((text, index) => {
    if (!covered.has(index + 1)) problems.push({ kind: 'step-missing', text: `${index + 1}. ${text.slice(0, 80)}` })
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

  const asLayout = {
    equipment: [],
    tags: [],
    allergens: [],
    ingredientGroups: [],
    stepPhases: phases.map((phase) => ({
      title: phase.title,
      steps: phase.steps.map((step) => ({
        leadIn: '',
        segments: [
          {
            type: 'text' as const,
            value: [isWorkedOut(step.when) ? '' : step.when, step.action, step.time, step.detail].filter(Boolean).join('. '),
          },
        ],
      })),
    })),
  }
  const plain = (text: string) => text.replace(/\banother (minute|hour)\b/gi, '1 $1')
  for (const text of findAddedDetails(asLayout, plain(source))) problems.push({ kind: 'detail-added', text })
  for (const text of findLostDetails(asLayout, plain(sourceSteps.join('\n')))) problems.push({ kind: 'detail-lost', text })
  for (const item of missingPrep(parts, phases)) {
    problems.push({ kind: 'prep-late', text: `${item.id}: ${item.prep} ${item.name}` })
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
