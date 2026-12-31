import type { RecipeIndexEntry } from '@emilio/culinary'
import {
  ASKING_WORDS,
  KINDS,
  NAMED_AFTER,
  PLAIN_PAN_WORDS,
  REAL_FOODS,
  SAME_FOOD,
  SEASONING_WORDS,
  SIDE_WORDS,
  SMALL_WORDS,
  WORDS_INSIDE,
} from './kitchen-words'
import { typoCost } from './typos'
import { baseForm, splitWords, type Word } from './word-forms'

/*
 * How it works: every recipe's name, main ingredient, ingredients, tags and pans are cut into words
 * once, and each word is filed under one form ("loaf" for loaves) and under what else it is called
 * ("=chickpea" for garbanzo beans) or belongs to ("<pasta" for penne). A search looks its own words
 * up in that file, so nothing is saved with the recipes and nothing leaves the phone.
 */

type Field = 'title' | 'main' | 'food' | 'tag' | 'pan'

/** Names come first, then the main ingredient, then the rest. */
const FIELD_SCORE: Record<Field, number> = { title: 100, main: 60, food: 40, tag: 30, pan: 15 }

/** The word itself counts in full. Everything else counts for less. */
const SAME = 0.85
const KIND = 0.6
const INSIDE = 0.8
const BEGINS = 0.7
const NAME_ONLY = 0.4

interface Hit {
  score: number
  part: number
  from: number
  to: number
}

interface Part {
  field: Field
  recipe: number
  text: string
  words: Word[]
  bases: string[]
}

export interface SearchIndex {
  entries: readonly RecipeIndexEntry[]
  parts: Part[]
  /** Where every form of every word stands. */
  places: Map<string, Hit[]>
  /** The words as written, for the first letters and for typos, with the forms they stand for. */
  written: Map<string, { forms: Set<string>; uses: number }>
}

export interface WhyPart {
  text: string
  strong?: boolean
}

export interface SearchHit {
  entry: RecipeIndexEntry
  /** Why it's here, when the name doesn't already show it: "has **ground beef**". */
  why: WhyPart[]
  /** With commas: how many of the foods it has. */
  foods: number
}

export interface SearchResult {
  hits: SearchHit[]
  /** Nothing has every word. These have the most of them. */
  close: boolean
  /** Words no recipe has. */
  missing: string[]
  /** Words read as something else, because nothing has them the way they were typed. */
  corrections: { typed: string; read: string }[]
  /** How many foods were typed with commas between them, or 0 for a normal search. */
  foods: number
}

// ---- What the lists in kitchen-words.ts say about a word or a few words in a row ----

interface Known {
  same: string[]
  kinds: string[]
  /** For an ingredient named after another food: which of its words can be found alone. */
  alone?: boolean[]
  /** More than one word, so it is also filed as a whole. */
  phrase: boolean
}

const known = new Map<string, Known>()
/** The first words of longer names, to skip the rest quickly. */
const starts = new Set<string>()
let longest = 1

const basesOf = (text: string) => splitWords(text).map((word) => baseForm(word.text))

function know(text: string): Known {
  const bases = basesOf(text)
  const key = bases.join(' ')
  longest = Math.max(longest, bases.length)
  if (bases.length > 1) starts.add(bases[0])
  let entry = known.get(key)
  if (!entry) known.set(key, (entry = { same: [], kinds: [], phrase: bases.length > 1 }))
  return entry
}

const sameForm = (group: readonly string[]) => `=${group[0]}`
const kindForm = (kind: string) => `<${basesOf(kind).join(' ')}`

for (const group of SAME_FOOD) for (const name of group) know(name).same.push(sameForm(group))
for (const [kind, foods] of Object.entries(KINDS)) {
  for (const food of foods) {
    const group = SAME_FOOD.find((names) => names.includes(food)) ?? [food]
    for (const name of group) know(name).kinds.push(kindForm(kind))
  }
}
for (const name of NAMED_AFTER) {
  know(name.replaceAll('*', '')).alone = name.split(' ').map((word) => word.startsWith('*'))
}

