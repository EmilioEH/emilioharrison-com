<script lang="ts">
  import { onMount } from 'svelte'
  import { base } from '$app/paths'
  import ResultsView from '$lib/components/ai-test/ResultsView.svelte'
  import SetupView from '$lib/components/ai-test/SetupView.svelte'
  import VersionView from '$lib/components/ai-test/VersionView.svelte'
  import OriginalTextDrawer from '$lib/components/OriginalTextDrawer.svelte'
  import Segmented from '$lib/components/Segmented.svelte'
  import TopBar from '$lib/components/TopBar.svelte'
  import { keepScreenOn } from '$lib/keep-screen-on'
  import { createTestRun } from '$lib/model-test/test-run.svelte'
  import type { Slot, Vote } from '$lib/model-test/types'

  const test = createTestRun()
  onMount(() => {
    void test.load()
    return () => test.stop()
  })
  // A locked phone would cut off the versions that are being made.
  $effect(() => (test.making ? keepScreenOn() : undefined))

  const VERSIONS = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
    { value: 'c', label: 'C' },
  ] as const
  const ANSWERS = [...VERSIONS, { value: 'same', label: 'Same' }] as const

  const judged = $derived((test.view?.items ?? []).filter((item) => item.kind !== 'known'))
  let chosen = $state<number | null>(null)
  const firstOpen = $derived(judged.findIndex((item) => !item.vote))
  const index = $derived(chosen ?? (firstOpen === -1 ? judged.length : firstOpen))
  const item = $derived(judged[index])
  const isList = $derived(item?.kind === 'list')

  let version = $state<Slot>('a')
  let originalOpen = $state(false)
  let draft = $state<{ key: string; best: Vote['best'] | null; no: Slot[] } | null>(null)
  const answer = $derived(
    draft && draft.key === item?.key
      ? draft
      : { key: item?.key ?? '', best: item?.vote?.best ?? null, no: item?.vote?.no ?? [] },
  )
  const isItemReady = $derived(
    Boolean(item && VERSIONS.every(({ value }) => ['done', 'failed'].includes(item.slots[value].status))),
  )
  const isLast = $derived(judged.filter((entry) => !entry.vote && entry.key !== item?.key).length === 0)

  function toggleNo(slot: Slot) {
    const no = answer.no.includes(slot) ? answer.no.filter((s) => s !== slot) : [...answer.no, slot]
    draft = { ...answer, no }
  }

  function show(next: number | null) {
    chosen = next
    version = 'a'
    draft = null
    window.scrollTo(0, 0)
  }

  async function save() {
    if (!item || !answer.best) return
    const isSaved = await test.answer(item.key, { best: answer.best, no: answer.no })
    if (isSaved) show(null)
  }
</script>

<svelte:head><title>AI test · Our Table</title></svelte:head>

<TopBar title="AI test">
  {#snippet left()}<a href="{base}/">Close</a>{/snippet}
</TopBar>

<main class="mx-auto max-w-5xl px-4 pt-5 sm:px-6 {item ? 'pb-[calc(15rem+env(safe-area-inset-bottom))]' : 'pb-12'}">
  {#if test.error}<p role="alert" class="alert-box mb-5">{test.error}</p>{/if}

  {#if !test.view}
    {#if test.error}
      <button type="button" class="btn-second" onclick={() => test.load()}>Try again</button>
    {:else}
      <p role="status" class="py-10 text-center text-[18px] text-muted">Looking through your recipes…</p>
    {/if}
  {:else if test.view.phase === 'setup'}
    <SetupView view={test.view} busy={test.busy} onstart={(picks) => void test.start(picks).then(() => show(null))} />
  {:else if test.view.results}
    <ResultsView results={test.view.results} items={test.view.items} />
  {:else if item}
    <p class="text-[16px] text-muted">{index + 1} of {judged.length}</p>
    <h1 class="mt-0.5 break-words text-[29px] font-semibold leading-[1.12] min-[680px]:text-[36px]">{item.title}</h1>
    <p class="mt-1 text-[16px] leading-snug text-muted">{item.why}</p>

    <div class="sticky top-[calc(3.7rem+env(safe-area-inset-top))] z-10 -mx-4 mt-3 bg-canvas px-4 py-2 sm:-mx-6 sm:px-6">
      <Segmented label="Version" options={VERSIONS} value={version} onchoose={(slot) => (version = slot)} />
    </div>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <button type="button" class="chip" aria-pressed={answer.no.includes(version)} onclick={() => toggleNo(version)}>
        {isList ? `I wouldn’t shop with ${version.toUpperCase()}` : `I wouldn’t cook from ${version.toUpperCase()}`}
      </button>
      <button type="button" class="text-link" onclick={() => (originalOpen = true)}>
        {isList ? 'What the recipes need' : 'Original recipe'}
      </button>
    </div>
    <VersionView version={item.slots[version]} title={item.title} original={item.original ?? ''} />
  {:else}
    <h1 class="text-[31px] font-semibold leading-[1.1]">Thanks, that’s all of them</h1>
    <p role="status" class="mt-3 text-[18px] leading-snug">
      {test.making
        ? `The last versions are still being checked: ${test.ready} of ${test.total} done. Keep this page open.`
        : `${test.ready} of ${test.total} versions are in.`}
    </p>
    {#if !test.making}
      <button type="button" class="btn-main mt-5" onclick={() => test.load()}>Get the rest</button>
    {/if}
  {/if}
</main>

{#if item && test.view && !test.view.results}
  <section
    aria-label="Your answer"
    class="fixed inset-x-0 bottom-0 z-10 border-t border-gold bg-canvas px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3"
  >
    <div class="mx-auto max-w-xl">
      <p class="mb-2 text-[17px] font-bold leading-snug text-heading">
        {isList ? 'Which list would you rather shop with?' : 'Which would you rather cook from?'}
      </p>
      <Segmented
        label="Your pick"
        options={ANSWERS}
        value={answer.best}
        onchoose={(best) => (draft = { ...answer, best })}
      />
      <div class="mt-3 flex items-center gap-3">
        {#if index > 0}
          <button type="button" class="btn-second !min-h-[54px]" onclick={() => show(index - 1)}>Previous</button>
        {/if}
        <button type="button" class="btn-main flex-1" disabled={!answer.best || !isItemReady || test.busy} onclick={save}>
          {isLast ? 'Finish' : 'Next'}
        </button>
      </div>
      {#if test.making}
        <p role="status" class="mt-2 text-center text-[15px] leading-snug text-muted">
          Keep this page open. {test.ready} of {test.total} versions made.
        </p>
      {:else if test.ready < test.total}
        <button type="button" class="text-link mx-auto" onclick={() => test.load()}>Some versions are missing. Get them</button>
      {/if}
    </div>
  </section>
  <OriginalTextDrawer bind:open={originalOpen} title={item.title} originalText={item.original ?? ''} />
{/if}
