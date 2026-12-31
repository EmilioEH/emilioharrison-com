<script lang="ts">
  import { base } from '$app/paths'
  import type { Row } from '$lib/amount-check/amount-check.svelte'
  import { CHOICES } from '$lib/amount-check/list-text'
  import type { Choice } from '$lib/amount-check/types'
  import Segmented from '../Segmented.svelte'

  interface Props {
    row: Row
    onchoose: (choice: Choice) => void
  }

  let { row, onchoose }: Props = $props()

  const isLong = $derived(row.was.length > 12)
</script>

<li class="border-b border-gold py-4">
  <p class="break-words text-[16px] leading-snug text-muted">{row.recipe.title}</p>
  <h3 class="break-words font-sans text-[20px] font-bold leading-snug tracking-normal">{row.food}</h3>

  <dl class="mt-2 grid {isLong ? 'gap-1.5' : 'grid-cols-[auto_1fr] gap-x-8'}">
    <div>
      <dt class="text-[15px] leading-snug text-muted">Now</dt>
      <dd class="amount break-words {isLong ? 'text-[18px]' : 'text-[25px]'}">{row.now}</dd>
    </div>
    <div>
      <dt class="text-[15px] leading-snug text-muted">Put right</dt>
      <dd class="amount break-words {isLong ? 'text-[18px]' : 'text-[25px]'}">{row.was}</dd>
    </div>
  </dl>

  {#if row.reasons.length > 0}
    <ul class="mt-2 space-y-1 text-[16px] leading-snug">
      {#each row.reasons as reason (reason)}<li class="break-words">{reason}</li>{/each}
    </ul>
  {/if}

  <div class="mt-3 min-[680px]:max-w-md">
    <Segmented label="{row.food}, {row.recipe.title}" options={CHOICES} value={row.choice ?? null} {onchoose} />
  </div>
  <div class="mt-1 flex flex-wrap gap-x-5">
    <a class="text-link" href="{base}/recipes/{row.recipeId}" target="_blank">Open the recipe</a>
    {#if row.recipe.sourceUrl}
      <a class="text-link" href={row.recipe.sourceUrl} target="_blank" rel="noopener noreferrer">Its web page</a>
    {:else if row.recipe.photoUrl}
      <a class="text-link" href={row.recipe.photoUrl} target="_blank" rel="noopener noreferrer">Its photo</a>
    {/if}
  </div>
</li>

<style lang="postcss">
  .amount {
    @apply font-bold leading-tight text-heading;
  }
</style>
