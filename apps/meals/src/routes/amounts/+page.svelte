<script lang="ts">
  import { onMount } from 'svelte'
  import { base } from '$app/paths'
  import { createAmountCheck, type Row } from '$lib/amount-check/amount-check.svelte'
  import { count, listAsText } from '$lib/amount-check/list-text'
  import type { Level } from '$lib/amount-check/types'
  import AmountCard from '$lib/components/amount-check/AmountCard.svelte'
  import Dialog from '$lib/components/Dialog.svelte'
  import TopBar from '$lib/components/TopBar.svelte'
  import { keepScreenOn } from '$lib/keep-screen-on'

  const check = createAmountCheck()
  onMount(() => {
    void check.load()
    return () => check.stop()
  })
  const isWorking = $derived(['opening', 'checking', 'web'].includes(check.phase))
  $effect(() => (isWorking || check.fixing ? keepScreenOn() : undefined))

  const of = (level: Level) => check.rows.filter((row) => row.level === level)
  const sure = $derived(of('sure'))
  const likely = $derived(of('likely'))
  const unclear = $derived(of('unclear').filter((row) => !row.fits))
  const fits = $derived(of('unclear').filter((row) => row.fits))
  const chosen = $derived(check.rows.filter((row) => row.choice === 'fix'))
  const chosenRecipes = $derived(new Set(chosen.map((row) => row.recipeId)).size)
  const open = $derived([...sure, ...likely].filter((row) => !row.choice).length)
  const unanswered = $derived(sure.filter((row) => !row.choice))

  const summary = $derived(
    [
      check.missing === 0
        ? `All ${count(check.counts.all, 'recipe')} were checked.`
        : `${check.counts.checked} of ${check.counts.all} recipes were checked.`,
      check.counts.right > 0
        ? `${count(check.counts.right, 'other amount')} could have been hit too, and ${check.counts.right === 1 ? 'looks' : 'look'} right.`
        : '',
      check.counts.rare > 0
        ? `${count(check.counts.rare, 'more amount')} could only have been something like 2⅔ or 3¾. Recipes hardly ever use those, so they aren’t listed.`
        : '',
    ]
      .filter(Boolean)
      .join(' '),
  )

  let isReviewing = $state(false)
  let copied = $state<'yes' | 'no' | null>(null)
  let undoing = $state<string | null>(null)

  async function fix() {
    await check.fix()
    isReviewing = false
    window.scrollTo(0, 0)
  }
  async function undo(id: string) {
    undoing = id
    await check.undo(id)
    undoing = null
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(listAsText(check.rows, summary))
      copied = 'yes'
    } catch {
      copied = 'no'
    }
  }
</script>

<svelte:head><title>Check amounts · Our Table</title></svelte:head>

