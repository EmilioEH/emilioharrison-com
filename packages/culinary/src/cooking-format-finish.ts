import {
  addMissingPrep,
  allSteps,
  cookingUses,
  itemMeasure,
  itemsOf,
  names,
  repeatedPrep,
  type FormatItem,
  type FormatPart,
  type FormatPhase,
  type FormatProblem,
  type FormatStep,
} from './cooking-format'
import { isNoteStep, withoutKeeping } from './cooking-format-notes'
import { splitPackedSteps } from './cooking-format-split'
import { PRINTED_NUMBER, tidyAmount, tidyTime } from './format-text'
import { parseIngredientLine } from './ingredient-parse'
import { plainNumbers, readTimes } from './recipe-fidelity'
import { normalizeUnit } from './units'

/**
 * The last pass over a formatted recipe, all in code. What the AI still had wrong after its second
 * try is replaced by the recipe's own words, and a few things are filled in that the AI kept
 * forgetting in the family's test of Dec 31, 2026.
 */

const sentences = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-Z(])/).map((part) => part.trim()).filter(Boolean)

// --- Ingredients ---

/** Puts back what is still missing or wrong in the list, straight from the recipe's own lines. */
export function repairIngredients(parts: readonly FormatPart[], problems: readonly FormatProblem[]): FormatPart[] {
  const fixed = parts.map((part) => ({ ...part, items: part.items.map((item) => ({ ...item })) }))
  const lost: FormatItem[] = []
  let next = itemsOf(fixed).length + 1
  for (const { kind, text, item: id } of problems) {
    if (kind === 'ingredient-missing') {
      const line = parseIngredientLine(text)
      const amount = tidyAmount(text.slice(0, text.toLowerCase().indexOf(line.name.toLowerCase())).trim())
      lost.push({ id: `i${next++}`, name: line.name, amount, ...(line.prep ? { state: line.prep } : {}) })
    }
    if (kind === 'amount-wrong') {
      const item = itemsOf(fixed).find((other) => other.id === id)
      if (!item) continue
      item.amount = ''
      delete item.weight
      item.note = `the recipe says “${/^"(.*?)" became/.exec(text)?.[1] ?? text}”`
    }
  }
  return lost.length > 0 ? [...fixed, { label: 'Also in the recipe', items: lost }] : fixed
}

// --- Steps the AI got wrong ---

const AS_WRITTEN = 'Follow the recipe here'

function quote(step: FormatStep, said: readonly string[]): void {
  const known = step.ownWords ?? ''
  const added = said.filter((sentence) => !known.includes(sentence))
  if (added.length > 0) step.ownWords = [known, ...added].filter(Boolean).join(' ')
}

/** Swaps every doubtful amount, time or missing step for the recipe's own sentences. */
function useOwnWords(
  phases: FormatPhase[],
  parts: readonly FormatPart[],
  problems: readonly FormatProblem[],
  sourceSteps: readonly string[],
): string[] {
  const steps = allSteps(phases)
  const items = new Map(itemsOf(parts).map((item) => [item.id, item]))
  const ownSteps = (step: FormatStep) => step.from.flatMap((n) => sourceSteps[n - 1] ?? [])
  const lastFrom = (n: number) => steps.findLast((step) => step.from.includes(n))
  const gaps: string[] = []

  for (const { kind, text, item: id, steps: at = [], source } of problems) {
    const item = id ? items.get(id) : undefined
    if ((kind === 'used-twice' || kind === 'used-too-much') && item) {
      for (const step of at.map((index) => steps[index])) {
        step.uses = step.uses.map((use) => (use.id === id ? { id: use.id, name: use.name, amount: '' } : use))
        quote(step, ownSteps(step).flatMap(sentences).filter((sentence) => names(sentence, item)))
      }
    }
    if (kind === 'detail-added') {
      for (const step of at.map((index) => steps[index])) {
        const says = (words = '') => plainNumbers(words).includes(text)
        if (says(step.when)) delete step.when
        if (says(step.time)) delete step.time
        if (says(step.detail)) delete step.detail
        if (says(step.action)) step.action = AS_WRITTEN
        quote(step, ownSteps(step))
      }
    }
    if (kind === 'detail-lost' && source) {
      const step = lastFrom(source)
      if (step) quote(step, sentences(sourceSteps[source - 1]).filter((sentence) => plainNumbers(sentence).includes(text)))
    }
    if (kind === 'step-missing' && source) {
      const step: FormatStep = { action: AS_WRITTEN, uses: [], ownWords: sourceSteps[source - 1], from: [source] }
      const before = steps.findLast(({ from }) => from.some((n) => n < source))
      const phase = phases.find((other) => before && other.steps.includes(before)) ?? phases[0]
      phase.steps.splice(before ? phase.steps.indexOf(before) + 1 : 0, 0, step)
    }
    if (kind === 'ingredient-unused' && item) {
      const n = sourceSteps.findIndex((step) => names(step, item)) + 1
      const step = n > 0 ? lastFrom(n) : undefined
      if (step) quote(step, sentences(sourceSteps[n - 1]).filter((sentence) => names(sentence, item)))
      else if (n === 0) gaps.push(`No step mentions the ${item.name}.`)
    }
  }
  return gaps
}

