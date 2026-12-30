<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity'
  import { base } from '$app/paths'
  import {
    formatQuantity,
    canCheckDiet,
    matchDietaryExclusions,
    type DayKey,
    type PlannedMeal,
    type RecipeIndexEntry,
  } from '@emilio/culinary'
  import AddMealDrawer from '$lib/components/AddMealDrawer.svelte'
  import {
    formatWeekRange,
    getWeekRelativeLabel,
    shiftWeekIso,
  } from '$lib/recipes/grocery-sync'
  import { formatMinutesLabel, sanitizeImageUrl } from '$lib/recipes/recipe-view-model'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { getMondayIso, weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  const DAY_OPTIONS: ReadonlyArray<{ value: '' | DayKey; label: string; short: string }> = [
    { value: '', label: 'Unpinned', short: 'Unpinned' },
    { value: 'mon', label: 'Monday', short: 'Mon' },
    { value: 'tue', label: 'Tuesday', short: 'Tue' },
    { value: 'wed', label: 'Wednesday', short: 'Wed' },
    { value: 'thu', label: 'Thursday', short: 'Thu' },
    { value: 'fri', label: 'Friday', short: 'Fri' },
    { value: 'sat', label: 'Saturday', short: 'Sat' },
    { value: 'sun', label: 'Sunday', short: 'Sun' },
  ]

  const DAY_RANK: Record<DayKey, number> = {
    mon: 0,
    tue: 1,
    wed: 2,
    thu: 3,
    fri: 4,
    sat: 5,
    sun: 6,
  }

  const DAY_SHORT_LABEL: Record<DayKey, string> = {
    mon: 'Mon',
    tue: 'Tue',
    wed: 'Wed',
    thu: 'Thu',
    fri: 'Fri',
    sat: 'Sat',
    sun: 'Sun',
  }

  const MULTIPLIER_PRESETS = [
    { value: 0.5, label: '½×' },
    { value: 1, label: '1×' },
    { value: 2, label: '2×' },
    { value: 3, label: '3×' },
  ] as const

  let drawerOpen = $state(false)
  const busyRecipeIds = new SvelteSet<string>()
  let actionError = $state<string | null>(null)

  const todayMonday = getMondayIso()
  const nextMonday = shiftWeekIso(todayMonday, 1)

  const activeWeekStart = $derived(weeklyPlanStore.weekStartDate)
  const weekRangeLabel = $derived(formatWeekRange(activeWeekStart))
  const relativeWeekLabel = $derived(getWeekRelativeLabel(activeWeekStart, todayMonday))

  interface ResolvedPlannedMeal {
    meal: PlannedMeal
    entry: RecipeIndexEntry | undefined
    matchedExclusions: string[]
    dietUnchecked: boolean
    title: string
    thumbSrc: string | null
    activeLabel: string
  }

  function compareMeals(a: PlannedMeal, b: PlannedMeal): number {
    const aPinned = a.day ? DAY_RANK[a.day] : 99
    const bPinned = b.day ? DAY_RANK[b.day] : 99
    if (aPinned !== bPinned) return aPinned - bPinned
    return (a.addedAt ?? '').localeCompare(b.addedAt ?? '')
  }

  const resolvedMeals = $derived.by<ResolvedPlannedMeal[]>(() => {
    const exclusions = householdStore.dietaryExclusions
    return weeklyPlanStore.meals.map((meal) => {
      const entry = recipeIndexStore.entriesById[meal.recipeId]
      const matchedExclusions =
        entry && exclusions.length > 0
          ? matchDietaryExclusions(entry.ingredientNames, entry.tags, exclusions, entry.allergens)
          : []
      return {
        meal,
        entry,
        matchedExclusions,
        dietUnchecked: exclusions.length > 0 && !canCheckDiet(entry?.ingredientNames ?? []),
        title: entry?.title ?? 'Recipe',
        thumbSrc: sanitizeImageUrl(entry?.thumbUrl ?? entry?.imageUrl),
        activeLabel: formatMinutesLabel(entry?.activeMinutes),
      }
    })
  })

  const uncookedMeals = $derived(
    resolvedMeals
      .filter((item) => !item.meal.isCooked)
      .sort((a, b) => compareMeals(a.meal, b.meal)),
  )

  const cookedMeals = $derived(
    resolvedMeals
      .filter((item) => item.meal.isCooked)
      .sort((a, b) => compareMeals(a.meal, b.meal)),
  )

  const totalCount = $derived(weeklyPlanStore.meals.length)

  function isPresetMultiplier(value: number): boolean {
    return MULTIPLIER_PRESETS.some((preset) => Math.abs(preset.value - value) < 1e-6)
  }

  function syncGroceriesInBackground(nextMeals: PlannedMeal[], editedWeek: string) {
    groceryListStore
      .syncFromPlan(nextMeals, householdStore.pantryStaples, editedWeek)
      .catch(() => {
        // Shop will also reconcile on load if background sync hits a transient network error.
      })
  }

  async function handleDayChange(recipeId: string, rawValue: string) {
    actionError = null
    busyRecipeIds.add(recipeId)
    try {
      const nextDay = (rawValue || null) as DayKey | null
      await weeklyPlanStore.setDay(recipeId, nextDay)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update pinned day.'
    } finally {
      busyRecipeIds.delete(recipeId)
    }
  }

  async function handleMultiplierChange(recipeId: string, multiplier: number) {
    actionError = null
    const editedWeek = weeklyPlanStore.weekStartDate
    busyRecipeIds.add(recipeId)
    try {
      const nextMeals = await weeklyPlanStore.setMultiplier(recipeId, multiplier)
      syncGroceriesInBackground(nextMeals, editedWeek)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update servings scale.'
    } finally {
      busyRecipeIds.delete(recipeId)
    }
  }

  async function handleToggleCooked(recipeId: string) {
    actionError = null
    const editedWeek = weeklyPlanStore.weekStartDate
    busyRecipeIds.add(recipeId)
    try {
      const nextMeals = await weeklyPlanStore.toggleCooked(recipeId)
      syncGroceriesInBackground(nextMeals, editedWeek)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update cooked status.'
    } finally {
      busyRecipeIds.delete(recipeId)
    }
  }

  async function handleRemoveMeal(recipeId: string) {
    actionError = null
    const editedWeek = weeklyPlanStore.weekStartDate
    busyRecipeIds.add(recipeId)
    try {
      const nextMeals = await weeklyPlanStore.removeMeal(recipeId)
      syncGroceriesInBackground(nextMeals, editedWeek)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not remove meal from lineup.'
    } finally {
      busyRecipeIds.delete(recipeId)
    }
  }
</script>

<svelte:head>
  <title>Plan · Our Table</title>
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
          Plan
        </h1>
        {#if totalCount > 0}
          <span class="text-sm tabular-nums text-muted">
            {uncookedMeals.length} to cook
            {#if cookedMeals.length > 0}
              · {cookedMeals.length} cooked
            {/if}
          </span>
        {/if}
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2.5">
      {#if totalCount > 0}
        <a
          href="{base}/shop"
          class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-gold bg-elevated-card px-4 text-sm font-medium text-heading transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        >
          <span>Shop List</span>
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
      {/if}
      <button
        type="button"
        class="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-copper px-5 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        onclick={() => (drawerOpen = true)}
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
        <span>Add Meal</span>
      </button>
    </div>
  </header>

  <!-- Monday-Anchored Week Selector -->
  <section
    aria-label="Select week"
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
          ? 'border-copper bg-copper text-[#faf5e8]'
          : 'border-gold bg-canvas text-heading hover:bg-surface'}"
        onclick={() => weeklyPlanStore.setWeek(todayMonday)}
      >
        This Week
      </button>
      <button
        type="button"
        aria-pressed={activeWeekStart === nextMonday}
        class="min-h-[44px] flex-1 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper sm:flex-initial {activeWeekStart === nextMonday
          ? 'border-copper bg-copper text-[#faf5e8]'
          : 'border-gold bg-canvas text-heading hover:bg-surface'}"
        onclick={() => weeklyPlanStore.setWeek(nextMonday)}
      >
        Next Week
      </button>
    </div>
  </section>

  {#if weeklyPlanStore.error || actionError}
    <p
      role="alert"
      class="rounded-xl border border-copper-soft bg-copper-tint px-4 py-3 text-sm font-medium text-copper"
    >
      {actionError ?? weeklyPlanStore.error}
    </p>
  {/if}

  <!-- Flexible Weekly Lineup -->
  {#if weeklyPlanStore.loading && totalCount === 0}
    <div class="space-y-3" aria-busy="true" aria-label="Loading weekly plan">
      {#each [1, 2, 3] as skeleton (skeleton)}
        <div class="h-28 animate-pulse rounded-2xl border border-gold bg-elevated-subtle"></div>
      {/each}
    </div>
  {:else if totalCount === 0}
    <section class="rounded-2xl border border-gold bg-elevated-card px-6 py-12 text-center">
      <h2 class="font-serif text-2xl font-semibold text-heading">
        Nothing in {relativeWeekLabel === 'This Week' ? "this week's" : 'this'} lineup yet
      </h2>
      <p class="mx-auto mt-2 max-w-md text-sm text-muted">
        Queue the 3 to 6 dishes you want to cook this week — pin a day only when you want to, and your shopping list builds itself automatically.
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          class="min-h-[44px] rounded-full bg-copper px-5 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
          onclick={() => (drawerOpen = true)}
        >
          Add Meal to Lineup
        </button>
        <a
          href="{base}/"
          class="inline-flex min-h-[44px] items-center rounded-full border border-gold bg-canvas px-5 text-sm font-medium text-heading transition-colors hover:bg-surface"
        >
          Browse Recipes
        </a>
      </div>
    </section>
  {:else}
    <!-- Uncooked Queue -->
    <section aria-labelledby="lineup-heading" class="space-y-3">
      <div class="flex items-baseline justify-between gap-3">
        <h2 id="lineup-heading" class="font-serif text-xl font-semibold text-heading">
          {relativeWeekLabel === 'This Week' ? "This Week's Lineup" : `${weekRangeLabel} Lineup`}
        </h2>
        <span class="text-xs tabular-nums text-muted">
          {uncookedMeals.length} {uncookedMeals.length === 1 ? 'meal' : 'meals'} ready to cook
        </span>
      </div>

      {#if uncookedMeals.length === 0}
        <div class="rounded-2xl border border-sage-soft bg-sage-tint px-5 py-6 text-center">
          <p class="font-serif text-lg font-semibold text-heading">
            Everything in the lineup is cooked!
          </p>
          <p class="mt-1 text-sm text-muted">
            Add another dish for this week or jump ahead to Next Week.
          </p>
        </div>
      {:else}
        <ul class="space-y-3">
          {#each uncookedMeals as { meal, entry, matchedExclusions, dietUnchecked, title, thumbSrc, activeLabel } (meal.recipeId)}
            <li
              class="rounded-2xl border border-gold bg-elevated-card p-3.5 transition-colors sm:p-4"
            >
              <div class="space-y-3">
                <!-- Recipe Header Link -->
                <div class="flex items-start justify-between gap-3">
                  <a
                    href="{base}/recipes/{meal.recipeId}?scale={meal.servingsMultiplier}"
                    class="group flex min-h-[44px] min-w-0 flex-1 items-center gap-3.5 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                  >
                    {#if thumbSrc}
                      <img
                        src={thumbSrc}
                        alt=""
                        width="60"
                        height="60"
                        loading="lazy"
                        decoding="async"
                        class="h-14 w-14 shrink-0 rounded-xl border border-gold object-cover sm:h-[60px] sm:w-[60px]"
                      />
                    {/if}
                    <div class="min-w-0 flex-1 space-y-1">
                      <div class="flex flex-wrap items-center gap-2">
                        {#if meal.day}
                          <span
                            class="inline-flex items-center rounded-full border border-sage-soft bg-sage-tint px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sage"
                          >
                            {DAY_SHORT_LABEL[meal.day]}
                          </span>
                        {/if}
                        <h3
                          class="font-serif text-lg font-semibold leading-snug text-heading transition-colors group-hover:text-copper sm:text-[1.15rem]"
                        >
                          {title}
                        </h3>
                        {#if !isPresetMultiplier(meal.servingsMultiplier)}
                          <span
                            class="rounded-full border border-copper-soft bg-copper-tint px-2 py-0.5 text-[11px] font-semibold tabular-nums text-copper"
                          >
                            {formatQuantity(meal.servingsMultiplier)}×
                          </span>
                        {/if}
                      </div>

                      <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                        {#if activeLabel}
                          <span class="font-medium tabular-nums text-ink">{activeLabel} active</span>
                        {/if}
                        {#if entry && entry.equipment.length > 0}
                          <span class="truncate">
                            {#if activeLabel}<span aria-hidden="true" class="mr-2">·</span>{/if}
                            {entry.equipment.slice(0, 3).join(', ')}
                          </span>
                        {/if}
                      </div>

                      {#if matchedExclusions.length > 0}
                        <p
                          class="inline-flex items-center gap-1 rounded-full border border-copper-soft bg-copper-tint px-2.5 py-0.5 text-[11px] font-medium text-copper"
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
                  </a>

                  <button
                    type="button"
                    disabled={busyRecipeIds.has(meal.recipeId)}
                    aria-label="Remove {title} from lineup"
                    class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                    onclick={() => handleRemoveMeal(meal.recipeId)}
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
                </div>

                <!-- Per-Meal Controls Bar -->
                <div
                  class="flex flex-wrap items-center justify-between gap-2.5 border-t border-gold pt-3"
                >
                  <div class="flex flex-wrap items-center gap-2">
                    <!-- Optional Day Pin Picker -->
                    <label class="sr-only" for="day-pin-{meal.recipeId}">
                      Pin day for {title}
                    </label>
                    <select
                      id="day-pin-{meal.recipeId}"
                      disabled={busyRecipeIds.has(meal.recipeId)}
                      value={meal.day ?? ''}
                      onchange={(e) => handleDayChange(meal.recipeId, e.currentTarget.value)}
                      class="min-h-[44px] cursor-pointer rounded-xl border border-gold bg-canvas px-3 text-xs font-medium text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper disabled:opacity-50"
                    >
                      {#each DAY_OPTIONS as opt (opt.value)}
                        <option value={opt.value}>{opt.label}</option>
                      {/each}
                    </select>

                    <!-- Serving Multiplier -->
                    <div
                      role="group"
                      aria-label="Servings scale for {title}"
                      class="inline-flex overflow-hidden rounded-xl border border-gold bg-canvas"
                    >
                      {#each MULTIPLIER_PRESETS as preset (preset.value)}
                        <button
                          type="button"
                          disabled={busyRecipeIds.has(meal.recipeId)}
                          aria-pressed={Math.abs(meal.servingsMultiplier - preset.value) < 1e-6}
                          class="min-h-[44px] min-w-[44px] px-2.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-copper disabled:opacity-50 {Math.abs(meal.servingsMultiplier - preset.value) < 1e-6
                            ? 'bg-copper text-[#faf5e8]'
                            : 'text-muted hover:bg-surface hover:text-heading'}"
                          onclick={() => handleMultiplierChange(meal.recipeId, preset.value)}
                        >
                          {preset.label}
                        </button>
                      {/each}
                    </div>
                  </div>

                  <!-- Cooked Toggle -->
                  <button
                    type="button"
                    disabled={busyRecipeIds.has(meal.recipeId)}
                    aria-pressed={meal.isCooked}
                    class="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-sage-soft bg-canvas px-4 text-xs font-semibold text-sage transition-colors hover:bg-sage-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                    onclick={() => handleToggleCooked(meal.recipeId)}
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
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>Mark Cooked</span>
                  </button>
                </div>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <!-- Cooked This Week Section -->
    {#if cookedMeals.length > 0}
      <section aria-labelledby="cooked-heading" class="space-y-3 border-t border-gold pt-6">
        <div class="flex items-baseline justify-between gap-3">
          <h2 id="cooked-heading" class="font-serif text-lg font-semibold text-muted">
            Cooked this week
          </h2>
          <span class="text-xs tabular-nums text-muted">{cookedMeals.length}</span>
        </div>

        <ul class="space-y-2.5">
          {#each cookedMeals as { meal, title } (meal.recipeId)}
            <li
              class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold bg-elevated-subtle px-4 py-3"
            >
              <a
                href="{base}/recipes/{meal.recipeId}?scale={meal.servingsMultiplier}"
                class="inline-flex min-h-[44px] min-w-0 flex-1 items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
              >
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex items-center gap-1 rounded-full border border-sage-soft bg-sage-tint px-2 py-0.5 text-[11px] font-semibold text-sage"
                  >
                    <svg
                      class="h-3 w-3"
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
                    Cooked
                  </span>
                  {#if meal.day}
                    <span class="text-xs font-medium text-muted">
                      {DAY_SHORT_LABEL[meal.day]}
                    </span>
                  {/if}
                  <span class="font-serif text-base font-medium text-muted line-through">
                    {title}
                  </span>
                  {#if Math.abs(meal.servingsMultiplier - 1) > 1e-6}
                    <span class="text-xs tabular-nums text-muted">
                      ({formatQuantity(meal.servingsMultiplier)}×)
                    </span>
                  {/if}
                </div>
              </a>

              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyRecipeIds.has(meal.recipeId)}
                  class="min-h-[44px] rounded-full border border-gold bg-canvas px-3.5 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                  onclick={() => handleToggleCooked(meal.recipeId)}
                >
                  Undo
                </button>
                <button
                  type="button"
                  disabled={busyRecipeIds.has(meal.recipeId)}
                  aria-label="Remove {title} from lineup"
                  class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                  onclick={() => handleRemoveMeal(meal.recipeId)}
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
              </div>
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
</div>

<AddMealDrawer bind:open={drawerOpen} />