const inside = new Map(
  Object.entries(WORDS_INSIDE).map(([word, foods]) => [baseForm(word), foods.map(baseForm)]),
)
const small = new Set(SMALL_WORDS)
const asking = new Set([...SMALL_WORDS, ...ASKING_WORDS])
const sides = new Set(SIDE_WORDS)
const seasoning = new Set(SEASONING_WORDS.map(baseForm))
const plainPans = new Set(PLAIN_PAN_WORDS.map(baseForm))
const realFoods = new Set([
  ...REAL_FOODS.map(baseForm),
  ...[...known.keys()].filter((key) => !key.includes(' ')),
  ...inside.keys(),
])
const PEPPER = baseForm('pepper')

// ---- Filing the recipes ----

type Form = Omit<Hit, 'part'> & { form: string }

/** Every form one name can be found by. The score here is only how good the match would be, 0 to 1. */
function readForms(words: readonly Word[], bases: readonly string[], field: Field): Form[] {
  const best = new Map<string, Form>()
  const add = (form: string, score: number, from: number, to: number) => {
    const had = best.get(form)
    if (!had || had.score < score) best.set(form, { form, score, from, to })
  }
  const addWord = (base: string, score: number, from: number, to: number) => {
    add(base, score, from, to)
    for (const form of known.get(base)?.same ?? []) add(form, score, from, to)
    for (const form of known.get(base)?.kinds ?? []) add(form, score, from, to)
    for (const food of inside.get(base) ?? []) addWord(food, score * INSIDE, from, to)
  }

  const notAlone = new Set<number>()
  for (let from = 0; from < bases.length; from++) {
    if (!starts.has(bases[from])) continue
    for (let to = from + 1; to < Math.min(bases.length, from + longest); to++) {
      const key = bases.slice(from, to + 1).join(' ')
      const phrase = known.get(key)
      if (!phrase) continue
      for (const form of [key, ...phrase.same, ...phrase.kinds]) add(form, 1, from, to)
      if (field !== 'food') continue
      phrase.alone?.forEach((alone, at) => alone || notAlone.add(from + at))
    }
  }
  if (field === 'food' && bases.every((base) => base === PEPPER || seasoning.has(base))) {
    notAlone.add(bases.indexOf(PEPPER))
  }

  bases.forEach((base, at) => {
    if (small.has(words[at].text)) return
    if (notAlone.has(at)) add(`~${base}`, 1, at, at)
    else addWord(base, 1, at, at)
    // "Meat loaf" is also filed as "meatloaf"
    if (at + 1 < bases.length && !small.has(words[at + 1].text)) {
      const joined = baseForm(words[at].text + words[at + 1].text)
      if (!best.has(joined)) add(joined, 0.98, at, at + 1)
    }
  })
  return [...best.values()]
}

/** Which word of a name is the dish: the last one before "with". */
function dishAt(words: readonly Word[]): number {
  const side = words.findIndex((word, at) => at > 0 && sides.has(word.text))
  return (side < 0 ? words.length : side) - 1
}

const asText = (value: unknown) => (typeof value === 'string' ? value : '')
const asList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []

