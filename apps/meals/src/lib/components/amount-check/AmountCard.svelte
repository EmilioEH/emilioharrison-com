<script lang="ts">
  import { base } from '$app/paths'
  import type { Row } from '$lib/amount-check/amount-check.svelte'
  import { CHOICES, photoText } from '$lib/amount-check/list-text'
  import type { Choice } from '$lib/amount-check/types'
  import Segmented from '../Segmented.svelte'

  interface Props {
    row: Row
    onchoose: (choice: Choice) => void
    onphoto: () => void
  }

  let { row, onchoose, onphoto }: Props = $props()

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

  {#if row.recipe.photos.length > 0}
    <button type="button" class="photo" aria-label="Photo of {row.recipe.title}, make it bigger" onclick={onphoto}>
      <img src={row.recipe.photos[0]} alt="" loading="lazy" />
      <span>
        {row.recipe.photos.length > 1 ? `See its ${row.recipe.photos.length} photos` : 'See its photo'}
      </span>
    </button>
  {/if}
  {#if row.photo}
    <p class="mt-3 break-words text-[17px] font-semibold leading-snug text-heading">{photoText(row.photo)}</p>
  {/if}
  {#if row.isAgainstPhoto}
    <p class="alert-box mt-2">
      You chose “{CHOICES.find(({ value }) => value === row.choice)?.label}”, but the photo shows something else.
      {row.photo?.says === 'other' ? 'Change the amount with Edit on the recipe.' : 'Your answer stays until you change it.'}
    </p>
  {:else if row.photo?.says === 'other'}
    <p class="mt-1 text-[16px] leading-snug">Change the amount with Edit on the recipe.</p>
  {/if}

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
    {/if}
  </div>
  {#if row.hasNoSource}
    <p class="mt-1 text-[16px] leading-snug text-muted">
      {row.recipe.sourceUrl ? 'It has no photo, and its web page can’t be read from here.' : 'It has no photo and no web page to look at.'}
    </p>
  {/if}
</li>

<style lang="postcss">
  .amount {
    @apply font-bold leading-tight text-heading;
  }
  .photo {
    @apply mt-3 flex w-full items-center gap-3 overflow-hidden rounded-xl border-[1.5px] border-edge bg-card text-left text-[16px] font-semibold text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge min-[680px]:max-w-md;
  }
  .photo img {
    @apply h-28 w-28 shrink-0 bg-soft object-cover;
  }
</style>
