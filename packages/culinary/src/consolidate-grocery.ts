import { DEFAULT_AISLE_ORDER, classifyAisle } from './aisles'
import { usableGroceryItems } from './grocery-items'
import { ingredientKey } from './ingredient-names'
import { amountMeasure } from './ingredient-parse'
import { isPantryStapleItem } from './pantry-staples'
import { roundQuantity } from './servings-scale'
import { bestDisplayUnit, convert, formatQuantity, normalizeUnit, unitLabel } from './units'
import { gramsPerCup as findGramsPerCup } from './ingredient-weights'
import type {
  GroceryItem,
  GrocerySourceBreakdown,
  IngredientItem,
  RecipeDoc,
  UnitFamily,
} from './types'

interface MeasuredContribution {
  qty: number
  unitId: string
  system?: 'us' | 'metric'
}

interface IngredientBucket {
  key: string
  displayName: string
  hasPluralDisplay: boolean
  aisle: string
  volumes: MeasuredContribution[]
  weights: MeasuredContribution[]
  counts: Map<string, number>
  others: string[]
  sourceRecipeIds: string[]
  sourceBreakdown: GrocerySourceBreakdown[]
}

const ALREADY_PLURAL_OR_UNCOUNTABLE = new Set([
  'greens',
  'grits',
  'oats',
  'chives',
  'herbs',
  'beans',
  'peas',
  'lentils',
  'noodles',
  'breadcrumbs',
])

function pluralizeDisplayName(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return name
  const last = parts[parts.length - 1]
  const lower = last.toLowerCase()
  if (!lower || ALREADY_PLURAL_OR_UNCOUNTABLE.has(lower)) return name
  if (lower.endsWith('s') && !lower.endsWith('ss')) return name
  let plural = last
  if (/(?:ch|sh|x|z|s)$/.test(lower) || /(?:tomato|potato)$/.test(lower)) {
    plural = `${last}es`
  } else if (/[^aeiou]y$/.test(lower)) {
    plural = `${last.slice(0, -1)}ies`
  } else {
    plural = `${last}s`
  }
  parts[parts.length - 1] = plural
  return parts.join(' ')
}

function legacyCategoryLookup(recipe: RecipeDoc): Map<string, string> {
  const byKey = new Map<string, string>()
  for (const s of recipe.structuredIngredients ?? []) {
    const key = ingredientKey(s.name)
    const category = String(s.category ?? '').trim()
    if (key && category && !byKey.has(key)) byKey.set(key, category)
  }
  return byKey
}

export function extractItemsForRecipe(recipe: RecipeDoc): Array<{ item: IngredientItem; legacyCategory?: string }> {
  if (recipe.cookingLayout && recipe.cookingLayout.ingredientGroups.length > 0) {
    return recipe.cookingLayout.ingredientGroups.flatMap((group) =>
      group.items.filter((item) => !item.madeIn).map((item) => ({ item })),
    )
  }
  const categories = legacyCategoryLookup(recipe)
  return (recipe.ingredients ?? []).map((item) => ({
    item,
    legacyCategory: categories.get(ingredientKey(item.name)),
  }))
}

function resolveMeasurement(item: IngredientItem): {
  quantity?: number
  unitId?: string
  family?: UnitFamily
  system?: 'us' | 'metric'
  fallbackText?: string
} {
  if (typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity > 0) {
    const norm = item.unit ? normalizeUnit(item.unit) : normalizeUnit('piece')
    const unitId = norm.id ?? (item.unit ? item.unit.trim().toLowerCase() : 'piece')
    const family = norm.family ?? (item.unit ? undefined : 'count')
    const system =
      unitId === 'tsp' || unitId === 'tbsp' || unitId === 'cup' || unitId === 'floz' || unitId === 'pint' || unitId === 'quart' || unitId === 'gallon' || unitId === 'oz' || unitId === 'lb'
        ? 'us'
        : unitId === 'ml' || unitId === 'l' || unitId === 'g' || unitId === 'kg'
          ? 'metric'
          : undefined
    return { quantity: item.quantity, unitId, family, system }
  }

  const rawAmount = String(item.amount ?? '').trim()
  if (rawAmount) {
    const measure = amountMeasure(rawAmount)
    if (measure.quantity !== undefined && Number.isFinite(measure.quantity) && measure.quantity > 0) {
      const norm = measure.unit ? normalizeUnit(measure.unit) : normalizeUnit('piece')
      const unitId = norm.id ?? 'piece'
      const system =
        unitId === 'tsp' || unitId === 'tbsp' || unitId === 'cup' || unitId === 'floz' || unitId === 'pint' || unitId === 'quart' || unitId === 'gallon' || unitId === 'oz' || unitId === 'lb'
          ? 'us'
          : unitId === 'ml' || unitId === 'l' || unitId === 'g' || unitId === 'kg'
            ? 'metric'
            : undefined
      return { quantity: measure.quantity, unitId, family: norm.family ?? 'count', system }
    }
    return { fallbackText: rawAmount }
  }

  return { fallbackText: '' }
}

