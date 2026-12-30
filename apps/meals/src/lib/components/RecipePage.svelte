<script lang="ts">
  import { untrack } from 'svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import { base } from '$app/paths'
  import {
    canCheckDiet,
    formatQuantity,
    matchDietaryExclusions,
    type RecipeDoc,
  } from '@emilio/culinary'
  import { isTestModeActive, type RecipeDataDoc } from '$lib/firebase/client'
  import {
    requestServerNormalization,
    savePinnedNote,
    triggerNormalization,
  } from '$lib/recipes/recipe-mutations'
  import { formatMinutesLabel, toRenderableRecipe } from '$lib/recipes/recipe-view-model'
  import { authStore } from '$lib/stores/auth.svelte'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'
  import DietNote from './DietNote.svelte'
  import OriginalTextDrawer from './OriginalTextDrawer.svelte'
  import PhotoLightbox from './PhotoLightbox.svelte'

  const STALE_PROCESSING_MS = 90_000
  const autoResumedIds = new Set<string>()

  interface Props {
    recipe: RecipeDoc
    recipeData?: RecipeDataDoc | null
    initialScale?: number
  }

  let { recipe, recipeData = null, initialScale = 1 }: Props = $props()

  const SCALE_PRESETS = [
    { value: 0.5, label: '½×' },
    { value: 1, label: '1×' },
    { value: 2, label: '2×' },
  ] as const

  let multiplier = $state(1)
  let customScaleOpen = $state(false)
  let customScaleInput = $state('')
  let originalOpen = $state(false)
  let lightboxOpen = $state(false)
  let lightboxIndex = $state(0)

  // Local ephemeral kitchen progress marks
  const checkedIngredients = new SvelteSet<string>()
  const completedSteps = new SvelteSet<string>()
  let lastRecipeId = $state<string | null>(null)

  // Pinned family note inline editor
  let pinnedNoteDraft = $state('')
  let lastSyncedPinnedNote = $state<string | null>(null)
  let pinnedNoteFocused = $state(false)
  let noteSaving = $state(false)
  let noteFeedback = $state<string | null>(null)

  // Plan & normalization state
  let planBusy = $state(false)
  let normalizing = $state(false)
  let actionError = $state<string | null>(null)

  // Mobile sticky Gather jump pill via IntersectionObserver
  let gatherEl = $state<HTMLElement | undefined>(undefined)
  let showJumpToIngredients = $state(false)

  // Sync multiplier when initialScale prop changes (e.g. opened from Plan with ?scale=2)
  $effect(() => {
    const next = Number.isFinite(initialScale) && initialScale > 0 ? Math.min(initialScale, 100) : 1
    multiplier = next
    customScaleOpen = !SCALE_PRESETS.some((preset) => Math.abs(preset.value - next) < 1e-6)
    customScaleInput = customScaleOpen ? String(next) : ''
  })

  // Reset ephemeral kitchen checkmarks and viewer state only when switching to a different recipe
  $effect(() => {
    if (recipe.id !== lastRecipeId) {
      lastRecipeId = recipe.id
      checkedIngredients.clear()
      completedSteps.clear()
      actionError = null
      noteFeedback = null
      lastSyncedPinnedNote = null
      lightboxOpen = false
      lightboxIndex = 0
    }
  })

  function openLightbox(index: number) {
    lightboxIndex = index
    lightboxOpen = true
  }

  // Keep pinned note draft synced with live Firestore updates without reverting mid-save on blur
  $effect(() => {
    const remoteNote = recipeData?.pinnedNote ?? ''
    if (remoteNote !== lastSyncedPinnedNote) {
      lastSyncedPinnedNote = remoteNote
      if (!pinnedNoteFocused && !noteSaving) {
        pinnedNoteDraft = remoteNote
      }
    }
  })

  // Track Gather section to reveal mobile sticky "Ingredients ↑" pill once scrolled past.
  // Combine IntersectionObserver with rAF-throttled scroll/resize listeners so fast scrolls
  // or instant jumps from above the fold directly past Gather never miss the transition.
  $effect(() => {
    const el = gatherEl
    if (!el || typeof window === 'undefined') {
      showJumpToIngredients = false
      return
    }

    let rafId: number | null = null
    const syncVisibility = () => {
      rafId = null
      showJumpToIngredients = el.getBoundingClientRect().bottom < 80
    }
    const scheduleSync = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(syncVisibility)
    }

    syncVisibility()
    window.addEventListener('scroll', scheduleSync, { passive: true })
    window.addEventListener('resize', scheduleSync, { passive: true })

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0]
              if (!entry) return
              showJumpToIngredients = entry.boundingClientRect.bottom < 80
            },
            { threshold: 0 },
          )
        : null
    observer?.observe(el)

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
      observer?.disconnect()
      window.removeEventListener('scroll', scheduleSync)
      window.removeEventListener('resize', scheduleSync)
    }
  })

  const view = $derived(toRenderableRecipe(recipe, multiplier))
  const activeTimeLabel = $derived(formatMinutesLabel(view.activeMinutes))
  const totalTimeLabel = $derived(formatMinutesLabel(view.totalMinutes))
  const inPlan = $derived(weeklyPlanStore.meals.some((meal) => meal.recipeId === recipe.id))

  const matchedExclusions = $derived(
    householdStore.dietaryExclusions.length > 0
      ? matchDietaryExclusions(
          view.ingredientNames,
          view.tags,
          householdStore.dietaryExclusions,
          view.allergens,
        )
      : [],
  )

  const noteIsDirty = $derived(
    pinnedNoteDraft.trim() !== (recipeData?.pinnedNote ?? '').trim(),
  )

  const isStaleProcessing = $derived.by(() => {
    if (view.normalizationStatus !== 'processing') return false
    const claimedAt = recipe.normalizationClaimedAt
    if (!claimedAt) return true
    const parsed = Date.parse(claimedAt)
    return !Number.isFinite(parsed) || Date.now() - parsed >= STALE_PROCESSING_MS
  })

  const isFormatting = $derived(
    normalizing ||
      view.normalizationStatus === 'pending' ||
      (view.normalizationStatus === 'processing' && !isStaleProcessing),
  )

  const displayedError = $derived(
    actionError ?? (view.normalizationStatus === 'error' ? (view.normalizationError ?? null) : null),
  )

  // Auto-resume any recipe opened while stuck in `pending` (e.g. queued before server normalization
  // existed, or freshly captured via URL/paste). Tracks only primitive dependencies and runs inside
  // `untrack` with a per-recipe guard so it executes at most once per visit without looping.
  $effect(() => {
    const id = recipe.id
    const status = view.normalizationStatus
    const isNormalized = view.isNormalized
    const familyId = authStore.familyId

    untrack(() => {
      if (
        !isTestModeActive() &&
        familyId &&
        !isNormalized &&
        status === 'pending' &&
        !autoResumedIds.has(id)
      ) {
        autoResumedIds.add(id)
        normalizing = true
        actionError = null
        requestServerNormalization({ recipeId: id })
          .catch((err) => {
            actionError = err instanceof Error ? err.message : 'Could not format recipe.'
          })
          .finally(() => {
            normalizing = false
          })
      }
    })
  })

  function selectPresetScale(value: number) {
    multiplier = value
    customScaleOpen = false
    customScaleInput = ''
  }

  function applyCustomScale(event: SubmitEvent) {
    event.preventDefault()
    const parsed = Number(customScaleInput)
    if (!Number.isFinite(parsed) || parsed <= 0) return
    multiplier = Math.min(Math.round(parsed * 4) / 4, 100)
  }

  function toggleIngredient(id: string) {
    if (checkedIngredients.has(id)) checkedIngredients.delete(id)
    else checkedIngredients.add(id)
  }

  function toggleStep(id: string) {
    if (completedSteps.has(id)) completedSteps.delete(id)
    else completedSteps.add(id)
  }

  async function persistPinnedNote() {
    const familyId = authStore.familyId
    if (!familyId || !noteIsDirty) return
    noteSaving = true
    noteFeedback = null
    actionError = null
    try {
      await savePinnedNote({
        familyId,
        recipeId: recipe.id,
        pinnedNote: pinnedNoteDraft,
      })
      noteFeedback = pinnedNoteDraft.trim() ? 'Note saved' : 'Note cleared'
      setTimeout(() => {
        noteFeedback = null
      }, 2200)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not save family note.'
    } finally {
      noteSaving = false
    }
  }

  async function handleTogglePlan() {
    planBusy = true
    actionError = null
    const editedWeek = weeklyPlanStore.weekStartDate
    try {
      const nextMeals = inPlan
        ? await weeklyPlanStore.removeMeal(recipe.id)
        : await weeklyPlanStore.addMeal(recipe.id, null, multiplier)
      groceryListStore
        .syncFromPlan(nextMeals, householdStore.pantryStaples, editedWeek)
        .catch(() => {})
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update weekly plan.'
    } finally {
      planBusy = false
    }
  }

  async function handleTriggerNormalization() {
    const familyId = authStore.familyId
    if (!familyId) return
    normalizing = true
    actionError = null
    try {
      await triggerNormalization({ recipe, familyId })
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not queue formatting.'
    } finally {
      normalizing = false
    }
  }

  function scrollToGather() {
    gatherEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
</script>

<article class="space-y-8">
  <!-- Top Action Strip -->
  <div class="flex flex-wrap items-center justify-between gap-2">
    <a
      href="{base}/"
      class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted transition-colors hover:text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
    >
      <svg
        class="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
      </svg>
      <span>Recipes</span>
    </a>

    <div class="flex items-center gap-2">
      <button
        type="button"
        disabled={planBusy}
        aria-pressed={inPlan}
        class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-60 {inPlan
          ? 'border-sage-soft bg-sage-tint text-sage hover:bg-surface'
          : 'border-copper-soft bg-canvas text-copper hover:bg-copper-tint'}"
        onclick={handleTogglePlan}
      >
        {inPlan ? '✓ In Plan' : '+ Plan'}
      </button>

      <a
        href="{base}/recipes/{recipe.id}/edit"
        class="inline-flex min-h-[44px] items-center rounded-full border border-gold bg-elevated px-4 text-sm font-medium text-heading transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
      >
        Edit
      </a>
    </div>
  </div>

  {#if displayedError}
    <p
      role="alert"
      class="rounded-xl border border-copper-soft bg-copper-tint px-4 py-3 text-sm font-medium text-copper"
    >
      {displayedError}
    </p>
  {/if}

  <!-- PHASE 1: ASSESS -->
  <header class="space-y-5">
    {#if view.heroImageUrl}
      <figure class="space-y-2.5">
        <button
          type="button"
          class="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-gold bg-elevated text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
          aria-label={view.galleryImages.length > 1
            ? `Open full-screen photo gallery (${view.galleryImages.length} photos)`
            : `Open full-screen photo of ${view.title}`}
          onclick={() => openLightbox(0)}
        >
          <img
            src={view.heroImageUrl}
            alt={view.title}
            class="aspect-[16/10] max-h-[280px] w-full object-cover transition-transform duration-200 group-hover:scale-[1.01] sm:max-h-[340px]"
          />
          <span
            class="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-[#faf5e8] backdrop-blur-sm transition-colors group-hover:bg-black/75"
          >
            <svg
              class="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M15 3h6v6" />
              <path d="M9 21H3v-6" />
              <path d="M21 3l-7 7" />
              <path d="M3 21l7-7" />
            </svg>
            <span>
              {view.galleryImages.length > 1 ? `1 / ${view.galleryImages.length} photos` : 'View photo'}
            </span>
          </span>
        </button>

        {#if view.galleryImages.length > 1}
          <div class="flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Recipe photos">
            {#each view.galleryImages as imageUrl, imgIdx (imageUrl)}
              <button
                type="button"
                class="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-gold bg-elevated transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                aria-label="Open photo {imgIdx + 1} of {view.galleryImages.length}"
                onclick={() => openLightbox(imgIdx)}
              >
                <img
                  src={imageUrl}
                  alt=""
                  width="56"
                  height="56"
                  loading="lazy"
                  decoding="async"
                  class="h-full w-full object-cover"
                />
              </button>
            {/each}
          </div>
        {/if}
      </figure>
    {/if}

    <div class="space-y-2.5">
      <h1
        class="font-serif text-3xl font-semibold leading-[1.15] tracking-tight text-heading sm:text-[2.35rem]"
      >
        {view.title}
      </h1>

      {#if view.subtitle}
        <p class="font-serif text-lg italic text-muted">{view.subtitle}</p>
      {/if}

      <!-- Source, Original Text, and Normalization Status -->
      <div class="flex flex-wrap items-center gap-x-3 gap-y-2 pt-0.5 text-sm text-muted">
        {#if view.sourceUrl}
          <a
            href={view.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-[44px] items-center gap-1 font-medium text-muted underline-offset-4 transition-colors hover:text-heading hover:underline"
          >
            <span>{view.sourceLabel || 'Source'}</span>
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" x2="21" y1="14" y2="3" />
            </svg>
          </a>
        {:else if view.sourceLabel}
          <span class="inline-flex min-h-[44px] items-center">From {view.sourceLabel}</span>
        {/if}

        <button
          type="button"
          class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold bg-elevated-subtle px-3.5 text-xs font-medium text-heading transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
          onclick={() => (originalOpen = true)}
        >
          <svg class="h-3.5 w-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" x2="8" y1="13" y2="13" />
            <line x1="16" x2="8" y1="17" y2="17" />
          </svg>
          <span>Original text</span>
        </button>

        {#if isFormatting}
          <span
            role="status"
            class="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-sage-soft bg-sage-tint px-3 text-xs font-medium text-sage"
          >
            <span class="h-2 w-2 animate-pulse rounded-full bg-sage" aria-hidden="true"></span>
            <span>Formatting for cooking…</span>
          </span>
        {:else if view.normalizationStatus === 'error' || isStaleProcessing}
          <div class="inline-flex items-center gap-1.5 rounded-full border border-copper-soft bg-copper-tint pl-3 pr-1 text-xs font-medium text-copper">
            <span>Formatting paused</span>
            <button
              type="button"
              disabled={normalizing}
              class="min-h-[44px] rounded-full px-2.5 font-semibold underline-offset-2 hover:underline disabled:opacity-50"
              onclick={handleTriggerNormalization}
            >
              {normalizing ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        {:else if !view.isNormalized}
          <button
            type="button"
            disabled={normalizing}
            class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-sage-soft bg-canvas px-3.5 text-xs font-medium text-sage transition-colors hover:bg-sage-tint disabled:opacity-50"
            onclick={handleTriggerNormalization}
          >
            <span>{normalizing ? 'Queuing…' : 'Format for cooking'}</span>
          </button>
        {/if}
      </div>

      {#if matchedExclusions.length > 0}
        <p class="inline-flex items-center gap-1.5 rounded-full border border-copper-soft bg-copper-tint px-3 py-1 text-xs font-medium text-copper">
          <span>Contains {matchedExclusions.join(', ')}</span>
        </p>
      {:else if householdStore.dietaryExclusions.length > 0 && !canCheckDiet(view.ingredientNames)}
        <p class="inline-flex items-center rounded-full border border-gold bg-canvas px-3 py-1 text-xs font-medium text-muted">
          Not checked: no ingredients yet
        </p>
      {/if}
      <DietNote />
    </div>

    <!-- Scannable Spec Bar -->
    <section
      aria-label="Recipe specifications"
      class="rounded-2xl border border-gold bg-elevated-card p-4 sm:p-5"
    >
      <div class="flex flex-wrap items-center justify-between gap-4">
        <dl class="flex flex-wrap items-center gap-x-6 gap-y-2">
          {#if view.protein}
            <div>
              <dt class="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Protein</dt>
              <dd class="font-semibold text-heading">{view.protein}</dd>
            </div>
          {/if}
          {#if activeTimeLabel}
            <div>
              <dt class="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Active</dt>
              <dd class="font-semibold tabular-nums text-heading">{activeTimeLabel}</dd>
            </div>
          {/if}
          {#if totalTimeLabel}
            <div>
              <dt class="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Total</dt>
              <dd class="font-semibold tabular-nums text-heading">{totalTimeLabel}</dd>
            </div>
          {/if}
          {#if view.scaledServings !== null}
            <div>
              <dt class="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Yield</dt>
              <dd class="font-semibold tabular-nums text-heading">
                {formatQuantity(view.scaledServings)} serving{view.scaledServings === 1 ? '' : 's'}
                {#if multiplier !== 1}
                  <span class="ml-1 text-xs font-normal text-copper">({formatQuantity(multiplier)}×)</span>
                {/if}
              </dd>
            </div>
          {/if}
        </dl>

        <!-- Inline Serving Scaler -->
        <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Scale recipe">
          {#each SCALE_PRESETS as preset (preset.value)}
            <button
              type="button"
              aria-pressed={!customScaleOpen && Math.abs(multiplier - preset.value) < 1e-6}
              class="min-h-[44px] min-w-[44px] rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {!customScaleOpen &&
              Math.abs(multiplier - preset.value) < 1e-6
                ? 'border-copper bg-copper text-[#faf5e8]'
                : 'border-gold bg-canvas text-ink hover:bg-surface'}"
              onclick={() => selectPresetScale(preset.value)}
            >
              {preset.label}
            </button>
          {/each}

          {#if customScaleOpen}
            <form class="flex items-center gap-1" onsubmit={applyCustomScale}>
              <label for="custom-scale-input" class="sr-only">Custom scale multiplier</label>
              <input
                id="custom-scale-input"
                type="number"
                min="0.25"
                max="100"
                step="0.25"
                bind:value={customScaleInput}
                placeholder="1.5"
                class="min-h-[44px] w-20 rounded-full border border-copper-soft bg-canvas px-3 text-center text-xs font-semibold tabular-nums text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
              />
              <button
                type="submit"
                class="min-h-[44px] rounded-full border border-copper bg-copper-tint px-3 text-xs font-semibold text-copper"
              >
                Set
              </button>
            </form>
          {:else}
            <button
              type="button"
              class="min-h-[44px] rounded-full border border-gold bg-canvas px-3 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-heading"
              onclick={() => {
                customScaleOpen = true
                customScaleInput = String(multiplier)
              }}
            >
              Custom
            </button>
          {/if}
        </div>
      </div>

      {#if view.equipment.length > 0 || view.tags.length > 0}
        <div class="mt-4 flex flex-wrap items-center gap-1.5 border-t border-gold pt-3.5">
          {#each view.equipment as item (item)}
            <span
              class="rounded-full border border-gold bg-canvas px-2.5 py-1 text-xs font-medium text-heading"
            >
              {item}
            </span>
          {/each}
          {#each view.tags as tag (tag)}
            <span class="rounded-full bg-surface px-2.5 py-1 text-xs text-muted">#{tag}</span>
          {/each}
        </div>
      {/if}
    </section>

    <!-- Pinned Family Notes Callout -->
    <section
      aria-labelledby="pinned-notes-heading"
      class="rounded-r-2xl border border-gold border-l-[3px] border-l-[#b08a42] bg-callout px-4 py-3.5"
    >
      <div class="flex items-center justify-between gap-2">
        <label
          id="pinned-notes-heading"
          for="pinned-family-note"
          class="text-xs font-semibold uppercase tracking-[0.14em] text-sage"
        >
          Pinned Family Notes
        </label>
        <div class="flex items-center gap-2">
          {#if noteFeedback}
            <span role="status" class="text-xs font-medium text-sage">{noteFeedback}</span>
          {/if}
          {#if noteIsDirty}
            <button
              type="button"
              disabled={noteSaving}
              class="min-h-[44px] rounded-full border border-gold bg-canvas px-3 text-xs font-semibold text-heading transition-colors hover:bg-surface disabled:opacity-50"
              onclick={persistPinnedNote}
            >
              {noteSaving ? 'Saving…' : 'Save note'}
            </button>
          {/if}
        </div>
      </div>

      <textarea
        id="pinned-family-note"
        rows="2"
        maxlength="2000"
        bind:value={pinnedNoteDraft}
        onfocus={() => (pinnedNoteFocused = true)}
        onblur={() => {
          pinnedNoteFocused = false
          void persistPinnedNote()
        }}
        placeholder="Add a kitchen tweak, substitution, or family verdict (saves automatically)…"
        class="mt-1.5 w-full resize-y rounded-lg border border-transparent bg-transparent px-1 py-1 text-sm leading-relaxed text-ink placeholder:italic placeholder:text-muted focus:border-gold focus:bg-canvas focus:px-2.5 focus:outline-none"
      ></textarea>
    </section>
  </header>

  <!-- PHASES 2 & 3: OPEN-BOOK GATHER + EXECUTE SPREAD -->
  <div
    class="space-y-10 min-[900px]:grid min-[900px]:grid-cols-[minmax(280px,35%)_1fr] min-[900px]:items-start min-[900px]:gap-10 min-[900px]:space-y-0"
  >
    <!-- PHASE 2: GATHER (Left Sticky Rail >= 900px) -->
    <section
      id="gather-section"
      bind:this={gatherEl}
      aria-labelledby="gather-heading"
      class="scroll-mt-20 space-y-5 min-[900px]:sticky min-[900px]:top-[4.5rem] min-[900px]:max-h-[calc(100dvh-5.5rem)] min-[900px]:overflow-y-auto min-[900px]:border-r min-[900px]:border-gold min-[900px]:pr-7"
    >
      <div class="flex items-center justify-between gap-2">
        <h2
          id="gather-heading"
          class="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-sage"
        >
          Gather
        </h2>
        {#if checkedIngredients.size > 0}
          <button
            type="button"
            class="min-h-[44px] px-2 text-xs font-medium text-muted underline-offset-4 hover:text-heading hover:underline"
            onclick={() => checkedIngredients.clear()}
          >
            Reset ({checkedIngredients.size})
          </button>
        {/if}
      </div>

      {#if view.ingredientGroups.length === 0}
        <p class="text-sm italic text-muted">
          {#if isFormatting}
            Ingredients will appear here once formatting finishes.
          {:else}
            No ingredients listed yet. Use Edit to add them.
          {/if}
        </p>
      {:else}
        <div class="space-y-6">
          {#each view.ingredientGroups as group, groupIdx (`${group.label}-${groupIdx}`)}
            <div class="space-y-1.5">
              {#if view.ingredientGroups.length > 1 || group.label !== 'Ingredients'}
                <h3 class="font-serif text-base font-semibold text-heading">{group.label}</h3>
              {/if}

              <ul class="divide-y divide-gold">
                {#each group.items as item (item.id)}
                  <li>
                    <button
                      type="button"
                      aria-pressed={checkedIngredients.has(item.id)}
                      class="flex min-h-[44px] w-full cursor-pointer items-baseline gap-2.5 rounded-lg px-1.5 py-2.5 text-left text-[0.95rem] leading-snug transition-opacity hover:bg-elevated-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper {checkedIngredients.has(
                        item.id,
                      )
                        ? 'opacity-45 line-through'
                        : ''}"
                      onclick={() => toggleIngredient(item.id)}
                    >
                      {#if item.amountText || item.gramHint}
                        <span class="shrink-0 tabular-nums text-ink">
                          {#if item.amountText}
                            <span class="font-medium">{item.amountText}</span>
                          {/if}
                          {#if item.gramHint}
                            <span class="ml-1 text-xs font-normal text-muted">{item.gramHint}</span>
                          {/if}
                        </span>
                      {/if}

                      <span class="min-w-0 flex-1">
                        <strong class="font-semibold text-heading">{item.name}</strong>{#if item.prep}<span class="text-muted">, {item.prep}</span>{/if}{#if item.note}<span class="text-muted"> ({item.note})</span>{/if}{#if item.isOptional}<span class="ml-1 text-xs italic text-muted">(optional)</span>{/if}
                      </span>
                    </button>
                  </li>
                {/each}
              </ul>
            </div>
          {/each}
        </div>
      {/if}
    </section>

    <!-- PHASE 3: EXECUTE (Right Column >= 900px) -->
    <section aria-labelledby="execute-heading" class="space-y-6">
      <div class="flex items-center justify-between gap-2">
        <h2
          id="execute-heading"
          class="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-sage"
        >
          Execute
        </h2>
        {#if completedSteps.size > 0}
          <button
            type="button"
            class="min-h-[44px] px-2 text-xs font-medium text-muted underline-offset-4 hover:text-heading hover:underline"
            onclick={() => completedSteps.clear()}
          >
            Clear progress ({completedSteps.size})
          </button>
        {/if}
      </div>

      {#if view.stepPhases.length === 0}
        <p class="text-sm italic text-muted">
          {#if isFormatting}
            Steps are being organized into clear phases…
          {:else}
            No cooking steps listed yet. Use Edit to add them.
          {/if}
        </p>
      {:else}
        <div class="space-y-8">
          {#each view.stepPhases as phase, phaseIdx (`${phase.title}-${phaseIdx}`)}
            <div class="space-y-3">
              <h3 class="border-b border-gold pb-2 font-serif text-xl font-semibold text-heading">
                {phase.title}
              </h3>

              <ol class="space-y-2.5">
                {#each phase.steps as step (step.id)}
                  <li>
                    <button
                      type="button"
                      aria-pressed={completedSteps.has(step.id)}
                      class="block min-h-[44px] w-full cursor-pointer rounded-xl px-3 py-3 text-left transition-all hover:bg-elevated-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper {completedSteps.has(
                        step.id,
                      )
                        ? 'opacity-45'
                        : ''}"
                      onclick={() => toggleStep(step.id)}
                    >
                      <div class="flex items-start gap-3">
                        <span
                          class="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold bg-elevated text-xs font-semibold tabular-nums text-sage"
                        >
                          {step.number}
                        </span>

                        <div class="min-w-0 flex-1 space-y-2">
                          <p class="text-[1.02rem] leading-[1.68] text-ink">
                            {#if step.leadIn}
                              <strong class="mr-1.5 font-semibold text-heading">{step.leadIn}.</strong>
                            {/if}
                            {#each step.segments as segment, segIdx (segIdx)}
                              {#if segment.type === 'amount'}
                                <span
                                  class="inline-block rounded-md bg-copper-tint px-1.5 py-0.5 font-semibold leading-none tabular-nums text-copper"
                                >
                                  {segment.value}
                                </span>
                              {:else if segment.type === 'cue'}
                                <em class="font-serif text-[1.06em] italic text-heading">
                                  {segment.value}
                                </em>
                              {:else}
                                {segment.value}
                              {/if}
                            {/each}
                          </p>

                          {#if step.techniqueNote}
                            <p class="border-l-2 border-gold pl-3 text-sm leading-relaxed text-muted">
                              {step.techniqueNote}
                            </p>
                          {/if}
                        </div>
                      </div>
                    </button>
                  </li>
                {/each}
              </ol>
            </div>
          {/each}
        </div>
      {/if}
    </section>
  </div>
</article>

<!-- Mobile Sticky Jump-Back-To-Ingredients Pill (< 900px) -->
{#if showJumpToIngredients}
  <button
    type="button"
    class="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-10 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold bg-canvas-bar px-4 text-xs font-semibold text-heading shadow-md backdrop-blur-sm transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper min-[900px]:hidden"
    onclick={scrollToGather}
  >
    <span>Ingredients</span>
    <span aria-hidden="true">↑</span>
  </button>
{/if}

<OriginalTextDrawer
  bind:open={originalOpen}
  title={view.title}
  sourceLabel={view.sourceLabel}
  sourceUrl={view.sourceUrl}
  originalText={view.originalTextDisplay}
/>

{#if view.galleryImages.length > 0}
  <PhotoLightbox
    bind:open={lightboxOpen}
    images={view.galleryImages}
    bind:index={lightboxIndex}
    title={view.title}
  />
{/if}
