import React, { useEffect, useRef, useState } from 'react'
import { Save, Trash2 } from 'lucide-react'
import { Stack, Inline, Cluster } from '@/components/ui/layout'
import { AiImporter } from './importer/AiImporter'
import { ImageSelector } from './importer/ImageSelector'
import type { Recipe, Ingredient } from '../../lib/types'
import { confirm } from '../../lib/dialogStore'
import { ingredientFromLine } from '../../lib/ingredient-parse'
import {
  extractPlausibleTitle,
  normalizeIngredients,
  normalizeSteps,
} from '../../lib/services/recipe-result-validation'

interface RecipeEditorProps {
  recipe: Partial<Recipe>
  onSave: (recipe: Partial<Recipe>) => Promise<{ success: boolean; savedId?: string } | void> | void
  onCancel: () => void
  onDelete: (id: string) => void
  isEmbedded?: boolean
  candidateImages?: Array<{ url: string; alt?: string; isDefault?: boolean }>
  onImageSelect?: (url: string) => void
  onView?: (id: string) => void
  /**
   * Whether to offer the AI importer above the form. Defaults to "only for a brand-new recipe",
   * which used to be inferred from `recipe.id` alone — but a photo-import card being reviewed is
   * also id-less, and there the importer would render *inside* the review form and offer to
   * import a recipe into the recipe being reviewed.
   */
  showImporter?: boolean
  /** A bulk photo batch was queued from inside the importer — the surrounding screen closes. */
  onBatchQueued?: (total: number) => void
  /**
   * Reports whether closing now would lose something: typed changes, or an import still running.
   * The surrounding sheet uses it to ask before discarding.
   */
  onDirtyChange?: (dirty: boolean) => void
}

/**
 * Renders one ingredient as an editable text line.
 *
 * Defensive about shape on purpose: `Ingredient` is typed as `{name, amount, prep?}`, but the
 * photo-import pipeline can hand back raw OCR *strings* if the structuring phase omits the field
 * (normalized server-side in parse-recipe.ts — this is the second line of defence). Interpolating
 * a string entry through `${i.amount} ${i.name}` yields the literal text "undefined", which is
 * exactly what a user reported seeing in place of their ingredients. Falling back to the raw
 * value keeps the transcribed text visible and correctable instead of destroying it.
 */
function ingredientToLine(ingredient: Ingredient | string | null | undefined): string {
  if (ingredient === null || ingredient === undefined) return ''
  if (typeof ingredient === 'string') return ingredient.trim()
  if (typeof ingredient !== 'object') return String(ingredient)

  const { amount, name, prep } = ingredient as Ingredient
  if (typeof name !== 'string' || !name.trim()) {
    // No usable name — prefer any other human-readable text over emitting "undefined".
    const fallback = [amount, prep].find((v) => typeof v === 'string' && v.trim())
    return typeof fallback === 'string' ? fallback.trim() : ''
  }

  const prepStr = prep ? ` (${prep})` : ''
  return `${amount || ''} ${name}${prepStr}`.trim()
}

/** Joins ingredients into the textarea's one-per-line format, dropping unrenderable entries. */
function ingredientsToText(ingredients: Array<Ingredient | string> | undefined): string {
  if (!Array.isArray(ingredients)) return ''
  return ingredients
    .map(ingredientToLine)
    .filter((line) => line.length > 0)
    .join('\n')
}