export function buildSearchIndex(entries: readonly RecipeIndexEntry[]): SearchIndex {
  const index: SearchIndex = { entries, parts: [], places: new Map(), written: new Map() }
  // Most ingredients are in many recipes, so each name is read once
  const read = new Map<string, { words: Word[]; bases: string[]; forms: Form[] }>()

  const write = (text: string, form: string, uses = 1) => {
    let word = index.written.get(text)
    if (!word) index.written.set(text, (word = { forms: new Set(), uses: 0 }))
    word.forms.add(form)
    word.uses += uses
  }

  const file = (recipe: number, field: Field, text: string) => {
    if (!text.trim()) return
    const key = `${field}:${text}`
    let name = read.get(key)
    if (!name) {
      const words = splitWords(text)
      const bases = words.map((word) => baseForm(word.text))
      read.set(key, (name = { words, bases, forms: readForms(words, bases, field) }))
    }
    const { words, bases, forms } = name
    const part = index.parts.push({ field, recipe, text, words, bases }) - 1
    const dish = field === 'title' ? dishAt(words) : -1
    for (const { form, score, from, to } of forms) {
      let places = index.places.get(form)
      if (!places) index.places.set(form, (places = []))
      const share = (to - from + 1) / words.length
      const extra = field === 'title' ? (to === dish ? 8 : 0) + share * 10 : share * 4
      places.push({ score: FIELD_SCORE[field] * score + extra, part, from, to })
      if (from === to && form === bases[from]) write(words[from].text, form)
    }
  }

  entries.forEach((entry, recipe) => {
    file(recipe, 'title', asText(entry.title))
    file(recipe, 'main', asText(entry.protein))
    for (const name of asList(entry.ingredientNames)) file(recipe, 'food', name)
    for (const tag of asList(entry.tags)) file(recipe, 'tag', tag)
    for (const pan of asList(entry.equipment)) file(recipe, 'pan', pan)
  })

  // "Garb" is on the way to garbanzo, also when the recipes only say chickpea
  for (const group of SAME_FOOD) {
    if (!index.places.has(sameForm(group))) continue
    for (const name of group) if (!/[ -]/.test(name)) write(name, sameForm(group), 0)
  }
  for (const kind of Object.keys(KINDS)) {
    if (index.places.has(kindForm(kind))) write(kind, kindForm(kind), 0)
  }
  return index
}

// ---- Reading what was typed ----

interface Way {
  form: string
  worth: number
}

interface Term {
  typed: string
  ways: Way[]
  /** Words that stand for this one when they are in the same name: "cheese-stuffed burgers". */
  together?: Way[][]
  /** Written this way, a name is a little better: "meatloaves" for "meatloaves". */
  exact?: string
  read?: string
}

const has = (index: SearchIndex, way: Way) => index.places.has(way.form)

const waysFor = (key: string, base = key): Way[] => [
  { form: key, worth: 1 },
  ...(known.get(key)?.same ?? []).map((form) => ({ form, worth: SAME })),
  { form: `<${base}`, worth: KIND },
]

function beginningWith(index: SearchIndex, letters: string): Way[] {
  const forms = new Set<string>()
  for (const [text, { forms: some }] of index.written) {
    if (text.startsWith(letters)) for (const form of some) forms.add(form)
  }
  return [...forms].map((form) => ({ form, worth: BEGINS }))
}

/** The one word it most likely is, or nothing. */
function fixTypo(index: SearchIndex, typed: string, stillTyping: boolean): string | null {
  if (typed.length < 4 || /\d/.test(typed) || realFoods.has(baseForm(typed))) return null
  let best: { text: string; cost: number; uses: number } | null = null
  for (const [text, { uses }] of index.written) {
    const cost = typoCost(typed, text, stillTyping)
    if (cost === null) continue
    if (!best || cost < best.cost || (cost === best.cost && uses > best.uses)) {
      best = { text, cost, uses }
    }
  }
  return best?.text ?? null
}

function readWord(index: SearchIndex, typed: string, last: boolean, loose: boolean): Term {
  const base = baseForm(typed)
  const whole = waysFor(base).filter((way) => has(index, way))
  const begins =
    (whole.length === 0 && (last || typed.length > 2)) || (loose && last)
      ? beginningWith(index, typed)
      : []
  if (whole.length + begins.length > 0) return { typed, ways: [...whole, ...begins], exact: typed }

  const nameOnly = { form: `~${base}`, worth: NAME_ONLY }
  if (has(index, nameOnly)) return { typed, ways: [nameOnly] }

  const read = fixTypo(index, typed, last)
  if (!read) return { typed, ways: [] }
  const forms = [...index.written.get(read)!.forms]
  return {
    typed,
    read,
    ways: forms.flatMap((form) => waysFor(form)).filter((way) => has(index, way)),
  }
}