// --- Things code knows better ---

/** "½ tsp salt, plus more": the first step gets the ½ tsp, a later one only "to taste". */
function fillPlusMore(parts: readonly FormatPart[], phases: readonly FormatPhase[]): void {
  for (const item of itemsOf(parts)) {
    if (!item.isPlusMore || !item.amount) continue
    const [, ...later] = cookingUses(item, allSteps(phases)).filter(({ use }) => use.amount === item.amount)
    for (const { step, use } of later) {
      // The step already says how much: "cover with hot water", "to just below the basket".
      if (/\bwater$/i.test(item.name)) {
        step.uses = step.uses.filter((other) => other !== use)
        continue
      }
      use.amount = /\b(?:salt|pepper|sauce|juice|seasoning)$/.test(item.name) ? 'to taste' : 'as needed'
      delete use.weight
    }
  }
}

function dropRepeatedPrep(parts: readonly FormatPart[], phases: FormatPhase[]): FormatPhase[] {
  const steps = allSteps(phases)
  for (const { item, index } of repeatedPrep(parts, phases)) {
    steps[index].uses = steps[index].uses.filter((use) => use.id !== item.id)
  }
  const isEmpty = (step: FormatStep) => step.from.length === 0 && step.uses.length === 0 && !step.time
  const done = new Set(repeatedPrep(parts, phases).map(({ index }) => steps[index]))
  return phases
    .map((phase) => ({ ...phase, steps: phase.steps.filter((step) => !(done.has(step) && isEmpty(step))) }))
    .filter((phase) => phase.steps.length > 0)
}

/** A step that only gets ingredients ready says per line what to do, instead of in small text. */
function listPrep(parts: readonly FormatPart[], phases: readonly FormatPhase[]): void {
  const prep = new Map(itemsOf(parts).map((item) => [item.id, item.prep]))
  for (const step of allSteps(phases)) {
    if (step.from.length > 0 || step.uses.length === 0) continue
    step.uses = step.uses.map((use) => {
      const work = use.id ? prep.get(use.id) : undefined
      return work ? { ...use, prep: work } : use
    })
    if (!step.time && !step.when && step.uses.every((use) => use.prep)) delete step.detail
  }
}

const GOES_IN =
  /\b(?:add|return|stir in|mix in|fold in|whisk in|top(?: \w+)? with|place|nestle|coat|toss|sprinkle|dot|spoon|drizzle)\b(?!ing)([^.;]*?)(?=\b(?:to|into|onto|on|over|until|among|around)\b|[.;]|$)/gi
const MAKES = /^(?:make|mix|whisk|mash|blend|prepare|combine|stir together|simmer|cook)\s+(?:the\s+|a\s+|an\s+)?(.+)$/i

