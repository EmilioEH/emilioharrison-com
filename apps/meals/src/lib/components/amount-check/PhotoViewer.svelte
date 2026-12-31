<script lang="ts">
  import type { Row } from '$lib/amount-check/amount-check.svelte'
  import Dialog from '../Dialog.svelte'

  interface Props {
    row: Row | null
    onclose: () => void
  }

  let { row, onclose }: Props = $props()

  const SIZES = [100, 180, 300]
  let size = $state(0)
  $effect(() => {
    if (row) size = 0
  })
</script>

<Dialog open={row !== null} title={row?.food ?? ''} {onclose}>
  {#if row}
    <p class="mb-3 text-[16px] leading-snug text-muted">
      {row.recipe.title}. Saved now: {row.now}. With the number back: {row.was}.
    </p>
    <div class="overflow-auto overscroll-contain rounded-lg border border-gold">
      {#each row.recipe.photos as photo, i (photo)}
        <img src={photo} alt="Page {i + 1} of {row.recipe.title}" class="block max-w-none" style:width="{SIZES[size]}%" />
      {/each}
    </div>
  {/if}
  {#snippet footer()}
    <div class="grid grid-cols-2 gap-3">
      <button type="button" class="btn-second" disabled={size === 0} onclick={() => size--}>Smaller</button>
      <button type="button" class="btn-second" disabled={size === SIZES.length - 1} onclick={() => size++}>Bigger</button>
    </div>
  {/snippet}
</Dialog>
