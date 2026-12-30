<script lang="ts">
  import type { DayKey, PlannedMeal } from '@emilio/culinary'
  import { getMealsBackend } from '$lib/firebase/client'
  import { canStepPeople, peopleText, stepPeople } from '$lib/recipes/people'
  import { createPeopleSaver } from '$lib/recipes/people-saver.svelte'
  import { changePlan } from '$lib/recipes/plan-actions'
  import { toRenderableRecipe } from '$lib/recipes/recipe-view-model'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'
  import { DAYS } from '$lib/recipes/days'
  import Dialog from './Dialog.svelte'
  import ServingsStepper from './ServingsStepper.svelte'

  interface Props {
    open?: boolean
    meal: PlannedMeal | undefined
    title: string
    /** The last taps are saved as the sheet closes, so a failed save has to be shown behind it. */
    onlateproblem: (message: string) => void
  }

  let { open = $bindable(false), meal, title, onlateproblem }: Props = $props()

  let busy = $state(false)
  let error = $state<string | null>(null)
  /** How many the recipe itself serves. Undefined while it's being looked up. */
  let serves = $state<number | null | undefined>(undefined)

  const peopleSaver = createPeopleSaver((message) => {
    if (open) error = message
    else onlateproblem(message)
  })
  const recipeId = $derived(meal?.recipeId)
  const multiplier = $derived(
    meal ? (peopleSaver.multiplierFor(meal.recipeId) ?? meal.servingsMultiplier) : 1,
  )

  $effect(() => {
    const id = recipeId
    if (!open || !id) return
    let left = false
    error = null
    serves = undefined
    getMealsBackend()
      .getRecipeDoc(id)
      .then((doc) => {
        if (!left) serves = doc ? toRenderableRecipe(doc, 1).baseServings : null
      })
      .catch(() => {
        if (!left) serves = null
      })
    return () => {
      left = true
      void peopleSaver.flush()
    }
  })

  // The dinner can also be taken off on another phone.
  $effect(() => {
    if (open && !meal) open = false
  })

  async function save(change: () => Promise<unknown>, failed: string) {
    busy = true
    error = null
    try {
      await change()
      return true
    } catch (err) {
      error = err instanceof Error ? err.message : failed
      return false
    } finally {
      busy = false
    }
  }

  const setDay = (id: string, day: DayKey | null) =>
    save(() => weeklyPlanStore.setDay(id, day), 'Could not save the day. Please try again.')

  async function closeAfter(change: () => Promise<PlannedMeal[]>, failed: string) {
    if (await save(() => changePlan(change), failed)) open = false
  }

  const change = (id: string, by: 1 | -1) =>
    peopleSaver.set(id, stepPeople(multiplier, serves ?? null, by))
</script>

<Dialog bind:open variant="sheet" {title} onclose={() => void peopleSaver.flush()}>
  {#if meal}
    <div class="space-y-5">
      {#if error}
        <p role="alert" class="alert-box">{error}</p>
      {/if}

      <section aria-label="Which day?">
        <h2 class="part-title mb-2.5">Which day?</h2>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="chip"
            aria-pressed={!meal.day}
            disabled={busy}
            onclick={() => setDay(meal.recipeId, null)}
          >
            Any day
          </button>
          {#each DAYS as day (day.key)}
            <button
              type="button"
              class="chip"
              aria-label={day.name}
              aria-pressed={meal.day === day.key}
              disabled={busy}
              onclick={() => setDay(meal.recipeId, day.key)}
            >
              {day.short}
            </button>
          {/each}
        </div>
      </section>

      <section aria-label="How many people?">
        <h2 class="part-title mb-2">{serves === null ? 'How much?' : 'How many people?'}</h2>
        <div class="flex min-h-[48px] items-center">
          {#if serves !== undefined}
            <ServingsStepper
              value={peopleText(multiplier, serves)}
              canLess={canStepPeople(multiplier, serves, -1)}
              canMore={canStepPeople(multiplier, serves, 1)}
              onless={() => change(meal.recipeId, -1)}
              onmore={() => change(meal.recipeId, 1)}
              {...serves === null ? { lessLabel: 'Make less', moreLabel: 'Make more' } : {}}
            />
          {/if}
        </div>
      </section>

      <div class="grid gap-2.5">
        <button
          type="button"
          class="btn-second"
          disabled={busy}
          onclick={() =>
            closeAfter(
              () => weeklyPlanStore.toggleCooked(meal.recipeId),
              'Could not save that. Please try again.',
            )}
        >
          {meal.isCooked ? 'Not cooked yet' : 'Mark as cooked'}
        </button>
        <button
          type="button"
          class="btn-second"
          disabled={busy}
          onclick={() =>
            closeAfter(
              () => weeklyPlanStore.removeMeal(meal.recipeId),
              'Could not take it off. Please try again.',
            )}
        >
          Take off the week
        </button>
      </div>
    </div>
  {/if}

  {#snippet footer()}
    <button type="button" class="btn-main w-full" onclick={() => (open = false)}>Done</button>
  {/snippet}
</Dialog>
