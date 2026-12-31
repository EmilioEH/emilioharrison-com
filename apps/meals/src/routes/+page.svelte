<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity'
  import { canCheckDiet, matchDietaryExclusions, type RecipeIndexEntry } from '@emilio/culinary'
  import ArtCard from '$lib/components/ArtCard.svelte'
  import CaptureDialog from '$lib/components/CaptureDialog.svelte'
  import DietNote from '$lib/components/DietNote.svelte'
  import FiltersDialog from '$lib/components/FiltersDialog.svelte'
  import RecipeRow from '$lib/components/RecipeRow.svelte'
  import ScreenBar from '$lib/components/ScreenBar.svelte'
  import SearchBox from '$lib/components/SearchBox.svelte'
  import WeekStrip from '$lib/components/WeekStrip.svelte'
  import { filterPicks } from '$lib/recipes/filter-picks.svelte'
  import { togglePlanned } from '$lib/recipes/plan-actions'
  import {
    countForMain,
    filterId,
    filterLabel,
    fitsFilters,
    hasPicks,
    isPicked,
    listFilters,
    quickRow,
  } from '$lib/recipes/recipe-filters'
  import { recentSearches } from '$lib/recipes/search/recent.svelte'
  import { buildSearchIndex, everything, searchRecipes } from '$lib/recipes/search/recipe-search'
  import {
    countLabel,
    describeEmpty,
    moreWithoutFilters,
    searchNote,
  } from '$lib/recipes/search/search-notes'
  import { weekLabel } from '$lib/recipes/week-label'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  let addOpen = $state(false)
  let filtersOpen = $state(false)
  let planError = $state<string | null>(null)
  const busy = new SvelteSet<string>()

  const entries = $derived(recipeIndexStore.entries)
  const picks = $derived(filterPicks.current)
  const week = $derived(weekLabel(weeklyPlanStore.weekStartDate))
  const plannedIds = $derived(new Set(weeklyPlanStore.meals.map((meal) => meal.recipeId)))

  const avoids = $derived(householdStore.dietaryExclusions)
  const avoidedById = $derived(
    new Map(
      avoids.length === 0
        ? []
        : entries.map((entry) => [
            entry.id,
            matchDietaryExclusions(entry.ingredientNames, entry.tags, avoids, entry.allergens),
          ]),
    ),
  )
  const isAvoided = (entry: RecipeIndexEntry) => (avoidedById.get(entry.id)?.length ?? 0) > 0

  // Only a search needs this, so opening the screen doesn't wait for it
  const index = $derived(buildSearchIndex(entries))
  const result = $derived(
    picks.search.trim() ? searchRecipes(index, picks.search) : everything(entries),
  )
  const found = $derived(result.hits.map((hit) => hit.entry))
  const shown = $derived(result.hits.filter((hit) => fitsFilters(hit.entry, picks, isAvoided)))
  const empty = $derived(describeEmpty(picks, result, found.length))
  const note = $derived(searchNote(picks.search, result))
  const more = $derived(moreWithoutFilters(picks.search, found.length, shown.length))
  const available = $derived(listFilters(entries))

  // Picked filters move to the front when the screen opens or Filters closes. They don't move while
  // she is tapping in the row, so nothing slides out from under her thumb.
  let frontPicks = $state.raw(filterPicks.current)
  const row = $derived(quickRow(frontPicks, available))

  function clear() {
    filterPicks.clear()
    frontPicks = filterPicks.current
  }

  function clearFilters() {
    filterPicks.clearFilters()
    frontPicks = filterPicks.current
  }

  /** A search is worth keeping once she did something with what it found. */
  function keepSearch() {
    if (picks.search && found.length > 0) recentSearches.add(picks.search)
  }

  async function togglePlan(recipeId: string) {
    planError = null
    keepSearch()
    busy.add(recipeId)
    try {
      await togglePlanned(recipeId)
    } catch (err) {
      planError = err instanceof Error ? err.message : 'Could not change the week. Please try again.'
    } finally {
      busy.delete(recipeId)
    }
  }

  const problem = $derived(planError ?? weeklyPlanStore.error ?? recipeIndexStore.error)
</script>

<svelte:head>
  <title>Recipes · Our Table</title>
</svelte:head>

