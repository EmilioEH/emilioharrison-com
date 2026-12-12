import { isBareCount } from '../grocery-logic'
import { nameForCount, readableAmountText } from '../grocery-names'
import { parseIngredientLine } from '../ingredient-parse'
import { ingredientKey } from '../ingredient-names'
import { normalizeUnit } from '../units'

// A clean-up pass over what the model returns, run before the list is saved. The prompt asks for
// all of this, but a prompt is a request, not a guarantee: these are the mistakes the live list
// actually showed (Dec 2026) and each one is cheap to put right without another AI call.
//
// Pure and free of Cloudflare/Firestore imports so the VM worker runs it too (via grocery-core).

interface Source {
  recipeId: string
  recipeTitle: string
  originalAmount: string
}

export interface GeneratedGroceryItem {
  name: string
  purchaseAmount: number
  purchaseUnit: string
  category: string
  sources: Source[]
}

/** Names that say what kind of thing, not which thing — nobody can shop for "cheese". */
const GENERIC_NAMES = new Set([
  'cheese',
  'shredded cheese',
  'meat',
  'ground meat',
  'lean ground meat',
  'herbs',
  'fresh herbs',
  'spices',
  'vegetables',
  'veggies',
  'produce',
  'protein',
])

function coerce(raw: unknown): GeneratedGroceryItem | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = String(r.name ?? '').trim()
  if (!name) return null
  const amount = Number(r.purchaseAmount)
  const sources = Array.isArray(r.sources)
    ? (r.sources as Record<string, unknown>[])
        .filter((s) => s && typeof s === 'object')
        .map((s) => ({
          recipeId: String(s.recipeId ?? ''),
          recipeTitle: String(s.recipeTitle ?? ''),
          originalAmount: readableAmountText(String(s.originalAmount ?? '')),
        }))
    : []
  return {
    name,
    purchaseAmount: Number.isFinite(amount) && amount > 0 ? amount : 0,
    purchaseUnit: String(r.purchaseUnit ?? '').trim(),
    category: String(r.category ?? 'Other'),
    sources,
  }
}

function isCountUnit(unit: string): boolean {
  return isBareCount(unit) || normalizeUnit(unit).family === 'count'
}

/**
 * "Fresh Herbs (Parsley, Thyme, Dill)" or "Herbs: parsley, thyme and dill" — several things in
 * one row. Returns the separate names, or null when the row is one thing. "Cheese (cheddar or
 * jack)" is a choice, not a list, and stays whole.
 */
function lumpedNames(name: string): { head: string; items: string[] } | null {
  const match = /^([^(:]+?)\s*(?:\(([^)]*)\)|:\s*(.+))\s*$/.exec(name)
  if (!match) return null
  const head = match[1].trim()
  const inner = (match[2] ?? match[3] ?? '').trim()
  if (/\bor\b/i.test(inner)) return null
  const items = inner
    .split(/\s*,\s*|\s+and\s+|\s*&\s*/i)
    .map((s) => s.replace(/^and\s+/i, '').trim())
    .filter(Boolean)
  return items.length >= 2 ? { head, items } : null
}

function mentions(source: Source, item: string): boolean {
  const key = ingredientKey(item)
  return key !== '' && ingredientKey(source.originalAmount).includes(key)
}

/** One row per item. A lumped row is split, each part keeping only the recipes that named it. */
function splitLumped(item: GeneratedGroceryItem): GeneratedGroceryItem[] {
  const lumped = lumpedNames(item.name)
  if (!lumped) return [item]
  const fresh = /\bfresh\b/i.test(lumped.head)
  const share = item.purchaseAmount / lumped.items.length
  return lumped.items.map((part) => {
    const named = item.sources.filter((s) => mentions(s, part))
    return {
      ...item,
      name: fresh && !/\bfresh\b/i.test(part) ? `fresh ${part.toLowerCase()}` : part.toLowerCase(),
      purchaseAmount:
        item.purchaseAmount > 0 && isCountUnit(item.purchaseUnit)
          ? Math.max(1, Math.round(share))
          : share,
      sources: named.length > 0 ? named : item.sources,
    }
  })
}

/**
 * Bunches are not added up like cups. The live list turned "½ cup celery" + "3 celery" into "4
 * bunches celery" — the model summed the numbers and called the total bunches. A bunch of celery
 * is ~8 stalks and a bunch of herbs ~2 cups chopped, so this estimates the bunches the recipes can
 * actually use and never prints more. It only ever lowers the number.
 */
function bunchesNeeded(sources: Source[]): number {
  let explicit = 0
  let fraction = 0
  for (const source of sources) {
    const parsed = parseIngredientLine(source.originalAmount)
    const q = parsed.quantity ?? 0
    const unit = parsed.unit ?? ''
    if (unit === 'bunch') explicit += Math.ceil(q || 1)
    else if (unit === 'cup') fraction += q / 2
    else if (unit === 'stalk' || unit === 'piece' || (!unit && q > 0)) fraction += q / 8
    else if (unit === 'tbsp' || unit === 'tsp' || unit === 'sprig' || unit === 'leaf')
      fraction += 0.1
    else fraction += 0.5
  }
  return Math.max(1, explicit + Math.ceil(fraction - 0.001))
}

/**
 * A generic name ("cheese", "lean ground meat") replaced by the recipes' own wording when every
 * recipe that asked for it used the same, more specific words ("sharp cheddar cheese").
 */
function specificName(item: GeneratedGroceryItem): string {
  const generic = item.name.toLowerCase().replace(/\s+/g, ' ').trim()
  if (!GENERIC_NAMES.has(generic) || item.sources.length === 0) return item.name
  const candidates = new Set(
    item.sources.map((s) => {
      const parsed = parseIngredientLine(s.originalAmount)
      return String(parsed.name || '')
        .toLowerCase()
        .replace(/\b(shredded|grated|crumbled|freshly)\b/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    }),
  )
  if (candidates.size !== 1) return item.name
  const [candidate] = [...candidates]
  if (!candidate || GENERIC_NAMES.has(candidate) || candidate === generic) return item.name
  return candidate
}

function tidyOne(item: GeneratedGroceryItem): GeneratedGroceryItem {
  let { purchaseAmount } = item
  const unitId = normalizeUnit(item.purchaseUnit).id

  if (unitId === 'bunch' && purchaseAmount > 0) {
    purchaseAmount = Math.min(purchaseAmount, bunchesNeeded(item.sources))
  }
  if (purchaseAmount > 0) {
    // Counts are bought whole; measures keep a cook's fraction without float noise.
    purchaseAmount = isCountUnit(item.purchaseUnit)
      ? Math.max(1, Math.ceil(purchaseAmount - 0.01))
      : Math.round(purchaseAmount * 100) / 100
  }

  let name = specificName(item)
  if (isBareCount(item.purchaseUnit) && purchaseAmount > 0)
    name = nameForCount(name, purchaseAmount)

  return { ...item, name, purchaseAmount }
}

/** The model's grocery rows, made shoppable: one item per row, specific names, whole counts. */
export function tidyGeneratedGroceryItems(raw: readonly unknown[]): GeneratedGroceryItem[] {
  return raw
    .map(coerce)
    .filter((i): i is GeneratedGroceryItem => i !== null)
    .flatMap(splitLumped)
    .map(tidyOne)
}
