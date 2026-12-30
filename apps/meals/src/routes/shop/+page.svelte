<script lang="ts">
  import { untrack } from 'svelte'
  import { base } from '$app/paths'
  import {
    classifyAisle,
    computeGroceryPlanSignature,
    isGroceryListFreshForPlan,
    type GroceryItem,
    type RecipeDoc,
  } from '@emilio/culinary'
  import PantrySweepDialog from '$lib/components/PantrySweepDialog.svelte'
  import { getMealsBackend, type Unsubscribe } from '$lib/firebase/client'
  import {
    findMealsNotOnList,
    formatGrocerySources,
    formatWeekRange,
    getWeekRelativeLabel,
    groupGroceryItemsByAisle,
    shiftWeekIso,
  } from '$lib/recipes/grocery-sync'
  import { authStore } from '$lib/stores/auth.svelte'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { getMondayIso, weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  const todayMonday = getMondayIso()
  const nextMonday = shiftWeekIso(todayMonday, 1)

  let sweepOpen = $state(false)
  let cartOpen = $state(false)
  let pantryOpen = $state(false)

  // Quick-add manual staple form state
  let manualName = $state('')
  let manualAmount = $state('')
  let manualAisleOverride = $state<string | null>(null)
  let addingManual = $state(false)
  let manualNameInput: HTMLInputElement | undefined = $state()

  let busyItemKey = $state<string | null>(null)
  let actionError = $state<string | null>(null)
  let lastAutoGenKey = $state<string>('')

  // Live subscriptions for the ~3-7 uncooked planned recipes of the active week
  let loadedRecipes = $state.raw<Record<string, RecipeDoc>>({})
  let resolvedRecipeIds = $state.raw<string[]>([])
  let recipesSubKey = $state<string>('')
  let recipeSubError = $state<string | null>(null)

  const activeWeekStart = $derived(weeklyPlanStore.weekStartDate)
  const weekRangeLabel = $derived(formatWeekRange(activeWeekStart))
  const relativeWeekLabel = $derived(getWeekRelativeLabel(activeWeekStart, todayMonday))

  const uncookedIdsKey = $derived(
    Array.from(
      new Set(
        weeklyPlanStore.meals
          .filter((meal) => !meal.isCooked)
          .map((meal) => meal.recipeId),
      ),
    )
      .sort()
      .join('\0'),
  )

  const availableAisles = $derived.by(() => {
    const seen = new Set<string>()
    const out: string[] = []
    for (const aisle of householdStore.aisleOrder) {
      const trimmed = aisle.trim()
      if (!trimmed || seen.has(trimmed.toLowerCase())) continue
      seen.add(trimmed.toLowerCase())
      out.push(trimmed)
    }
    if (!seen.has('other')) out.push('Other')
    return out
  })

  const guessedAisle = $derived.by(() => {
    const trimmed = manualName.trim()
    if (!trimmed) return availableAisles[0] ?? 'Other'
    const guess = classifyAisle(trimmed)
    const match = availableAisles.find((a) => a.toLowerCase() === guess.toLowerCase())
    return match ?? (availableAisles.find((a) => a.toLowerCase() === 'other') ?? availableAisles[0] ?? 'Other')
  })

  const selectedManualAisle = $derived(manualAisleOverride ?? guessedAisle)

  // Subscribe to the active week's planned recipe docs so edits & background normalizations live-sync.
  // Tracks only primitive `uncookedIdsKey` so day pins or serving-scale edits never tear down listeners.
  $effect(() => {
    const ready = authStore.ready
    const familyId = authStore.familyId
    const planLoading = weeklyPlanStore.loading
    const key = uncookedIdsKey

    if (!ready || !familyId || planLoading) {
      loadedRecipes = {}
      resolvedRecipeIds = []
      recipesSubKey = ''
      recipeSubError = null
      return
    }

    const ids = key ? key.split('\0') : []
    loadedRecipes = {}
    resolvedRecipeIds = []
    recipesSubKey = key
    recipeSubError = null

    if (ids.length === 0) {
      return
    }

    let cancelled = false
    const localRecipes: Record<string, RecipeDoc> = {}
    const localResolved = new Set<string>()
    const unsubs: Unsubscribe[] = []

    untrack(() => {
      const backend = getMealsBackend()
      for (const id of ids) {
        const unsub = backend.subscribeRecipe(
          id,
          (doc) => {
            if (cancelled) return
            if (doc) {
              localRecipes[id] = doc
            } else {
              delete localRecipes[id]
            }
            localResolved.add(id)
            loadedRecipes = { ...localRecipes }
            resolvedRecipeIds = [...localResolved]
          },
          (err) => {
            if (cancelled) return
            recipeSubError = err.message
          },
        )
        unsubs.push(unsub)
      }
    })

    return () => {
      cancelled = true
      for (const unsub of unsubs) {
        unsub()
      }
    }
  })

  // Reconcile derived grocery items whenever planned meals, live recipes, or household staples change.
  // In production, delegates to the AI store-unit organizer so ingredients appear in real grocery
  // store units (heads of garlic, bunches of herbs, cartons of broth, whole onions).
  $effect(() => {
    if (!authStore.ready || !authStore.familyId) return
    if (weeklyPlanStore.loading || groceryListStore.loading) return

    const planWeek = weeklyPlanStore.weekStartDate
    if (groceryListStore.weekStartDate !== planWeek) return
    if (weeklyPlanStore.plan && weeklyPlanStore.plan.weekStartDate !== planWeek) {
      return
    }
    const currentList = groceryListStore.list
    if (currentList && currentList.weekStartDate !== planWeek) {
      return
    }
    if (recipeSubError) return

    const key = uncookedIdsKey
    if (recipesSubKey !== key) return

    const requiredIds = key ? key.split('\0') : []
    const allResolved = requiredIds.every((id) => resolvedRecipeIds.includes(id))
    if (!allResolved) return

    const mealsSnapshot = weeklyPlanStore.meals
    const recipesSnapshot = loadedRecipes
    const staplesSnapshot = householdStore.pantryStaples

    if (groceryListStore.smartStoreUnitsEnabled) {
      const signature = computeGroceryPlanSignature(mealsSnapshot, recipesSnapshot)
      if (isGroceryListFreshForPlan(currentList?.itemsByKey, signature)) {
        return
      }
      const autoKey = `${planWeek}::${signature}`
      if (autoKey === lastAutoGenKey) return

      untrack(() => {
        lastAutoGenKey = autoKey
        groceryListStore.generateStoreList(planWeek, { force: false }).catch(() => {
          // Error surfaced via groceryListStore.generationError
        })
      })
      return
    }

    untrack(() => {
      groceryListStore
        .syncDerivedFromPlan(mealsSnapshot, recipesSnapshot, staplesSnapshot, planWeek)
        .catch(() => {
          // Error surfaced via groceryListStore.error
        })
    })
  })

  const normalizingPlannedCount = $derived(
    Object.values(loadedRecipes).filter(
      (doc) =>
        doc.normalizationStatus === 'pending' || doc.normalizationStatus === 'processing',
    ).length,
  )

  const mealsNotOnList = $derived(
    findMealsNotOnList(weeklyPlanStore.meals, loadedRecipes, resolvedRecipeIds).map((meal) => ({
      ...meal,
      title:
        meal.title || recipeIndexStore.entriesById[meal.recipeId]?.title || 'One planned recipe',
    })),
  )

  const unreviewedStaples = $derived<GroceryItem[]>(
    groceryListStore.items.filter(
      (item) =>
        !item.isManual &&
        item.isPantryStaple &&
        !item.pantrySweepReviewed &&
        !item.isChecked &&
        !item.isPantrySkipped,
    ),
  )

  const activeItems = $derived<GroceryItem[]>(
    groceryListStore.items.filter((item) => !item.isChecked && !item.isPantrySkipped),
  )

  const checkedItems = $derived<GroceryItem[]>(
    groceryListStore.items.filter((item) => item.isChecked),
  )

  const pantrySkippedItems = $derived<GroceryItem[]>(
    groceryListStore.items.filter((item) => !item.isChecked && item.isPantrySkipped),
  )

  const aisleGroups = $derived(
    groupGroceryItemsByAisle(activeItems, householdStore.aisleOrder).map((group) => ({
      aisle: group.aisle,
      entries: group.items.map((item) => ({
        item,
        sources: formatGrocerySources(item),
      })),
    })),
  )

  const uncookedMealCount = $derived(
    weeklyPlanStore.meals.filter((meal) => !meal.isCooked).length,
  )

  async function handleToggleChecked(item: GroceryItem) {
    actionError = null
    busyItemKey = item.key
    try {
      await groceryListStore.setChecked(item.key, !item.isChecked)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update item.'
    } finally {
      busyItemKey = null
    }
  }

  async function handleRestorePantryItem(item: GroceryItem) {
    actionError = null
    busyItemKey = item.key
    try {
      await groceryListStore.setPantrySkipped(item.key, false)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not restore item from pantry.'
    } finally {
      busyItemKey = null
    }
  }

  async function handleRemoveManual(item: GroceryItem) {
    actionError = null
    busyItemKey = item.key
    try {
      await groceryListStore.removeManualItem(item.key)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not remove item.'
    } finally {
      busyItemKey = null
    }
  }

  async function handleAddManual(event: SubmitEvent) {
    event.preventDefault()
    const name = manualName.trim()
    if (!name) return

    actionError = null
    addingManual = true
    try {
      await groceryListStore.addManualItem(name, manualAmount.trim(), selectedManualAisle)
      manualName = ''
      manualAmount = ''
      manualAisleOverride = null
      manualNameInput?.focus()
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not add staple.'
    } finally {
      addingManual = false
    }
  }
  async function handleRefreshStoreList() {
    actionError = null
    lastAutoGenKey = ''
    try {
      await groceryListStore.generateStoreList(activeWeekStart, { force: true })
    } catch {
      // Surfaced via groceryListStore.generationError
    }
  }
</script>

<svelte:head>
  <title>Shop · Our Table</title>
</svelte:head>

<div class="space-y-6">
  <!-- Editorial Header -->
  <header class="flex flex-wrap items-end justify-between gap-4 border-b border-gold pb-5">
    <div class="space-y-1">
      <p class="text-xs font-medium uppercase tracking-[0.18em] text-sage">
        {householdStore.family?.name ?? 'Household Cookbook'}
      </p>
      <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 class="font-serif text-3xl font-semibold tracking-tight text-heading sm:text-4xl">
          Shop
        </h1>
        {#if groceryListStore.items.length > 0}
          <span class="text-sm tabular-nums text-muted">
            {#if activeItems.length === 0}
              All in cart
            {:else}
              {activeItems.length} left
              {#if checkedItems.length > 0}
                · {checkedItems.length} in cart
              {/if}
            {/if}
          </span>
        {/if}
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      {#if groceryListStore.smartStoreUnitsEnabled && uncookedMealCount > 0}
        <button
          type="button"
          disabled={groceryListStore.generating}
          class="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold bg-elevated-card px-4 text-sm font-medium text-heading transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-not-allowed disabled:opacity-60"
          onclick={handleRefreshStoreList}
        >
          <svg
            class="h-4 w-4 shrink-0 text-muted {groceryListStore.generating ? 'animate-spin' : ''}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>{groceryListStore.generating ? 'Organizing…' : 'Refresh list'}</span>
        </button>
      {/if}

      <a
        href="{base}/plan"
        class="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold bg-elevated-card px-4 text-sm font-medium text-heading transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
      >
        <span class="tabular-nums">
          {uncookedMealCount} {uncookedMealCount === 1 ? 'meal' : 'meals'} planned
        </span>
        <svg
          class="h-4 w-4 shrink-0 text-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </a>
    </div>
  </header>

  <!-- Active Week Selector (Synced with Plan) -->
  <section
    aria-label="Active shopping week"
    class="flex flex-col gap-3 rounded-2xl border border-gold bg-elevated-card p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
  >
    <div class="flex items-center justify-between gap-2 sm:justify-start">
      <button
        type="button"
        aria-label="Previous week"
        class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-gold bg-canvas text-heading transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        onclick={() => weeklyPlanStore.setWeek(shiftWeekIso(activeWeekStart, -1))}
      >
        <svg
          class="h-4 w-4"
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
      </button>

      <div class="min-w-[11rem] text-center sm:px-2 sm:text-left">
        <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage">
          {relativeWeekLabel ?? 'Week of'}
        </p>
        <p class="font-serif text-lg font-semibold tabular-nums leading-tight text-heading">
          {weekRangeLabel}
        </p>
      </div>

      <button
        type="button"
        aria-label="Next week"
        class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-gold bg-canvas text-heading transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        onclick={() => weeklyPlanStore.setWeek(shiftWeekIso(activeWeekStart, 1))}
      >
        <svg
          class="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        aria-pressed={activeWeekStart === todayMonday}
        class="min-h-[44px] flex-1 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper sm:flex-initial {activeWeekStart === todayMonday
          ? 'border-select bg-select text-on-select'
          : 'border-gold bg-canvas text-heading hover:bg-surface'}"
        onclick={() => weeklyPlanStore.setWeek(todayMonday)}
      >
        This Week
      </button>
      <button
        type="button"
        aria-pressed={activeWeekStart === nextMonday}
        class="min-h-[44px] flex-1 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper sm:flex-initial {activeWeekStart === nextMonday
          ? 'border-select bg-select text-on-select'
          : 'border-gold bg-canvas text-heading hover:bg-surface'}"
        onclick={() => weeklyPlanStore.setWeek(nextMonday)}
      >
        Next Week
      </button>
    </div>
  </section>

  {#if groceryListStore.generating}
    <p
      role="status"
      aria-live="polite"
      class="flex items-center gap-2 rounded-xl border border-sage-soft bg-sage-tint px-4 py-2.5 text-xs font-medium text-sage"
    >
      <span class="h-2 w-2 animate-pulse rounded-full bg-sage" aria-hidden="true"></span>
      <span>Converting recipe ingredients into grocery store units…</span>
    </p>
  {/if}

  {#if normalizingPlannedCount > 0}
    <p
      class="flex items-center gap-2 rounded-xl border border-sage-soft bg-sage-tint px-4 py-2.5 text-xs font-medium text-sage"
    >
      <span class="h-2 w-2 animate-pulse rounded-full bg-sage" aria-hidden="true"></span>
      <span>
        Updating automatically as {normalizingPlannedCount}
        {normalizingPlannedCount === 1 ? 'recipe finishes' : 'recipes finish'} formatting…
      </span>
    </p>
  {/if}

  {#if groceryListStore.generationError || groceryListStore.error || recipeSubError || actionError}
    <div
      role="alert"
      class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-copper-soft bg-copper-tint px-4 py-3 text-sm font-medium text-copper"
    >
      <p class="min-w-0 flex-1">
        {actionError ?? groceryListStore.generationError ?? groceryListStore.error ?? recipeSubError}
      </p>
      {#if groceryListStore.generationError && uncookedMealCount > 0}
        <button
          type="button"
          disabled={groceryListStore.generating}
          class="inline-flex min-h-[36px] shrink-0 items-center rounded-full bg-copper px-4 text-xs font-semibold text-on-copper transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
          onclick={handleRefreshStoreList}
        >
          Try again
        </button>
      {/if}
    </div>
  {/if}

  {#if mealsNotOnList.length > 0}
    <section
      aria-label="Recipes not on this list"
      class="rounded-2xl border border-copper-soft bg-copper-tint px-4 py-3"
    >
      <h2 class="font-serif text-lg font-semibold text-heading">Not on this list yet</h2>
      <ul class="mt-1 space-y-1 text-sm text-ink">
        {#each mealsNotOnList as meal (meal.recipeId)}
          <li>
            {#if meal.reason === 'not-found'}
              <strong class="font-semibold">{meal.title}</strong> can't be found, so its food isn't here.
              <a href="{base}/plan" class="inline-block py-2 font-semibold text-copper underline underline-offset-4">
                Open Plan
              </a>
            {:else if meal.reason === 'formatting'}
              <strong class="font-semibold">{meal.title}</strong> is still being formatted. Its food will be
              added when that's done.
            {:else}
              <strong class="font-semibold">{meal.title}</strong> has no ingredients saved, so its food isn't
              here.
              <a
                href="{base}/recipes/{meal.recipeId}"
                class="inline-block py-2 font-semibold text-copper underline underline-offset-4"
              >
                Open recipe
              </a>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <!-- 30-Second Pantry Sweep Callout -->
  {#if unreviewedStaples.length > 0}
    <section
      aria-label="Quick pantry sweep"
      class="flex flex-col justify-between gap-3 rounded-2xl border border-copper-soft bg-callout p-4 sm:flex-row sm:items-center"
    >
      <div class="min-w-0 space-y-0.5">
        <p class="font-serif text-lg font-semibold text-heading">
          Quick pantry sweep · {unreviewedStaples.length}
          {unreviewedStaples.length === 1 ? 'staple' : 'staples'}
        </p>
        <p class="text-xs text-muted">
          Mark what's already in your kitchen before you head to the store.
        </p>
      </div>
      <button
        type="button"
        class="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-copper px-5 text-sm font-semibold text-on-copper transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        onclick={() => (sweepOpen = true)}
      >
        Review Staples
      </button>
    </section>
  {/if}

  <!-- Quick-Add Manual Staples -->
  <form
    onsubmit={handleAddManual}
    class="rounded-2xl border border-gold bg-elevated-card p-3 sm:p-4"
  >
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div class="flex flex-1 gap-2">
        <label for="manual-item-name" class="sr-only">Add extra item</label>
        <input
          id="manual-item-name"
          bind:this={manualNameInput}
          type="text"
          bind:value={manualName}
          placeholder="Add staple (milk, paper towels, coffee)…"
          class="min-h-[44px] min-w-0 flex-1 rounded-xl border border-gold bg-canvas px-3.5 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
        />
        <label for="manual-item-amount" class="sr-only">Amount (optional)</label>
        <input
          id="manual-item-amount"
          type="text"
          bind:value={manualAmount}
          placeholder="Qty"
          class="min-h-[44px] w-24 shrink-0 rounded-xl border border-gold bg-canvas px-3 text-sm tabular-nums text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper sm:w-28"
        />
      </div>

      <div class="flex items-center gap-2">
        <label for="manual-item-aisle" class="sr-only">Aisle</label>
        <select
          id="manual-item-aisle"
          value={selectedManualAisle}
          onchange={(e) => (manualAisleOverride = e.currentTarget.value)}
          class="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-gold bg-canvas px-3 text-xs font-medium text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper sm:flex-initial"
        >
          {#each availableAisles as aisle (aisle)}
            <option value={aisle}>{aisle}</option>
          {/each}
        </select>

        <button
          type="submit"
          disabled={addingManual || !manualName.trim()}
          class="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-copper px-5 text-sm font-semibold text-on-copper transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add
        </button>
      </div>
    </div>
  </form>

  <!-- Main Grocery List -->
  {#if (groceryListStore.loading || groceryListStore.generating) && groceryListStore.items.length === 0}
    <div class="space-y-3" aria-busy="true" aria-label="Loading shopping list">
      {#each [1, 2, 3] as skeleton (skeleton)}
        <div class="h-16 animate-pulse rounded-2xl border border-gold bg-elevated-subtle"></div>
      {/each}
    </div>
  {:else if groceryListStore.items.length === 0}
    <section class="rounded-2xl border border-gold bg-elevated-card px-6 py-12 text-center">
      <h2 class="font-serif text-2xl font-semibold text-heading">Your shopping list is empty</h2>
      <p class="mx-auto mt-2 max-w-md text-sm text-muted">
        Add meals to your weekly lineup to build a consolidated, aisle-sorted list — or quick-add household staples above.
      </p>
      <a
        href="{base}/plan"
        class="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-copper px-5 text-sm font-semibold text-on-copper transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
      >
        Plan This Week's Meals
      </a>
    </section>
  {:else}
    <!-- Active Aisles -->
    {#if aisleGroups.length === 0}
      <section class="rounded-2xl border border-sage-soft bg-sage-tint px-6 py-8 text-center">
        <p class="font-serif text-xl font-semibold text-heading">Everything is in the cart!</p>
        <p class="mt-1 text-sm text-muted">
          You're all set for {weekRangeLabel}. Need anything else? Add it above.
        </p>
      </section>
    {:else}
      <div class="space-y-6">
        {#each aisleGroups as group (group.aisle)}
          <section aria-label={group.aisle} class="space-y-2">
            <div class="flex items-baseline justify-between border-b border-gold pb-1.5">
              <h2 class="font-serif text-lg font-semibold text-heading">{group.aisle}</h2>
              <span class="text-xs tabular-nums text-muted">{group.entries.length}</span>
            </div>

            <ul class="divide-y divide-gold rounded-2xl border border-gold bg-elevated-card">
              {#each group.entries as { item, sources } (item.key)}
                <li class="flex items-center gap-1 pr-1.5">
                  <button
                    type="button"
                    disabled={busyItemKey === item.key}
                    aria-pressed={item.isChecked}
                    class="flex min-h-[52px] min-w-0 flex-1 cursor-pointer items-start gap-3.5 rounded-2xl px-3.5 py-2.5 text-left transition-colors hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-copper disabled:opacity-60"
                    onclick={() => handleToggleChecked(item)}
                  >
                    <span
                      class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-gold bg-canvas transition-colors"
                      aria-hidden="true"
                    ></span>

                    <span class="min-w-0 flex-1">
                      <span class="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[0.95rem] leading-snug">
                        {#if item.amountText}
                          <span class="font-medium tabular-nums text-muted">
                            {item.amountText}
                          </span>
                        {/if}
                        <strong class="font-semibold text-heading">{item.displayName}</strong>
                        {#if item.addedDeltaText}
                          <span
                            class="inline-flex items-center rounded-full border border-copper-soft bg-copper-tint px-2 py-0.5 text-[11px] font-semibold tabular-nums text-copper"
                          >
                            {item.addedDeltaText}
                          </span>
                        {/if}
                      </span>
                      {#if sources}
                        <span class="mt-0.5 block truncate text-xs text-muted">
                          {sources}
                        </span>
                      {/if}
                    </span>
                  </button>

                  {#if item.isManual}
                    <button
                      type="button"
                      disabled={busyItemKey === item.key}
                      aria-label="Delete {item.displayName}"
                      class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                      onclick={() => handleRemoveManual(item)}
                    >
                      <svg
                        class="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  {/if}
                </li>
              {/each}
            </ul>
          </section>
        {/each}
      </div>
    {/if}

    <!-- Collapsible "In cart (N)" Section -->
    {#if checkedItems.length > 0}
      <section
        aria-label="Items in cart"
        class="overflow-hidden rounded-2xl border border-gold bg-elevated-subtle"
      >
        <button
          type="button"
          aria-expanded={cartOpen}
          class="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-copper"
          onclick={() => (cartOpen = !cartOpen)}
        >
          <span class="flex items-center gap-2.5">
            <span
              class="inline-flex h-5 w-5 items-center justify-center rounded-full bg-select text-on-select"
              aria-hidden="true"
            >
              <svg
                class="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <span class="font-serif text-base font-semibold text-heading">
              In cart (<span class="tabular-nums">{checkedItems.length}</span>)
            </span>
          </span>

          <svg
            class="h-4 w-4 text-muted transition-transform {cartOpen ? 'rotate-180' : ''}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {#if cartOpen}
          <ul class="divide-y divide-gold border-t border-gold">
            {#each checkedItems as item (item.key)}
              <li class="flex items-center gap-1 pr-1.5">
                <button
                  type="button"
                  disabled={busyItemKey === item.key}
                  aria-pressed="true"
                  class="flex min-h-[48px] min-w-0 flex-1 cursor-pointer items-center gap-3.5 px-4 py-2 text-left text-muted transition-colors hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-copper disabled:opacity-60"
                  onclick={() => handleToggleChecked(item)}
                >
                  <span
                    class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-select bg-select text-on-select"
                    aria-hidden="true"
                  >
                    <svg
                      class="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </span>

                  <span class="min-w-0 flex-1 truncate text-sm line-through">
                    {#if item.amountText}
                      <span class="mr-1.5 tabular-nums">{item.amountText}</span>
                    {/if}
                    <span>{item.displayName}</span>
                  </span>
                </button>

                {#if item.isManual}
                  <button
                    type="button"
                    disabled={busyItemKey === item.key}
                    aria-label="Delete {item.displayName}"
                    class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                    onclick={() => handleRemoveManual(item)}
                  >
                    <svg
                      class="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/if}

    <!-- Collapsible "In pantry (N)" Footer -->
    {#if pantrySkippedItems.length > 0}
      <section
        aria-label="Items already in pantry"
        class="overflow-hidden rounded-2xl border border-gold bg-elevated-subtle"
      >
        <button
          type="button"
          aria-expanded={pantryOpen}
          class="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-copper"
          onclick={() => (pantryOpen = !pantryOpen)}
        >
          <span class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span class="font-serif text-base font-semibold text-muted">
              In pantry (<span class="tabular-nums">{pantrySkippedItems.length}</span>)
            </span>
            <span class="text-xs text-muted">Tap any item to add back to list</span>
          </span>

          <svg
            class="h-4 w-4 shrink-0 text-muted transition-transform {pantryOpen ? 'rotate-180' : ''}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {#if pantryOpen}
          <ul class="divide-y divide-gold border-t border-gold">
            {#each pantrySkippedItems as item (item.key)}
              <li>
                <button
                  type="button"
                  disabled={busyItemKey === item.key}
                  class="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left transition-colors hover:bg-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-copper disabled:opacity-60"
                  onclick={() => handleRestorePantryItem(item)}
                >
                  <span class="min-w-0 flex-1 truncate text-sm text-muted">
                    {#if item.amountText}
                      <span class="mr-1.5 tabular-nums">{item.amountText}</span>
                    {/if}
                    <span class="font-medium text-ink">{item.displayName}</span>
                  </span>
                  <span class="shrink-0 text-xs font-semibold text-copper">+ Need it</span>
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/if}
  {/if}
</div>

<PantrySweepDialog bind:open={sweepOpen} items={unreviewedStaples} />
