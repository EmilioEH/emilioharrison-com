<script lang="ts">
  import type { RecipePick, TestView } from '$lib/model-test/types'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import Dialog from '../Dialog.svelte'

  interface Props {
    view: TestView
    busy: boolean
    onstart: (picks: RecipePick[]) => void
  }

  let { view, busy, onstart }: Props = $props()

  const SHOWN = 40
  let swapped = $state<Record<number, RecipePick>>({})
  let changing = $state<number | null>(null)
  let search = $state('')

  const picks = $derived(view.picks.map((pick, index) => swapped[index] ?? pick))
  const found = $derived.by(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean)
    return recipeIndexStore.entries
      .filter((entry) => !picks.some((pick) => pick.id === entry.id))
      .filter((entry) => words.every((word) => entry.title.toLowerCase().includes(word)))
      .slice(0, SHOWN)
  })

  function choose(id: string, title: string) {
    if (changing !== null) swapped[changing] = { id, title, why: 'You picked this one' }
    changing = null
  }
</script>

<h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">Which AI writes our recipes best?</h1>
<p class="mt-3 text-[18px] leading-snug">
  Three AIs put the same recipes into our format. You compare them as A, B and C, and pick the one
  you’d rather cook from. The names come at the end.
</p>
<p class="mt-2 text-[18px] leading-snug">Nothing here changes your recipes.</p>

<section aria-labelledby="picks-heading" class="mt-6">
  <h2 id="picks-heading" class="text-[24px] font-semibold leading-tight">The recipes</h2>
  <ul class="mt-2 border-t border-gold">
    {#each picks as pick, index (pick.id)}
      <li class="flex items-center gap-3 border-b border-gold py-2">
        <div class="min-w-0 flex-1">
          <p class="break-words text-[18px] font-bold leading-snug text-heading">{pick.title}</p>
          <p class="text-[16px] leading-snug text-muted">{pick.why}</p>
        </div>
        <button
          type="button"
          class="text-link shrink-0"
          aria-label="Change {pick.title}"
          onclick={() => {
            search = ''
            changing = index
          }}>Change</button
        >
      </li>
    {/each}
  </ul>
  <p class="mt-3 text-[16px] leading-snug text-muted">
    You also compare one shopping list. Two made-up recipes with a known right answer are checked by
    the app, so you don’t have to look at those.
  </p>
</section>

<details class="mt-5 border-y border-gold py-1">
  <summary class="flex min-h-[44px] cursor-pointer items-center text-[17px] font-bold text-heading">
    What a new AI has to do to pass
  </summary>
  <ul class="list-disc space-y-1.5 pb-3 pl-5 text-[17px] leading-snug">
    {#each view.passMark as line (line)}<li>{line}</li>{/each}
  </ul>
</details>

<p class="mt-5 text-[17px] leading-snug">
  This uses about <strong>{view.expectedCents} cents</strong> of your Gemini credit. It stops by itself
  before ${(view.limitCents / 100).toFixed(0)}. It can only be started once.
</p>
<button
  type="button"
  class="btn-main mt-4 w-full min-[680px]:max-w-sm"
  disabled={busy || picks.length < 5}
  onclick={() => onstart(picks)}
>
  {busy ? 'Starting…' : 'Start the test'}
</button>
{#if picks.length < 5}
  <p class="mt-2 text-[16px] text-muted">The test needs five recipes with written ingredients and steps.</p>
{/if}

<Dialog bind:open={() => changing !== null, (open) => { if (!open) changing = null }} title="Pick a recipe">
  <label class="field-label" for="ai-test-search">Find a recipe</label>
  <input id="ai-test-search" class="field" type="search" autocomplete="off" bind:value={search} />
  <ul class="mt-3 border-t border-gold">
    {#each found as entry (entry.id)}
      <li class="border-b border-gold">
        <button
          type="button"
          class="min-h-[48px] w-full py-2 text-left text-[18px] font-semibold leading-snug text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge"
          onclick={() => choose(entry.id, entry.title)}>{entry.title}</button
        >
      </li>
    {:else}
      <li class="py-3 text-muted">No recipe with that name.</li>
    {/each}
  </ul>
</Dialog>
