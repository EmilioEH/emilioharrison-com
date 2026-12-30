<script lang="ts">
  import { untrack } from 'svelte'
  import { base } from '$app/paths'
  import {
    computeGroceryPlanSignature,
    isGroceryListFreshForPlan,
    type GroceryItem,
    type RecipeDoc,
  } from '@emilio/culinary'
  import AddItemSheet from '$lib/components/AddItemSheet.svelte'
  import ArtCard from '$lib/components/ArtCard.svelte'
  import Icon from '$lib/components/Icon.svelte'
  import PantryCheck from '$lib/components/PantryCheck.svelte'
  import ScreenBar from '$lib/components/ScreenBar.svelte'
  import WeekSheet from '$lib/components/WeekSheet.svelte'
  import { getMealsBackend, type Unsubscribe } from '$lib/firebase/client'
  import { shortDishNames } from '$lib/recipes/dish-names'
  import {
    describeGroceryItem,
    findMealsNotOnList,
    groupGroceryItemsByAisle,
  } from '$lib/recipes/grocery-sync'
  import { weekLabel, weekTitle } from '$lib/recipes/week-label'
  import { authStore } from '$lib/stores/auth.svelte'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  let choosingWeek = $state(false)
  let pantryOpen = $state(false)
  let addOpen = $state(false)
  let showPantry = $state(false)

  let busyItemKey = $state<string | null>(null)
  let actionError = $state<string | null>(null)
  let lastAutoGenKey = $state<string>('')

  // Live subscriptions for the ~3-7 uncooked planned recipes of the active week
  let loadedRecipes = $state.raw<Record<string, RecipeDoc>>({})
  let resolvedRecipeIds = $state.raw<string[]>([])
  let recipesSubKey = $state<string>('')
  let recipeSubError = $state<string | null>(null)

  const activeWeekStart = $derived(weeklyPlanStore.weekStartDate)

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

  /** Checked items stay where they are, crossed off, so a wrong tap is easy to take back. */
  const listItems = $derived(groceryListStore.items.filter((item) => !item.isPantrySkipped))
  const inCart = $derived(listItems.filter((item) => item.isChecked).length)
  const inPantry = $derived(groceryListStore.items.filter((item) => item.isPantrySkipped))

  const shortName = $derived(
    shortDishNames(
      groceryListStore.items.flatMap((item) =>
        item.sourceBreakdown.map((source) => source.recipeTitle?.trim() ?? ''),
      ),
    ),
  )
  const aisles = $derived(
    groupGroceryItemsByAisle(listItems, householdStore.aisleOrder).map((group) => ({
      aisle: group.aisle,
      items: group.items.map((item) => ({ item, detail: describeGroceryItem(item, shortName) })),
    })),
  )
  const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

  const uncookedMealCount = $derived(
    weeklyPlanStore.meals.filter((meal) => !meal.isCooked).length,
  )

  async function save(item: GroceryItem, change: () => Promise<void>) {
    actionError = null
    busyItemKey = item.key
    try {
      await change()
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not save that. Please try again.'
    } finally {
      busyItemKey = null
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

  const problem = $derived(
    actionError ?? groceryListStore.generationError ?? groceryListStore.error ?? recipeSubError,
  )
  const working = $derived(groceryListStore.loading || groceryListStore.generating)
</script>

<svelte:head>
  <title>Shop · Our Table</title>
</svelte:head>

<ScreenBar title="Shop">
  {#snippet action()}
    <button
      type="button"
      aria-label="{weekTitle(activeWeekStart)}. Change the week."
      class="bar-button bar-button-outline"
      onclick={() => (choosingWeek = true)}
    >
      {weekTitle(activeWeekStart)}
    </button>
  {/snippet}
</ScreenBar>

<main class="mx-auto max-w-5xl px-4 pb-[calc(var(--tabs-height)+7rem)] pt-3.5 sm:px-6">
  <div class="space-y-3 empty:hidden">
    {#if problem}
      <div role="alert" class="alert-box">
        <p>{problem}</p>
        {#if groceryListStore.generationError && uncookedMealCount > 0}
          <button
            type="button"
            class="text-link"
            disabled={groceryListStore.generating}
            onclick={handleRefreshStoreList}
          >
            Try again
          </button>
        {/if}
      </div>
    {/if}

    {#if mealsNotOnList.length > 0}
      <section aria-label="Recipes not on this list" class="alert-box">
        <h2 class="part-title">Not on this list yet</h2>
        <ul class="mt-1 space-y-1">
          {#each mealsNotOnList as meal (meal.recipeId)}
            <li>
              {#if meal.reason === 'not-found'}
                <strong>{meal.title}</strong> can't be found, so its food isn't here.
                <a href="{base}/plan" class="text-link">Open Plan</a>
              {:else if meal.reason === 'formatting'}
                <strong>{meal.title}</strong> is still being put in your format. Its food will be added
                when that's done.
              {:else}
                <strong>{meal.title}</strong> has no ingredients saved, so its food isn't here.
                <a href="{base}/recipes/{meal.recipeId}" class="text-link">Open recipe</a>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if unreviewedStaples.length > 0}
      <button
        type="button"
        class="flex w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] border-edge bg-card px-3.5 py-3 text-left transition-colors hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"
        onclick={() => (pantryOpen = true)}
      >
        <span>
          <span class="block text-[17px] font-bold leading-snug text-heading">Check the pantry first</span>
          <span class="block text-[15.5px] leading-snug text-muted">
            {unreviewedStaples.length}
            {unreviewedStaples.length === 1 ? 'thing' : 'things'} you may already have
          </span>
        </span>
        <Icon name="right" class="h-6 w-6 text-heading" />
      </button>
    {/if}
  </div>

  {#if working && listItems.length === 0}
    <p role="status" class="pt-10 text-center text-[18px] text-muted">
      {groceryListStore.generating ? 'Putting your list together…' : 'Opening your list…'}
    </p>
  {:else if groceryListStore.items.length === 0}
    <div class="pt-1.5">
      {#if uncookedMealCount === 0}
        <ArtCard title="Nothing to buy yet" text="Choose dinners and the list fills in.">
          <a href="{base}/" class="btn-main">Choose dinners</a>
          <button type="button" class="btn-second !min-h-[54px]" onclick={() => (addOpen = true)}>
            Add an item
          </button>
        </ArtCard>
      {:else if !problem && mealsNotOnList.length === 0}
        <p role="status" class="pt-8 text-center text-[18px] text-muted">
          Your dinners for {weekLabel(activeWeekStart)} don't need anything.
        </p>
      {/if}
    </div>
  {:else}
    <div class="flex min-h-[44px] items-center justify-between gap-3 text-[16px]" role="status">
      <p class="font-bold text-heading">
        {#if listItems.length > 0 && inCart === listItems.length}
          Everything is in the cart
        {:else}
          {listItems.length} {listItems.length === 1 ? 'thing' : 'things'}
        {/if}
      </p>
      <p class="text-muted">
        {#if groceryListStore.generating}
          Updating…
        {:else if inCart > 0}
          {inCart} in the cart
        {/if}
      </p>
    </div>

    <div class="gap-x-9 min-[680px]:columns-2">
      {#each aisles as aisle (aisle.aisle)}
        <section aria-label={aisle.aisle} class="break-inside-avoid pb-3">
          <div class="flex items-baseline justify-between border-b-[1.5px] border-edge pb-1.5 pt-1">
            <h2 class="text-[22px] font-semibold leading-tight">{aisle.aisle}</h2>
            <span class="text-[16px] text-muted">{aisle.items.length}</span>
          </div>
          <ul>
            {#each aisle.items as { item, detail } (item.key)}
              <li class="flex items-center border-b border-gold">
                <button
                  type="button"
                  aria-pressed={item.isChecked}
                  disabled={busyItemKey === item.key}
                  class="grid min-h-[56px] min-w-0 flex-1 grid-cols-[32px_minmax(0,1fr)] items-center gap-3.5 py-[11px] text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge disabled:opacity-60"
                  onclick={() =>
                    save(item, () => groceryListStore.setChecked(item.key, !item.isChecked))}
                >
                  <span
                    class="flex h-8 w-8 items-center justify-center rounded-[9px] border-[2.5px] {item.isChecked
                      ? 'border-select bg-select text-on-select'
                      : 'border-heading'}"
                    aria-hidden="true"
                  >
                    {#if item.isChecked}<Icon name="check" class="h-5 w-5 [stroke-width:3]" />{/if}
                  </span>
                  <span class="min-w-0 break-words {item.isChecked ? 'line-through' : ''}">
                    <span
                      class="block text-[19px] leading-tight {item.isChecked
                        ? 'text-muted'
                        : 'font-bold text-heading'}"
                    >
                      {capital(item.displayName)}
                    </span>
                    {#if detail}
                      <span class="mt-0.5 block text-[15.5px] leading-snug text-muted">{detail}</span>
                    {/if}
                    {#if item.addedDeltaText && !item.isChecked}
                      <span
                        class="mt-1 inline-block rounded-lg bg-warn px-2 py-0.5 text-[15px] font-semibold leading-snug text-ink"
                      >
                        {item.addedDeltaText}
                      </span>
                    {/if}
                  </span>
                </button>
                {#if item.isManual}
                  <button
                    type="button"
                    aria-label="Remove {item.displayName}"
                    disabled={busyItemKey === item.key}
                    class="-mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge disabled:opacity-60"
                    onclick={() => save(item, () => groceryListStore.removeManualItem(item.key))}
                  >
                    <Icon name="close" class="h-5 w-5" />
                  </button>
                {/if}
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>

    {#if inPantry.length > 0}
      <section aria-label="Already in the pantry" class="mt-1">
        <button
          type="button"
          aria-expanded={showPantry}
          class="flex min-h-[52px] w-full items-center justify-between gap-3 border-b-[1.5px] border-edge text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"
          onclick={() => (showPantry = !showPantry)}
        >
          <span class="font-serif text-[22px] font-semibold leading-tight text-heading">
            Already in the pantry
            <span class="font-sans text-[16px] font-normal text-muted">{inPantry.length}</span>
          </span>
          <Icon name={showPantry ? 'up' : 'down'} class="h-5 w-5 text-heading" />
        </button>
        {#if showPantry}
          <ul>
            {#each inPantry as item (item.key)}
              <li class="flex items-center justify-between gap-3 border-b border-gold py-1.5">
                <span class="min-w-0 break-words">
                  <span class="block text-[18px] leading-tight text-ink">{capital(item.displayName)}</span>
                  <span class="block text-[15.5px] leading-snug text-muted">
                    {describeGroceryItem(item, shortName)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label="Need {item.displayName}"
                  disabled={busyItemKey === item.key}
                  class="text-link shrink-0"
                  onclick={() => save(item, () => groceryListStore.setPantrySkipped(item.key, false))}
                >
                  Need it
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/if}

    {#if normalizingPlannedCount > 0}
      <p class="mt-4 text-[16px] leading-snug text-muted">
        {normalizingPlannedCount === 1 ? 'One recipe is' : `${normalizingPlannedCount} recipes are`} still
        being put in your format. The list updates by itself.
      </p>
    {/if}

    {#if groceryListStore.smartStoreUnitsEnabled && uncookedMealCount > 0}
      <button
        type="button"
        class="text-link mt-3"
        disabled={groceryListStore.generating}
        onclick={handleRefreshStoreList}
      >
        {groceryListStore.generating ? 'Updating the list…' : 'Refresh list'}
      </button>
    {/if}
  {/if}
</main>

{#if groceryListStore.items.length > 0 || uncookedMealCount > 0}
  <div class="foot">
    <button
      type="button"
      class="btn-main mx-auto flex w-full max-w-2xl"
      onclick={() => (addOpen = true)}
    >
      Add an item
    </button>
  </div>
{/if}

<WeekSheet bind:open={choosingWeek} />
<AddItemSheet bind:open={addOpen} />
<PantryCheck bind:open={pantryOpen} items={unreviewedStaples} {shortName} />
