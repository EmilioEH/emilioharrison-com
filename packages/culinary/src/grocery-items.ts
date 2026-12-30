import type { GroceryItem } from './types'

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * Returns only the grocery rows a person could read, with any missing details filled in.
 *
 * A check mark made with no signal is saved later as "row X is checked". If row X was removed in
 * the meantime, the database creates a new row holding only the check mark, with no name. Those
 * leftovers must never reach the screen or the list builder, which expect complete rows.
 */
export function usableGroceryItems(
  itemsByKey: Record<string, GroceryItem> | null | undefined,
): Record<string, GroceryItem> {
  const out: Record<string, GroceryItem> = {}
  for (const [key, row] of Object.entries(itemsByKey ?? {})) {
    const displayName = text(row?.displayName)
    if (!displayName) continue
    out[key] = {
      ...row,
      key: text(row.key) || key,
      name: text(row.name) || displayName.toLowerCase(),
      aisle: text(row.aisle) || 'Other',
      amountText: typeof row.amountText === 'string' ? row.amountText : '',
      sourceRecipeIds: Array.isArray(row.sourceRecipeIds) ? row.sourceRecipeIds : [],
      sourceBreakdown: Array.isArray(row.sourceBreakdown) ? row.sourceBreakdown : [],
      isPantryStaple: row.isPantryStaple === true,
      pantrySweepReviewed: row.pantrySweepReviewed === true,
      isPantrySkipped: row.isPantrySkipped === true,
      isChecked: row.isChecked === true,
      isManual: row.isManual === true,
    }
  }
  return out
}