export const RecipeEditor: React.FC<RecipeEditorProps> = ({
  recipe,
  onSave,
  onCancel,
  onDelete,
  isEmbedded = false,
  candidateImages = [],
  onImageSelect,
  onView,
  showImporter,
  onBatchQueued,
  onDirtyChange,
}) => {
  const [formData, setFormData] = useState<Partial<Recipe>>(recipe)
  const [internalCandidateImages, setInternalCandidateImages] = useState<
    Array<{ url: string; alt?: string; isDefault?: boolean }>
  >(candidateImages || [])

  // Initial load helpers
  const [ingText, setIngText] = useState(() => ingredientsToText(recipe.ingredients))
  const [stepText, setStepText] = useState(recipe.steps?.join('\n') || '')

  const handleRecipeParsed = (
    parsed: Recipe,
    candidateImgs?: Array<{ url: string; alt?: string; isDefault?: boolean }>,
  ) => {
    // Defense-in-depth: every import source is already validated server-side (see
    // recipe-result-validation.ts / IMPORT-PIPELINE-V2-PLAN.md), but this merge is still the
    // last point before an AI result becomes saved form state, and previously trusted the
    // network response completely via a raw spread. AiImporter only renders for brand-new
    // recipes (see the `!recipe.id` check below), so there's no existing title to fall back to —
    // the same "fresh import" case `extractPlausibleTitle` was built for.
    const normalizedIngredients = normalizeIngredients(parsed.ingredients) as
      | Ingredient[]
      | undefined
    const normalizedSteps = normalizeSteps(undefined, parsed.steps, undefined, parsed.description)

    const safeParsed: Recipe = {
      ...parsed,
      title: extractPlausibleTitle(parsed.title) ?? 'Untitled Recipe',
      ...(normalizedIngredients ? { ingredients: normalizedIngredients } : {}),
      ...(normalizedSteps ? { steps: normalizedSteps } : {}),
    }

    setFormData((prev) => {
      const updated = {
        ...prev,
        ...safeParsed,
        updatedAt: new Date().toISOString(),
      }

      // Ensure sourceImage is in the images array
      if (safeParsed.sourceImage) {
        const currentImages = updated.images || []
        if (!currentImages.includes(safeParsed.sourceImage)) {
          updated.images = [safeParsed.sourceImage, ...currentImages]
        }
      }

      return updated
    })

    if (candidateImgs) {
      setInternalCandidateImages(candidateImgs)
    }

    if (safeParsed.ingredients) {
      setIngText(ingredientsToText(safeParsed.ingredients))
    }

    if (safeParsed.steps) {
      setStepText(safeParsed.steps.join('\n'))
    }
  }

  /**
   * Reads the ingredients textarea back into stored ingredients.
   *
   * A line the cook didn't touch keeps the normalised ingredient it came from, field for field — re-parsing
   * it would at best reproduce it and at worst lose a prep note or package size the line doesn't
   * show. Only new or edited lines are parsed, and they go through the same parser the rest of
   * the library was normalised with.
   */
  const parseIngredients = (text: string): Ingredient[] => {
    const unchanged = new Map<string, Ingredient[]>()
    for (const ingredient of formData.ingredients ?? []) {
      if (!ingredient || typeof ingredient !== 'object') continue
      // Only an already-normalised ingredient is worth keeping as-is. A fresh import arrives as
      // bare {amount, name} — often with the measure repeated inside the name — and needs the
      // parse as much as a typed line does.
      if (!ingredient.original) continue
      const line = ingredientToLine(ingredient)
      if (!line) continue
      unchanged.set(line, [...(unchanged.get(line) ?? []), ingredient])
    }

    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => unchanged.get(line)?.shift() ?? ingredientFromLine(line))
  }

  const [showSuccess, setShowSuccess] = useState(false)
  const [savedId, setSavedId] = useState<string | null>(null)
  // A second tap on Save while the first is still in flight used to POST a second copy.
  const [isSaving, setIsSaving] = useState(false)
  const savingRef = useRef(false)
  const [importBusy, setImportBusy] = useState(false)

  // What the form looked like when it opened, to tell real edits from a sheet merely opened.
  const [initialSnapshot] = useState(() =>
    JSON.stringify([recipe, ingredientsToText(recipe.ingredients), recipe.steps?.join('\n') || '']),
  )
  const hasEdits = JSON.stringify([formData, ingText, stepText]) !== initialSnapshot && !showSuccess
  const dirty = hasEdits || importBusy
  useEffect(() => {
    onDirtyChange?.(dirty)
  }, [dirty, onDirtyChange])
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange])

  const handleInternalSave = async () => {
    if (savingRef.current) return
    savingRef.current = true
    setIsSaving(true)
    try {
      await saveForm()
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }

  const saveForm = async () => {
    const updatedFormData = {
      ...formData,
      ingredients: parseIngredients(ingText),
      steps: stepText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    }

    const result = await onSave(updatedFormData)

    // Check if onSave returned a promise with success status (updated signature)
    if (result && typeof result === 'object' && 'success' in result) {
      if (result.success && !recipe.id) {
        // Only show success screen for NEW recipes
        setSavedId(result.savedId || null)
        setShowSuccess(true)
      }
    }
  }

  const handleResetForNew = () => {
    setFormData({})
    setIngText('')
    setStepText('')
    setInternalCandidateImages([])
    setShowSuccess(false)
    setSavedId(null)
  }

  const containerClasses = isEmbedded
    ? 'space-y-4'
    : 'bg-card animate-in slide-in-from-bottom-4 space-y-4 rounded-xl border border-border p-4 shadow-sm'

  if (showSuccess) {
    return (
      <Stack
        spacing="lg"
        className={containerClasses + ' items-center justify-center py-12 text-center'}
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
          <Save className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold">Recipe Saved!</h2>
          <p className="text-muted-foreground">
            "{formData.title || 'Untitled Recipe'}" has been added to your library.
          </p>
        </div>

        <Stack spacing="md" className="w-full max-w-xs">
          {savedId && onView && (
            <button
              onClick={() => onView(savedId)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-bold text-primary-foreground shadow-lg transition-transform hover:scale-[1.02]"
            >
              View Recipe
            </button>
          )}

          <button
            onClick={handleResetForNew}
            className="bg-card-variant w-full rounded-full border border-border py-3 font-medium hover:bg-muted"
          >
            Add Another Recipe
          </button>

          <button
            onClick={onCancel}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Back to Library
          </button>
        </Stack>
      </Stack>
    )
  }

  return (
    <Stack spacing="md" className={containerClasses}>
      {!isEmbedded && (
        <Inline justify="between" className="mb-2">
          <h2 className="font-display text-xl font-bold">
            {recipe.id ? 'Edit Recipe' : 'New Recipe'}
          </h2>
          <button
            onClick={onCancel}
            className="bg-card-variant rounded-full p-1 px-3 text-sm font-medium"
          >
            Cancel
          </button>
        </Inline>
      )}

      {showImporter !== false && !recipe.id && (
        <AiImporter
          onRecipeParsed={handleRecipeParsed}
          onBatchQueued={onBatchQueued}
          onBusyChange={setImportBusy}
        />
      )}

      <Stack spacing="md">
        <label className="block">
          <span className="mb-1 block text-xs font-bold uppercase text-gray-400">Title</span>
          <input
            type="text"
            value={formData.title || ''}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="bg-card-variant w-full rounded-lg border border-border p-3 font-display text-lg font-bold placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="e.g. Spicy Miso Ramen"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold uppercase text-gray-400">Description</span>
          <textarea
            value={formData.description || ''}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="bg-card-variant min-h-[80px] w-full rounded-lg border border-border p-3 text-base placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="Brief description of the dish..."
          />
        </label>
      </Stack>

      <div>
        <label htmlFor="sourceUrl" className="mb-1 block text-xs font-bold uppercase text-gray-400">
          Source URL
        </label>
        <input
          id="sourceUrl"
          type="url"
          value={formData.sourceUrl || ''}
          onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
          placeholder="https://example.com/recipe"
          className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium outline-none"
        />
      </div>

      <Stack spacing="md" className="bg-card-variant/10 rounded-xl border border-border p-4">
        <span className="mb-1 block text-xs font-bold uppercase text-gray-400">Recipe Image</span>

        {/* 1. Candidate Images Grid (if available) */}
        {internalCandidateImages.length > 0 && (
          <ImageSelector
            images={internalCandidateImages}
            selectedImage={formData.sourceImage || null}
            onSelect={(url: string) => {
              setFormData((prev) => {
                const currentImages = prev.images || []
                // Move selected image to the front of images array
                const filteredImages = currentImages.filter((img) => img !== url)
                return {
                  ...prev,
                  sourceImage: url,
                  images: [url, ...filteredImages],
                }
              })
              if (onImageSelect) onImageSelect(url)
            }}
          />
        )}

        {/* 2. Single Preview (if no candidates or as confirmation) */}
        {formData.sourceImage && internalCandidateImages.length === 0 && (
          <div className="relative h-48 w-full overflow-hidden rounded-xl border border-border">
            <img
              src={formData.sourceImage}
              alt="Recipe Source"
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* 3. URL Fallback Input */}
        <Stack spacing="xs">
          <label
            htmlFor="sourceimage-url"
            className="text-[10px] font-bold uppercase text-gray-400"
          >
            Image URL {internalCandidateImages.length > 0 && '(Manual Overwrite)'}
          </label>
          <div className="flex gap-2">
            <input
              id="sourceimage-url"
              type="url"
              value={formData.sourceImage || ''}
              onChange={(e) => setFormData({ ...formData, sourceImage: e.target.value })}
              className="bg-card-variant w-full rounded-lg border border-border p-2 text-sm"
              placeholder="https://..."
            />
          </div>
        </Stack>
      </Stack>

      <Cluster spacing="md">
        <div className="min-w-[45%] flex-1">
          <label htmlFor="protein" className="mb-1 block text-xs font-bold uppercase text-gray-400">
            Protein
          </label>
          <select
            id="protein"
            value={formData.protein || ''}
            onChange={(e) => setFormData({ ...formData, protein: e.target.value })}
            className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium"
          >
            <option value="">None</option>
            {['Chicken', 'Beef', 'Pork', 'Fish', 'Seafood', 'Vegetarian', 'Vegan', 'Other'].map(
              (p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ),
            )}
          </select>
        </div>
        <div className="min-w-[45%] flex-1">
          <label
            htmlFor="difficulty"
            className="mb-1 block text-xs font-bold uppercase text-gray-400"
          >
            Difficulty
          </label>
          <select
            id="difficulty"
            value={formData.difficulty || 'Medium'}
            onChange={(e) =>
              setFormData({
                ...formData,
                difficulty: e.target.value as 'Easy' | 'Medium' | 'Hard',
              })
            }
            className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium"
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </Cluster>

      <Cluster spacing="md">
        <div className="min-w-[45%] flex-1">
          <label
            htmlFor="mealType"
            className="mb-1 block text-xs font-bold uppercase text-gray-400"
          >
            Meal Type
          </label>
          <select
            id="mealType"
            value={formData.mealType || ''}
            onChange={(e) => setFormData({ ...formData, mealType: e.target.value })}
            className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium"
          >
            <option value="">Select...</option>
            {['Breakfast', 'Brunch', 'Lunch', 'Dinner', 'Snack', 'Dessert'].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-[45%] flex-1">
          <label
            htmlFor="dishType"
            className="mb-1 block text-xs font-bold uppercase text-gray-400"
          >
            Dish Type
          </label>
          <select
            id="dishType"
            value={formData.dishType || ''}
            onChange={(e) => setFormData({ ...formData, dishType: e.target.value })}
            className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium"
          >
            <option value="">Select...</option>
            {['Main', 'Side', 'Appetizer', 'Salad', 'Soup', 'Drink', 'Sauce'].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </Cluster>

      <div>
        <div>
          <label htmlFor="dietary" className="mb-1 block text-xs font-bold uppercase text-gray-400">
            Dietary Tags
          </label>
          <input
            id="dietary"
            value={formData.dietary?.join(', ') || ''}
            onChange={(e) =>
              setFormData({
                ...formData,
                dietary: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="Vegan, Gluten-Free..."
            className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="equipment"
            className="mb-1 block text-xs font-bold uppercase text-gray-400"
          >
            Equipment
          </label>
          <input
            id="equipment"
            value={formData.equipment?.join(', ') || ''}
            onChange={(e) =>
              setFormData({
                ...formData,
                equipment: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="Air Fryer, Slow Cooker..."
            className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="occasion"
            className="mb-1 block text-xs font-bold uppercase text-gray-400"
          >
            Occasion
          </label>
          <input
            id="occasion"
            value={formData.occasion?.join(', ') || ''}
            onChange={(e) =>
              setFormData({
                ...formData,
                occasion: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="Weeknight, Party..."
            className="bg-card-variant w-full rounded-lg border border-border p-3 text-base font-medium outline-none"
          />
        </div>
      </div>

      <Cluster spacing="sm">
        {(['servings', 'prepTime', 'cookTime'] as const).map((k) => (
          <div
            key={k}
            className="bg-card-variant min-w-[30%] flex-1 rounded-sm border border-border p-2"
          >
            <label
              htmlFor={k}
              className="text-foreground-variant mb-1 block text-[10px] font-medium uppercase"
            >
              {k.replace('Time', '')}
            </label>
            <input
              id={k}
              type="number"
              value={formData[k] as number}
              onChange={(e) => setFormData({ ...formData, [k]: parseInt(e.target.value) || 0 })}
              className="w-full bg-transparent font-medium text-foreground outline-none"
            />
          </div>
        ))}
      </Cluster>

      <div>
        <label
          htmlFor="ingredients-editor"
          className="mb-1 block text-xs font-bold uppercase text-gray-400"
        >
          Ingredients (One per line)
        </label>
        <textarea
          id="ingredients-editor"
          value={ingText}
          onChange={(e) => setIngText(e.target.value)}
          placeholder="2 cups Flour&#10;1 tsp Salt"
          className="bg-card-variant min-h-[120px] w-full rounded-lg border border-border p-3 font-mono text-base placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <div>
        <label
          htmlFor="instructions-editor"
          className="mb-1 block text-xs font-bold uppercase text-gray-400"
        >
          Instructions (One per line)
        </label>
        <textarea
          id="instructions-editor"
          value={stepText}
          onChange={(e) => setStepText(e.target.value)}
          placeholder="Mix dry ingredients.&#10;Add wet ingredients."
          className="bg-card-variant min-h-[120px] w-full rounded-lg border border-border p-3 font-mono text-base placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Actions */}
      <Inline spacing="sm" className="pt-4">
        <button
          onClick={handleInternalSave}
          disabled={isSaving}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground py-3 font-bold text-background shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60 disabled:hover:scale-100"
        >
          <Save className="h-4 w-4" /> {isSaving ? 'Saving…' : 'Save Recipe'}
        </button>

        {recipe.id && (
          <button
            onClick={() => {
              confirm('Delete this recipe?').then((confirmed) => {
                if (confirmed) {
                  onDelete(recipe.id!)
                }
              })
            }}
            className="bg-card-variant flex items-center justify-center rounded-full p-3 text-red-500 hover:bg-red-500/10"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        )}
      </Inline>
    </Stack>
  )
}
