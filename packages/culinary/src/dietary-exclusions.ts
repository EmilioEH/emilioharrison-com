import { DIETARY_FOOD_LISTS, type DietaryFoodList } from './dietary-foods'
import { ingredientKey, singularize } from './ingredient-names'
import type { DietaryCategory } from './types'

const TYPED_ONLY = new Set(['sesame'])

function splitList(text: string | undefined): string[] {
  return (text ?? '').split(',').map((entry) => entry.trim().replace(/\s+/g, ' ')).filter(Boolean)
}

/** The diets and allergies offered in Settings. */
export const DIETARY_CATEGORIES: readonly DietaryCategory[] = DIETARY_FOOD_LISTS.filter(
  (list) => !TYPED_ONLY.has(list.id),
).map((list) => ({ id: list.id, label: list.label, keywords: splitList(list.foods) }))

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function anyOf(phrases: readonly string[], flags = ''): RegExp {
  return new RegExp(`\\b(?:${phrases.join('|')})\\b`, flags)
}

/** Lower case, no accents or hyphens, singular words. Keeps punctuation that separates foods. */
function plain(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[,;()[\]/+&]/g, ' , ')
    .replace(/[^a-z0-9, ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(singularize)
    .join(' ')
    .replace(/\bgf\b/g, 'gluten free')
}

interface CompiledList {
  id: string
  foods: RegExp
  lookalikes: RegExp | null
  /** "gluten free" and the like. */
  free: RegExp
  /** The allergen's own name. "Soy-free soy sauce" still says soy, so it still gets a label. */
  ownName: RegExp
  /** Vegan or vegetarian wording that rules it out. */
  plantBased: RegExp | null
}

const PLANT_BASED = {
  vegan: anyOf(['vegan', 'plant based']),
  vegetarian: anyOf(['vegan', 'plant based', 'vegetarian', 'veggie', 'meatless']),
}
/** "Gluten-free if needed" means the recipe itself isn't. */
const ONLY_IF_NEEDED = anyOf(['if', 'optional', 'optionally', 'preferably', 'needed', 'regular'])

function compile(list: DietaryFoodList): CompiledList {
  const freeWords = splitList(list.freeWords)
  const freePhrases = freeWords.map((word) => (word.startsWith('non') ? word : `${word} (?:free|less)`))
  if (freeWords.includes('egg')) freePhrases.push('eggless')
  return {
    id: list.id,
    foods: anyOf(splitList(list.foods).map((food) => escapeRegExp(plain(food)))),
    lookalikes: list.lookalikes ? anyOf(list.lookalikes, 'g') : null,
    free: anyOf(freePhrases, 'g'),
    ownName: anyOf([...list.label.toLowerCase().split(' ').map(singularize), 'creamer']),
    plantBased: list.absentIn ? PLANT_BASED[list.absentIn] : null,
  }
}

const COMPILED = new Map(DIETARY_FOOD_LISTS.map((list) => [list.id, compile(list)]))

/** Every name for each list, so "Wheat", "gluten-free" and "Gluten" all mean the same. */
const LISTS_BY_NAME = new Map<string, string[]>()
for (const list of DIETARY_FOOD_LISTS) {
  const names = [list.id, list.label, ...splitList(list.aliases)].map(plain)
  for (const name of new Set(names)) {
    LISTS_BY_NAME.set(name, [...(LISTS_BY_NAME.get(name) ?? []), list.id])
  }
}

function listsNamed(raw: string): string[] {
  const name = plain(raw).replace(/ (?:free|allergy|intolerance)$/, '').replace(/^(?:no|contain) /, '')
  return LISTS_BY_NAME.get(name) ?? []
}

function containsFood(name: string, list: CompiledList): boolean {
  const text = list.lookalikes ? name.replace(list.lookalikes, ' ') : name
  // Each food in "milk or almond milk" or "chicken (with cashews)" is judged by itself.
  return text
    .replace(/\bhalf and half\b/g, 'halfandhalf')
    .split(/,| or | and | with | plus /)
    .some((part) => {
      const rest = part.replace(list.free, ' ')
      if (!list.foods.test(rest)) return false
      if (ONLY_IF_NEEDED.test(part)) return true
      if (list.plantBased?.test(part)) return false
      return rest === part || list.ownName.test(rest)
    })
}

const SAYS_FREE = /^no |\bfree$/

const MAX_REMEMBERED = 20_000
const remembered = new Map<string, ReadonlySet<string>>()

/** Which lists a food is on. Remembered, because the same names come back for every recipe. */
function listsContaining(raw: string): ReadonlySet<string> {
  const known = remembered.get(raw)
  if (known) return known
  const name = plain(raw)
  const found = new Set<string>()
  for (const list of COMPILED.values()) if (containsFood(name, list)) found.add(list.id)
  if (remembered.size >= MAX_REMEMBERED) remembered.clear()
  remembered.set(raw, found)
  return found
}

/** Matches a food someone typed in Settings themselves, like "cilantro". */
function typedFoodMatcher(exclusion: string): (raw: string) => boolean {
  const word = ingredientKey(plain(exclusion).replace(/,/g, ' ')) || plain(exclusion)
  if (!word) return () => false
  const present = anyOf([escapeRegExp(word)])
  const absent = anyOf([`${escapeRegExp(word)} free`], 'g')
  return (raw) => present.test(plain(raw).replace(absent, ' '))
}

/**
 * Returns the household exclusions that a recipe's ingredients, tags or AI allergen notes mention.
 * Supports the categories in Settings, other common names for them ("wheat", "lactose", "nuts"),
 * and any food typed by hand (e.g. `cilantro`).
 *
 * An empty answer means "nothing spotted", never "safe": names can be unclear, and a recipe without
 * ingredients can't be checked at all (see `canCheckDiet`). Screens must not present it as safe.
 */
export function matchDietaryExclusions(
  ingredientNames: readonly string[],
  tags: readonly string[],
  exclusions: readonly string[],
  allergens: readonly string[] = [],
): string[] {
  if (exclusions.length === 0) return []

  const matched: string[] = []
  const seen = new Set<string>()

  for (const rawExclusion of exclusions) {
    const exclusion = rawExclusion.trim()
    const lookup = exclusion.toLowerCase()
    if (!exclusion || seen.has(lookup)) continue

    const listIds = listsNamed(exclusion)
    let hit: boolean
    if (listIds.length > 0) {
      const onList = (raw: string) => {
        const found = listsContaining(raw)
        return listIds.some((id) => found.has(id))
      }
      const names = (raw: string) => listsNamed(raw).some((id) => listIds.includes(id))
      const isFreeTag = (tag: string) => SAYS_FREE.test(plain(tag)) && names(tag)
      const foodTags = tags.some(isFreeTag) ? [] : tags
      hit =
        ingredientNames.some(onList) ||
        allergens.some((allergen) => !SAYS_FREE.test(plain(allergen)) && names(allergen)) ||
        foodTags.some((tag) => onList(tag) || names(tag))
    } else {
      const mentions = typedFoodMatcher(exclusion)
      hit =
        ingredientNames.some(mentions) ||
        tags.some(mentions) ||
        allergens.some((allergen) => allergen.trim().toLowerCase() === lookup)
    }

    if (hit) {
      seen.add(lookup)
      matched.push(exclusion)
    }
  }

  return matched
}

/** False when a recipe has no ingredients to look at, so a missing label says nothing at all. */
export function canCheckDiet(ingredientNames: readonly string[]): boolean {
  return ingredientNames.some((name) => name.trim().length > 0)
}
