<script lang="ts">
  import {
    canCheckDiet,
    matchDietaryExclusions,
    matchesProteinFilter,
    sortProteinOptions,
    type RecipeIndexEntry,
  } from '@emilio/culinary'
  import CaptureDialog from '$lib/components/CaptureDialog.svelte'
  import DietNote from '$lib/components/DietNote.svelte'
  import RecipeCard from '$lib/components/RecipeCard.svelte'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  const TIME_FILTERS = [
    { minutes: 20, label: '≤ 20m' },
    { minutes: 35, label: '≤ 35m' },
    { minutes: 60, label: '≤ 60m' },
  ] as const

  let captureOpen = $state(false)
  let searchQuery = $state('')
  let selectedProtein = $state<string | null>(null)
  let maxActiveMinutes = $state<number | null>(null)
  let selectedEquipment = $state<string | null>(null)
  let selectedTag = $state<string | null>(null)
  let hideExcluded = $state(false)
  let busyRecipeId = $state<string | null>(null)
  let planError = $state<string | null>(null)

  const plannedRecipeIds = $derived(new Set(weeklyPlanStore.meals.map((meal) => meal.recipeId)))

  const availableProteins = $derived(
    sortProteinOptions(recipeIndexStore.entries.map((entry) => entry.protein)),
  )

  const topEquipment = $derived.by(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const entry of recipeIndexStore.entries) {
      for (const item of entry.equipment) {
        const key = item.toLowerCase()
        const existing = counts.get(key)
        if (existing) existing.count += 1
        else counts.set(key, { label: item, count: 1 })
      }
    }
    return [...counts.values()]
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 6)
      .map((entry) => entry.label)
  })

  const householdTags = $derived.by(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const entry of recipeIndexStore.entries) {
      for (const tag of entry.tags) {
        const key = tag.toLowerCase()
        const existing = counts.get(key)
        if (existing) existing.count += 1
        else counts.set(key, { label: tag, count: 1 })
      }
    }
    return [...counts.values()]
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 8)
      .map((entry) => entry.label)
  })

  interface EvaluatedEntry {
    entry: RecipeIndexEntry
    matchedExclusions: string[]
    dietUnchecked: boolean
  }

  const evaluatedEntries = $derived.by<EvaluatedEntry[]>(() => {
    const exclusions = householdStore.dietaryExclusions
    return recipeIndexStore.entries.map((entry) => ({
      entry,
      matchedExclusions:
        exclusions.length > 0
          ? matchDietaryExclusions(entry.ingredientNames, entry.tags, exclusions, entry.allergens)
          : [],
      dietUnchecked: exclusions.length > 0 && !canCheckDiet(entry.ingredientNames),
    }))
  })

  const excludedCount = $derived(
    evaluatedEntries.filter((item) => item.matchedExclusions.length > 0).length,
  )

  const filteredEntries = $derived.by<EvaluatedEntry[]>(() => {
    const tokens = searchQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)

    return evaluatedEntries.filter(({ entry, matchedExclusions }) => {
      if (hideExcluded && matchedExclusions.length > 0) return false

      if (selectedProtein && !matchesProteinFilter(entry.protein, selectedProtein)) return false

      if (maxActiveMinutes !== null) {
        const time = entry.activeMinutes ?? entry.totalMinutes
        if (typeof time !== 'number' || time > maxActiveMinutes) return false
      }

      if (selectedEquipment) {
        const eqLower = selectedEquipment.toLowerCase()
        if (!entry.equipment.some((item) => item.toLowerCase() === eqLower)) return false
      }

      if (selectedTag) {
        const tagLower = selectedTag.toLowerCase()
        if (!entry.tags.some((tag) => tag.toLowerCase() === tagLower)) return false
      }

      if (tokens.length > 0) {
        const haystack = [
          entry.title,
          entry.protein ?? '',
          ...entry.ingredientNames,
          ...entry.equipment,
          ...entry.tags,
        ]
          .join(' ')
          .toLowerCase()
        for (const token of tokens) {
          if (!haystack.includes(token)) return false
        }
      }

      return true
    })
  })

  const hasActiveFilters = $derived(
    Boolean(
      searchQuery.trim() ||
        selectedProtein !== null ||
        maxActiveMinutes !== null ||
        selectedEquipment !== null ||
        selectedTag !== null ||
        hideExcluded,
    ),
  )

  function clearFilters() {
    searchQuery = ''
    selectedProtein = null
    maxActiveMinutes = null
    selectedEquipment = null
    selectedTag = null
    hideExcluded = false
  }

  async function handleTogglePlan(recipeId: string) {
    planError = null
    const editedWeek = weeklyPlanStore.weekStartDate
    busyRecipeId = recipeId
    try {
      const nextMeals = plannedRecipeIds.has(recipeId)
        ? await weeklyPlanStore.removeMeal(recipeId)
        : await weeklyPlanStore.addMeal(recipeId)
      groceryListStore
        .syncFromPlan(nextMeals, householdStore.pantryStaples, editedWeek)
        .catch(() => {})
    } catch (err) {
      planError = err instanceof Error ? err.message : 'Could not update weekly plan.'
    } finally {
      busyRecipeId = null
    }
  }