function readTerms(index: SearchIndex, words: readonly Word[], loose: boolean): Term[] {
  const terms: Term[] = []
  const bases = words.map((word) => baseForm(word.text))
  for (let at = 0; at < words.length; ) {
    let taken = 0
    for (let size = Math.min(longest, words.length - at); size > 1 && !taken; size--) {
      const key = bases.slice(at, at + size).join(' ')
      const typed = words.slice(at, at + size).map((word) => word.text)
      const ways = known.has(key) ? waysFor(key).filter((way) => has(index, way)) : []
      if (ways.length > 0) {
        terms.push({ typed: typed.join(' '), ways })
        taken = size
      } else if (size === 2) {
        const joined = baseForm(typed.join(''))
        const oneWord =
          inside.has(joined) || [joined, typed.join('')].some((w) => index.written.has(w))
        const way = { form: joined, worth: 1 }
        if (oneWord && has(index, way)) {
          const together = bases.slice(at, at + 2).map((base) => waysFor(base))
          terms.push({ typed: typed.join(' '), ways: [way], together })
          taken = size
        }
      }
    }
    if (!taken) {
      terms.push(readWord(index, words[at].text, at === words.length - 1, loose))
      taken = 1
    }
    at += taken
  }
  return terms
}

// ---- Finding ----

type Found = Map<number, Hit[]>

/** Every place a term stands, by recipe, the best place first. */
function findTerm(
  index: SearchIndex,
  term: Term,
  alone: boolean,
  panWords: ReadonlySet<string>,
): Found {
  const found: Found = new Map()
  const add = (place: Hit, worth: number) => {
    const part = index.parts[place.part]
    if (part.field === 'pan' && !alone && !saysPan(part, place, panWords)) return
    const exact = term.exact !== undefined && part.words[place.from].text === term.exact
    const hit = { ...place, score: place.score * worth + (exact ? 3 : 0) }
    const hits = found.get(part.recipe)
    if (!hits) found.set(part.recipe, [hit])
    else if (hit.score > hits[0].score) hits.unshift(hit)
    else hits.push(hit)
  }
  for (const way of term.ways)
    for (const place of index.places.get(way.form) ?? []) add(place, way.worth)

  if (term.together) {
    const [first, second] = term.together.map((ways) => {
      const byPart = new Map<number, Hit>()
      for (const way of ways)
        for (const place of index.places.get(way.form) ?? []) byPart.set(place.part, place)
      return byPart
    })
    for (const [part, a] of first) {
      const b = second.get(part)
      if (!b) continue
      const [from, to] = [Math.min(a.from, b.from), Math.max(a.to, b.to)]
      add({ part, from, to, score: Math.min(a.score, b.score) }, INSIDE)
    }
  }
  return found
}

/** "Pot pie" isn't about a stock pot, but "dutch oven" and "skillet chicken" do name a pan. */
function saysPan(part: Part, place: Hit, typed: ReadonlySet<string>): boolean {
  const said = part.bases.filter((base) => typed.has(base)).length
  if (said > 1 || said === part.bases.length || place.to > place.from) return true
  return place.to === part.bases.length - 1 && !plainPans.has(part.bases[place.to])
}

interface Match {
  recipe: number
  score: number
  /** The place each term was found, or null. */
  at: (Hit | null)[]
}

interface Group {
  terms: Term[]
  found: Found[]
  matches: Match[]
}

/** The score of a recipe goes up when the words stand together. */
function matchRecipe(recipe: number, found: readonly Found[]): Match {
  const at = found.map((places) => places.get(recipe)?.[0] ?? null)
  let score = at.reduce((sum, hit) => sum + (hit?.score ?? 0), 0)
  for (let i = 1; i < at.length; i++) {
    const pairs = (found[i - 1].get(recipe) ?? []).flatMap((a) =>
      (found[i].get(recipe) ?? [])
        .filter((b) => a.part === b.part)
        .map((b) => (b.from === a.to + 1 ? 20 : 8)),
    )
    score += Math.max(0, ...pairs)
  }
  return { recipe, score, at }
}

function findAll(index: SearchIndex, words: readonly Word[], loose: boolean): Group {
  const terms = readTerms(index, words, loose)
  const typed = new Set(words.map((word) => baseForm(word.text)))
  const found = terms.map((term) => findTerm(index, term, terms.length === 1, typed))
  const [first, ...rest] = found
  const matches = [...first.keys()]
    .filter((recipe) => rest.every((places) => places.has(recipe)))
    .map((recipe) => matchRecipe(recipe, found))
  return { terms, found, matches }
}

