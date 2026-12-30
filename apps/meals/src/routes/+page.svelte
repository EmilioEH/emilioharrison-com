<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity'
  import { canCheckDiet, matchDietaryExclusions, type RecipeIndexEntry } from '@emilio/culinary'
  import ArtCard from '$lib/components/ArtCard.svelte'
  import CaptureDialog from '$lib/components/CaptureDialog.svelte'
  import DietNote from '$lib/components/DietNote.svelte'
  import FiltersDialog from '$lib/components/FiltersDialog.svelte'
  import Icon from '$lib/components/Icon.svelte'
  import RecipeRow from '$lib/components/RecipeRow.svelte'
  import ScreenBar from '$lib/components/ScreenBar.svelte'
  import WeekStrip from '$lib/components/WeekStrip.svelte'
  import { filterPicks } from '$lib/recipes/filter-picks.svelte'
  import { togglePlanned } from '$lib/recipes/plan-actions'
  import {
    countForMain,
    describeNoMatch,
    filterId,
    filterLabel,
    hasPicks,
    isPicked,
    listFilters,
    matchesPicks,
    quickRow,
  } from '$lib/recipes/recipe-filters'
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

  const shown = $derived(entries.filter((entry) => matchesPicks(entry, picks, isAvoided)))
  const available = $derived(listFilters(entries))

  // Picked filters move to the front when the screen opens or Filters closes. They don't move while
  // she is tapping in the row, so nothing slides out from under her thumb.
  let frontPicks = $state.raw(filterPicks.current)
  const row = $derived(quickRow(frontPicks, available))

  function clear() {
    filterPicks.clear()
    frontPicks = filterPicks.current
  }

  async function togglePlan(recipeId: string) {
    planError = null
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
        <div class="relative min-w-0 flex-1">
          <label for="recipe-search" class="sr-only">Search recipes by name or ingredient</label>
          <input
            id="recipe-search"
            type="search"
            enterkeyhint="search"
            autocomplete="off"
            placeholder="Search recipes"
            value={picks.search}
            oninput={(event) => filterPicks.setSearch(event.currentTarget.value)}
            class="field pr-11 [&::-webkit-search-cancel-button]:hidden"
          />
          {#if picks.search}
            <button
              type="button"
              aria-label="Clear the search"
              class="absolute right-0.5 top-0.5 inline-flex h-11 w-11 items-center justify-center rounded-xl text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
              onclick={() => filterPicks.setSearch('')}
            >
              <Icon name="close" class="h-5 w-5" />
            </button>
          {/if}
        </div>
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
                {countForMain(entries, picks, filter, isAvoided)}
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
        <ArtCard title="No recipes match" text={describeNoMatch(picks)}>
          <button type="button" class="btn-main" onclick={clear}>
            {picks.filters.length > 0 || picks.hideAvoided ? 'Clear filters' : 'Clear the search'}
          </button>
        </ArtCard>
      </div>
    {:else}
      <div class="flex min-h-[44px] items-center justify-between">
        <p class="text-[16px] font-bold text-heading" role="status">
          {shown.length} {shown.length === 1 ? 'recipe' : 'recipes'}
        </p>
        {#if hasPicks(picks)}
          <button type="button" class="text-link" onclick={clear}>Clear</button>
        {/if}
      </div>
      <DietNote class="mb-1" />
      <div class="gap-x-8 min-[680px]:grid min-[680px]:grid-cols-2">
        {#each shown as entry (entry.id)}
          <RecipeRow
            {entry}
            {week}
            planned={plannedIds.has(entry.id)}
            busy={busy.has(entry.id)}
            avoided={avoidedById.get(entry.id)}
            dietNotChecked={avoids.length > 0 && !canCheckDiet(entry.ingredientNames)}
            ontoggle={togglePlan}
          />
        {/each}
      </div>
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
  {isAvoided}
  avoidsFoods={avoids.length > 0}
  count={shown.length}
  onclose={() => (frontPicks = filterPicks.current)}
/>