/** Gives everything that goes in at a step its own bold line, also when it comes back a second time. */
function addForgottenLines(parts: readonly FormatPart[], phases: readonly FormatPhase[]): void {
  const items = itemsOf(parts)
  const isFood = (name: string) => items.some((item) => item.name.toLowerCase() === name.toLowerCase())
  const before = new Set<string>()
  const made = new Set(parts.map(({ label }) => label.toLowerCase()))

  for (const step of allSteps(phases)) {
    const text = [step.action, step.detail].filter(Boolean).join('. ')
    const goesIn = [...text.matchAll(GOES_IN)].map(([, what]) => what).join('. ')
    for (const item of items) {
      const { quantity, unit } = itemMeasure(item)
      // The same cup can't go in twice. An amount code can't read may be one, so it isn't repeated either.
      const isMeasured =
        ['volume', 'imprecise'].includes(normalizeUnit(unit ?? '').family ?? '') || (quantity === undefined && item.amount !== '') || /\bwater$/i.test(item.name)
      if (!before.has(item.id) || isMeasured || step.uses.some((use) => use.id === item.id || use.name === item.name)) continue
      if (!goesIn || !names(goesIn, item)) continue
      const isSplit = cookingUses(item, allSteps(phases)).some(({ use }) => use.amount !== item.amount)
      step.uses.push({
        id: item.id,
        name: item.name,
        amount: isSplit ? '' : item.amount,
        ...(item.weight && !isSplit ? { weight: item.weight } : {}),
      })
    }
    for (const thing of made) {
      if (isFood(thing) || thing.length < 4) continue
      const found = new RegExp(
        `(?:(${PRINTED_NUMBER}\\s+\\p{L}+)|\\b(remaining|rest of(?: the)?|half(?: of)?(?: the)?))\\s+(?:of\\s+)?(?:the\\s+)?(${thing.replace(/[^\p{L}\d ]/gu, '.')})(?!\\p{L})`,
        'iu',
      ).exec(text)
      if (!found) continue
      const [, amount, part = ''] = found
      const share = /^half/i.test(part) ? 'half' : 'the rest'
      step.uses.push({ name: found[3], amount: amount ? tidyAmount(amount) : share })
    }
    step.uses.forEach((use) => use.id && before.add(use.id))
    const maker = MAKES.exec(step.action)?.[1].toLowerCase()
    if (maker) made.add(maker)
  }
}

const RAW =
  /\b(?:bacon|pancetta|sausages?|chorizo|chicken|turkey|duck|beef|pork|lamb|veal|steaks?|shrimp|prawns?|scallops?|salmon|halibut|cod|tilapia|fish)\b/i
const NOT_RAW =
  /\b(?:cooked|smoked|cured|canned|rotisserie|deli|leftover|crisp|fried|roasted|broth|stock|bouillon|sauce|fat|grease|bits|gravy|seasoning|rub|base|roe)\b/i
const isRawMeat = ({ name, state = '', note = '' }: FormatItem) =>
  // "Excess fat trimmed" is still raw.
  RAW.test(name) && !NOT_RAW.test(`${name} ${`${state} ${note}`.replace(/\b(?:excess )?fat\b/gi, '')}`)

/** Long enough that it comes out as something else: a braise, not a sear. */
const COOKED_MINUTES = 20

/** "2 lb pork shoulder" is in the braise. After that it is "the pork", and weighs something else. */
function dropCookedAmounts(parts: readonly FormatPart[], phases: readonly FormatPhase[]): void {
  const steps = allSteps(phases)
  for (const item of itemsOf(parts)) {
    if (!isRawMeat(item)) continue
    const cooked = steps.findIndex(
      (step) =>
        step.uses.some((use) => use.id === item.id) &&
        minutesIn(step) >= COOKED_MINUTES &&
        HEAT.test(step.action.replace(NO_HEAT, '')),
    )
    if (cooked < 0) continue
    const food = RAW.exec(item.name)![0].toLowerCase()
    for (const step of steps.slice(cooked + 1)) {
      const text = `${step.action}. ${step.detail ?? ''}`
      step.uses = step.uses.flatMap((use) => {
        if (use.id !== item.id || use.amount !== item.amount) return [use]
        if (new RegExp(`\\b${food}\\b`, 'i').test(step.action)) return []
        return [{ name: new RegExp(`\\b${food} filling\\b`, 'i').exec(text)?.[0].toLowerCase() ?? food, amount: '' }]
      })
    }
  }
}

const HEAT =
  /\b(?:bak|roast|simmer|cook|fry|fri|grill|boil|sear|broil|brais|steam|brown|saut|poach|crisp|render|toast|stew|heat)/i
/** "Baking soda", "brown sugar" and "off the heat" cook nothing. */
const NO_HEAT =
  /\b(?:(?:off|from) (?:the )?heat|baking (?:soda|powder|sheet|pan|dish)|brown sugar|cooking (?:spray|oil)|cooked|roasted|toasted)\b/gi

