<script lang="ts">
  import { goto } from '$app/navigation'
  import { base } from '$app/paths'
  import { PROTEIN_OPTIONS, type RecipeDoc } from '@emilio/culinary'
  import { mealsApiUrl } from '$lib/firebase/client'
  import {
    recipeDocToEditInput,
    saveRecipeEdits,
    type EditImageSelection,
    type EditIngredientGroupInput,
    type EditStepPhaseInput,
  } from '$lib/recipes/recipe-mutations'
  import { sanitizeImageUrl } from '$lib/recipes/recipe-view-model'
  import { authStore } from '$lib/stores/auth.svelte'

  interface Props {
    recipe: RecipeDoc
  }

  let { recipe }: Props = $props()

  let title = $state('')
  let sourceLabel = $state('')
  let protein = $state('')
  let activeMinutesText = $state('')
  let totalMinutesText = $state('')
  let servingsText = $state('')
  let equipmentText = $state('')
  let tagsText = $state('')
  let ingredientGroups = $state<EditIngredientGroupInput[]>([])
  let stepPhases = $state<EditStepPhaseInput[]>([])

  // Photo state: undefined = unchanged, null = removed, object = newly uploaded
  let stagedImage = $state<EditImageSelection | null | undefined>(undefined)
  let uploadingPhoto = $state(false)
  let saving = $state(false)
  let errorMessage = $state<string | null>(null)
  let hydratedRecipeId = $state<string | null>(null)

  const proteinOptions = $derived.by(() => {
    const trimmed = protein.trim()
    if (!trimmed) return [...PROTEIN_OPTIONS]
    if (PROTEIN_OPTIONS.some((opt) => opt.toLowerCase() === trimmed.toLowerCase())) {
      return [...PROTEIN_OPTIONS]
    }
    return [...PROTEIN_OPTIONS, trimmed]
  })

  $effect(() => {
    if (recipe.id === hydratedRecipeId) return
    hydratedRecipeId = recipe.id
    const draft = recipeDocToEditInput(recipe)
    title = draft.title
    sourceLabel = draft.sourceLabel ?? ''
    protein = draft.protein ?? ''
    activeMinutesText = draft.activeMinutes !== null && draft.activeMinutes !== undefined ? String(draft.activeMinutes) : ''
    totalMinutesText = draft.totalMinutes !== null && draft.totalMinutes !== undefined ? String(draft.totalMinutes) : ''
    servingsText = draft.servings !== null && draft.servings !== undefined ? String(draft.servings) : ''
    equipmentText = draft.equipment.join(', ')
    tagsText = draft.tags.join(', ')
    ingredientGroups = draft.ingredientGroups
    stepPhases = draft.stepPhases
    stagedImage = undefined
    errorMessage = null
  })

  const currentPhotoPreview = $derived.by(() => {
    if (stagedImage === null) return null
    if (stagedImage !== undefined) return sanitizeImageUrl(stagedImage.thumbUrl ?? stagedImage.imageUrl)
    return sanitizeImageUrl(
      recipe.images?.[0] ?? recipe.finishedImage ?? recipe.sourceImage ?? recipe.thumbUrl,
    )
  })

  function parseOptionalNumber(raw: string): number | null {
    const trimmed = raw.trim()
    if (!trimmed) return null
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  }

  function parseCsv(raw: string): string[] {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }

  async function createCanvasThumbnail(file: File, maxWidth = 420): Promise<File | null> {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return null
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1
          const width = Math.max(1, Math.round(img.width * scale))
          const height = Math.max(1, Math.round(img.height * scale))
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            URL.revokeObjectURL(objectUrl)
            resolve(null)
            return
          }
          ctx.drawImage(img, 0, 0, width, height)
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objectUrl)
              if (!blob) {
                resolve(null)
                return
              }
              resolve(new File([blob], 'thumb.jpg', { type: 'image/jpeg' }))
            },
            'image/jpeg',
            0.82,
          )
        } catch {
          URL.revokeObjectURL(objectUrl)
          resolve(null)
        }
      }
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        resolve(null)
      }
      img.src = objectUrl
    })
  }

  async function handlePhotoSelected(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    uploadingPhoto = true
    errorMessage = null
    try {
      const thumb = await createCanvasThumbnail(file, 420)
      const formData = new FormData()
      formData.append('file', file)
      if (thumb) {
        formData.append('thumb', thumb)
      }

      const response = await fetch(mealsApiUrl('/api/uploads'), {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })

      const payload = (await response.json().catch(() => null)) as {
        url?: string
        thumbUrl?: string
        error?: string
      } | null

      if (!response.ok || !payload?.url) {
        throw new Error(payload?.error || `Photo upload failed (${response.status}).`)
      }

      stagedImage = {
        imageUrl: payload.url,
        ...(payload.thumbUrl ? { thumbUrl: payload.thumbUrl } : {}),
      }
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not upload photo.'
    } finally {
      uploadingPhoto = false
      input.value = ''
    }
  }

  function addIngredientGroup() {
    ingredientGroups = [
      ...ingredientGroups,
      { label: '', items: [{ name: '', amount: '', prep: '' }] },
    ]
  }

  function removeIngredientGroup(groupIdx: number) {
    ingredientGroups = ingredientGroups.filter((_, idx) => idx !== groupIdx)
  }

  function addIngredientRow(groupIdx: number) {
    ingredientGroups = ingredientGroups.map((group, idx) =>
      idx === groupIdx
        ? { ...group, items: [...group.items, { name: '', amount: '', prep: '' }] }
        : group,
    )
  }

  function removeIngredientRow(groupIdx: number, itemIdx: number) {
    ingredientGroups = ingredientGroups.map((group, idx) =>
      idx === groupIdx
        ? { ...group, items: group.items.filter((_, i) => i !== itemIdx) }
        : group,
    )
  }

  function addStepPhase() {
    stepPhases = [
      ...stepPhases,
      { title: '', steps: [{ leadIn: '', markup: '', techniqueNote: '' }] },
    ]
  }

  function removeStepPhase(phaseIdx: number) {
    stepPhases = stepPhases.filter((_, idx) => idx !== phaseIdx)
  }

  function addStepRow(phaseIdx: number) {
    stepPhases = stepPhases.map((phase, idx) =>
      idx === phaseIdx
        ? { ...phase, steps: [...phase.steps, { leadIn: '', markup: '', techniqueNote: '' }] }
        : phase,
    )
  }

  function removeStepRow(phaseIdx: number, stepIdx: number) {
    stepPhases = stepPhases.map((phase, idx) =>
      idx === phaseIdx
        ? { ...phase, steps: phase.steps.filter((_, i) => i !== stepIdx) }
        : phase,
    )
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const familyId = authStore.familyId
    if (!familyId) {
      errorMessage = 'No linked household found.'
      return
    }
    saving = true
    errorMessage = null

    try {
      await saveRecipeEdits({
        existing: recipe,
        familyId,
        edits: {
          title,
          sourceLabel,
          protein: protein.trim() || null,
          activeMinutes: parseOptionalNumber(activeMinutesText),
          totalMinutes: parseOptionalNumber(totalMinutesText),
          servings: parseOptionalNumber(servingsText),
          equipment: parseCsv(equipmentText),
          tags: parseCsv(tagsText),
          ...(stagedImage !== undefined ? { image: $state.snapshot(stagedImage) } : {}),
          ingredientGroups: $state.snapshot(ingredientGroups),
          stepPhases: $state.snapshot(stepPhases),
        },
      })
      await goto(`${base}/recipes/${recipe.id}`)
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not save recipe edits.'
    } finally {
      saving = false
    }
  }
