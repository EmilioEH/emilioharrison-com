<script lang="ts">
  import { base } from '$app/paths'
  import {
    canCheckDiet,
    formatQuantity,
    matchDietaryExclusions,
    type PlannedMeal,
  } from '@emilio/culinary'
  import ArtCard from '$lib/components/ArtCard.svelte'
  import DietNote from '$lib/components/DietNote.svelte'
  import DinnerSheet from '$lib/components/DinnerSheet.svelte'
  import Icon from '$lib/components/Icon.svelte'
  import ScreenBar from '$lib/components/ScreenBar.svelte'
  import Segmented from '$lib/components/Segmented.svelte'
  import { DAYS } from '$lib/recipes/days'
  import { shiftWeekIso } from '$lib/recipes/grocery-sync'
  import { getMealsBackend } from '$lib/firebase/client'
  import { peopleText } from '$lib/recipes/people'
  import {
    formatMinutesLabel,
    toRenderableRecipe,
  } from '$lib/recipes/recipe-view-model'
  import { photos } from '$lib/recipes/photos.svelte'
  import { weekDates, weekLabel } from '$lib/recipes/week-label'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { getMondayIso, weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  const thisWeek = getMondayIso()
  const weekChoices = [
    { value: thisWeek, label: 'This week' },
    { value: shiftWeekIso(thisWeek, 1), label: 'Next week' },
  ]

  let openDinner = $state(false)
  let openId = $state<string | null>(null)
  let lateProblem = $state<string | null>(null)

  const week = $derived(weeklyPlanStore.weekStartDate)
  const meals = $derived(weeklyPlanStore.meals)
  const problem = $derived(lateProblem ?? weeklyPlanStore.error)
  const openMeal = $derived(meals.find((meal) => meal.recipeId === openId))

  // The plan saves "1¼ times the recipe". She chose a number of people, so that's what it should say.
  const isScaled = (meal: PlannedMeal) => Math.abs(meal.servingsMultiplier - 1) > 1e-6
  let servesById = $state<Record<string, number | null>>({})
  const askedServes = new Set<string>()
  $effect(() => {
    for (const { recipeId } of meals.filter(isScaled)) {
      if (askedServes.has(recipeId)) continue
      askedServes.add(recipeId)
      getMealsBackend()
        .getRecipeDoc(recipeId)
        .then((doc) => {
          servesById[recipeId] = doc ? toRenderableRecipe(doc, 1).baseServings : null
        })
        .catch(() => askedServes.delete(recipeId))
    }
  })
  function amountText(meal: PlannedMeal): string {
    if (!isScaled(meal)) return ''
    const serves = servesById[meal.recipeId]
    if (!serves) return `${formatQuantity(meal.servingsMultiplier)}× the recipe`
    const people = peopleText(meal.servingsMultiplier, serves)
    return `for ${people} ${people === '1' ? 'person' : 'people'}`
  }

  const dayIndex = (meal: PlannedMeal) => {
    const index = DAYS.findIndex((day) => day.key === meal.day)
    return index === -1 ? DAYS.length : index
  }

  const dinners = $derived.by(() => {
    const avoids = householdStore.dietaryExclusions
    return [...meals]
      .sort(
        (a, b) => dayIndex(a) - dayIndex(b) || (a.addedAt ?? '').localeCompare(b.addedAt ?? ''),
      )
      .map((meal) => {
        const entry = recipeIndexStore.entriesById[meal.recipeId]
        const handsOn = formatMinutesLabel(entry?.activeMinutes)
        return {
          meal,
          title: entry?.title ?? 'Recipe',
          photo: photos.pick(entry?.thumbUrl, entry?.imageUrl),
          note: [handsOn && `${handsOn} hands-on`, amountText(meal)].filter(Boolean),
          day: DAYS.find((day) => day.key === meal.day),
          avoided:
            entry && avoids.length > 0
              ? matchDietaryExclusions(entry.ingredientNames, entry.tags, avoids, entry.allergens)
              : [],
          dietNotChecked: avoids.length > 0 && !canCheckDiet(entry?.ingredientNames ?? []),
        }
      })
  })
  const toCook = $derived(dinners.filter((dinner) => !dinner.meal.isCooked))
  const cooked = $derived(dinners.filter((dinner) => dinner.meal.isCooked))
  const count = $derived(`${toCook.length} ${toCook.length === 1 ? 'dinner' : 'dinners'}`)

  function open(recipeId: string) {
    openId = recipeId
    lateProblem = null
    openDinner = true
  }
</script>

<svelte:head>
  <title>Plan · Our Table</title>
</svelte:head>

{#snippet dinnerRow(dinner: (typeof dinners)[number])}
  <li class="flex items-center gap-3 border-b border-gold py-[11px]">
    <a
      href="{base}/recipes/{dinner.meal.recipeId}"
      class="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"
    >
      {#if dinner.photo}
        <img
          src={dinner.photo}
          alt=""
          width="60"
          height="60"
          loading="lazy"
          decoding="async"
          class="h-[60px] w-[60px] shrink-0 rounded-xl bg-soft object-cover"
          onerror={() => photos.markFailed(dinner.photo)}
        />
      {/if}
      <span class="min-w-0 flex-1">
        <span
          class="block break-words font-serif text-[20px] font-semibold leading-[1.18] {dinner.meal
            .isCooked
            ? 'text-muted line-through'
            : 'text-heading'}"
        >
          {dinner.title}
        </span>
        {#if dinner.note.length > 0}
          <span class="mt-[3px] block text-[15.5px] leading-snug text-muted">
            {#each dinner.note as part, index (index)}
              {index > 0 ? ' ' : ''}<span class="whitespace-nowrap"
                >{part}{index < dinner.note.length - 1 ? ' ·' : ''}</span
              >
            {/each}
          </span>
        {/if}
        {#if dinner.avoided.length > 0}
          <span
            class="mt-1 inline-block rounded-lg bg-warn px-2 py-0.5 text-[15px] font-semibold leading-snug text-ink"
          >
            Contains {dinner.avoided.join(', ')}
          </span>
        {:else if dinner.dietNotChecked}
          <span class="block text-[15.5px] leading-snug text-muted">
            Not checked for foods you avoid
          </span>
        {/if}
      </span>
    </a>
    <button
      type="button"
      aria-label="{dinner.title}: {dinner.meal.isCooked
        ? 'cooked'
        : (dinner.day?.name ?? 'any day')}. Change the day, people or take it off."
      class="min-h-[44px] w-[92px] shrink-0 rounded-full border-[1.5px] text-[15.5px] font-semibold transition-colors hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge {dinner.day &&
      !dinner.meal.isCooked
        ? 'border-select bg-soft text-heading'
        : 'border-dashed border-edge text-muted'}"
      onclick={() => open(dinner.meal.recipeId)}
    >
      {dinner.meal.isCooked ? 'Cooked' : (dinner.day?.short ?? 'Any day')}
    </button>
  </li>
{/snippet}

<ScreenBar title="Plan" />

<main
  class="mx-auto max-w-2xl px-4 pt-3.5 sm:px-6 {meals.length > 0
    ? 'pb-[calc(var(--tabs-height)+7rem)]'
    : 'pb-[calc(var(--tabs-height)+1.5rem)]'}"
>
  <Segmented
    label="Week"
    options={weekChoices}
    value={weekChoices.some((choice) => choice.value === week) ? week : null}
    onchoose={(value) => weeklyPlanStore.setWeek(value)}
  />

  <div class="mt-1 flex min-h-[48px] items-center justify-between gap-2">
    <p class="text-[16px] font-bold text-heading" role="status">
      {weeklyPlanStore.loading ? '' : count}
    </p>
    <div class="-mr-2.5 flex items-center text-[16px] text-muted">
      <button
        type="button"
        aria-label="The week before"
        class="inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
        onclick={() => weeklyPlanStore.setWeek(shiftWeekIso(week, -1))}
      >
        <Icon name="left" class="h-5 w-5" />
      </button>
      <span>{weekDates(week)}</span>
      <button
        type="button"
        aria-label="The week after"
        class="inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
        onclick={() => weeklyPlanStore.setWeek(shiftWeekIso(week, 1))}
      >
        <Icon name="right" class="h-5 w-5" />
      </button>
    </div>
  </div>

  {#if problem}
    <p role="alert" class="alert-box mb-3">{problem}</p>
  {/if}

  {#if weeklyPlanStore.loading && meals.length === 0}
    {#if !weeklyPlanStore.error}
      <p role="status" class="pt-8 text-center text-[18px] text-muted">Opening the week…</p>
    {/if}
  {:else if meals.length === 0}
    <div class="pt-1.5">
      <ArtCard
        title="No dinners yet"
        text="Pick a few for {weekLabel(week)}. You can choose the days later."
      >
        <a href="{base}/" class="btn-main">Choose dinners</a>
      </ArtCard>
    </div>
  {:else}
    <DietNote />
    <ul aria-label="Dinners">
      {#each toCook as dinner (dinner.meal.recipeId)}
        {@render dinnerRow(dinner)}
      {/each}
    </ul>
    {#if cooked.length > 0}
      <h2 class="part-title pb-1 pt-5">Cooked</h2>
      <ul aria-label="Cooked">
        {#each cooked as dinner (dinner.meal.recipeId)}
          {@render dinnerRow(dinner)}
        {/each}
      </ul>
    {/if}
    <a href="{base}/shop" class="btn-second mt-[18px] flex !min-h-[54px]">See the shopping list</a>
  {/if}
</main>

{#if meals.length > 0}
  <div class="foot">
    <a href="{base}/" class="btn-main mx-auto flex max-w-2xl">Choose more dinners</a>
  </div>
{/if}

<DinnerSheet
  bind:open={openDinner}
  meal={openMeal}
  title={(openId && recipeIndexStore.entriesById[openId]?.title) || 'Dinner'}
  onlateproblem={(message) => (lateProblem = message)}
/>
