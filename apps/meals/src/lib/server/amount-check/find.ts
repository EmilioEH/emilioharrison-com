import { parseIngredientLine, type IngredientItem } from '@emilio/culinary'
import type { CheckedRecipe, Finding, Level } from '$lib/amount-check/types'
import { sanitizeHttpUrl } from '$lib/recipes/recipe-view-model'
import { CLEANED_UP_AT, asCleanedUp, tidy, writtenLine } from './clean-up'
import {
  fromWording,
  gatherEvidence,
  measureOf,
  near,
  oldLines,
  readSteps,
  shoppingRows,
  showAmount,
  type Evidence,
  type Measure,
  type SavedRecipe,
  type Suspect,
} from './evidence'
import { photoAddresses } from './photos'

/**
 * Finds amounts that lost their first number in the clean-up of July 26, and amounts like "1-1/2
 * pounds" that were read as 1. It uses no AI and changes nothing.
 */

const TOP: Record<string, number> = {
  '¼': 1, '½': 1, '¾': 3, '⅓': 1, '⅔': 2, '⅛': 1, '⅜': 3, '⅝': 5, '⅞': 7,
}
const JOINED = /^\d+(?:\s*[-–—&]\s*|\s+and\s+)(?:\d+\s*[/⁄]\s*\d+|[¼½¾⅓⅔⅛⅜⅝⅞])|^\d+\s+\d+\s*⁄\s*\d+/i
const FRACTION = /^(\d)\s*[/⁄]\s*(\d+)(?!\d)/
const SIZE = /^((\d+)(?:\.\d+|\s+\d+\/\d+)?)(\s*-?\s*)(?:ounces?|oz|pounds?|lbs?|grams?|g|kg|ml|liters?|litres?|l|quarts?|inch(?:es)?)\b\.?\s*(.*)$/i
const CONTAINER =
  /\b(cans?|jars?|packages?|packets?|pkgs?|bags?|box(?:es)?|bottles?|tins?|cartons?|containers?|tubes?|tubs?|blocks?|loa(?:f|ves)|bunch(?:es)?|envelopes?)\b/i
const PORTION = /\b(?:fillets|filets|steaks|breasts|chops|thighs|burgers|patties|portions|pieces|links|loins)\b/i
/** Saved by Our Table's own Edit, which writes the line again with "½" in it. */
const REWRITTEN = /^ing-\d+$/

const savedLine = (row: IngredientItem) => tidy(row.original) || writtenLine(row)

const foodIn = (line: string) => parseIngredientLine(line).name

function measureIn(line: string): Measure | null {
  const { quantity, unit } = parseIngredientLine(line)
  return quantity === undefined ? null : { quantity, ...(unit ? { unit } : {}) }
}

function findSuspect(row: IngredientItem, index: number, isOld: boolean): Suspect | null {
  const saved = savedLine(row)
  const now = measureOf(row)
  const read = measureIn(saved)
  if (!now || !read) return null
  const base = { index, row, saved, now, food: tidy(row.name) }

  if (JOINED.test(saved) && !Number.isInteger(read.quantity) && now.quantity === Math.floor(read.quantity)) {
    return { ...base, food: foodIn(saved), kind: 'joined', before: saved, was: read, missing: 0 }
  }
  // Somebody has typed another amount since. That is theirs to know.
  if (!isOld || !near(now.quantity, read.quantity)) return null

  const [, top, bottom] = FRACTION.exec(saved) ?? []
  const glyph = REWRITTEN.test(row.id ?? '') ? TOP[saved[0]] : undefined
  const isFraction = top !== undefined && Number(top) > 0 && Number(top) < Number(bottom)
  const size = SIZE.exec(saved)
  // "1 1/2 pounds beef" is an amount; "14 1/2-ounce can" is a size.
  const isSize = size && (!size[1].includes('/') || CONTAINER.test(size[4]))
  const missing = isFraction ? Number(top) : (glyph ?? (isSize ? Number(saved[0]) : 0))
  if (!missing) return null

  const before = `${missing} ${saved}`
  const was = measureIn(before)
  if (!was || (!glyph && asCleanedUp(before) !== saved)) return null
  if (isFraction || glyph) return { ...base, kind: 'fraction', before, was, missing }
  // "1-inch piece" reads the same with and without the 1 in front.
  return missing === 1 && now.quantity === 1 ? null : { ...base, food: foodIn(before), kind: 'size', before, was, missing }
}

