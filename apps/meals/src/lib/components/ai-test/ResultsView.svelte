<script lang="ts">
  import {
    FAILURE_WORDS,
    PROBLEM_WORDS,
    cents,
    pickedText,
    resultsAsText,
    seconds,
  } from '$lib/model-test/results-text'
  import { SLOTS, type TestItemView, type TestResults } from '$lib/model-test/types'

  interface Props {
    results: TestResults
    items: readonly TestItemView[]
  }

  let { results, items }: Props = $props()

  const ROLE_NOTES = {
    today: 'The one Our Table uses now',
    next: 'Google’s replacement for it',
    strong: 'Smarter and pricier, to compare with',
  }
  const rows = $derived(
    results.items.map((entry) => ({
      key: entry.key,
      item: items.find((candidate) => candidate.key === entry.key),
      versions: SLOTS.map((slot) => ({ slot, run: entry.slots[slot] })),
    })),
  )
  const nameOf = (role: string) => results.models.find((model) => model.role === role)?.name ?? ''
  let copied = $state<'yes' | 'no' | null>(null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(resultsAsText(results, items))
      copied = 'yes'
    } catch {
      copied = 'no'
    }
  }
</script>

<h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">{results.headline}</h1>
<p class="mt-3 text-[18px] leading-snug">{results.explanation}</p>
<p class="mt-2 text-[16px] leading-snug text-muted">
  Nothing has changed in the app. This test cost {cents(results.spentCents)}.
</p>
<button type="button" class="btn-main mt-4 w-full min-[680px]:max-w-sm" onclick={copy}>
  {copied === 'yes' ? 'Copied. Paste it to Claude' : 'Copy the results for Claude'}
</button>
<p role="status" class={copied === 'no' ? 'alert-box mt-3' : 'sr-only'}>
  {copied === 'no' ? 'Your phone did not allow copying. A screenshot works too.' : copied ? 'Copied' : ''}
</p>

<div class="mt-7 grid gap-4 min-[900px]:grid-cols-3">
  {#each results.models as model (model.role)}
    <section
      aria-label={model.name}
      class="rounded-2xl border-[1.5px] bg-card p-4 {model.passed && model.role !== 'today'
        ? 'border-select'
        : 'border-gold'}"
    >
      <h2 class="text-[23px] font-semibold leading-tight">{model.name}</h2>
      <p class="text-[16px] leading-snug text-muted">{ROLE_NOTES[model.role]}</p>
      <dl class="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-[16px] leading-snug">
        <div><dt class="text-muted">Picked</dt><dd class="fact">{pickedText(model)}</dd></div>
        <div><dt class="text-muted">Turned down</dt><dd class="fact">{model.turnedDown}</dd></div>
        <div><dt class="text-muted">Usual wait</dt><dd class="fact">{seconds(model.medianSeconds)}</dd></div>
        <div><dt class="text-muted">Longest wait</dt><dd class="fact">{seconds(model.slowestSeconds)}</dd></div>
        <div><dt class="text-muted">Per recipe</dt><dd class="fact">{cents(model.centsPerRecipe)}</dd></div>
        <div><dt class="text-muted">Style slips</dt><dd class="fact">{model.smallProblems}</dd></div>
      </dl>
      <ul class="mt-3 border-t border-gold pt-2 text-[16px] leading-snug">
        {#each model.marks as mark (mark.label)}
          <li class="grid grid-cols-[52px_minmax(0,1fr)] gap-2 py-1">
            <span class="font-bold {mark.passed ? 'text-sage' : 'text-copper'}">{mark.passed ? 'Pass' : 'Fail'}</span>
            <span><strong class="text-heading">{mark.label}:</strong> {mark.detail}</span>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>

<h2 class="mt-8 text-[26px] font-semibold leading-tight">Recipe by recipe</h2>
<p class="mt-1 text-[16px] leading-snug text-muted">
  The app compares words and numbers, so on your own recipes some of these may be fine. Worth a look.
</p>
{#each rows as { key, item, versions } (key)}
  <details class="border-b border-gold">
    <summary class="min-h-[48px] cursor-pointer py-3 text-[18px] font-bold leading-snug text-heading">
      {item?.title ?? key}
    </summary>
    {#each versions as { slot, run } (slot)}
      <div class="pb-4">
        <p class="text-[17px] font-bold text-heading">
          {item?.kind === 'known' ? '' : `${slot.toUpperCase()}: `}{nameOf(run.role)}
          <span class="font-normal text-muted">{seconds(run.seconds)}, {cents(run.cents)}{item?.vote?.best === slot ? ', your pick' : ''}</span>
        </p>
        {#if run.failure}
          <p class="text-[16px] leading-snug">{FAILURE_WORDS[run.failure]}</p>
        {:else if run.problems.length === 0}
          <p class="text-[16px] leading-snug text-muted">Nothing found.</p>
        {:else}
          <ul class="list-disc pl-5 text-[16px] leading-snug">
            {#each run.problems as problem, index (index)}
              <li class="break-words"><strong>{PROBLEM_WORDS[problem.kind]}:</strong> {problem.text}</li>
            {/each}
          </ul>
        {/if}
      </div>
    {/each}
  </details>
{/each}

<style lang="postcss">
  .fact {
    @apply text-[19px] font-bold text-heading;
  }
</style>