<ScreenBar title="Recipes">
  {#snippet action()}
    <button type="button" class="bar-button bar-button-outline" onclick={() => (addOpen = true)}>
      Add recipe
    </button>
  {/snippet}
</ScreenBar>

<main class="mx-auto max-w-5xl pb-[calc(var(--tabs-height)+7rem)]">
  {#if entries.length > 0}
    <section aria-label="Search and filters" class="border-b border-gold pt-3.5">
      <div class="flex gap-2 px-4 sm:px-6">
        <SearchBox
          value={picks.search}
          recent={recentSearches.list}
          onsearch={filterPicks.setSearch}
          onkeep={keepSearch}
          onforget={recentSearches.clear}
        />
        <button
          type="button"
          class="btn-second w-[112px] shrink-0 !rounded-[14px]"
          onclick={() => (filtersOpen = true)}
        >
          Filters
        </button>
      </div>

      <div
        role="group"
        aria-label="Quick filters"
        class="flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {#each row as filter (filterId(filter))}
          <button
            type="button"
            class="chip shrink-0"
            aria-pressed={isPicked(picks, filter)}
            onclick={() => filterPicks.toggle(filter)}
          >
            {filterLabel(filter)}
            {#if filter.kind === 'main'}
              <span class="ml-1.5 text-[15px] font-normal">
                {countForMain(found, picks, filter, isAvoided)}
              </span>
            {/if}
          </button>
        {/each}
      </div>
    </section>
  {/if}

  <div class="px-4 sm:px-6">
    {#if problem}
      <p role="alert" class="alert-box mt-3">{problem}</p>
    {/if}

    {#if recipeIndexStore.loading && entries.length === 0}
      <p role="status" class="pt-10 text-center text-[18px] text-muted">Opening your recipes…</p>
    {:else if entries.length === 0}
      <div class="pt-[18px]">
        <ArtCard title="No recipes yet" text="Add your first one from a link, a paste or by hand.">
          <button type="button" class="btn-main" onclick={() => (addOpen = true)}>Add a recipe</button>
          <button
            type="button"
            class="btn-second !min-h-[54px]"
            disabled={recipeIndexStore.syncing}
            onclick={() => recipeIndexStore.syncNow().catch(() => {})}
          >
            {recipeIndexStore.syncing ? 'Looking…' : 'Look for saved recipes'}
          </button>
        </ArtCard>
      </div>
    {:else if shown.length === 0}
      <div class="pt-[18px]">
        <ArtCard title="No recipes match" text={empty.text}>
          {#if empty.clear === 'filters'}
            <button type="button" class="btn-main" onclick={clearFilters}>Clear filters</button>
          {:else}
            <button type="button" class="btn-main" onclick={() => filterPicks.setSearch('')}>
              Clear the search
            </button>
          {/if}
        </ArtCard>
      </div>
    {:else}
      <div class="flex min-h-[44px] items-center justify-between">
        <p class="text-[16px] font-bold text-heading" role="status">
          {countLabel(shown.length, result)}
        </p>
        {#if hasPicks(picks)}
          <button type="button" class="text-link" onclick={clear}>Clear</button>
        {/if}
      </div>
      {#if note}
        <p class="mb-1.5 max-w-prose text-[16px] leading-snug text-muted" role="status">{note}</p>
      {/if}
      <DietNote class="mb-1" />
      <div class="gap-x-8 min-[680px]:grid min-[680px]:grid-cols-2">
        {#each shown as { entry, why } (entry.id)}
          <RecipeRow
            {entry}
            {week}
            planned={plannedIds.has(entry.id)}
            busy={busy.has(entry.id)}
            avoided={avoidedById.get(entry.id)}
            dietNotChecked={avoids.length > 0 && !canCheckDiet(entry.ingredientNames)}
            {why}
            ontoggle={togglePlan}
            onopen={keepSearch}
          />
        {/each}
      </div>
      {#if more}
        <p class="pt-3 text-[16px] leading-snug text-muted">
          {more}
          <button type="button" class="text-link" onclick={clearFilters}>Clear filters</button>
        </p>
      {/if}
    {/if}
  </div>
</main>

{#if shown.length > 0}
  <WeekStrip />
{/if}

<CaptureDialog bind:open={addOpen} />
<FiltersDialog
  bind:open={filtersOpen}
  {entries}
  {found}
  {isAvoided}
  avoidsFoods={avoids.length > 0}
  count={shown.length}
  onclose={() => (frontPicks = filterPicks.current)}
/>