</script>

<form class="space-y-8" onsubmit={handleSubmit}>
  <header class="flex flex-wrap items-center justify-between gap-3 border-b border-gold pb-4">
    <div>
      <p class="text-xs font-medium uppercase tracking-[0.16em] text-sage">Edit Recipe</p>
      <h1 class="mt-1 font-serif text-2xl font-semibold text-heading sm:text-3xl">
        {title.trim() || recipe.title}
      </h1>
    </div>

    <div class="flex items-center gap-2">
      <a
        href="{base}/recipes/{recipe.id}"
        class="inline-flex min-h-[44px] items-center rounded-full border border-gold bg-canvas px-4 text-sm font-medium text-muted transition-colors hover:bg-elevated hover:text-heading"
      >
        Cancel
      </a>
      <button
        type="submit"
        disabled={saving || uploadingPhoto || !title.trim()}
        class="inline-flex min-h-[44px] items-center rounded-full bg-copper px-5 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save Changes'}
      </button>
    </div>
  </header>

  {#if errorMessage}
    <p
      role="alert"
      class="rounded-xl border border-copper-soft bg-copper-tint px-4 py-3 text-sm font-medium text-copper"
    >
      {errorMessage}
    </p>
  {/if}

  <!-- Core Details & Photo -->
  <section class="grid gap-6 rounded-2xl border border-gold bg-elevated-card p-5 sm:grid-cols-2">
    <div class="space-y-1.5 sm:col-span-2">
      <label for="edit-title" class="block text-sm font-medium text-heading">Title</label>
      <input
        id="edit-title"
        type="text"
        required
        maxlength="300"
        bind:value={title}
        class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3.5 text-base font-medium text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
      />
    </div>

    <div class="space-y-1.5">
      <label for="edit-source-label" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
        Source label
      </label>
      <input
        id="edit-source-label"
        type="text"
        maxlength="200"
        bind:value={sourceLabel}
        placeholder="e.g. NYT Cooking, Family Notebook"
        class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
      />
    </div>

    <div class="grid grid-cols-3 gap-2.5">
      <div class="space-y-1.5">
        <label for="edit-active-time" class="block text-xs font-medium uppercase tracking-[0.1em] text-muted">
          Active (m)
        </label>
        <input
          id="edit-active-time"
          type="number"
          min="0"
          max="10080"
          bind:value={activeMinutesText}
          class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3 text-sm tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
        />
      </div>

      <div class="space-y-1.5">
        <label for="edit-total-time" class="block text-xs font-medium uppercase tracking-[0.1em] text-muted">
          Total (m)
        </label>
        <input
          id="edit-total-time"
          type="number"
          min="0"
          max="10080"
          bind:value={totalMinutesText}
          class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3 text-sm tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
        />
      </div>

      <div class="space-y-1.5">
        <label for="edit-servings" class="block text-xs font-medium uppercase tracking-[0.1em] text-muted">
          Servings
        </label>
        <input
          id="edit-servings"
          type="number"
          min="1"
          max="500"
          step="0.5"
          bind:value={servingsText}
          class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3 text-sm tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
        />
      </div>
    </div>

    <div class="space-y-1.5">
      <label for="edit-equipment" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
        Equipment (comma-separated)
      </label>
      <input
        id="edit-equipment"
        type="text"
        bind:value={equipmentText}
        placeholder="Skillet, Dutch Oven, Mixing Bowl"
        class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
      />
    </div>

    <div class="space-y-1.5">
      <label for="edit-tags" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
        Tags (comma-separated)
      </label>
      <input
        id="edit-tags"
        type="text"
        bind:value={tagsText}
        placeholder="Weeknight, Kid-Friendly, Leftovers"
        class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
      />
    </div>

    <div class="space-y-1.5">
      <label for="edit-protein" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
        Meat / Protein
      </label>
      <select
        id="edit-protein"
        bind:value={protein}
        class="min-h-[44px] w-full rounded-xl border border-gold bg-canvas px-3.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
      >
        <option value="">Not specified</option>
        {#each proteinOptions as option (option)}
          <option value={option}>{option}</option>
        {/each}
      </select>
    </div>

    <!-- Photo Manager -->
    <div class="space-y-2.5 border-t border-gold pt-4 sm:col-span-2">
      <span class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">Photo</span>
      <div class="flex flex-wrap items-center gap-4">
        {#if currentPhotoPreview}
          <img
            src={currentPhotoPreview}
            alt={title || 'Recipe photo'}
            class="h-24 w-32 rounded-xl border border-gold object-cover"
          />
        {/if}

        <div class="flex flex-wrap items-center gap-2">
          <label
            class="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-gold bg-canvas px-4 text-sm font-medium text-heading transition-colors hover:bg-surface"
          >
            <span>
              {uploadingPhoto
                ? 'Uploading…'
                : currentPhotoPreview
                  ? 'Replace photo'
                  : 'Upload photo'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploadingPhoto}
              class="sr-only"
              onchange={handlePhotoSelected}
            />
          </label>

          {#if currentPhotoPreview}
            <button
              type="button"
              class="min-h-[44px] rounded-full border border-copper-soft bg-canvas px-4 text-sm font-medium text-copper transition-colors hover:bg-copper-tint"
              onclick={() => (stagedImage = null)}
            >
              Remove photo
            </button>
          {/if}
        </div>
      </div>
    </div>
  </section>

  <!-- Grouped Ingredients -->
  <section class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div>
        <h2 class="font-serif text-xl font-semibold text-heading">Ingredients</h2>
        <p class="text-xs text-muted">Grouped by cooking phase in order of use.</p>
      </div>
      <button
        type="button"
        class="min-h-[44px] rounded-full border border-gold bg-elevated px-4 text-xs font-semibold text-heading transition-colors hover:bg-surface"
        onclick={addIngredientGroup}
      >
        + Add group
      </button>
    </div>

    <div class="space-y-4">
      {#each ingredientGroups as group, groupIdx (groupIdx)}
        <div class="space-y-3 rounded-2xl border border-gold bg-elevated-card p-4">
          <div class="flex items-center gap-2">
            <label for="ing-group-{groupIdx}" class="sr-only">Ingredient group label</label>
            <input
              id="ing-group-{groupIdx}"
              type="text"
              bind:value={group.label}
              placeholder="Group label (e.g. For the Sauce)"
              class="min-h-[44px] min-w-0 flex-1 rounded-xl border border-gold bg-canvas px-3 text-sm font-semibold text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
            {#if ingredientGroups.length > 1}
              <button
                type="button"
                aria-label="Remove ingredient group"
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper"
                onclick={() => removeIngredientGroup(groupIdx)}
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            {/if}
          </div>

          <div class="space-y-2">
            {#each group.items as item, itemIdx (itemIdx)}
              <div class="grid gap-2 sm:grid-cols-[7.5rem_1fr_1fr_44px]">
                <input
                  type="text"
                  bind:value={item.amount}
                  aria-label="Amount"
                  placeholder="1 cup"
                  class="min-h-[44px] rounded-xl border border-gold bg-canvas px-3 text-sm tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
                />
                <input
                  type="text"
                  bind:value={item.name}
                  aria-label="Ingredient name"
                  placeholder="all-purpose flour"
                  class="min-h-[44px] rounded-xl border border-gold bg-canvas px-3 text-sm font-medium text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
                />
                <input
                  type="text"
                  bind:value={item.prep}
                  aria-label="Preparation note"
                  placeholder="Prep note (e.g. thinly sliced)"
                  class="min-h-[44px] rounded-xl border border-gold bg-canvas px-3 text-sm text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
                />
                <button
                  type="button"
                  aria-label="Remove ingredient"
                  class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-gold bg-canvas text-muted transition-colors hover:bg-surface hover:text-copper"
                  onclick={() => removeIngredientRow(groupIdx, itemIdx)}
                >
                  <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            {/each}
          </div>

          <button
            type="button"
            class="min-h-[44px] px-2 text-xs font-semibold text-sage underline-offset-4 hover:underline"
            onclick={() => addIngredientRow(groupIdx)}
          >
            + Add ingredient
          </button>
        </div>
      {/each}
    </div>
  </section>

  <!-- Phased Cooking Steps -->
  <section class="space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="font-serif text-xl font-semibold text-heading">Steps</h2>
        <p class="mt-0.5 text-xs text-muted">
          Wrap scalable inline amounts in <code class="rounded bg-elevated px-1 py-0.5 text-copper">{"{{2 lbs}}"}</code>
          and sensory cues in <code class="rounded bg-elevated px-1 py-0.5 text-heading">*golden brown*</code>.
        </p>
      </div>
      <button
        type="button"
        class="min-h-[44px] rounded-full border border-gold bg-elevated px-4 text-xs font-semibold text-heading transition-colors hover:bg-surface"
        onclick={addStepPhase}
      >
        + Add phase
      </button>
    </div>

    <div class="space-y-4">
      {#each stepPhases as phase, phaseIdx (phaseIdx)}
        <div class="space-y-3 rounded-2xl border border-gold bg-elevated-card p-4">
          <div class="flex items-center gap-2">
            <label for="step-phase-{phaseIdx}" class="sr-only">Phase heading</label>
            <input
              id="step-phase-{phaseIdx}"
              type="text"
              bind:value={phase.title}
              placeholder="Phase heading (e.g. Sear & Finish)"
              class="min-h-[44px] min-w-0 flex-1 rounded-xl border border-gold bg-canvas px-3 font-serif text-base font-semibold text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
            {#if stepPhases.length > 1}
              <button
                type="button"
                aria-label="Remove phase"
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper"
                onclick={() => removeStepPhase(phaseIdx)}
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            {/if}
          </div>

          <div class="space-y-3">
            {#each phase.steps as step, stepIdx (stepIdx)}
              <div class="space-y-2 rounded-xl border border-gold bg-canvas p-3">
                <div class="flex items-center gap-2">
                  <input
                    type="text"
                    bind:value={step.leadIn}
                    aria-label="Step lead-in"
                    placeholder="Bold lead-in (e.g. Sear until golden)"
                    class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-gold bg-elevated-subtle px-3 text-sm font-semibold text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
                  />
                  <button
                    type="button"
                    aria-label="Remove step"
                    class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-copper"
                    onclick={() => removeStepRow(phaseIdx, stepIdx)}
                  >
                    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <textarea
                  rows="3"
                  bind:value={step.markup}
                  aria-label="Step instruction"
                  placeholder="Warm {'{{2 tbsp}}'} olive oil and sear until *deep golden brown*."
                  class="w-full rounded-lg border border-gold bg-elevated-subtle p-3 text-sm leading-relaxed text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
                ></textarea>

                <input
                  type="text"
                  bind:value={step.techniqueNote}
                  aria-label="Technique note (optional)"
                  placeholder="Optional quiet technique note underneath…"
                  class="min-h-[44px] w-full rounded-lg border border-gold bg-elevated-subtle px-3 text-xs text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
                />
              </div>
            {/each}
          </div>

          <button
            type="button"
            class="min-h-[44px] px-2 text-xs font-semibold text-sage underline-offset-4 hover:underline"
            onclick={() => addStepRow(phaseIdx)}
          >
            + Add step
          </button>
        </div>
      {/each}
    </div>
  </section>

  <!-- Bottom Save Bar -->
  <div class="flex flex-wrap items-center justify-end gap-2 border-t border-gold pt-5">
    <a
      href="{base}/recipes/{recipe.id}"
      class="inline-flex min-h-[44px] items-center rounded-full border border-gold bg-canvas px-5 text-sm font-medium text-muted transition-colors hover:bg-elevated hover:text-heading"
    >
      Cancel
    </a>
    <button
      type="submit"
      disabled={saving || uploadingPhoto || !title.trim()}
      class="inline-flex min-h-[44px] items-center rounded-full bg-copper px-6 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {saving ? 'Saving…' : 'Save Changes'}
    </button>
  </div>
</form>