function formatAmount(qty: number, unitId?: string): string {
  const rounded = roundQuantity(Math.round(qty * 10000) / 10000)
  const qtyText = formatQuantity(rounded)
  if (!unitId) return qtyText
  const label = unitLabel(unitId, rounded) || (unitId === 'piece' ? '' : unitId)
  return label ? `${qtyText} ${label}`.trim() : qtyText
}

function combineMeasured(
  entries: MeasuredContribution[],
): { quantity: number; unitId: string; amountText: string } {
  const anchor = entries[0]
  let totalInAnchor = 0
  for (const entry of entries) {
    const converted = convert(entry.qty, entry.unitId, anchor.unitId)
    totalInAnchor += converted !== null ? converted : entry.qty
  }
  const cleanTotal = Math.round(totalInAnchor * 10000) / 10000
  const promoted = bestDisplayUnit(cleanTotal, anchor.unitId)
  const rounded = roundQuantity(Math.round(promoted.amount * 10000) / 10000)
  const label = unitLabel(promoted.unit, rounded) || promoted.unit
  const amountText = label ? `${formatQuantity(rounded)} ${label}` : formatQuantity(rounded)
  return { quantity: rounded, unitId: promoted.unit, amountText }
}

function finalizeBucket(bucket: IngredientBucket, householdStaples: readonly string[]): GroceryItem {
  let quantity: number | undefined
  let unit: string | undefined
  let family: UnitFamily | undefined
  let amountText = ''
  let displayName = bucket.displayName

  const hasVolume = bucket.volumes.length > 0
  const hasWeight = bucket.weights.length > 0
  const countEntries = [...bucket.counts.entries()]
  const hasCount = countEntries.length > 0
  const hasOthers = bucket.others.length > 0

  const gramsPerCup = findGramsPerCup(bucket.displayName) ?? findGramsPerCup(bucket.key)

  if (hasVolume && hasWeight && gramsPerCup && !hasCount && !hasOthers) {
    let totalGrams = 0
    for (const v of bucket.volumes) {
      const cups = convert(v.qty, v.unitId, 'cup')
      if (cups !== null) totalGrams += cups * gramsPerCup
    }
    for (const w of bucket.weights) {
      const grams = convert(w.qty, w.unitId, 'g')
      if (grams !== null) totalGrams += grams
    }
    const roundedGrams =
      totalGrams < 100 ? Math.round(totalGrams) : Math.round(totalGrams / 5) * 5
    const promoted = bestDisplayUnit(roundedGrams, 'g')
    const finalQty = roundQuantity(Math.round(promoted.amount * 1000) / 1000)
    const label = unitLabel(promoted.unit, finalQty) || promoted.unit
    quantity = finalQty
    unit = promoted.unit
    family = 'weight'
    amountText = `${formatQuantity(finalQty)} ${label}`
  } else {
    const parts: string[] = []
    const singleGroupCount =
      (hasVolume ? 1 : 0) + (hasWeight ? 1 : 0) + countEntries.length + (hasOthers ? 1 : 0)

    if (hasVolume) {
      const combined = combineMeasured(bucket.volumes)
      parts.push(combined.amountText)
      if (singleGroupCount === 1) {
        quantity = combined.quantity
        unit = combined.unitId
        family = 'volume'
      }
    }
    if (hasWeight) {
      const combined = combineMeasured(bucket.weights)
      parts.push(combined.amountText)
      if (singleGroupCount === 1) {
        quantity = combined.quantity
        unit = combined.unitId
        family = 'weight'
      }
    }
    for (const [countUnit, total] of countEntries) {
      const rounded = roundQuantity(Math.round(total * 10000) / 10000)
      parts.push(formatAmount(rounded, countUnit))
      if (countUnit === 'piece' && rounded > 1 && !bucket.hasPluralDisplay) {
        displayName = pluralizeDisplayName(displayName)
      }
      if (singleGroupCount === 1) {
        quantity = rounded
        unit = countUnit
        family = 'count'
      }
    }
    for (const other of bucket.others) {
      if (other) parts.push(other)
    }

    amountText = parts.filter(Boolean).join(' + ')
  }

  return {
    key: bucket.key,
    name: bucket.key,
    displayName,
    aisle: bucket.aisle,
    ...(quantity !== undefined ? { quantity } : {}),
    ...(unit !== undefined ? { unit } : {}),
    ...(family !== undefined ? { family } : {}),
    amountText,
    sourceRecipeIds: bucket.sourceRecipeIds,
    sourceBreakdown: bucket.sourceBreakdown,
    isPantryStaple: isPantryStapleItem(displayName, householdStaples) || isPantryStapleItem(bucket.key, householdStaples),
    pantrySweepReviewed: false,
    isPantrySkipped: false,
    isChecked: false,
    isManual: false,
  }
}