/** "1⁄2 cups", with the slanted slash some websites print, was saved as a 1. It may have been ½ or 1½. */
function hasUnreadFraction(row: IngredientItem): boolean {
  const saved = savedLine(row)
  return /^\d+\s*⁄/.test(saved) && measureOf(row)?.quantity === Number.parseInt(saved, 10)
}

/** Any other line that an older copy shows was longer: "1 cup milk plus 1 cup cream" cut to "1 cup cream". */
function findCutLine(row: IngredientItem, index: number, copies: readonly string[]): Suspect | null {
  const saved = savedLine(row)
  const now = measureOf(row)
  if (!saved || !now) return null
  for (const before of copies) {
    if (before.length <= saved.length || asCleanedUp(before).toLowerCase() !== saved.toLowerCase()) continue
    const cut = before.slice(0, before.length - saved.length).trim()
    const was = measureIn(before)
    if (was && /^\d+$|\b(?:plus|and|or)\b|[+&,]/i.test(cut)) {
      return { index, row, food: foodIn(before), kind: 'part', saved, before, now, was, missing: 0 }
    }
  }
  return null
}

/** "14-ounce can tomatoes" shows a 14 where the number of cans should be. */
function sizeWithoutCount({ kind, saved, missing }: Suspect): Evidence | null {
  if (kind !== 'size') return null
  const [, number, digits, gap, rest] = SIZE.exec(saved)!
  const container = CONTAINER.exec(rest.split(/[,(]/)[0])?.[1]
  // "4 oz salmon fillets" is one fillet, but "8 oz chicken breasts" and "3 pounds pork chops" can be right.
  const isPortion = /^[2-6]\s*(?:oz|ounce|inch)\b/i.test(saved) && PORTION.test(rest.split(/[,(]/)[0])
  if (!container && !gap.includes('-') && !isPortion) return null
  const thing = container ?? rest.split(/[,(]/)[0].trim().split(' ').pop() ?? ''
  const isPlural = /[^s]s$/i.test(thing)
  if (missing === 1 ? digits === '1' || !container || isPlural : !isPlural) return null
  return {
    from: 'size',
    says: 'was',
    isProof: false,
    text: `${number} is the size. The number of ${container ? thing.toLowerCase().replace(/s?$/, 's') : 'pieces'} in front of it is gone.`,
  }
}

/**
 * `fits`: nothing proves it is right, but the way it is written says so.
 *
 * A step that uses more than the list has can't be explained by a right amount. The shopping details
 * can: they were made from the same line, and a mistake in reading the page went into both.
 */
function judge(evidence: readonly Evidence[]): Level | 'right' | 'fits' {
  const isAgainstStep = evidence.some(({ from, says }) => from === 'step' && says === 'was')
  const count = (says: 'was' | 'now', isProof: boolean) =>
    evidence.filter(
      (entry) => entry.says === says && (entry.isProof && !(isAgainstStep && entry.from === 'shopping' && says === 'now')) === isProof,
    ).length
  if (count('now', true)) return count('was', true) || isAgainstStep ? 'unclear' : 'right'
  if (count('was', true)) return count('now', false) ? 'likely' : 'sure'
  if (count('was', false)) {
    if (count('now', false)) return isAgainstStep ? 'likely' : 'unclear'
    return count('was', false) > 1 ? 'sure' : 'likely'
  }
  return count('now', false) ? 'fits' : 'unclear'
}

/** Words that say how a food is, and are in steps about other foods too. */
const LOOSE_WORDS = new Set([
  'ground', 'fresh', 'freshly', 'large', 'small', 'medium', 'white', 'black', 'red', 'green', 'whole', 'plain', 'dried', 'fine', 'for',
  'and', 'the', 'with', 'plus', 'more', 'chopped', 'sliced', 'store', 'bought', 'leaves', 'free', 'pack', 'amount', 'topping', 'rolling',
])

/** Every step that has a word of this food in it. Rather one too many: a person reads them. */
function stepsWith(food: string, steps: unknown): string[] {
  const stem = (word: string) => word.replace(/(?<=[^s])s$/, '')
  const wordsOf = (text: string) => text.toLowerCase().match(/[a-zà-ÿ]{3,}/g)?.map(stem) ?? []
  const all = wordsOf(food)
  const telling = all.filter((word) => !LOOSE_WORDS.has(word))
  const wanted = new Set(telling.length > 0 ? telling : all)
  return (Array.isArray(steps) ? steps : []).flatMap((step, index) => {
    const text = tidy(step)
    return wordsOf(text).some((word) => wanted.has(word)) ? [`Step ${index + 1}: ${text.slice(0, 600)}`] : []
  })
}

function shortHash(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return (hash >>> 0).toString(36)
}

export interface Checked {
  view: CheckedRecipe
  /** By finding key: what the correction needs and the phone doesn't. */
  suspects: Map<string, Suspect>
}

/** `webLines` are the ingredient lines of the recipe's web page, when somebody has just read it. */
export function checkRecipe(recipe: SavedRecipe, version: string, webLines?: readonly string[]): Checked {
  const rows = (Array.isArray(recipe.ingredients) ? recipe.ingredients : []).map((item) =>
    item && typeof item === 'object' ? item : ({ name: tidy(item), amount: '' } as IngredientItem),
  )
  const isNewer = typeof recipe.createdAt === 'string' && recipe.createdAt > CLEANED_UP_AT
  const sourceUrl = sanitizeHttpUrl(recipe.sourceUrl)
  const view: CheckedRecipe = {
    id: recipe.id,
    title: tidy(recipe.title) || 'Untitled recipe',
    version,
    findings: [],
    right: 0,
    rare: 0,
    unread: isNewer ? [] : rows.filter(hasUnreadFraction).map(savedLine),
    isNewer,
    photos: photoAddresses(recipe),
    ...(sourceUrl ? { sourceUrl } : {}),
  }

  const copies = isNewer ? [] : oldLines(recipe)
  const longer = [...copies, ...(isNewer ? [] : shoppingRows(recipe).map(({ original }) => original))]
  const found = rows.flatMap(
    (row, index) => findSuspect(row, index, !isNewer) ?? findCutLine(row, index, longer) ?? [],
  )
  const suspects = new Map<string, Suspect>()
  if (found.length === 0) return { view, suspects }

  const context = { rows, copies, uses: readSteps(recipe, rows), webLines }
  const gather = (isPluralHabit: boolean) =>
    found.map((suspect) => gatherEvidence(suspect, recipe, { ...context, isPluralHabit }))
  let evidence = gather(false)
  // One "1/2 teaspoons" that is certainly right shows that this recipe simply writes it that way.
  const isHabit = evidence.some(
    (entries, i) =>
      entries.some(({ says, isProof }) => says === 'now' && isProof) &&
      fromWording(found[i], rows, false)?.says === 'was',
  )
  if (isHabit) evidence = gather(true)

  found.forEach((suspect, i) => {
    const hint = sizeWithoutCount(suspect)
    if (suspect.kind === 'part') {
      evidence[i] = [
        { from: 'copy', says: 'was', isProof: true, text: `An older copy of this line says “${suspect.before}”` },
      ]
    } else if (hint) evidence[i].push(hint)

    const entries = evidence[i]
    const judged = judge(entries)
    const isWholeLine = suspect.kind === 'size' || suspect.kind === 'part'
    const key = `${recipe.id}_${suspect.index}_${shortHash(suspect.saved)}`
    // Also the ones that aren't listed: the web page may have put them on somebody's list.
    suspects.set(key, suspect)
    if (judged === 'right') return void view.right++
    if (suspect.kind === 'size' && !entries.some(({ says }) => says === 'was')) return
    if (suspect.missing > 1 && (entries.length === 0 || judged === 'fits')) return void view.rare++
    const level = judged === 'fits' ? 'unclear' : judged
    const finding: Finding = {
      key,
      recipeId: recipe.id,
      food: suspect.food,
      now: isWholeLine ? suspect.saved : showAmount(suspect.now),
      was: isWholeLine ? suspect.before : showAmount(suspect.was),
      level,
      fits: judged === 'fits',
      reasons: entries.map(({ text }) => text),
      line: suspect.saved,
      steps: stepsWith(suspect.food, recipe.steps),
      askWeb: level !== 'sure' && Boolean(sourceUrl) && !webLines,
    }
    view.findings.push(finding)
  })
  return { view, suspects }
}