/** All words have to be in the recipe. The last one may still be half typed. */
function searchWords(index: SearchIndex, words: readonly Word[]): Group {
  const strict = findAll(index, words, false)
  if (strict.matches.length > 0) return strict
  const loose = findAll(index, words, true)
  if (loose.matches.length > 0) return loose
  const last = words.at(-1)!.text
  if (words.length > 1 && SMALL_WORDS.some((word) => word.startsWith(last))) {
    const without = searchWords(index, words.slice(0, -1))
    if (without.matches.length > 0) return without
  }
  return strict
}

/** In a list of foods, "boneless chicken thighs" may leave out words that no recipe has with it. */
function searchFood(index: SearchIndex, words: readonly Word[]): Group {
  const all = searchWords(index, words)
  if (all.matches.length > 0) return all
  const said = words.filter((_, at) => {
    const { found } = findAll(index, [words[at]], false)
    return found[0].size > 0
  })
  for (const some of [said, said.slice(-1)]) {
    if (some.length === 0) return all
    const fewer = searchWords(index, some)
    if (fewer.matches.length > 0) return fewer
  }
  return all
}

/** A food only a few recipes have says more than one that is everywhere. */
const rarity = (index: SearchIndex, found: Found) =>
  found.size === 0 ? 0 : Math.log(1 + index.entries.length / found.size)

const MOST_CLOSE = 12

function closest(index: SearchIndex, { found }: Group): Match[] {
  const weights = found.map((places) => rarity(index, places))
  const recipes = new Set(found.flatMap((places) => [...places.keys()]))
  const ranked = [...recipes]
    .map((recipe) => {
      const match = matchRecipe(recipe, found)
      const worth = match.at.reduce(
        (sum, hit, i) => sum + (hit ? weights[i] * (hit.score / 100) ** 2 : 0),
        0,
      )
      return { ...match, score: worth }
    })
    .sort((a, b) => b.score - a.score || a.recipe - b.recipe)
  return ranked.filter((match) => match.score >= ranked[0].score * 0.35).slice(0, MOST_CLOSE)
}

// ---- Saying why ----

const MOST_NAMED = 4

function explain(index: SearchIndex, hits: readonly Hit[]): WhyPart[] {
  const marks = new Map<number, Hit[]>()
  for (const hit of hits) marks.set(hit.part, [...(marks.get(hit.part) ?? []), hit])
  const why: WhyPart[] = []
  const say = (intro: string, fields: Field[]) => {
    const names = [...marks].filter(([part]) => fields.includes(index.parts[part].field))
    if (names.length === 0) return
    why.push({ text: `${why.length > 0 ? ' · ' : ''}${intro} ` })
    const shown = names.slice(0, MOST_NAMED)
    const more = names.length - shown.length
    shown.forEach(([part, places], i) => {
      if (i > 0) why.push({ text: i === shown.length - 1 && more === 0 ? ' and ' : ', ' })
      why.push(...mark(index.parts[part], places))
    })
    if (more > 0) why.push({ text: ` and ${more} more` })
  }
  say('has', ['title', 'main', 'food'])
  say('tagged', ['tag'])
  say('uses', ['pan'])
  return why
}

/** The name, with the words that matched marked. In a recipe's name, only those words. */
function mark(part: Part, places: readonly Hit[]): WhyPart[] {
  const strong = new Set<number>()
  for (const { from, to } of places) for (let at = from; at <= to; at++) strong.add(at)
  const whole = part.field === 'food' || part.field === 'tag' || part.field === 'pan'
  const text = whole ? part.text : part.text.toLowerCase()
  const pieces: WhyPart[] = []
  let end = whole ? 0 : -1
  const at = [...strong].sort((a, b) => a - b)
  for (let i = 0; i < at.length; ) {
    let last = i
    while (at[last + 1] === at[last] + 1) last++
    const { start } = part.words[at[i]]
    const stop = part.words[at[last]].end
    if (end >= 0 && start > end) pieces.push({ text: text.slice(end, start) })
    pieces.push({ text: text.slice(start, stop), strong: true })
    end = stop
    i = last + 1
  }
  if (whole && end < text.length) pieces.push({ text: text.slice(end) })
  return pieces
}