/**
 * Deterministically derives a unit-normalized, aisle-grouped grocery list from planned meals.
 * Skips meals marked `isCooked`, scales every meal by `servingsMultiplier`, supports both
 * `cookingLayout` and legacy recipes, and bridges volume + weight via the USDA density table.
 */
export function consolidateGroceryList(
  meals: ReadonlyArray<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }>,
  opts: { householdStaples: readonly string[] },
): GroceryItem[] {
  const buckets = new Map<string, IngredientBucket>()

  for (const meal of meals) {
    if (meal.isCooked) continue
    const multiplier =
      typeof meal.servingsMultiplier === 'number' &&
      Number.isFinite(meal.servingsMultiplier) &&
      meal.servingsMultiplier > 0
        ? meal.servingsMultiplier
        : 1

    const entries = extractItemsForRecipe(meal.recipe)
    for (const { item, legacyCategory } of entries) {
      const rawName = String(item.name ?? '').trim()
      if (!rawName) continue

      const key = ingredientKey(rawName) || rawName.toLowerCase()
      const aisle = classifyAisle(rawName, item.aisle ?? legacyCategory)
      const displayCandidate = rawName.toLowerCase()
      const isPluralCandidate =
        displayCandidate.endsWith('s') && !displayCandidate.endsWith('ss') && displayCandidate.length > 3

      let bucket = buckets.get(key)
      if (!bucket) {
        bucket = {
          key,
          displayName: displayCandidate,
          hasPluralDisplay: isPluralCandidate,
          aisle,
          volumes: [],
          weights: [],
          counts: new Map(),
          others: [],
          sourceRecipeIds: [],
          sourceBreakdown: [],
        }
        buckets.set(key, bucket)
      } else {
        if (bucket.aisle === 'Other' && aisle !== 'Other') {
          bucket.aisle = aisle
        }
        if (isPluralCandidate && !bucket.hasPluralDisplay) {
          bucket.displayName = displayCandidate
          bucket.hasPluralDisplay = true
        }
      }

      const measured = resolveMeasurement(item)
      let contributionText = ''

      if (measured.quantity !== undefined && measured.unitId) {
        const scaledQty = measured.quantity * multiplier
        contributionText = formatAmount(scaledQty, measured.unitId)

        if (measured.family === 'volume') {
          bucket.volumes.push({ qty: scaledQty, unitId: measured.unitId, system: measured.system })
        } else if (measured.family === 'weight') {
          bucket.weights.push({ qty: scaledQty, unitId: measured.unitId, system: measured.system })
        } else {
          const prev = bucket.counts.get(measured.unitId) ?? 0
          bucket.counts.set(measured.unitId, prev + scaledQty)
        }
      } else if (measured.fallbackText) {
        contributionText = measured.fallbackText
        if (!bucket.others.includes(measured.fallbackText)) {
          bucket.others.push(measured.fallbackText)
        }
      }

      if (!bucket.sourceRecipeIds.includes(meal.recipe.id)) {
        bucket.sourceRecipeIds.push(meal.recipe.id)
      }
      bucket.sourceBreakdown.push({
        recipeId: meal.recipe.id,
        recipeTitle: meal.recipe.title,
        amountText: contributionText,
      })
    }
  }

  const aisleIndex = new Map(DEFAULT_AISLE_ORDER.map((a, idx) => [a, idx]))
  return [...buckets.values()]
    .map((bucket) => finalizeBucket(bucket, opts.householdStaples))
    .sort((a, b) => {
      const aRank = aisleIndex.get(a.aisle) ?? DEFAULT_AISLE_ORDER.length
      const bRank = aisleIndex.get(b.aisle) ?? DEFAULT_AISLE_ORDER.length
      if (aRank !== bRank) return aRank - bRank
      return a.displayName.localeCompare(b.displayName)
    })
}

