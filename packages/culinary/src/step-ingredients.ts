import { singularize } from './ingredient-names'
import { amountMeasure } from './ingredient-parse'
import type { StepSegment } from './types'
import { UNIT_WORDS, convert, normalizeUnit } from './units'

/**
 * Works out which ingredients go into each step, so the recipe page can list them under it.
 *
 * Nothing is stored and no AI is asked: it reads the step's own words. When it can't tell which
 * ingredient a word means, it lists nothing. A missing line sends the cook to the ingredient list,
 * but a wrong amount ends up in the food.
 */

export interface StepIngredientSource {
  name: string
  prep?: string
  note?: string
  quantity?: number
  unit?: string
}

export interface StepIngredientUse {
  /** Position in the ingredient list that was passed in. */
  ingredient: number
  /**
   * - `all`: everything on the ingredient list goes in here.
   * - `part`: only `quantity` `unit` of it goes in here.
   * - `rest`: whatever is left of it.
   * - `some`: it goes in here, but the recipe doesn't say how much.
   */
  mode: 'all' | 'part' | 'rest' | 'some'
  quantity?: number
  unit?: string
}

export interface StepWithIngredients {
  /** The step's text. An amount that is now listed under the step is taken out of the sentence. */
  segments: StepSegment[]
  uses: StepIngredientUse[]
}

/** Last words of a name that say nothing on their own: "the sauce" is rarely the soy sauce. */
const VAGUE_ENDINGS = new Set(
  (
    'sauce powder paste seed flake crumb dressing seasoning mix mixture spice herb meat extract ' +
    'sheet stick can jar box bag bottle package container piece cube strip chunk wedge half dough ' +
    'filling topping base blend rub water ball ring round top bottom'
  ).split(' '),
)

/** Endings people drop: "Parmesan cheese", "vanilla extract", "basil leaves" (made singular). */
const LEFT_UNSAID = new Set(['cheese', 'extract', 'leave'])

/** "butter sauce" is not butter, and "garlic powder" is not garlic. */
const CHANGES_THE_FOOD = new Set(
  (
    'powder broth stock sauce paste oil seed vinegar milk butter flour noodle cheese bouillon ' +
    'salt sugar syrup cream wrapper'
  ).split(' '),
)

const CUTS = new Set(
  (
    'thigh breast leg wing drumstick loin tenderloin chop shoulder chuck roast steak fillet filet ' +
    'mince meat rib shank cutlet tender sausage patty link belly brisket round'
  ).split(' '),
)
const MEATS = new Set(
  (
    'chicken beef pork turkey lamb veal duck ham bacon salmon tuna cod shrimp prawn fish tofu ' +
    'sausage scallop halibut tilapia trout crab lobster steak'
  ).split(' '),
)

/** Words that may stand between an amount and its food without changing which food it is. */
const BETWEEN = new Set(
  (
    'chopped minced diced sliced grated shredded crushed cubed halved quartered torn peeled melted ' +
    'softened chilled cold warm hot cooked uncooked dried fresh freshly finely thinly coarsely ' +
    'roughly large small medium extra heaping packed ground whole boneless skinless unsalted ripe'
  ).split(' '),
)

/** Before an amount, these make it more than a plain measure ("another 2 tbsp", "up to 1 cup"). */
const KEEP_AMOUNT_AFTER = new Set(
  (
    'another additional about approximately around roughly up least most extra more or first last ' +
    'remaining to every each per than only just other'
  ).split(' '),
)
const NO_ARTICLE_AFTER = new Set(
  'the a an your this that these those all both half some any no'.split(' '),
)

const REST = /\b(remaining|rest of the|rest of|leftover|reserved)\s+(\w+\s+){0,1}$/i
const POT_OF_WATER = /\b(pot|saucepan|pan|bowl|kettle)\s+of\s+(\w+\s+){0,2}$|\b(salted|boiling|simmering)\s+$/i
/** "2 tbsp of the " at the end of the words before a food, in steps nobody has formatted. */
const PLAIN_AMOUNT =
  /((?:\d+\s+)?\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)\s*([a-z]+)?\.?\s+(?:of\s+)?(?:the\s+)?$/i

interface Token {
  word: string
  plural: boolean
  segment: number
  start: number
  end: number
}

interface NamePattern {
  words: string[]
  /** 2 = the ingredient's whole name, 1 = a shorter way to say it. */
  rank: number
}

