<script lang="ts">
  import { shiftWeekIso } from '$lib/recipes/grocery-sync'
  import { weekDates, weekTitle } from '$lib/recipes/week-label'
  import { getMondayIso, weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'
  import Dialog from './Dialog.svelte'
  import Icon from './Icon.svelte'

  let { open = $bindable(false) }: { open?: boolean } = $props()

  const weeks = $derived.by(() => {
    if (!open) return []
    const today = getMondayIso()
    const near = [0, 1, 2, -1].map((weeks) => shiftWeekIso(today, weeks))
    return [...new Set([...near, weeklyPlanStore.weekStartDate])].sort()
  })

  function choose(week: string) {
    weeklyPlanStore.setWeek(week)
    open = false
  }
</script>

<Dialog bind:open variant="sheet" title="Which week?">
  <ul class="border-t border-gold">
    {#each weeks as week (week)}
      <li class="border-b border-gold">
        <button
          type="button"
          aria-pressed={week === weeklyPlanStore.weekStartDate}
          class="flex min-h-[60px] w-full items-center justify-between gap-3 py-2 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge"
          onclick={() => choose(week)}
        >
          <span>
            <span class="block text-[18px] font-bold leading-tight text-heading">{weekTitle(week)}</span>
            <span class="text-[16px] leading-tight text-muted">{weekDates(week)}</span>
          </span>
          {#if week === weeklyPlanStore.weekStartDate}
            <span
              class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-select text-on-select"
            >
              <Icon name="check" class="h-5 w-5" />
            </span>
          {/if}
        </button>
      </li>
    {/each}
  </ul>
</Dialog>
