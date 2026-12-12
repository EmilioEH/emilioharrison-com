import type { ShoppableIngredient } from './types'
import {
  categorizeShoppableIngredients,
  groceryItemKey,
  mergeShoppableIngredients,
} from './grocery-logic'
import { groceryUnitLabel } from './grocery-utils'
import { formatQuantity, normalizeUnit } from './units'

export interface GroceryCategory {
  name: string
  items: ShoppableIngredient[]
}

/**
 * The number to print on a grocery row, as something you can actually buy.
 *
 * Counts are bought whole: half a lemon or 1.5 cans of chickpeas is one lemon and two cans at the
 * store, so they round up. Measures (cups, pounds) keep their fraction, written the way a cook
 * writes it — "⅓" rather than the "0.33" the list used to print.
 */
export function shoppableAmount(amount: number, unit: string | null | undefined): number {
  if (!(amount > 0)) return 0
  const text = String(unit ?? '').trim()
  const { id, family } = normalizeUnit(text)
  const isCount = !text || family === 'count' || (!id && /^(unit|units)$/i.test(text))
  // The small allowance stops float noise (2.0000001) from rounding up to 3.
  return isCount ? Math.max(1, Math.ceil(amount - 0.01)) : amount
}

/** "2", "⅓", "1½" — or empty when the row has no number ("salt, to taste"). */
export function shoppableAmountLabel(amount: number, unit: string | null | undefined): string {
  const value = shoppableAmount(amount, unit)
  return value > 0 ? formatQuantity(value) : ''
}

/** One row as a line of text: "2 cans chickpeas", "⅓ cup olive oil", "dill, to taste". */
export function groceryLineText(item: ShoppableIngredient): string {
  const count = shoppableAmount(item.purchaseAmount, item.purchaseUnit)
  const amount = shoppableAmountLabel(item.purchaseAmount, item.purchaseUnit)
  const unit = groceryUnitLabel(item.purchaseUnit, count).trim()
  // With no number, the "unit" is a manner ("to taste", "a pinch"): it reads after the name.
  if (!amount) return unit ? `${item.name}, ${unit}` : item.name
  return [amount, unit, item.name].filter(Boolean).join(' ')
}

/**
 * What the list shows by default: hidden rows (archived, skipped this week) dropped, rows for the
 * same item combined, grouped into aisles in the fixed category order.
 */
export function buildGroceryView(ingredients: readonly ShoppableIngredient[]): GroceryCategory[] {
  const visible = ingredients.filter((i) => !i.archivedAt && !i.unneededThisWeek)
  return categorizeShoppableIngredients(mergeShoppableIngredients(visible))
}

/**
 * The list as text for pasting into a curbside order, matching what's on screen: aisle headers,
 * combined rows, shoppable amounts, scaled to the week's servings (the caller passes the same
 * ingredients the screen renders), and nothing already ticked off.
 */
export function groceryListText(
  categories: readonly GroceryCategory[],
  checkedKeys: ReadonlySet<string> = new Set(),
): string {
  const sections: string[] = []
  for (const category of categories) {
    const lines = category.items
      .filter((item) => !checkedKeys.has(groceryItemKey(item)))
      .map((item) => `- ${groceryLineText(item)}`)
    if (lines.length > 0) sections.push(`${category.name}\n${lines.join('\n')}`)
  }
  return sections.join('\n\n')
}