function addedBreakdownDeltaText(
  prev: readonly GrocerySourceBreakdown[],
  next: readonly GrocerySourceBreakdown[],
): string | undefined {
  const remaining = new Map<string, number>()
  for (const src of prev) {
    const id = `${src.recipeId}\0${src.amountText}`
    remaining.set(id, (remaining.get(id) ?? 0) + 1)
  }
  const added: GrocerySourceBreakdown[] = []
  for (const src of next) {
    const id = `${src.recipeId}\0${src.amountText}`
    const count = remaining.get(id) ?? 0
    if (count > 0) {
      remaining.set(id, count - 1)
    } else {
      added.push(src)
    }
  }
  if (added.length === 1 && added[0].amountText.trim()) {
    return `+${added[0].amountText.trim()}`
  }
  return undefined
}

function toGramsWithDensity(
  quantity: number,
  unit: string,
  family: UnitFamily,
  gramsPerCup: number,
): number | null {
  if (family === 'weight') return convert(quantity, unit, 'g')
  if (family === 'volume') {
    const cups = convert(quantity, unit, 'cup')
    return cups !== null ? cups * gramsPerCup : null
  }
  return null
}

function quantityDelta(prev: GroceryItem, next: GroceryItem): { increased: boolean; deltaText?: string } {
  const hasPrevQty = typeof prev.quantity === 'number' && Number.isFinite(prev.quantity)
  const hasNextQty = typeof next.quantity === 'number' && Number.isFinite(next.quantity)

  if (hasPrevQty && hasNextQty) {
    if (prev.unit === next.unit) {
      const diff = next.quantity! - prev.quantity!
      if (diff > 1e-6) {
        return { increased: true, deltaText: `+${formatAmount(diff, next.unit)}` }
      }
      return { increased: false }
    }

    if (prev.unit && next.unit && prev.family && prev.family === next.family) {
      const prevInNext = convert(prev.quantity!, prev.unit, next.unit)
      if (prevInNext !== null) {
        const diff = next.quantity! - prevInNext
        if (diff > 1e-6) {
          return { increased: true, deltaText: `+${formatAmount(diff, next.unit)}` }
        }
        return { increased: false }
      }
    }

    const gramsPerCup = findGramsPerCup(next.displayName ?? next.key) ?? findGramsPerCup(next.key)
    if (
      gramsPerCup &&
      prev.unit &&
      next.unit &&
      prev.family &&
      next.family &&
      ((prev.family === 'volume' && next.family === 'weight') ||
        (prev.family === 'weight' && next.family === 'volume'))
    ) {
      const prevGrams = toGramsWithDensity(prev.quantity!, prev.unit, prev.family, gramsPerCup)
      const nextGrams = toGramsWithDensity(next.quantity!, next.unit, next.family, gramsPerCup)
      if (prevGrams !== null && nextGrams !== null) {
        const diffGrams = nextGrams - prevGrams
        if (diffGrams > 0.5) {
          const roundedGrams =
            diffGrams < 100 ? Math.round(diffGrams) : Math.round(diffGrams / 5) * 5
          if (next.family === 'weight') {
            const diffInNext = convert(roundedGrams, 'g', next.unit)
            if (diffInNext !== null) {
              return { increased: true, deltaText: `+${formatAmount(diffInNext, next.unit)}` }
            }
          }
          return { increased: true, deltaText: `+${formatAmount(roundedGrams, 'g')}` }
        }
        return { increased: false }
      }
    }
  }

  // Fallback for mixed/unbridged items or incomparable unit families: uncheck when new sources
  // were added to an item (or when amountText changed alongside a newly added recipeId).
  const hasAddedSource = next.sourceBreakdown.length > prev.sourceBreakdown.length
  const hasNewRecipeWithAmountChange =
    next.amountText !== prev.amountText &&
    next.sourceRecipeIds.some((id) => !prev.sourceRecipeIds.includes(id))
  if (hasAddedSource || hasNewRecipeWithAmountChange) {
    const deltaText = addedBreakdownDeltaText(prev.sourceBreakdown, next.sourceBreakdown)
    return { increased: true, ...(deltaText ? { deltaText } : {}) }
  }

  return { increased: false }
}

