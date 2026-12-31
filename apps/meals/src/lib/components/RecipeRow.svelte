<script lang="ts">
  import { base } from '$app/paths'
  import type { RecipeIndexEntry } from '@emilio/culinary'
  import { listFormatStatus } from '$lib/recipes/format-status'
  import { photos } from '$lib/recipes/photos.svelte'
  import { formatMinutesLabel } from '$lib/recipes/recipe-view-model'
  import type { WhyPart } from '$lib/recipes/search/recipe-search'
  import Icon from './Icon.svelte'

  interface Props {
    entry: RecipeIndexEntry
    planned: boolean
    /** "this week", "next week", or "the week of Jan 4". */
    week: string
    busy?: boolean
    avoided?: string[]
    /** This family avoids some foods, but the recipe has no ingredients to look at. */
    dietNotChecked?: boolean
    /** What a search found in it, when the name doesn't show it. */
    why?: WhyPart[]
    ontoggle: (recipeId: string) => void
    onopen?: () => void
  }

  let {
    entry,
    planned,
    week,
    busy = false,
    avoided = [],
    dietNotChecked = false,
    why = [],
    ontoggle,
    onopen,
  }: Props = $props()

  const photo = $derived(photos.pick(entry.thumbUrl, entry.imageUrl))
  const time = $derived.by(() => {
    const handsOn = formatMinutesLabel(entry.activeMinutes)
    if (handsOn) return `${handsOn} hands-on`
    const total = formatMinutesLabel(entry.totalMinutes)
    return total ? `${total} in all` : ''
  })
  const formatStatus = $derived(listFormatStatus(entry))
</script>

<article class="flex items-center gap-3 border-b border-gold py-[11px]">
  <a
    href="{base}/recipes/{entry.id}"
    onclick={onopen}
    class="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"
  >
    {#if photo}
      <img
        src={photo}
        alt=""
        width="60"
        height="60"
        loading="lazy"
        decoding="async"
        class="h-[60px] w-[60px] shrink-0 rounded-xl bg-soft object-cover"
        onerror={() => photos.markFailed(photo)}
      />
    {/if}
    <div class="min-w-0 flex-1">
      <h2 class="break-words text-[20px] font-semibold leading-[1.18]">{entry.title}</h2>
      <p class="mt-[3px] text-[15.5px] leading-snug text-muted">
        {entry.protein ? `${entry.protein}${time ? ' · ' : ''}` : ''}<span class="whitespace-nowrap"
          >{time || (entry.protein ? '' : 'No time saved')}</span
        >
      </p>
      {#if why.length > 0}
        <p class="break-words text-[15.5px] leading-snug text-muted">
          {#each why as { text, strong }, index (index)}{#if strong}<strong class="font-bold text-heading"
                >{text}</strong
              >{:else}{text}{/if}{/each}
        </p>
      {/if}
      {#if formatStatus}
        <p class="text-[15.5px] leading-snug text-muted">
          {formatStatus === 'formatting' ? 'Being put in your format…' : 'Not in your format yet'}
        </p>
      {/if}
      {#if avoided.length > 0}
        <p class="mt-1 inline-block rounded-lg bg-warn px-2 py-0.5 text-[15px] font-semibold leading-snug text-ink">
          Contains {avoided.join(', ')}
        </p>
      {:else if dietNotChecked}
        <p class="text-[15.5px] leading-snug text-muted">Not checked for foods you avoid</p>
      {/if}
    </div>
  </a>

  <button
    type="button"
    disabled={busy}
    aria-pressed={planned}
    aria-label={planned ? `Take ${entry.title} off ${week}` : `Add ${entry.title} to ${week}`}
    class="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge disabled:opacity-50 {planned
      ? 'border-select bg-select text-on-select'
      : 'border-heading text-heading hover:bg-soft'}"
    onclick={() => ontoggle(entry.id)}
  >
    <Icon name={planned ? 'check' : 'plus'} />
  </button>
</article>
