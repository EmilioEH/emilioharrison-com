import type { RecipeDoc, RecipeIndexEntry } from './types'

function dedupeStrings(values: readonly string[] | undefined): string[] {
  if (!values?.length) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of values) {
    const trimmed = String(raw ?? '').trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(trimmed)
  }
  return out
}

/**
 * Builds the compact `RecipeIndexEntry` stored in `families/{familyId}/meta/recipeIndex`
 * without `undefined` fields (Firestore-safe). Shared by `sync-index.ts`,
 * `services/recipe-worker`, and `recipe-mutations.ts`.
 */
export function buildRecipeIndexEntry(recipe: RecipeDoc): RecipeIndexEntry {
  const layout = recipe.cookingLayout
  const hasCookingLayout = Boolean(
    layout && layout.ingredientGroups.length > 0 && layout.stepPhases.length > 0,
  )

  const imageUrl = recipe.images?.[0] ?? recipe.finishedImage ?? recipe.sourceImage
  const activeMinutes =
    typeof layout?.activeMinutes === 'number' && Number.isFinite(layout.activeMinutes)
      ? layout.activeMinutes
      : typeof recipe.prepTime === 'number' && Number.isFinite(recipe.prepTime)
        ? recipe.prepTime
        : undefined

  const fallbackTotal =
    (typeof recipe.prepTime === 'number' && Number.isFinite(recipe.prepTime) ? recipe.prepTime : 0) +
    (typeof recipe.cookTime === 'number' && Number.isFinite(recipe.cookTime) ? recipe.cookTime : 0)
  const hasTopLevelTimes =
    (typeof recipe.prepTime === 'number' && Number.isFinite(recipe.prepTime)) ||
    (typeof recipe.cookTime === 'number' && Number.isFinite(recipe.cookTime))
  const totalMinutes =
    typeof layout?.totalMinutes === 'number' && Number.isFinite(layout.totalMinutes)
      ? layout.totalMinutes
      : hasTopLevelTimes
        ? fallbackTotal
        : undefined

  const equipment = dedupeStrings(
    layout?.equipment?.length ? layout.equipment : recipe.equipment,
  )
  const tags = dedupeStrings(layout?.tags?.length ? layout.tags : recipe.tags)
  const rawIngredients = hasCookingLayout
    ? layout!.ingredientGroups.flatMap((group) => group.items.map((item) => item.name))
    : (recipe.ingredients ?? []).map((item) => item.name)
  const ingredientNames = dedupeStrings(rawIngredients.map((name) => name.toLowerCase()))
  const allergens = dedupeStrings(layout?.allergens)

  const normalizationStatus =
    recipe.normalizationStatus ?? (hasCookingLayout ? 'complete' : 'idle')
  const updatedAt = recipe.updatedAt ?? recipe.normalizedAt ?? recipe.createdAt ?? ''

  return {
    id: recipe.id,
    title: recipe.title,
    ...(recipe.thumbUrl ? { thumbUrl: recipe.thumbUrl } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    ...(activeMinutes !== undefined ? { activeMinutes } : {}),
    ...(totalMinutes !== undefined ? { totalMinutes } : {}),
    equipment,
    tags,
    ingredientNames,
    allergens,
    hasCookingLayout,
    normalizationStatus,
    updatedAt,
  }
}
