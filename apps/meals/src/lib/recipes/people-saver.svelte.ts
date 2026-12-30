import { changePlan } from '$lib/recipes/plan-actions'
import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

const SAVE_DELAY_MS = 700

/**
 * Keeps the number of people for a planned dinner while she taps + or −, and saves it once she
 * stops, because each save rebuilds the shopping list. Call `flush` when the screen closes.
 */
export function createPeopleSaver(onerror: (message: string) => void) {
  let unsaved = $state<{ recipeId: string; week: string; multiplier: number } | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function flush(): Promise<void> {
    clearTimeout(timer)
    const wanted = unsaved
    if (!wanted) return
    if (wanted.week !== weeklyPlanStore.weekStartDate) {
      unsaved = null
      return
    }
    try {
      await changePlan(() => weeklyPlanStore.setMultiplier(wanted.recipeId, wanted.multiplier))
    } catch (err) {
      onerror(err instanceof Error ? err.message : 'Could not save the number of people.')
    } finally {
      if (unsaved === wanted) unsaved = null
    }
  }

  return {
    /** The number she just chose for this dinner, or null when nothing is waiting to be saved. */
    multiplierFor(recipeId: string): number | null {
      return unsaved?.recipeId === recipeId ? unsaved.multiplier : null
    },
    set(recipeId: string, multiplier: number) {
      if (unsaved && unsaved.recipeId !== recipeId) void flush()
      unsaved = { recipeId, week: weeklyPlanStore.weekStartDate, multiplier }
      clearTimeout(timer)
      timer = setTimeout(() => void flush(), SAVE_DELAY_MS)
    },
    flush,
  }
}