interface Ingredient {
  patterns: NamePattern[]
  key: string
  plural: boolean
  divided: boolean
}

interface Mention {
  ingredient: number
  segment: number
  start: number
  end: number
  /** Index of the amount segment that belongs to this mention. */
  amountSegment?: number
  quantity?: number
  unit?: string
  rest: boolean
  /** The amount sits right before the food, so the sentence still reads well without it. */
  removable: boolean
}

function fold(word: string): string {
  return word
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
}

function wordsOf(text: string): string[] {
  return (text.match(/[\p{L}\p{N}]+/gu) ?? []).map(fold)
}

function readIngredient(source: StepIngredientSource): Ingredient {
  const spoken = String(source.name ?? '')
    .replace(/\([^)]*\)/g, ' ')
    .split(',')[0]
  const patterns = new Map<string, NamePattern>()
  const add = (words: string[], rank: number) => {
    if (words.length === 0) return
    const id = words.join(' ')
    const known = patterns.get(id)
    if (!known || known.rank < rank) patterns.set(id, { words, rank })
  }

  // In "chicken or vegetable broth" both are broth, so "the vegetables" are something else.
  const liquid = /\b(broth|stock)\s*$/i.exec(spoken)?.[1]
  const choices = spoken
    .split(/\s+(?:or|and\/or)\s+/i)
    .map((choice) => {
      const word = wordsOf(choice).map(singularize).join(' ')
      return liquid && (word === 'vegetable' || MEATS.has(word)) ? `${choice} ${liquid}` : choice
    })
  for (const choice of choices) {
    const raw = wordsOf(choice)
    const name = raw.map(singularize)
    if (name.length === 0) continue
    add(name, 2)

    // "garlic cloves" is said as "garlic", "vanilla extract" as "vanilla".
    let core = name
    while (
      core.length > 1 &&
      !name.join(' ').endsWith('cream cheese') &&
      (UNIT_WORDS.has(core[core.length - 1]) || LEFT_UNSAID.has(core[core.length - 1]))
    ) {
      core = core.slice(0, -1)
      add(core, 2)
    }

    for (let from = 1; from < core.length; from++) {
      const ending = core.slice(from)
      if (ending.length === 1 && (VAGUE_ENDINGS.has(ending[0]) || ending[0].length < 3)) continue
      add(ending, 1)
    }

    const last = core[core.length - 1]
    const meat = core.findIndex((word) => MEATS.has(word))
    if (meat >= 0 && meat < core.length - 1 && CUTS.has(last)) add([core[meat]], 1)
  }

  const firstChoice = wordsOf(choices[0] ?? '')
  const lastWord = firstChoice[firstChoice.length - 1] ?? ''
  return {
    patterns: [...patterns.values()],
    key: firstChoice.map(singularize).join(' '),
    plural: singularize(lastWord) !== lastWord,
    divided: /\bdivided\b/i.test(`${source.name} ${source.prep ?? ''} ${source.note ?? ''}`),
  }
}

function tokenize(segments: readonly StepSegment[]): Token[] {
  const tokens: Token[] = []
  segments.forEach((segment, index) => {
    if (segment.type === 'amount') return
    for (const match of segment.value.matchAll(/[\p{L}\p{N}]+/gu)) {
      const raw = fold(match[0])
      const word = singularize(raw)
      tokens.push({
        word,
        plural: word !== raw,
        segment: index,
        start: match.index,
        end: match.index + match[0].length,
      })
    }
  })
  return tokens
}

/** Words of one name must sit together: only spaces or hyphens between them, never a comma. */
function areJoined(segments: readonly StepSegment[], a: Token, b: Token): boolean {
  return (
    a.segment === b.segment && /^[\s-]+$/.test(segments[a.segment].value.slice(a.end, b.start))
  )
}

function sameAmount(
  source: StepIngredientSource,
  quantity: number | undefined,
  unit: string | undefined,
): boolean {
  if (typeof quantity !== 'number' || typeof source.quantity !== 'number') return false
  const inSourceUnit = toUnit(quantity, unit, source.unit)
  return inSourceUnit !== null && Math.abs(inSourceUnit - source.quantity) <= source.quantity * 0.02
}

function toUnit(quantity: number, from: string | undefined, to: string | undefined): number | null {
  const a = normalizeUnit(from ?? 'piece').id ?? from ?? 'piece'
  const b = normalizeUnit(to ?? 'piece').id ?? to ?? 'piece'
  return a === b ? quantity : convert(quantity, a, b)
}