</script>

<svelte:head>
  <title>Recipes · Our Table</title>
</svelte:head>

<div class="space-y-6">
  <!-- Editorial Header -->
  <header class="flex flex-wrap items-end justify-between gap-4 border-b border-gold pb-5">
    <div class="space-y-1">
      <p class="text-xs font-medium uppercase tracking-[0.18em] text-sage">
        {householdStore.family?.name ?? 'Household Cookbook'}
      </p>
      <div class="flex items-baseline gap-3">
        <h1 class="font-serif text-3xl font-semibold tracking-tight text-heading sm:text-4xl">
          Recipes
        </h1>
        {#if recipeIndexStore.entries.length > 0}
          <span class="text-sm tabular-nums text-muted">
            {#if hasActiveFilters}
              {filteredEntries.length} of {recipeIndexStore.entries.length}
            {:else}
              {recipeIndexStore.entries.length}
            {/if}
          </span>
        {/if}
      </div>
    </div>

    <button
      type="button"
      class="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-copper px-5 text-sm font-semibold text-on-copper transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
      onclick={() => (captureOpen = true)}
    >
      <svg
        class="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      <span>Add Recipe</span>
    </button>
  </header>

  <!-- Search & Filters -->
  <section aria-label="Search and filter recipes" class="space-y-3.5">
    <div class="relative">
      <label for="library-search" class="sr-only">Search recipes by title or ingredient</label>
      <svg
        class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        id="library-search"
        type="search"
        bind:value={searchQuery}
        placeholder="Search by dish or ingredient (e.g. lemon, chicken, cilantro)…"
        class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated pl-10 pr-11 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
      />
      {#if searchQuery}
        <button
          type="button"
          aria-label="Clear search"
          class="absolute right-0.5 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:text-heading"
          onclick={() => (searchQuery = '')}
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      {/if}
    </div>

    {#if availableProteins.length > 0}
      <div
        class="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter by meat or protein"
      >
        <span class="mr-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Meat &amp; Protein
        </span>
        {#each availableProteins as protein (protein)}
          <button
            type="button"
            aria-pressed={selectedProtein === protein}
            class="min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {selectedProtein === protein
              ? 'border-select bg-select text-on-select'
              : 'border-gold bg-elevated-soft text-ink hover:bg-surface'}"
            onclick={() => (selectedProtein = selectedProtein === protein ? null : protein)}
          >
            {protein}
          </button>
        {/each}
      </div>
    {/if}

    <div class="flex flex-wrap items-center gap-2">
      <!-- Active time pills -->
      {#each TIME_FILTERS as option (option.minutes)}
        <button
          type="button"
          aria-pressed={maxActiveMinutes === option.minutes}
          class="min-h-[44px] rounded-full border px-3.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {maxActiveMinutes === option.minutes
            ? 'border-select bg-select text-on-select'
            : 'border-gold bg-elevated-soft text-ink hover:bg-surface'}"
          onclick={() =>
            (maxActiveMinutes = maxActiveMinutes === option.minutes ? null : option.minutes)}
        >
          {option.label}
        </button>
      {/each}

      <!-- Key Equipment pills -->
      {#each topEquipment as equipment (equipment)}
        <button
          type="button"
          aria-pressed={selectedEquipment === equipment}
          class="min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {selectedEquipment === equipment
            ? 'border-select bg-select text-on-select'
            : 'border-gold bg-elevated-soft text-ink hover:bg-surface'}"
          onclick={() => (selectedEquipment = selectedEquipment === equipment ? null : equipment)}
        >
          {equipment}
        </button>
      {/each}

      <!-- Household Tags -->
      {#each householdTags as tag (tag)}
        <button
          type="button"
          aria-pressed={selectedTag === tag}
          class="min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {selectedTag === tag
            ? 'border-heading bg-heading text-canvas'
            : 'border-gold bg-elevated-subtle text-muted hover:bg-surface hover:text-heading'}"
          onclick={() => (selectedTag = selectedTag === tag ? null : tag)}
        >
          #{tag}
        </button>
      {/each}

      <!-- Dietary Exclusions Hide Toggle -->
      {#if householdStore.dietaryExclusions.length > 0}
        <button
          type="button"
          aria-pressed={hideExcluded}
          class="min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {hideExcluded
            ? 'border-copper bg-copper-tint text-copper'
            : 'border-copper-soft bg-canvas text-copper hover:bg-copper-tint'}"
          onclick={() => (hideExcluded = !hideExcluded)}
        >
          {hideExcluded ? `Hiding ${excludedCount} excluded` : `Hide excluded (${excludedCount})`}
        </button>
      {/if}

      {#if hasActiveFilters}
        <button
          type="button"
          class="min-h-[44px] px-2.5 text-xs font-medium text-sage underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
          onclick={clearFilters}
        >
          Clear filters
        </button>
      {/if}
    </div>
  </section>

  {#if recipeIndexStore.error || planError}
    <p
      role="alert"
      class="rounded-xl border border-copper-soft bg-copper-tint px-4 py-3 text-sm font-medium text-copper"
    >
      {planError ?? recipeIndexStore.error}
    </p>
  {/if}

  <!-- Library List -->
  {#if recipeIndexStore.loading && recipeIndexStore.entries.length === 0}
    <div class="space-y-3" aria-busy="true" aria-label="Loading recipes">
      {#each [1, 2, 3] as skeleton (skeleton)}
        <div class="h-24 animate-pulse rounded-2xl border border-gold bg-elevated-subtle"></div>
      {/each}
    </div>
  {:else if recipeIndexStore.entries.length === 0}
    <section
      class="rounded-2xl border border-gold bg-elevated-card px-6 py-12 text-center"
    >
      <h2 class="font-serif text-2xl font-semibold text-heading">Your cookbook awaits</h2>
      <p class="mx-auto mt-2 max-w-md text-sm text-muted">
        Add your first recipe from a URL, paste a family note, or sync your existing library index.
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          class="min-h-[44px] rounded-full bg-copper px-5 text-sm font-semibold text-on-copper transition-opacity hover:opacity-90"
          onclick={() => (captureOpen = true)}
        >
          Add Recipe
        </button>
        <button
          type="button"
          disabled={recipeIndexStore.syncing}
          class="min-h-[44px] rounded-full border border-gold bg-canvas px-5 text-sm font-medium text-heading transition-colors hover:bg-surface disabled:opacity-50"
          onclick={() => recipeIndexStore.syncNow().catch(() => {})}
        >
          {recipeIndexStore.syncing ? 'Syncing…' : 'Sync Library Index'}
        </button>
      </div>
    </section>
  {:else if filteredEntries.length === 0}
    <section class="rounded-2xl border border-gold bg-elevated-card px-6 py-10 text-center">
      <p class="font-serif text-xl font-semibold text-heading">No matching recipes</p>
      <p class="mt-1.5 text-sm text-muted">
        Try a different ingredient, widen the active time, or clear your filters.
      </p>
      <button
        type="button"
        class="mt-5 min-h-[44px] rounded-full border border-gold bg-canvas px-5 text-sm font-medium text-heading transition-colors hover:bg-surface"
        onclick={clearFilters}
      >
        Clear filters
      </button>
    </section>
  {:else}
    <DietNote />
    <div class="space-y-2.5">
      {#each filteredEntries as { entry, matchedExclusions, dietUnchecked } (entry.id)}
        <RecipeCard
          {entry}
          inPlan={plannedRecipeIds.has(entry.id)}
          {matchedExclusions}
          {dietUnchecked}
          planBusy={busyRecipeId === entry.id}
          onTogglePlan={handleTogglePlan}
        />
      {/each}
    </div>
  {/if}
</div>

<CaptureDialog bind:open={captureOpen} />
