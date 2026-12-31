<script lang="ts">
  import { base } from '$app/paths'
  import type { Row } from '$lib/amount-check/amount-check.svelte'
  import { photoText } from '$lib/amount-check/list-text'

  interface Props {
    row: Row
    onphoto: () => void
    /** Puts it on the list of amounts to fix. */
    onadd: () => void
  }

  let { row, onphoto, onadd }: Props = $props()

  const reasons = $derived([...(row.photo ? [photoText(row.photo)] : []), ...row.reasons])
</script>

<!-- One amount that needs no answer. -->
<li class="border-b border-gold py-4">
  <p class="break-words text-[16px] leading-snug text-muted">{row.recipe.title}</p>
  <p class="break-words text-[18px] leading-snug">
    <strong class="text-heading">{row.food}:</strong> {row.now}. With the number back: {row.was}.
  </p>
  {#if reasons.length > 0}
    <ul class="mt-1.5 space-y-1 text-[16px] leading-snug">
      {#each reasons as reason (reason)}<li class="break-words">{reason}</li>{/each}
    </ul>
  {/if}
  {#if row.hasNoSource}
    <p class="mt-1.5 text-[16px] leading-snug text-muted">
      {row.recipe.sourceUrl ? 'It has no photo, and its web page can’t be read from here.' : 'It has no photo and no web page to look at.'}
    </p>
  {/if}
  <div class="mt-1 flex flex-wrap gap-x-5">
    {#if row.recipe.photos.length > 0}
      <button type="button" class="text-link" aria-label="See the photo of {row.recipe.title}" onclick={onphoto}>See its photo</button>
    {/if}
    {#if row.recipe.sourceUrl}
      <a class="text-link" href={row.recipe.sourceUrl} target="_blank" rel="noopener noreferrer">Its web page</a>
    {/if}
    <a class="text-link" href="{base}/recipes/{row.recipeId}" target="_blank">Open the recipe</a>
    {#if row.photo?.says !== 'other'}
      <button type="button" class="text-link" aria-label="Fix {row.food} in {row.recipe.title} too" onclick={onadd}>Fix this one too</button>
    {/if}
  </div>
</li>
