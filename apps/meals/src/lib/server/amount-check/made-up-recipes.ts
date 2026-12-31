import { ingredientFromLine, type IngredientItem } from '@emilio/culinary'
import { asCleanedUp } from './clean-up'
import type { SavedRecipe } from './evidence'

/** Made-up recipes for the tests. `lines` are as printed; they go through the clean-up as it ran. */
export interface MadeUp {
  lines?: string[]
  rows?: IngredientItem[]
  shopping?: Array<[amount: number, unit: string, name: string]>
  steps?: string[]
  olderCopy?: string[]
  copiedAt?: string
  extra?: Partial<SavedRecipe>
}

export const cleanedUp = (lines: readonly string[]): IngredientItem[] =>
  lines.map((line) => ingredientFromLine(asCleanedUp(line)))

export function madeUpRecipe({ lines = [], rows, shopping, steps, olderCopy, copiedAt, extra }: MadeUp): SavedRecipe {
  return {
    id: 'soup',
    familyId: 'fam',
    title: 'Made-up soup',
    createdAt: '2026-03-01T00:00:00.000Z',
    ingredients: rows ?? cleanedUp(lines),
    steps: steps ?? ['Cook it all.'],
    ...(shopping
      ? {
          structuredIngredients: shopping.map(([amount, unit, name]) => ({
            original: '', amount, unit, name, category: 'Other',
          })),
        }
      : {}),
    ...(olderCopy
      ? {
          previousVersion: {
            savedAt: copiedAt ?? '2026-07-20T00:00:00.000Z',
            data: { ingredients: olderCopy.map((name) => ({ name, amount: '' })) },
          },
        }
      : {}),
    ...extra,
  }
}