// ---- Search ----

/** Enough for any real search. A whole pasted page isn't one. */
const MOST_WORDS = 12

function wordsOf(text: string): Word[] {
  const words = splitWords(text)
  const telling = words.filter((word) => !asking.has(word.text))
  return (telling.length > 0 ? telling : words).slice(0, MOST_WORDS)
}

const inName = (index: SearchIndex, hit: Hit) =>
  index.parts[hit.part].field === 'title' || index.parts[hit.part].field === 'main'

/** Nothing typed: every recipe, in the order they came. */
export const everything = (entries: readonly RecipeIndexEntry[]): SearchResult => ({
  hits: entries.map((entry) => ({ entry, why: [], foods: 0 })),
  close: false,
  missing: [],
  corrections: [],
  foods: 0,
})

/**
 * The matches that the name doesn't show. Once an ingredient is shown for one word, the other
 * words in it are marked too: all of "ground turkey", also when the name already says turkey.
 */
function notInName(
  index: SearchIndex,
  found: readonly Found[],
  recipe: number,
  at: Match['at'],
): Hit[] {
  const parts = new Set(at.flatMap((hit) => (hit && !inName(index, hit) ? [hit.part] : [])))
  return found.flatMap((places) => (places.get(recipe) ?? []).filter((hit) => parts.has(hit.part)))
}

export function searchRecipes(index: SearchIndex, text: string): SearchResult {
  const typed = text
    .split(/[,;\n]/)
    .map(wordsOf)
    .filter((words) => words.length > 0)
    .slice(0, MOST_WORDS)
  const empty = { close: false, missing: [], corrections: [], foods: 0 }
  if (typed.length === 0) return everything(index.entries)
  const groups = typed.map((words) =>
    typed.length > 1 ? searchFood(index, words) : searchWords(index, words),
  )
  const terms = groups.flatMap((group) => group.terms)
  const said = {
    missing: terms.filter((term) => term.ways.length === 0).map((term) => term.typed),
    corrections: terms.flatMap(({ typed, read }) => (read ? [{ typed, read }] : [])),
  }
  if (groups.length > 1)
    return { ...empty, ...said, foods: groups.length, hits: useUp(index, groups) }

  const [group] = groups
  const close = group.matches.length === 0
  const matches = close
    ? closest(index, group)
    : [...group.matches].sort((a, b) => b.score - a.score || a.recipe - b.recipe)
  return {
    ...empty,
    ...said,
    close: close && matches.length > 0,
    hits: matches.map(({ recipe, at }) => ({
      entry: index.entries[recipe],
      why: explain(index, notInName(index, group.found, recipe, at)),
      foods: 0,
    })),
  }
}

/** "Chicken, spinach, feta": the recipes with the most of them first, then the ones with rarer foods. */
function useUp(index: SearchIndex, groups: readonly Group[]): SearchHit[] {
  const recipes = new Map<number, { foods: number; rare: number; score: number; hits: Hit[] }>()
  for (const { matches, found } of groups) {
    const rare = matches.length === 0 ? 0 : Math.log(1 + index.entries.length / matches.length)
    for (const match of matches) {
      let recipe = recipes.get(match.recipe)
      if (!recipe) recipes.set(match.recipe, (recipe = { foods: 0, rare: 0, score: 0, hits: [] }))
      recipe.foods += 1
      recipe.rare += rare
      recipe.score += match.score
      // The ingredient says more than the name: "chicken thighs"
      for (const places of found) {
        const all = places.get(match.recipe)!
        recipe.hits.push(all.find((hit) => index.parts[hit.part].field === 'food') ?? all[0])
      }
    }
  }
  return [...recipes]
    .sort(([a, x], [b, y]) => y.foods - x.foods || y.rare - x.rare || y.score - x.score || a - b)
    .map(([recipe, { foods, hits }]) => ({
      entry: index.entries[recipe],
      foods,
      why: explain(index, hits),
    }))
}
