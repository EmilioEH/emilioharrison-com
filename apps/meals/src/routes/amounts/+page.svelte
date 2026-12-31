<script lang="ts">
  import { onMount } from 'svelte'
  import { base } from '$app/paths'
  import { createAmountCheck, type Row } from '$lib/amount-check/amount-check.svelte'
  import { count, listAsText } from '$lib/amount-check/list-text'
  import { inCents } from '$lib/amount-check/reading-cost'
  import type { Fix } from '$lib/amount-check/types'
  import AmountCard from '$lib/components/amount-check/AmountCard.svelte'
  import FixRow from '$lib/components/amount-check/FixRow.svelte'
  import PhotoViewer from '$lib/components/amount-check/PhotoViewer.svelte'
  import Dialog from '$lib/components/Dialog.svelte'
  import TopBar from '$lib/components/TopBar.svelte'
  import { keepScreenOn } from '$lib/keep-screen-on'

  const check = createAmountCheck()
  onMount(() => {
    void check.load()
    return () => check.stop()
  })
  const isWorking = $derived(['opening', 'checking', 'web'].includes(check.phase))
  $effect(() => (isWorking || check.fixing || check.reading || check.undoing ? keepScreenOn() : undefined))

  const toFix = $derived(check.rows.filter((row) => row.why))
  const picked = $derived(toFix.filter((row) => row.isPicked))
  const right = $derived(check.rows.filter((row) => !row.why && row.photo?.says === 'now'))
  const unsure = $derived(check.rows.filter((row) => !row.why && row.photo?.says !== 'now'))
  const noSource = $derived(unsure.filter((row) => row.hasNoSource).length)

  const amountsIn = (fixes: readonly Fix[]) => fixes.reduce((sum, { items }) => sum + items.length, 0)
  const recipesIn = (fixes: readonly Fix[]) => new Set(fixes.map(({ recipeId }) => recipeId)).size
  const earlier = $derived(check.fixes.filter(({ id }) => !check.lastFixed.some((fix) => fix.id === id)))

  /** Photos first, then the list: with the photos read, the list doesn't change any more. */
  let isWithoutPhotos = $state(false)
  const isAskingForPhotos = $derived(
    check.toRead.amounts > 0 && !isWithoutPhotos && !check.readingProblem && check.lastFixed.length === 0,
  )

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
      check.spentUsd > 0 ? `Reading photos has cost about ${inCents(check.spentUsd)} so far.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  )

  let viewed = $state<Row | null>(null)
  let toUndo = $state<Fix[]>([])
  let copied = $state<'yes' | 'no' | null>(null)

  async function fix() {
    await check.fix()
    window.scrollTo(0, 0)
  }
  async function undoAll() {
    const fixes = toUndo
    toUndo = []
    await check.undo(fixes)
    window.scrollTo(0, 0)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(listAsText(check.rows, check.fixes, summary))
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
      <AmountCard {row} onphoto={() => (viewed = row)} onadd={() => void check.choose([row.key], 'fix')} />
    {/each}
  </ul>
{/snippet}

<main class="mx-auto max-w-3xl px-4 pt-5 sm:px-6 {!isWorking && !isAskingForPhotos && toFix.length > 0 ? 'pb-32' : 'pb-12'}">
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
      <button type="button" class="btn-second mt-5" onclick={check.skipWeb}>Skip the web pages</button>
    {/if}
  {:else}
    {#if check.lastFixed.length > 0 || check.notes.length > 0}
      <section role="status" aria-label="What changed" class="mb-6 rounded-2xl border-[1.5px] border-select bg-card p-4 text-[17px] leading-snug">
        {#if check.lastFixed.length > 0}
          <p class="text-[22px] font-bold text-heading">
            Fixed {count(amountsIn(check.lastFixed), 'amount')} in {count(recipesIn(check.lastFixed), 'recipe')}
          </p>
          <p class="mt-1">
            Both apps show it. If you made a shopping list in Chefboard with one of these recipes, make that list again.
          </p>
        {/if}
        {#each check.lastFixed.filter(({ notInFormatted }) => notInFormatted.length > 0) as { id, title, notInFormatted } (id)}
          <p class="mt-2">
            <strong>{title}:</strong> the formatted recipe in Our Table lists {notInFormatted.join(' and ')}
            in another way, so look at it there.
          </p>
        {/each}
        {#each check.notes as note (note)}<p class="mt-2">{note}</p>{/each}
        {#if check.lastFixed.length > 0}
          <button type="button" class="btn-second mt-3" disabled={check.undoing !== null} onclick={() => (toUndo = [...check.lastFixed])}>
            Undo all of this
          </button>
        {/if}
      </section>
    {/if}
    {#if check.undoing}
      <p role="status" class="mb-5 text-[17px]">Undoing {Math.min(check.undoing.done + 1, check.undoing.total)} of {check.undoing.total}…</p>
    {/if}

    {#if check.reading}
      <h1 class="text-[31px] font-semibold leading-[1.1]">Reading the photos</h1>
      <p role="status" class="mt-3 text-[18px] leading-snug">
        {check.reading.done} of {count(check.reading.total, 'recipe')} done. Keep this page open. This only looks, it changes nothing.
      </p>
    {:else if isAskingForPhotos}
      <h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">Fix lost amounts</h1>
      <p class="mt-3 text-[18px] leading-snug">
        A clean-up on July 26 could drop the first number of an amount, so 1½ became ½. The photos of the printed
        pages show which ones are wrong.
      </p>
      <button type="button" class="btn-main mt-4 w-full min-[680px]:w-auto" onclick={() => check.readPhotos()}>
        Read {count(check.toRead.photos, 'photo')}, about {inCents(check.toRead.usd)}
      </button>
      <p class="mt-2 text-[16px] leading-snug text-muted">
        Google’s AI reads them. It stops at $1 and changes no recipe.
        {#if check.spentUsd > 0}The ones it read before aren’t paid for again.{/if}
        After this you see what is wrong, and one press fixes it.
      </p>
      <button type="button" class="text-link mt-1" onclick={() => (isWithoutPhotos = true)}>Go on without the photos</button>
    {:else}
      <h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">
        {toFix.length > 0
          ? `${count(toFix.length, 'amount is', 'amounts are')} wrong`
          : check.missing > 0
            ? 'Not finished yet'
            : 'Nothing left to fix'}
      </h1>
      {#if check.readingProblem}
        <div role="alert" class="alert-box mt-3">
          <p>
            {check.readingProblem === 'limit'
              ? 'The $1 for reading photos is used up, so the rest stays as it is.'
              : 'Some photos could not be read, so this list may miss some.'}
          </p>
          {#if check.readingProblem === 'failed'}
            <button type="button" class="text-link" onclick={() => check.readPhotos()}>
              Read {count(check.toRead.photos, 'photo')} again, about {inCents(check.toRead.usd)}
            </button>
          {/if}
        </div>
      {/if}
      {#if toFix.length > 0}
        <p class="mt-3 text-[18px] leading-snug">
          Press the button to fix the ticked ones, in Our Table and in Chefboard. The old amounts are kept, so you can undo it.
        </p>
        <ul class="mt-4 border-t border-gold" aria-label="Amounts to fix">
          {#each toFix as row (row.key)}
            <FixRow
              {row}
              disabled={check.fixing !== null}
              onphoto={() => (viewed = row)}
              onpick={(isPicked) => void check.choose([row.key], isPicked ? 'fix' : 'leave')}
            />
          {/each}
        </ul>
      {:else if check.missing === 0}
        <p class="mt-3 text-[18px] leading-snug">Nothing else is clearly wrong, so you’re done here.</p>
      {/if}
    {/if}

    {#if check.missing > 0}
      <div class="alert-box mt-4">
        <p>{count(check.missing, 'recipe')} could not be checked, so this list may miss some.</p>
        <button type="button" class="text-link" onclick={() => check.checkMissing()}>Check the rest</button>
      </div>
    {/if}

    {#if earlier.length > 0}
      <p class="mt-6 text-[17px] leading-snug">
        <strong class="text-heading">{count(amountsIn(earlier), 'amount')} in {count(recipesIn(earlier), 'recipe')}</strong>
        {amountsIn(earlier) === 1 ? 'was' : 'were'} fixed on this page before.
      </p>
    {/if}

    <div class="mt-6 border-t border-gold">
      {#if unsure.length > 0 && !isAskingForPhotos && !check.reading}
        <details class="border-b border-gold">
          <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
            <h2 class="inline text-[22px] font-semibold leading-tight">Not sure, left as they are ({unsure.length})</h2>
          </summary>
          <p class="mb-3 text-[16px] leading-snug text-muted">
            You don’t have to do anything here. Most are probably right.
            {#if noSource > 0}{count(noSource, 'has', 'have')} no photo and no web page to check with.{/if}
          </p>
          {@render cards(unsure)}
        </details>
      {/if}

      {#if right.length > 0 && !check.reading}
        <details class="border-b border-gold">
          <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
            <h2 class="inline text-[22px] font-semibold leading-tight">Right on the photo ({right.length})</h2>
          </summary>
          {@render cards(right)}
        </details>
      {/if}

      {#if check.counts.unread.length > 0}
        <details class="border-b border-gold">
          <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
            <h2 class="inline text-[22px] font-semibold leading-tight">Can’t be fixed here ({check.counts.unread.length})</h2>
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
        <details class="border-b border-gold">
          <summary class="min-h-[48px] cursor-pointer py-3 text-heading">
            <h2 class="inline text-[22px] font-semibold leading-tight">Fixed already ({amountsIn(check.fixes)})</h2>
          </summary>
          <button type="button" class="btn-second mb-3" disabled={check.undoing !== null} onclick={() => (toUndo = [...check.fixes])}>
            Undo all
          </button>
          <ul>
            {#each check.fixes as entry (entry.id)}
              <li class="flex items-start gap-3 border-t border-gold py-3">
                <div class="min-w-0 flex-1 text-[16px] leading-snug">
                  <p class="break-words font-bold text-heading">{entry.title}</p>
                  {#each entry.items as item, i (i)}
                    <p class="break-words">{item.food}: {item.now} is now {item.was}</p>
                  {/each}
                </div>
                <button type="button" class="text-link shrink-0" aria-label="Undo {entry.title}" disabled={check.undoing !== null} onclick={() => check.undo([entry])}>
                  Undo
                </button>
              </li>
            {/each}
          </ul>
        </details>
      {/if}
    </div>

    <p class="mt-5 text-[16px] leading-snug text-muted">{summary}</p>
    {#if check.rows.length + check.fixes.length > 0}
      <button type="button" class="text-link mt-2" onclick={copy}>
        {copied === 'yes' ? 'Copied. Paste it to Claude' : 'Copy this list for Claude'}
      </button>
      <p role="status" class={copied === 'no' ? 'alert-box mt-2' : 'sr-only'}>
        {copied === 'no' ? 'Your phone did not allow copying. A screenshot works too.' : copied ? 'Copied' : ''}
      </p>
    {/if}
  {/if}
</main>

<PhotoViewer row={viewed} onclose={() => (viewed = null)} />

<Dialog
  variant="sheet"
  title="Undo {count(amountsIn(toUndo), 'amount')}?"
  bind:open={() => toUndo.length > 0, (isOpen) => { if (!isOpen) toUndo = [] }}
>
  <p class="text-[17px] leading-snug">
    The old amounts come back in {count(recipesIn(toUndo), 'recipe')}. A recipe that was changed since is left alone.
  </p>
  {#snippet footer()}
    <button type="button" class="btn-main w-full" onclick={undoAll}>Undo all</button>
  {/snippet}
</Dialog>

{#if check.phase === 'ready' && !isAskingForPhotos && !check.reading && toFix.length > 0}
  <section aria-label="Fix the amounts" class="foot pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
    <div class="mx-auto max-w-xl">
      <button type="button" class="btn-main w-full" disabled={picked.length === 0 || check.fixing !== null || check.undoing !== null} onclick={fix}>
        {check.fixing
          ? `Fixing recipe ${Math.min(check.fixing.done + 1, check.fixing.total)} of ${check.fixing.total}…`
          : picked.length === 0
            ? 'Nothing is ticked'
            : `Fix ${picked.length === 1 ? 'this amount' : `these ${picked.length} amounts`}`}
      </button>
    </div>
  </section>
{/if}
