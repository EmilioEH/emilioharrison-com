<script lang="ts">
  import { onMount } from 'svelte'
  import { base } from '$app/paths'
  import TopBar from '$lib/components/TopBar.svelte'
  import type { FormatTestView } from '$lib/format-test/types'
  import { keepScreenOn } from '$lib/keep-screen-on'

  const API = `${base}/api/format-test`
  const FILE = 'our-table-format-test-2.txt'
  const AT_ONCE = 3
  const MAX_ROUNDS = 12
  const PAUSE_MS = 4000

  let view = $state<FormatTestView | null>(null)
  let error = $state<string | null>(null)
  let working = $state(false)
  let file = $state<string | null>(null)
  let stopped = false

  const runs = $derived(view?.runs ?? [])
  const isOver = (run: { status: string }) => run.status === 'done' || run.status === 'failed'
  const ready = $derived(runs.filter(isOver).length)
  const isFinished = $derived(runs.length > 0 && ready === runs.length)

  async function call<T>(body?: unknown, query = ''): Promise<T> {
    const response = await fetch(
      API + query,
      body
        ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
        : undefined,
    )
    const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
    if (!response.ok || !data) throw new Error(data?.error || 'That did not work. Please try again.')
    return data
  }
  const message = (err: unknown) => (err instanceof Error ? err.message : 'That did not work. Please try again.')

  async function load() {
    error = null
    try {
      view = await call<FormatTestView>()
    } catch (err) {
      error = message(err)
    }
  }

  onMount(() => {
    void load()
    return () => {
      stopped = true
      if (file) URL.revokeObjectURL(file)
    }
  })
  // A locked phone would cut off the recipes that are being made.
  $effect(() => (working ? keepScreenOn() : undefined))

  async function run() {
    working = true
    error = null
    try {
      if (view?.phase !== 'started') await call({ action: 'start' })
      view = await call<FormatTestView>()
      for (let round = 1; round <= MAX_ROUNDS && !stopped && !isFinished; round++) {
        const queue = runs.filter((entry) => entry.status === 'waiting').map((entry) => entry.key)
        const worker = async () => {
          for (let key = queue.shift(); key && !stopped; key = queue.shift()) {
            const { status } = await call<{ status: FormatTestView['runs'][number]['status'] }>({ action: 'run', key })
            const entry = view?.runs.find((other) => other.key === key)
            if (entry) entry.status = status
          }
        }
        // One lost connection must not stop the others.
        const ends = await Promise.allSettled(Array.from({ length: AT_ONCE }, worker))
        const lost = ends.find((end) => end.status === 'rejected')
        if (isFinished || stopped) break
        await new Promise((resolve) => setTimeout(resolve, PAUSE_MS * round))
        view = await call<FormatTestView>().catch(() => view)
        if (round === MAX_ROUNDS && lost) error = message(lost.reason)
      }
      if (isFinished) await save()
      else if (!stopped) error ??= 'It stopped before the end. Tap the button to go on where it left off.'
    } catch (err) {
      error = message(err)
    } finally {
      working = false
    }
  }

  async function save() {
    error = null
    try {
      if (!file) {
        const results = await call<unknown>(undefined, '?results=1')
        file = URL.createObjectURL(new Blob([JSON.stringify(results)], { type: 'text/plain' }))
      }
      const link = document.createElement('a')
      link.href = file
      link.download = FILE
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      error = message(err)
    }
  }
</script>

<svelte:head><title>Format test · Our Table</title></svelte:head>

<TopBar title="Format test">
  {#snippet left()}<a href="{base}/">Close</a>{/snippet}
</TopBar>

<main class="mx-auto max-w-xl px-4 pb-12 pt-5 sm:px-6">
  <h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">Which AI writes the format best?</h1>
  <p class="mt-3 text-[18px] leading-snug">
    Claude Haiku, Claude Sonnet and Google’s Gemini Helium put the same recipes in the new format, your
    tamales included. You don’t have to compare anything: you get one file to send to Claude.
  </p>
  <p class="mt-2 text-[18px] leading-snug">Your recipes stay as they are.</p>

  {#if error}<p role="alert" class="alert-box mt-5">{error}</p>{/if}

  {#if !view}
    {#if error}
      <button type="button" class="btn-second mt-5" onclick={load}>Try again</button>
    {:else}
      <p role="status" class="mt-6 text-[17px] text-muted">One moment…</p>
    {/if}
  {:else if isFinished}
    <p role="status" class="mt-6 text-[18px] font-bold leading-snug text-heading">The test is done.</p>
    <button type="button" class="btn-main mt-3 w-full" onclick={save}>Save the file</button>
    <p class="mt-3 text-[17px] leading-snug">
      <strong class="text-heading">{FILE}</strong> goes to Downloads on your phone. Attach it in your chat with Claude.
    </p>
  {:else if !view.isReady}
    <p role="status" class="alert-box mt-6">
      The test can’t start yet. The Anthropic key isn’t in place on the server.
    </p>
  {:else}
    {#if working}
      <p role="status" class="mt-6 text-[18px] font-bold leading-snug text-heading">
        {ready} of {runs.length || '…'} done. Keep this page open.
      </p>
      <progress class="mt-3 h-3 w-full" max={runs.length || 1} value={ready} aria-label="How far the test is"></progress>
      <p class="mt-3 text-[17px] leading-snug text-muted">This takes a few minutes. The file saves by itself at the end.</p>
    {:else}
      <button type="button" class="btn-main mt-6 w-full" onclick={run}>
        {view.phase === 'started' ? 'Go on with the test' : 'Start the test'}
      </button>
      <p class="mt-3 text-[17px] leading-snug text-muted">
        It uses about {view.expectedCents} cents, most of it from your Anthropic credit, and always stops before $1. It runs once.
      </p>
    {/if}
  {/if}
</main>