function readAmountBefore(
  segments: readonly StepSegment[],
  segment: number,
  start: number,
): Pick<Mention, 'amountSegment' | 'quantity' | 'unit' | 'removable'> {
  const before = segments[segment].value.slice(0, start)
  const previous = segments[segment - 1]

  if (previous?.type === 'amount' && typeof previous.quantity === 'number') {
    const between = wordsOf(before)
    const plainGap = /^[\s\p{L}\p{N}-]*$/u.test(before)
    const partOf = between[0] === 'of'
    const inner = partOf ? between.slice(1).filter((word) => word !== 'the') : between
    if (plainGap && inner.length <= 3 && inner.every((word) => BETWEEN.has(word))) {
      return {
        amountSegment: segment - 1,
        quantity: previous.quantity,
        unit: previous.unit,
        removable: !partOf,
      }
    }
    return { removable: false }
  }

  const plain = PLAIN_AMOUNT.exec(before)
  if (plain && (!plain[2] || normalizeUnit(plain[2]).id || BETWEEN.has(plain[2].toLowerCase()))) {
    const measure = amountMeasure(`${plain[1]} ${plain[2] ?? ''}`.trim())
    if (typeof measure.quantity === 'number') {
      return { quantity: measure.quantity, unit: measure.unit, removable: false }
    }
  }
  return { removable: false }
}

function findMentions(
  segments: readonly StepSegment[],
  ingredients: readonly Ingredient[],
  sources: readonly StepIngredientSource[],
  used: ReadonlySet<number>,
): Mention[] {
  const tokens = tokenize(segments)
  const spans: Array<{ from: number; to: number; matches: Map<number, number> }> = []

  for (let from = 0; from < tokens.length; from++) {
    ingredients.forEach((ingredient, index) => {
      for (const { words, rank } of ingredient.patterns) {
        const to = from + words.length
        if (to > tokens.length) continue
        if (!words.every((word, i) => tokens[from + i].word === word)) continue
        let joined = true
        for (let i = from + 1; i < to; i++) joined &&= areJoined(segments, tokens[i - 1], tokens[i])
        if (!joined) continue

        const next = tokens[to]
        if (next && CHANGES_THE_FOOD.has(next.word) && areJoined(segments, tokens[to - 1], next)) {
          continue
        }
        let span = spans.find((known) => known.from === from && known.to === to)
        if (!span) spans.push((span = { from, to, matches: new Map() }))
        span.matches.set(index, Math.max(rank, span.matches.get(index) ?? 0))
      }
    })
  }

  // The longest name wins, so "chicken broth" is never read as the chicken.
  spans.sort((a, b) => b.to - b.from - (a.to - a.from) || a.from - b.from)
  const taken = new Set<number>()
  const mentions: Mention[] = []

  for (const span of spans) {
    let free = true
    for (let i = span.from; i < span.to; i++) free &&= !taken.has(i)
    if (!free) continue
    for (let i = span.from; i < span.to; i++) taken.add(i)

    const first = tokens[span.from]
    const last = tokens[span.to - 1]
    const before = segments[first.segment].value.slice(0, first.start)
    if (last.word === 'water' && POT_OF_WATER.test(before)) continue

    const amount = readAmountBefore(segments, first.segment, first.start)
    const bestRank = Math.max(...span.matches.values())
    let candidates = [...span.matches].filter(([, rank]) => rank === bestRank).map(([i]) => i)
    const narrow = (keep: (index: number) => boolean) => {
      const kept = candidates.filter(keep)
      if (kept.length > 0) candidates = kept
    }
    if (candidates.length > 1) narrow((i) => sameAmount(sources[i], amount.quantity, amount.unit))
    if (candidates.length > 1) narrow((i) => ingredients[i].plural === last.plural)
    if (candidates.length > 1 && candidates.every((i) => ingredients[i].key === ingredients[candidates[0]].key)) {
      // The same food listed twice, such as salt for the sauce and salt for the meat. The list is
      // in order of use, so take the next one.
      narrow((i) => !used.has(i))
      candidates = candidates.slice(0, 1)
    }
    if (candidates.length !== 1) continue

    mentions.push({
      ingredient: candidates[0],
      segment: first.segment,
      start: first.start,
      end: last.end,
      rest: REST.test(before),
      ...amount,
    })
  }

  return mentions.sort((a, b) => a.segment - b.segment || a.start - b.start)
}