<TopBar title="Check amounts">
  {#snippet left()}<a href="{base}/">Close</a>{/snippet}
</TopBar>

{#snippet cards(rows: Row[])}
  <ul class="border-t border-gold">
    {#each rows as row (row.key)}
      <AmountCard {row} onchoose={(choice) => void check.choose([row.key], choice)} />
    {/each}
  </ul>
{/snippet}

<main class="mx-auto max-w-3xl px-4 pt-5 sm:px-6 {check.phase === 'ready' && check.rows.length > 0 ? 'pb-40' : 'pb-12'}">
  {#if check.error}<p role="alert" class="alert-box mb-5">{check.error}</p>{/if}

  {#if check.phase === 'failed'}
    <button type="button" class="btn-second" onclick={() => check.load()}>Try again</button>
  {:else if isWorking}
    <h1 class="text-[31px] font-semibold leading-[1.1]">Looking for lost numbers</h1>
    <p role="status" class="mt-3 text-[18px] leading-snug">
      {#if check.phase === 'opening'}
        Opening your recipes…
      {:else if check.phase === 'checking'}
        {check.looked} of {check.counts.all} recipes checked.
      {:else}
        Reading the web pages of the recipes that are hard to tell: {check.web.done} of {check.web.total}.
      {/if}
    </p>
    <p class="mt-2 text-[16px] leading-snug text-muted">Keep this page open. This only looks, it changes nothing.</p>
    {#if check.phase === 'web'}
      <button type="button" class="btn-second mt-5" onclick={check.skipWeb}>Show the list now</button>
    {/if}
  {:else}
    {#if check.lastFixed.length > 0 || check.notes.length > 0}
      <section role="status" aria-label="What changed" class="mb-6 rounded-2xl border-[1.5px] border-select bg-card p-4 text-[17px] leading-snug">
        {#if check.lastFixed.length > 0}
          <p class="text-[20px] font-bold text-heading">
            {count(check.lastFixed.reduce((sum, { items }) => sum + items.length, 0), 'amount is', 'amounts are')} right again
          </p>
          <p class="mt-1">
            Both apps show the change. Our Table updates its shopping list when you open Shop. If you
            made a list in Chefboard with one of these recipes, make that list again.
          </p>
        {/if}
        {#each check.lastFixed.filter(({ notInFormatted }) => notInFormatted.length > 0) as { id, title, notInFormatted } (id)}
          <p class="mt-2">
            <strong>{title}:</strong> the formatted recipe in Our Table lists {notInFormatted.join(' and ')}
            in another way, so look at it there.
          </p>
        {/each}
        {#each check.notes as note (note)}<p class="mt-2">{note}</p>{/each}
      </section>
    {/if}

    <h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">
      {check.rows.length > 0 ? 'Did these lose a number?' : check.missing > 0 ? 'Not finished yet' : 'No lost numbers left'}
    </h1>
    {#if check.rows.length > 0}
      <p class="mt-3 text-[18px] leading-snug">
        A clean-up on July 26 could drop the first number of an amount, so 1½ became ½. Choose for
        each one. Your recipes stay as they are until you press the button at the end.
      </p>
    {/if}
    <p class="mt-2 text-[16px] leading-snug text-muted">{summary}</p>
    {#if check.missing > 0}
      <div class="alert-box mt-3">
        <p>{count(check.missing, 'recipe')} could not be checked, so this list may miss some.</p>
        <button type="button" class="text-link" onclick={() => check.checkMissing()}>Check the rest</button>
      </div>
    {/if}
    {#if check.web.unread > 0}
      <p class="mt-2 text-[16px] leading-snug text-muted">
        {count(check.web.unread, 'web page')} could not be read, so nothing from there is used.
      </p>
    {/if}

    {#if sure.length > 0}
      <section aria-labelledby="sure" class="mt-7">
        <h2 id="sure" class="text-[26px] font-semibold leading-tight">These lost a number ({sure.length})</h2>
        {#if unanswered.length > 1}
          <button type="button" class="btn-second my-3" onclick={() => check.choose(unanswered.map(({ key }) => key), 'fix')}>
            Choose “Put right” for all {unanswered.length}
          </button>
        {:else}
          <div class="mt-3"></div>
        {/if}
        {@render cards(sure)}
      </section>
    {/if}

    {#if likely.length > 0}
      <section aria-labelledby="likely" class="mt-8">
        <h2 id="likely" class="text-[26px] font-semibold leading-tight">These probably did ({likely.length})</h2>
        <p class="mb-3 mt-1 text-[16px] leading-snug text-muted">Something points to it, but nothing proves it.</p>
        {@render cards(likely)}
      </section>
    {/if}

    {#if unclear.length > 0}
      <details class="mt-8 border-y border-gold" open={sure.length + likely.length === 0}>
        <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
          <h2 class="inline text-[24px] font-semibold leading-tight">Can’t tell ({unclear.length})</h2>
        </summary>
        <p class="mb-3 text-[16px] leading-snug text-muted">
          Nothing in these recipes settles it, and most are probably right. Look for the ones that seem too low.
        </p>
        {@render cards(unclear)}
      </details>
    {/if}

    {#if fits.length > 0}
      <details class="mt-4 border-b border-gold">
        <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
          <h2 class="inline text-[24px] font-semibold leading-tight">Probably right ({fits.length})</h2>
        </summary>
        <p class="mb-3 text-[16px] leading-snug text-muted">
          Nothing proves these, but they are written the way a right amount is: “1/2 pound”, not “1/2 pounds”.
        </p>
        {@render cards(fits)}
      </details>
    {/if}

    {#if check.counts.unread.length > 0}
      <details class="mt-4 border-b border-gold">
        <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
          <h2 class="inline text-[24px] font-semibold leading-tight">Look at these yourself ({check.counts.unread.length})</h2>
        </summary>
        <p class="mb-3 text-[16px] leading-snug text-muted">
          The app counts these as 1, because of how the fraction is written. Change them with Edit on the recipe.
        </p>
        <ul class="border-t border-gold">
          {#each check.counts.unread as { id, title, line }, i (i)}
            <li class="border-b border-gold py-2 text-[17px] leading-snug">
              <a class="text-link" href="{base}/recipes/{id}" target="_blank">{title}</a>
              <p class="break-words">{line}</p>
            </li>
          {/each}
        </ul>
      </details>
    {/if}

    {#if check.fixes.length > 0}
      <details class="mt-8 border-y border-gold">
        <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
          <h2 class="inline text-[24px] font-semibold leading-tight">Put right already ({check.fixes.reduce((sum, { items }) => sum + items.length, 0)})</h2>
        </summary>
        <ul>
          {#each check.fixes as entry (entry.id)}
            <li class="flex items-start gap-3 border-t border-gold py-3">
              <div class="min-w-0 flex-1 text-[16px] leading-snug">
                <p class="break-words font-bold text-heading">{entry.title}</p>
                {#each entry.items as item, i (i)}
                  <p class="break-words">{item.food}: {item.now} is now {item.was}</p>
                {/each}
              </div>
              <button type="button" class="text-link shrink-0" aria-label="Undo {entry.title}" disabled={undoing !== null} onclick={() => undo(entry.id)}>
                {undoing === entry.id ? 'Undoing…' : 'Undo'}
              </button>
            </li>
          {/each}
        </ul>
      </details>
    {/if}

    {#if check.rows.length > 0}
      <button type="button" class="text-link mt-6" onclick={copy}>
        {copied === 'yes' ? 'Copied. Paste it to Claude' : 'Copy this list for Claude'}
      </button>
      <p role="status" class={copied === 'no' ? 'alert-box mt-2' : 'sr-only'}>
        {copied === 'no' ? 'Your phone did not allow copying. A screenshot works too.' : copied ? 'Copied' : ''}
      </p>
    {/if}
  {/if}
</main>

{#if check.phase === 'ready' && check.rows.length > 0}
  <section aria-label="Your choices" class="foot pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
    <div class="mx-auto max-w-xl">
      <p class="mb-2 text-center text-[16px] leading-snug text-muted">
        {open > 0 ? `${open} of these still need your answer` : 'You can still change your answers'}
      </p>
      <button type="button" class="btn-main w-full" disabled={chosen.length === 0} onclick={() => (isReviewing = true)}>
        {chosen.length === 0 ? 'Nothing to put right yet' : `See ${chosen.length === 1 ? 'the change' : `the ${chosen.length} changes`}`}
      </button>
    </div>
  </section>

  <Dialog bind:open={isReviewing} title="Your changes" closedBy={check.fixing ? 'none' : 'closerequest'}>
    <p class="text-[18px] leading-snug">
      This changes {count(chosen.length, 'amount')} in {count(chosenRecipes, 'recipe')}, in Our Table and in Chefboard.
      The old amounts are kept, so you can undo it on this page.
    </p>
    <ul class="mt-4 border-t border-gold">
      {#each chosen as row (row.key)}
        <li class="border-b border-gold py-3 leading-snug">
          <p class="break-words text-[16px] text-muted">{row.recipe.title}</p>
          <p class="break-words text-[18px]"><strong class="text-heading">{row.food}:</strong> {row.now} becomes <strong class="text-heading">{row.was}</strong></p>
        </li>
      {/each}
    </ul>
    {#snippet footer()}
      <button type="button" class="btn-main w-full" disabled={check.fixing !== null || chosen.length === 0} onclick={fix}>
        {check.fixing
          ? `Changing recipe ${Math.min(check.fixing.done + 1, check.fixing.total)} of ${check.fixing.total}…`
          : `Change ${count(chosen.length, 'amount')}`}
      </button>
    {/snippet}
  </Dialog>
{/if}