/** Raw food that goes in after the last of the cooking. The recipe forgot to say when to cook it. */
function findUncooked(parts: readonly FormatPart[], phases: readonly FormatPhase[]): string[] {
  const steps = allSteps(phases)
  return itemsOf(parts).flatMap((item) => {
    const first = cookingUses(item, steps)[0]
    if (!first || item.madeIn || !isRawMeat(item)) return []
    const isCooked = steps
      .slice(first.index)
      .some((step) => HEAT.test(`${step.action}. ${step.detail ?? ''} ${step.ownWords ?? ''}`.replace(NO_HEAT, '')))
    return isCooked ? [] : [`The recipe doesn’t say when to cook the ${item.name}.`]
  })
}

// --- Time ---

const DAY = 24 * 60
const longest = (text = '') =>
  readTimes(tidyTime(plainNumbers(text))).reduce((sum, { values }) => sum + Math.max(...values), 0) / 60
/** The minutes a step says it takes. */
export const minutesIn = (step: FormatStep): number =>
  longest(withoutKeeping(step.time)) || longest(withoutKeeping(step.detail)) || longest(withoutKeeping(step.ownWords))

/** Work without a printed time still takes a moment. */
const HANDS_ON = { step: 3, prepLine: 2 }

/**
 * Minutes from start to table. Work done during a wait counts once, with the wait. Every time the
 * recipe gives counts in full, so the total is never shorter than its longest wait.
 */
export function workOutMinutes(phases: readonly FormatPhase[]): number | undefined {
  const minutesOf = (step: FormatStep) =>
    minutesIn(step) ||
    Math.max(HANDS_ON.step, step.from.length === 0 ? step.uses.length * HANDS_ON.prepLine : 0)
  const total = phases.reduce((sum, phase) => {
    const own = phase.steps
      .filter((step) => !/^(?:when|while|halfway|during|before|after half)/i.test(step.when ?? ''))
      .reduce((all, step) => all + minutesOf(step), 0)
    return sum + (phase.during ? Math.max(0, own - longest(phase.during)) : own)
  }, 0)
  if (total <= 0) return undefined
  const size = total >= DAY ? DAY : total >= 4 * 60 ? 30 : total >= 90 ? 15 : 5
  // A day and a few hours is "about 1 day" to plan by.
  return total >= DAY ? Math.max(1, Math.floor(total / size)) * size : Math.ceil(total / size) * size
}

/** The least the steps can take by the recipe's own times, one after the other. */
export function leastMinutes(phases: readonly FormatPhase[]): number {
  return phases
    .filter((phase) => !phase.during)
    .flatMap((phase) => phase.steps.filter((step) => !step.when))
    .reduce((sum, step) => sum + readTimes(tidyTime(plainNumbers(step.time ?? ''))).reduce((all, { values }) => all + Math.min(...values), 0) / 60, 0)
}

export interface Finished {
  phases: FormatPhase[]
  gaps: string[]
  aboutMinutes?: number
}

export function finishSteps(
  phases: readonly FormatPhase[],
  parts: readonly FormatPart[],
  problems: readonly FormatProblem[],
  sourceSteps: readonly string[],
): Finished {
  let own = phases.map((phase) => ({
    ...phase,
    steps: phase.steps.filter((step) => !isNoteStep(step)).map((step) => ({ ...step, uses: step.uses.map((use) => ({ ...use })) })),
  }))
  const gaps = useOwnWords(own, parts, problems, sourceSteps)
  own = dropRepeatedPrep(parts, own)
  own = addMissingPrep(parts, own)
  fillPlusMore(parts, own)
  dropCookedAmounts(parts, own)
  listPrep(parts, own)
  addForgottenLines(parts, own)
  const aboutMinutes = workOutMinutes(own)
  own = splitPackedSteps(own)
  for (const step of allSteps(own)) {
    // "Spread the masa" already says it. A line only helps when it adds an amount.
    step.uses = step.uses.filter((use) => use.id || use.amount || use.prep || !names(step.action, use))
  }
  return {
    phases: own,
    gaps: [...findUncooked(parts, own), ...gaps],
    ...(aboutMinutes ? { aboutMinutes } : {}),
  }
}