/** Takes "1 lb" out of "Pat 1 lb chicken dry" and leaves "Pat the chicken dry". */
function takeOutAmounts(segments: readonly StepSegment[], remove: ReadonlySet<number>): StepSegment[] {
  const parts = segments.map((segment) => ({ ...segment }))
  for (const index of remove) {
    const before = parts[index - 1]?.value ?? ''
    const after = parts[index + 1]
    const startsSentence = !before.trim() || /[.!?:]\s*$/.test(before)
    const article =
      startsSentence ? 'The ' : NO_ARTICLE_AFTER.has(wordsOf(before).pop() ?? '') ? '' : 'the '
    const space = before && !/\s$/.test(before) ? ' ' : ''
    parts[index] = { type: 'text', value: `${space}${article}` }
    if (after) after.value = after.value.replace(/^\s+/, '')
  }

  const joined: StepSegment[] = []
  for (const part of parts) {
    const previous = joined[joined.length - 1]
    if (part.type === 'text' && previous?.type === 'text') previous.value += part.value
    else if (part.value) joined.push(part)
  }
  return joined
}

function canTakeOut(segments: readonly StepSegment[], mention: Mention): boolean {
  if (!mention.removable || mention.amountSegment === undefined) return false
  const before = segments[mention.amountSegment - 1]
  if (!before) return true
  if (before.type === 'amount') return false
  if (/[([/–—-]\s*$/.test(before.value)) return false
  return !KEEP_AMOUNT_AFTER.has(wordsOf(before.value).pop() ?? '')
}

function addUp(mentions: readonly Mention[]): { quantity: number; unit?: string } | null {
  let total: { quantity: number; unit?: string } | null = null
  for (const { quantity, unit } of mentions) {
    if (typeof quantity !== 'number') continue
    if (!total) {
      total = { quantity, ...(unit ? { unit } : {}) }
      continue
    }
    const converted = toUnit(quantity, unit, total.unit)
    if (converted === null) return null
    total.quantity += converted
  }
  return total
}

export function listStepIngredients(
  sources: readonly StepIngredientSource[],
  steps: ReadonlyArray<readonly StepSegment[]>,
): StepWithIngredients[] {
  const ingredients = sources.map(readIngredient)
  const used = new Set<number>()
  const perStep = steps.map((segments) => {
    const mentions = findMentions(segments, ingredients, sources, used)
    for (const mention of mentions) used.add(mention.ingredient)
    return mentions
  })

  const hasOwnAmounts = new Set<number>()
  const hasRest = new Set<number>()
  for (const mention of perStep.flat()) {
    if (typeof mention.quantity === 'number') hasOwnAmounts.add(mention.ingredient)
    if (mention.rest) hasRest.add(mention.ingredient)
  }

  const seen = new Set<number>()
  return steps.map((segments, stepIndex) => {
    const byIngredient = new Map<number, Mention[]>()
    for (const mention of perStep[stepIndex]) {
      byIngredient.set(mention.ingredient, [...(byIngredient.get(mention.ingredient) ?? []), mention])
    }

    const uses: StepIngredientUse[] = []
    const takeOut = new Set<number>()
    for (const [ingredient, mentions] of byIngredient) {
      const isFirst = !seen.has(ingredient)
      seen.add(ingredient)
      const measured = mentions.filter((mention) => typeof mention.quantity === 'number')

      if (measured.length > 0) {
        const total = addUp(measured)
        if (!total) continue
        const all = isFirst && sameAmount(sources[ingredient], total.quantity, total.unit)
        uses.push(all ? { ingredient, mode: 'all' } : { ingredient, mode: 'part', ...total })
        if (measured.length === 1 && canTakeOut(segments, measured[0])) {
          takeOut.add(measured[0].amountSegment!)
        }
        continue
      }

      if (mentions.some((mention) => mention.rest) && !isFirst) {
        uses.push({ ingredient, mode: 'rest' })
        continue
      }

      // Said again later ("return the chicken to the pan"): it is already in, so don't list it twice.
      if (!isFirst) continue
      const shared =
        hasOwnAmounts.has(ingredient) || hasRest.has(ingredient) || ingredients[ingredient].divided
      uses.push({ ingredient, mode: shared ? 'some' : 'all' })
    }

    return {
      segments: takeOut.size > 0 ? takeOutAmounts(segments, takeOut) : segments.map((s) => ({ ...s })),
      uses,
    }
  })
}
