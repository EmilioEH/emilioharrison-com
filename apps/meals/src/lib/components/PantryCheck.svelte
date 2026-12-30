<script lang="ts">
  import { untrack } from 'svelte'
  import type { GroceryItem } from '@emilio/culinary'
  import { describeGroceryItem } from '$lib/recipes/grocery-sync'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import ArtCard from './ArtCard.svelte'
  import Dialog from './Dialog.svelte'

  interface Props {
    open?: boolean
    /** Pantry foods nobody has answered for yet. */
    items: readonly GroceryItem[]
    shortName: (title: string) => string
  }

  let { open = $bindable(false), items, shortName }: Props = $props()

  // Answered foods leave `items`, so the list is kept as it was when the screen opened. That way an
  // answer stays on screen and can be changed.
  let asked = $state.raw<readonly GroceryItem[]>([])
  let answers = $state<Record<string, 'have' | 'need'>>({})
  let finished = $state(false)
  let busy = $state(false)
  let error = $state<string | null>(null)

  $effect(() => {
    if (!open) return
    untrack(() => {
      asked = items
      answers = {}
      finished = false
      error = null
    })
  })

  const answered = $derived(Object.keys(answers).length)
  const have = $derived(Object.values(answers).filter((answer) => answer === 'have').length)
  const summary = $derived.by(() => {
    const need = asked.length - have
    if (need === 0) return asked.length === 1 ? 'You have it.' : `You have all ${asked.length}.`
    const rest = need === 1 ? 'The other one is' : `The other ${need} are`
    return have === 0
      ? `${asked.length === 1 ? 'It’s' : `All ${asked.length} are`} on your shopping list.`
      : `You have ${have} of the ${asked.length}. ${rest} on your shopping list.`
  })

  async function save(change: () => Promise<void>) {
    busy = true
    error = null
    try {
      await change()
      return true
    } catch (err) {
      error = err instanceof Error ? err.message : 'Could not save that. Please try again.'
      return false
    } finally {
      busy = false
    }
  }

  async function answer(item: GroceryItem, choice: 'have' | 'need') {
    if (await save(() => groceryListStore.setPantrySkipped(item.key, choice === 'have'))) {
      answers[item.key] = choice
    }
  }

  async function haveTheRest() {
    const rest = asked.filter((item) => !answers[item.key])
    const saved = await save(() =>
      groceryListStore.setPantrySweepBatch(rest.map((item) => ({ key: item.key, skipped: true }))),
    )
    if (!saved) return
    for (const item of rest) answers[item.key] = 'have'
    finished = true
  }
</script>

{#snippet buttons()}
  <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 whitespace-nowrap">
    <button
      type="button"
      class="btn-second !min-h-[54px]"
      disabled={busy || answered === asked.length}
      onclick={haveTheRest}
    >
      {answered === 0 ? 'Have it all' : 'Have the rest'}
    </button>
    <button
      type="button"
      class="btn-main"
      disabled={busy}
      onclick={() => (answered === 0 ? (open = false) : (finished = true))}
    >
      Done
    </button>
  </div>
{/snippet}

<Dialog bind:open title="Check the pantry" footer={finished ? undefined : buttons}>
  {#if finished}
    <ArtCard title="Pantry checked" text={summary}>
      <button type="button" class="btn-main" onclick={() => (open = false)}>Back to the list</button>
    </ArtCard>
  {:else}
    {#if error}
      <p role="alert" class="alert-box mb-3">{error}</p>
    {/if}
    <p role="status" class="text-[16px] font-bold text-heading">
      {answered} of {asked.length} checked
    </p>
    <ul>
      {#each asked as item (item.key)}
        <li class="border-b border-gold py-[13px]">
          <p class="text-[19px] font-bold leading-tight text-heading">
            {item.displayName.charAt(0).toUpperCase() + item.displayName.slice(1)}
          </p>
          <p class="mt-0.5 text-[15.5px] leading-snug text-muted">
            {describeGroceryItem(item, shortName)}
          </p>
          <div class="mt-2.5 grid grid-cols-2 gap-2.5" role="group" aria-label={item.displayName}>
            <button
              type="button"
              class="chip justify-center"
              aria-pressed={answers[item.key] === 'have'}
              disabled={busy}
              onclick={() => answer(item, 'have')}
            >
              Have it
            </button>
            <button
              type="button"
              class="chip justify-center"
              aria-pressed={answers[item.key] === 'need'}
              disabled={busy}
              onclick={() => answer(item, 'need')}
            >
              Need it
            </button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</Dialog>
