<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity'
  import {
    canCheckDiet,
    matchDietaryExclusions,
    matchesProteinFilter,
    sortProteinOptions,
    type RecipeIndexEntry,
  } from '@emilio/culinary'
  import Dialog from '$lib/components/Dialog.svelte'
  import DietNote from '$lib/components/DietNote.svelte'
  import { formatWeekRange } from '$lib/recipes/grocery-sync'
  import { formatMinutesLabel, sanitizeImageUrl } from '$lib/recipes/recipe-view-model'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  interface Props {
    open?: boolean
  }

  let { open = $bindable(false) }: Props = $props()

  const TIME_FILTERS = [
    { minutes: 20, label: '≤ 20m' },
    { minutes: 35, label: '≤ 35m' },
    { minutes: 60, label: '≤ 60m' },
  ] as const

  let searchQuery = $state('')
  let selectedProtein = $state<string | null>(null)
  let maxActiveMinutes = $state<number | null>(null)
  let selectedEquipment = $state<string | null>(null)
  let hideExcluded = $state(false)
  const busyRecipeIds = new SvelteSet<string>()
  let actionError = $state<string | null>(null)

  const plannedRecipeIds = $derived(new Set(weeklyPlanStore.meals.map((meal) => meal.recipeId)))
  const weekRangeLabel = $derived(formatWeekRange(weeklyPlanStore.weekStartDate))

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
      .slice(0, 5)
      .map((entry) => entry.label)
  })

  interface EvaluatedEntry {
    entry: RecipeIndexEntry
    matchedExclusions: string[]
    dietUnchecked: boolean
    thumbSrc: string | null
    activeLabel: string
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
      thumbSrc: sanitizeImageUrl(entry.thumbUrl ?? entry.imageUrl),
      activeLabel: formatMinutesLabel(entry.activeMinutes),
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

  const hasFilters = $derived(
    Boolean(
      searchQuery.trim() ||
        selectedProtein !== null ||
        maxActiveMinutes !== null ||
        selectedEquipment !== null ||
        hideExcluded,
    ),
  )

  function clearFilters() {
    searchQuery = ''
    selectedProtein = null
    maxActiveMinutes = null
    selectedEquipment = null
    hideExcluded = false
  }

  async function toggleRecipe(recipeId: string) {
    actionError = null
    const editedWeek = weeklyPlanStore.weekStartDate
    busyRecipeIds.add(recipeId)
    try {
      const nextMeals = plannedRecipeIds.has(recipeId)
        ? await weeklyPlanStore.removeMeal(recipeId)
        : await weeklyPlanStore.addMeal(recipeId)
      groceryListStore
        .syncFromPlan(nextMeals, householdStore.pantryStaples, editedWeek)
        .catch(() => {})
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update weekly lineup.'
    } finally {
      busyRecipeIds.delete(recipeId)
    }
  }
</script>

<Dialog
  bind:open
  variant="drawer"
  title="Add to Lineup"
  subtitle="{weekRangeLabel} · {weeklyPlanStore.meals.length} planned"
>
  <div class="space-y-4">
    <!-- Search input -->
    <div class="relative">
      <label for="plan-drawer-search" class="sr-only">Search recipes to add</label>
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
        id="plan-drawer-search"
        type="search"
        bind:value={searchQuery}
        placeholder="Search dish, ingredient, or equipment…"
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
            class="min-h-[44px] rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {selectedProtein === protein
              ? 'border-select bg-select text-on-select'
              : 'border-gold bg-elevated-soft text-ink hover:bg-surface'}"
            onclick={() => (selectedProtein = selectedProtein === protein ? null : protein)}
          >
            {protein}
          </button>
        {/each}
      </div>
    {/if}

    <!-- Filter chips -->
    <div class="flex flex-wrap items-center gap-2">
      {#each TIME_FILTERS as option (option.minutes)}
        <button
          type="button"
          aria-pressed={maxActiveMinutes === option.minutes}
          class="min-h-[44px] rounded-full border px-3 text-xs font-medium tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {maxActiveMinutes === option.minutes
            ? 'border-select bg-select text-on-select'
            : 'border-gold bg-elevated-soft text-ink hover:bg-surface'}"
          onclick={() =>
            (maxActiveMinutes = maxActiveMinutes === option.minutes ? null : option.minutes)}
        >
          {option.label}
        </button>
      {/each}

      {#each topEquipment as equipment (equipment)}
        <button
          type="button"
          aria-pressed={selectedEquipment === equipment}
          class="min-h-[44px] rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {selectedEquipment === equipment
            ? 'border-select bg-select text-on-select'
            : 'border-gold bg-elevated-soft text-ink hover:bg-surface'}"
          onclick={() => (selectedEquipment = selectedEquipment === equipment ? null : equipment)}
        >
          {equipment}
        </button>
      {/each}

      {#if householdStore.dietaryExclusions.length > 0}
        <button
          type="button"
          aria-pressed={hideExcluded}
          class="min-h-[44px] rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {hideExcluded
            ? 'border-copper bg-copper-tint text-copper'
            : 'border-copper-soft bg-canvas text-copper hover:bg-copper-tint'}"
          onclick={() => (hideExcluded = !hideExcluded)}
        >
          {hideExcluded ? `Hiding ${excludedCount}` : `Hide excluded (${excludedCount})`}
        </button>
      {/if}

      {#if hasFilters}
        <button
          type="button"
          class="min-h-[44px] min-w-[44px] px-2 text-xs font-medium text-sage underline-offset-4 hover:underline"
          onclick={clearFilters}
        >
          Clear
        </button>
      {/if}
    </div>

    {#if actionError}
      <p
        role="alert"
        class="rounded-xl border border-copper-soft bg-copper-tint px-3.5 py-2.5 text-sm font-medium text-copper"
      >
        {actionError}
      </p>
    {/if}

    <!-- Recipe Picker List -->
    {#if recipeIndexStore.loading && recipeIndexStore.entries.length === 0}
      <div class="space-y-2.5" aria-busy="true">
        {#each [1, 2, 3] as skeleton (skeleton)}
          <div class="h-20 animate-pulse rounded-2xl border border-gold bg-elevated-subtle"></div>
        {/each}
      </div>
    {:else if filteredEntries.length === 0}
      <div class="rounded-2xl border border-gold bg-elevated-card px-5 py-8 text-center">
        <p class="font-serif text-lg font-semibold text-heading">No matching recipes</p>
        <p class="mt-1 text-xs text-muted">
          Try a different keyword or clear your active filters.
        </p>
        {#if hasFilters}
          <button
            type="button"
            class="mt-4 min-h-[44px] rounded-full border border-gold bg-canvas px-4 text-xs font-medium text-heading hover:bg-surface"
            onclick={clearFilters}
          >
            Clear filters
          </button>
        {/if}
      </div>
    {:else}
      <DietNote />
      <ul class="space-y-2">
        {#each filteredEntries as { entry, matchedExclusions, dietUnchecked, thumbSrc, activeLabel } (entry.id)}
          <li>
            <button
              type="button"
              disabled={busyRecipeIds.has(entry.id)}
              aria-pressed={plannedRecipeIds.has(entry.id)}
              class="flex min-h-[64px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-not-allowed disabled:opacity-60 {plannedRecipeIds.has(entry.id)
                ? 'border-sage-soft bg-sage-tint'
                : 'border-gold bg-elevated-card hover:bg-elevated'}"
              onclick={() => toggleRecipe(entry.id)}
            >
              <div class="flex min-w-0 flex-1 items-center gap-3">
                {#if thumbSrc}
                  <img
                    src={thumbSrc}
                    alt=""
                    width="48"
                    height="48"
                    loading="lazy"
                    decoding="async"
                    class="h-12 w-12 shrink-0 rounded-lg border border-gold object-cover"
                  />
                {/if}
                <div class="min-w-0 flex-1 space-y-1">
                  <p class="font-serif text-base font-semibold leading-snug text-heading">
                    {entry.title}
                  </p>
                  <div class="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    {#if activeLabel}
                      <span class="font-medium tabular-nums text-ink">{activeLabel} active</span>
                    {/if}
                    {#each entry.equipment.slice(0, 3) as equip (equip)}
                      <span
                        class="rounded-full border border-gold bg-canvas px-2 py-0.5 text-[11px] text-muted"
                      >
                        {equip}
                      </span>
                    {/each}
                  </div>
                  {#if matchedExclusions.length > 0}
                    <p
                      class="inline-flex items-center gap-1 rounded-full border border-copper-soft bg-copper-tint px-2 py-0.5 text-[11px] font-medium text-copper"
                    >
                      Contains {matchedExclusions.join(', ')}
                    </p>
                  {:else if dietUnchecked}
                    <p
                      class="inline-flex items-center rounded-full border border-gold bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted"
                    >
                      Not checked: no ingredients yet
                    </p>
                  {/if}
                </div>
              </div>

              <span
                class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border px-3 text-xs font-semibold {plannedRecipeIds.has(entry.id)
                  ? 'border-select bg-select text-on-select'
                  : 'border-copper-soft bg-canvas text-copper'}"
              >
                {#if plannedRecipeIds.has(entry.id)}
                  <svg
                    class="mr-1 h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  In Plan
                {:else}
                  + Add
                {/if}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}

    <div class="border-t border-gold pt-4">
      <button
        type="button"
        class="min-h-[44px] w-full rounded-full bg-copper px-5 text-sm font-semibold text-on-copper transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        onclick={() => (open = false)}
      >
        Done
      </button>
    </div>
  </div>
</Dialog>
