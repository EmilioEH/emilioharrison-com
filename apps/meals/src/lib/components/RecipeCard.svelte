<script lang="ts">
  import { base } from '$app/paths'
  import type { RecipeIndexEntry } from '@emilio/culinary'
  import { formatMinutesLabel, sanitizeImageUrl } from '$lib/recipes/recipe-view-model'

  interface Props {
    entry: RecipeIndexEntry
    inPlan: boolean
    matchedExclusions?: string[]
    /** Diet rules are on, but this recipe has no ingredients to look at. */
    dietUnchecked?: boolean
    planBusy?: boolean
    onTogglePlan: (recipeId: string) => void | Promise<void>
  }

  let {
    entry,
    inPlan,
    matchedExclusions = [],
    dietUnchecked = false,
    planBusy = false,
    onTogglePlan,
  }: Props = $props()

  const thumbSrc = $derived(sanitizeImageUrl(entry.thumbUrl ?? entry.imageUrl))
  const activeTimeLabel = $derived(formatMinutesLabel(entry.activeMinutes))
  const totalTimeLabel = $derived(
    entry.totalMinutes && entry.totalMinutes !== entry.activeMinutes
      ? formatMinutesLabel(entry.totalMinutes)
      : '',
  )
  const visibleEquipment = $derived(entry.equipment.slice(0, 3))
  const isFormatting = $derived(
    entry.normalizationStatus === 'pending' || entry.normalizationStatus === 'processing',
  )
</script>

<article
  class="group flex items-center justify-between gap-3 rounded-2xl border border-gold bg-elevated-card p-3 transition-colors hover:bg-elevated sm:gap-4 sm:p-4"
>
  <a
    href="{base}/recipes/{entry.id}"
    class="flex min-w-0 flex-1 items-center gap-3.5 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper sm:gap-4"
  >
    {#if thumbSrc}
      <img
        src={thumbSrc}
        alt=""
        width="72"
        height="72"
        loading="lazy"
        decoding="async"
        class="h-16 w-16 shrink-0 rounded-xl border border-gold object-cover sm:h-[72px] sm:w-[72px]"
      />
    {/if}

    <div class="min-w-0 flex-1 space-y-1">
      <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <h2
          class="font-serif text-lg font-semibold leading-snug text-heading transition-colors group-hover:text-copper sm:text-[1.15rem]"
        >
          {entry.title}
        </h2>
        {#if isFormatting}
          <span
            class="inline-flex items-center gap-1 rounded-full border border-sage-soft bg-sage-tint px-2 py-0.5 text-[11px] font-medium text-sage"
          >
            Formatting…
          </span>
        {:else if entry.normalizationStatus === 'error'}
          <span
            class="inline-flex items-center rounded-full border border-copper-soft bg-copper-tint px-2 py-0.5 text-[11px] font-medium text-copper"
          >
            Format error
          </span>
        {/if}
      </div>

      <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
        {#if entry.protein}
          <span class="font-medium text-ink">{entry.protein}</span>
        {/if}
        {#if activeTimeLabel}
          <span class="font-medium tabular-nums text-ink">
            {#if entry.protein}<span aria-hidden="true" class="mr-2 font-normal text-muted">·</span>{/if}{activeTimeLabel} active
          </span>
        {/if}
        {#if totalTimeLabel}
          <span class="tabular-nums">
            {#if entry.protein || activeTimeLabel}<span aria-hidden="true" class="mr-2">·</span>{/if}{totalTimeLabel}
            total
          </span>
        {/if}
        {#if visibleEquipment.length > 0}
          <span class="truncate">
            {#if entry.protein || activeTimeLabel || totalTimeLabel}<span aria-hidden="true" class="mr-2">·</span>{/if}
            {visibleEquipment.join(', ')}
          </span>
        {/if}
      </div>

      {#if matchedExclusions.length > 0}
        <div class="pt-0.5">
          <span
            class="inline-flex items-center gap-1 rounded-full border border-copper-soft bg-copper-tint px-2.5 py-0.5 text-[11px] font-medium text-copper"
          >
            <svg
              class="h-3 w-3 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
            <span>Contains {matchedExclusions.join(', ')}</span>
          </span>
        </div>
      {:else if dietUnchecked}
        <div class="pt-0.5">
          <span
            class="inline-flex items-center rounded-full border border-gold bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-muted"
          >
            Not checked: no ingredients yet
          </span>
        </div>
      {/if}
    </div>
  </a>

  <button
    type="button"
    disabled={planBusy}
    aria-pressed={inPlan}
    aria-label={inPlan ? `Remove ${entry.title} from this week's plan` : `Add ${entry.title} to this week's plan`}
    class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-sm {inPlan
      ? 'border-sage-soft bg-sage-tint text-sage hover:bg-surface'
      : 'border-copper-soft bg-canvas text-copper hover:bg-copper-tint'}"
    onclick={() => onTogglePlan(entry.id)}
  >
    {#if inPlan}
      <svg
        class="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
      <span>In Plan</span>
    {:else}
      <svg
        class="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      <span>Plan</span>
    {/if}
  </button>
</article>
