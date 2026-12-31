import { base } from '$app/paths'
import { SLOTS, type RecipePick, type Slot, type SlotView, type TestView, type Vote } from './types'

const URL = `${base}/api/ai-test`
const AT_ONCE = 3
const MAX_ROUNDS = 5

const message = (err: unknown) =>
  err instanceof Error && err.message ? err.message : 'That did not work. Please try again.'

async function call<T>(body?: unknown): Promise<T> {
  const response = await fetch(
    URL,
    body
      ? {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }
      : undefined,
  )
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok || !data) throw new Error(data?.error ?? '')
  return data
}

/** The AI test as this phone sees it. The server does the work; this asks for it piece by piece. */
export function createTestRun(pauseMs = 4000) {
  let view = $state<TestView | null>(null)
  let error = $state<string | null>(null)
  let busy = $state(false)
  let making = $state(false)
  let stopped = false

  const isOver = (slot: SlotView) => slot.status === 'done' || slot.status === 'failed'
  const all = $derived((view?.items ?? []).flatMap((item) => SLOTS.map((slot) => item.slots[slot])))
  const ready = $derived(all.filter(isOver).length)

  async function load() {
    error = null
    try {
      view = await call<TestView>()
    } catch (err) {
      error = message(err)
      return
    }
    void makeVersions()
  }

  async function start(picks: RecipePick[]) {
    busy = true
    error = null
    try {
      await call({ action: 'start', picks: picks.map(({ id, why }) => ({ id, why })) })
      view = await call<TestView>()
      void makeVersions()
    } catch (err) {
      error = message(err)
    } finally {
      busy = false
    }
  }

  function waiting(): Array<{ item: string; slot: Slot }> {
    return (view?.items ?? []).flatMap((item) =>
      SLOTS.filter((slot) => item.slots[slot].status === 'waiting').map((slot) => ({
        item: item.key,
        slot,
      })),
    )
  }

  async function makeOne({ item, slot }: { item: string; slot: Slot }) {
    const target = () => view?.items.find((entry) => entry.key === item)
    const entry = target()
    if (!entry) return
    entry.slots[slot] = { status: 'running' }
    let next: SlotView = { status: 'waiting' }
    try {
      next = (await call<{ slot: SlotView }>({ action: 'run', item, slot })).slot
    } catch (err) {
      error = message(err)
    }
    const latest = target()
    if (latest) latest.slots[slot] = next
  }

  /** Makes every version that isn't there yet, a few at a time, in the order they are shown. */
  async function makeVersions() {
    if (making || view?.phase !== 'started') return
    making = true
    try {
      for (let round = 1; round <= MAX_ROUNDS && !stopped; round++) {
        const queue = waiting()
        if (queue.length === 0 && ready === all.length) break
        const worker = async () => {
          for (let next = queue.shift(); next && !stopped; next = queue.shift()) await makeOne(next)
        }
        await Promise.all(Array.from({ length: AT_ONCE }, worker))
        if (ready === all.length || stopped) break
        // Something is being made on another phone, or Google was busy. Look again in a moment.
        await new Promise((resolve) => setTimeout(resolve, pauseMs * round))
        const latest = await call<TestView>().catch(() => null)
        if (latest) view = latest
      }
      if (ready === all.length) {
        error = null
        await showResults()
      }
    } finally {
      making = false
    }
  }

  async function showResults() {
    const isAnswered = view?.items.every((item) => item.kind === 'known' || item.vote)
    if (!isAnswered || ready !== all.length) return
    view = await call<TestView>()
  }

  async function answer(item: string, vote: Vote): Promise<boolean> {
    busy = true
    error = null
    try {
      await call({ action: 'vote', item, vote })
      const entry = view?.items.find((candidate) => candidate.key === item)
      if (entry) entry.vote = vote
      await showResults()
      return true
    } catch (err) {
      error = message(err)
      return false
    } finally {
      busy = false
    }
  }

  return {
    get view() {
      return view
    },
    get error() {
      return error
    },
    get busy() {
      return busy
    },
    get making() {
      return making
    },
    get ready() {
      return ready
    },
    get total() {
      return all.length
    },
    load,
    start,
    answer,
    makeVersions,
    stop: () => void (stopped = true),
  }
}