function sourcesEqual(
  a: readonly GrocerySourceBreakdown[],
  b: readonly GrocerySourceBreakdown[],
): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].recipeId !== b[i].recipeId ||
      a[i].recipeTitle !== b[i].recipeTitle ||
      a[i].amountText !== b[i].amountText
    ) {
      return false
    }
  }
  return true
}

function itemsEqual(a: GroceryItem, b: GroceryItem): boolean {
  return (
    a.displayName === b.displayName &&
    a.aisle === b.aisle &&
    a.quantity === b.quantity &&
    a.unit === b.unit &&
    a.family === b.family &&
    a.amountText === b.amountText &&
    a.isPantryStaple === b.isPantryStaple &&
    a.pantrySweepReviewed === b.pantrySweepReviewed &&
    a.isPantrySkipped === b.isPantrySkipped &&
    a.isChecked === b.isChecked &&
    a.isStoreOptimized === b.isStoreOptimized &&
    a.planSignature === b.planSignature &&
    a.addedDeltaText === b.addedDeltaText &&
    a.sourceRecipeIds.length === b.sourceRecipeIds.length &&
    a.sourceRecipeIds.every((id, idx) => id === b.sourceRecipeIds[idx]) &&
    sourcesEqual(a.sourceBreakdown, b.sourceBreakdown)
  )
}

/**
 * Merges freshly derived grocery items into the previously persisted map without losing shopper
 * work: preserves `manual:*` rows, pantry-sweep decisions, and valid check-offs. When an already-
 * checked item's needed quantity grows, resets `isChecked: false` and sets `addedDeltaText`.
 * Rows without a name (see `usableGroceryItems`) are cleaned out.
 */
export function mergeGroceryItemsByKey(
  previous: Record<string, GroceryItem> | undefined,
  derived: readonly GroceryItem[],
): {
  nextItemsByKey: Record<string, GroceryItem>
  changedKeys: string[]
  removedKeys: string[]
} {
  const prev = usableGroceryItems(previous)
  const nextItemsByKey: Record<string, GroceryItem> = {}
  const changedKeys: string[] = []
  const removedKeys: string[] = []

  // Preserve manual items verbatim.
  for (const [key, item] of Object.entries(prev)) {
    if (key.startsWith('manual:') || item.isManual) {
      nextItemsByKey[key] = item
    }
  }

  for (const item of derived) {
    const prevItem = prev[item.key]

    if (!prevItem) {
      nextItemsByKey[item.key] = item
      changedKeys.push(item.key)
      continue
    }

    const { increased, deltaText } = quantityDelta(prevItem, item)
    const shouldUncheck = prevItem.isChecked && increased
    const isChecked = shouldUncheck ? false : prevItem.isChecked
    const addedDeltaText = shouldUncheck
      ? deltaText
      : !isChecked && prevItem.addedDeltaText && !increased
        ? prevItem.quantity === item.quantity
          ? prevItem.addedDeltaText
          : undefined
        : undefined

    const merged: GroceryItem = {
      ...item,
      pantrySweepReviewed: prevItem.pantrySweepReviewed,
      isPantrySkipped: prevItem.isPantrySkipped,
      isChecked,
      isManual: false,
      ...(addedDeltaText ? { addedDeltaText } : {}),
    }

    nextItemsByKey[item.key] = merged
    if (!itemsEqual(prevItem, merged)) {
      changedKeys.push(item.key)
    }
  }

  for (const key of Object.keys(previous ?? {})) {
    if (!(key in nextItemsByKey)) removedKeys.push(key)
  }

  return { nextItemsByKey, changedKeys, removedKeys }
}
