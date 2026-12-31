<script lang="ts">
  import { filterPicks } from '$lib/recipes/filter-picks.svelte'
  import {
    countForMain,
    filterId,
    filterLabel,
    hasPicks,
    isPicked,
    listFilters,
    TIME_LIMITS,
    type Filter,
  } from '$lib/recipes/recipe-filters'
  import type { RecipeIndexEntry } from '@emilio/culinary'
  import Dialog from './Dialog.svelte'

  interface Props {
    open?: boolean
    entries: readonly RecipeIndexEntry[]
    /** The recipes the search finds, before any filter. */
    found: readonly RecipeIndexEntry[]
    isAvoided: (entry: RecipeIndexEntry) => boolean
    avoidsFoods: boolean
    /** How many recipes the picks show right now. */
    count: number
    onclose?: () => void
  }

  let {
    open = $bindable(false),
    entries,
    found,
    isAvoided,
    avoidsFoods,
    count,
    onclose,
  }: Props = $props()

  const SHOWN_AT_FIRST = 12

  const picks = $derived(filterPicks.current)
  const available = $derived(listFilters(entries))
  const times: Filter[] = TIME_LIMITS.map((value) => ({ kind: 'time', value }))
  let showAll = $state<Record<string, boolean>>({})

  /** The common ones, plus anything picked further down the list. */
  const parts = $derived(
    [
      { title: 'Hands-on time', all: times },
      { title: 'Main ingredient', all: available.main },
      { title: 'Good for', all: available.tag },
      { title: 'Pan', all: available.pan },
    ]
      .filter((part) => part.all.length > 0)
      .map((part) => ({
        ...part,
        shown: showAll[part.title]
          ? part.all
          : part.all.filter((filter, index) => index < SHOWN_AT_FIRST || isPicked(picks, filter)),
      })),
  )
</script>

<Dialog bind:open title="Filters" {onclose}>
  {#snippet right()}
    {#if hasPicks(picks)}
      <button type="button" class="bar-button" onclick={() => filterPicks.clear()}>Clear</button>
    {/if}
  {/snippet}

  <div class="space-y-6">
    {#each parts as part (part.title)}
      <section aria-label={part.title}>
        <h2 class="part-title mb-2.5">{part.title}</h2>
        <div class="flex flex-wrap gap-2">
          {#each part.shown as filter (filterId(filter))}
            <button
              type="button"
              class="chip"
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
        {#if part.shown.length < part.all.length}
          <button
            type="button"
            class="text-link mt-1.5"
            onclick={() => (showAll = { ...showAll, [part.title]: true })}
          >
            Show all {part.all.length}
          </button>
        {/if}
      </section>
    {/each}

    {#if avoidsFoods}
      <section aria-label="Foods we avoid">
        <h2 class="part-title mb-2.5">Foods we avoid</h2>
        <button
          type="button"
          class="chip"
          aria-pressed={picks.hideAvoided}
          onclick={() => filterPicks.setHideAvoided(!picks.hideAvoided)}
        >
          Hide recipes with them
        </button>
      </section>
    {/if}
  </div>

  {#snippet footer()}
    <button type="button" class="btn-main w-full" onclick={() => (open = false)}>
      Show {count} {count === 1 ? 'recipe' : 'recipes'}
    </button>
  {/snippet}
</Dialog>
