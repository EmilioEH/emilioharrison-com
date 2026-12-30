<script lang="ts">
  interface Props {
    /** What is shown between the buttons, such as "6" people or "1½×". */
    value: string
    canLess: boolean
    canMore: boolean
    onless: () => void
    onmore: () => void
    lessLabel?: string
    moreLabel?: string
  }

  let {
    value,
    canLess,
    canMore,
    onless,
    onmore,
    lessLabel = 'Cook for one fewer',
    moreLabel = 'Cook for one more',
  }: Props = $props()

  const button =
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-heading text-heading transition-colors hover:bg-soft disabled:opacity-40 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge'
</script>

<div class="flex items-center justify-center gap-1">
  <button type="button" class={button} aria-label={lessLabel} disabled={!canLess} onclick={onless}>
    <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
  </button>
  <span class="min-w-8 text-center text-[18px] font-bold text-heading" aria-live="polite">{value}</span>
  <button type="button" class={button} aria-label={moreLabel} disabled={!canMore} onclick={onmore}>
    <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
  </button>
</div>
