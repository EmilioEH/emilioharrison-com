<script lang="ts">
  import { base } from '$app/paths'
  import { shortDishNames } from '$lib/recipes/dish-names'
  import { weekTitle } from '$lib/recipes/week-label'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'
  import Icon from './Icon.svelte'
  import WeekSheet from './WeekSheet.svelte'

  let choosingWeek = $state(false)

  const week = $derived(weekTitle(weeklyPlanStore.weekStartDate))
  const titles = $derived(
    weeklyPlanStore.meals.map(
      (meal) => recipeIndexStore.entriesById[meal.recipeId]?.title ?? 'a recipe',
    ),
  )
  const names = $derived(titles.map(shortDishNames(titles)).join(', '))
  const headline = $derived.by(() => {
    if (weeklyPlanStore.loading) return week
    if (titles.length === 0) return `${week}: nothing yet`
    return `${week}: ${titles.length} ${titles.length === 1 ? 'dinner' : 'dinners'}`
  })
</script>

<!-- Always says which week the + buttons add to. Tap the words to change it. -->
<div
  class="fixed inset-x-0 bottom-[var(--tabs-height)] z-10 rounded-t-[18px] bg-tray text-[#fffaf0]"
>
  <div class="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
    <button
      type="button"
      class="min-w-0 flex-1 rounded-lg text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-edge"
      onclick={() => (choosingWeek = true)}
    >
      <span class="flex items-center gap-1.5 font-serif text-[19px] font-semibold leading-tight">
        <span class="truncate">{headline}</span>
        <Icon name="down" class="h-4 w-4" />
        <span class="sr-only">. Change the week.</span>
      </span>
      <span class="line-clamp-2 text-[15px] leading-snug text-[#e6d9b8]">
        {names || 'Tap + to add a dinner'}
      </span>
    </button>
    <a href="{base}/plan" class="btn-main !min-h-[48px] shrink-0 !rounded-[14px] !px-4 !text-[16.5px]">
      See week
    </a>
  </div>
</div>

<WeekSheet bind:open={choosingWeek} />
