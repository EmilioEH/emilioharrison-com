import { SvelteSet } from 'svelte/reactivity'
import { base } from '$app/paths'
import { expectedCost } from './reading-cost'
import {
  CHECK_AT_ONCE,
  type CheckedRecipe,
  type Choice,
  type Finding,
  type Fix,
  type FixResult,
  type Overview,
  type PhotoReading,
  type ReadResult,
} from './types'

const URL = `${base}/api/amounts`
const AT_ONCE = 3
const TRIES = 3

const message = (err: unknown) =>
  err instanceof Error && err.message ? err.message : 'That did not work. Please try again.'

async function call<T>(body?: unknown): Promise<T> {
  const response = await fetch(
    URL,
    body
      ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
      : undefined,
  )
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok || !data) throw new Error(data?.error ?? '')
  return data
}

/** Works through a list, a few at a time. */
async function each<T>(items: readonly T[], work: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items]
  const worker = async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await work(next)
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
}

export interface Row extends Finding {
  recipe: CheckedRecipe
  choice?: Choice
  /** What the photos of its page say, once they were read. */
  photo?: PhotoReading
  /** The answer that was given isn't what the photo shows. */
  isAgainstPhoto: boolean
  /** Neither a photo of its page nor a web page that can be read. */
  hasNoSource: boolean
}

const isAgainst = (choice?: Choice, photo?: PhotoReading) =>
  (choice === 'leave' && (photo?.says === 'was' || photo?.says === 'other')) ||
  (choice === 'fix' && (photo?.says === 'now' || photo?.says === 'other'))

/**
 * The check as this phone sees it. The server looks through the recipes a few at a time, so one slow
 * answer never holds up or hides the rest.
 */
export function createAmountCheck(pauseMs = 1500) {
  let phase = $state<'opening' | 'checking' | 'web' | 'ready' | 'failed'>('opening')
  let error = $state<string | null>(null)
  let titles = $state<Overview['recipes']>([])
  let answers = $state<Record<string, Choice>>({})
  let fixes = $state<Fix[]>([])
  let checked = $state<Record<string, CheckedRecipe>>({})
  let looked = $state(0)
  let web = $state({ done: 0, total: 0, unread: 0 })
  let fixing = $state<{ done: number; total: number } | null>(null)
  let notes = $state<string[]>([])
  let lastFixed = $state<Fix[]>([])
  let isSkipping = false
  let isStopped = false
  const readFromWeb = new SvelteSet<string>()
  const closedWebPages = new SvelteSet<string>()
  let readings = $state<Record<string, PhotoReading>>({})
  let spentUsd = $state(0)
  let reading = $state<{ done: number; total: number } | null>(null)
  let readingProblem = $state<'failed' | 'limit' | null>(null)

  const recipes = $derived(Object.values(checked))
  const rows = $derived(
    [...recipes]
      .sort((a, b) => a.title.localeCompare(b.title))
      .flatMap((recipe) =>
        recipe.findings.map((finding): Row => {
          const [choice, photo] = [answers[finding.key], readings[finding.key]]
          return {
            ...finding,
            recipe,
            choice,
            photo,
            isAgainstPhoto: isAgainst(choice, photo),
            hasNoSource: recipe.photos.length === 0 && (!recipe.sourceUrl || closedWebPages.has(recipe.id)),
          }
        }),
      ),
  )
  const missing = $derived(titles.length - recipes.length)
  const counts = $derived({
    all: titles.length,
    checked: recipes.length,
    newer: recipes.filter((recipe) => recipe.isNewer).length,
    right: recipes.reduce((sum, recipe) => sum + recipe.right, 0),
    rare: recipes.reduce((sum, recipe) => sum + recipe.rare, 0),
    unread: recipes.flatMap(({ id, title, unread }) => unread.map((line) => ({ id, title, line }))),
  })

  /** Recipes with a photo of their page and an amount that wasn't read yet. */
  const readable = $derived(
    recipes
      .filter(({ photos }) => photos.length > 0)
      .map(({ id, photos, findings }) => ({
        id,
        photos: photos.length,
        keys: findings.map(({ key }) => key).filter((key) => !readings[key]),
      }))
      .filter(({ keys }) => keys.length > 0),
  )
  const toRead = $derived({
    amounts: readable.reduce((sum, { keys }) => sum + keys.length, 0),
    photos: readable.reduce((sum, { photos }) => sum + photos, 0),
    usd: expectedCost(readable.length, readable.reduce((sum, { photos }) => sum + photos, 0)),
  })

  const take = (recipe: CheckedRecipe) => void (checked[recipe.id] = recipe)

  async function checkChunk(ids: string[]) {
    for (let attempt = 1; attempt <= TRIES && !isStopped; attempt++) {
      try {
        const found = await call<{ recipes: CheckedRecipe[] }>({ action: 'check', ids })
        found.recipes.forEach(take)
        // One that was deleted in the meantime doesn't count as missed.
        const gone = ids.filter((id) => !found.recipes.some((recipe) => recipe.id === id))
        if (gone.length > 0) titles = titles.filter(({ id }) => !gone.includes(id))
        break
      } catch {
        if (attempt < TRIES) await new Promise((resolve) => setTimeout(resolve, pauseMs * attempt))
      }
    }
    looked += ids.length
  }

  async function askWebPages() {
    const open = recipes.filter((recipe) => recipe.findings.some((finding) => finding.askWeb))
    if (open.length === 0) return
    phase = 'web'
    web = { done: 0, total: open.length, unread: 0 }
    await each(open, async ({ id }) => {
      if (isSkipping || isStopped) return
      if (!(await askWebPage(id))) web.unread++
      web.done++
    })
  }

  async function askWebPage(id: string): Promise<boolean> {
    try {
      const { recipe, isRead } = await call<{ recipe: CheckedRecipe; isRead: boolean }>({ action: 'web', id })
      if (isRead) {
        take(recipe)
        readFromWeb.add(id)
        closedWebPages.delete(id)
      } else closedWebPages.add(id)
      return isRead
    } catch {
      closedWebPages.add(id)
      return false
    }
  }

  /** After a recipe was changed. What its web page settled has to be read there again. */
  async function checkAgain(id: string) {
    await checkChunk([id])
    if (readFromWeb.has(id)) await askWebPage(id)
  }

  async function load() {
    error = null
    phase = 'opening'
    try {
      const overview = await call<Overview>()
      ;({ recipes: titles, answers, fixes, readings, spentUsd } = overview)
    } catch (err) {
      error = message(err)
      phase = 'failed'
      return
    }
    await checkMissing()
  }

  /** Checks every recipe that hasn't been checked yet. */
  async function checkMissing() {
    phase = 'checking'
    looked = recipes.length
    const ids = titles.map(({ id }) => id).filter((id) => !checked[id])
    const chunks = Array.from({ length: Math.ceil(ids.length / CHECK_AT_ONCE) }, (_, i) =>
      ids.slice(i * CHECK_AT_ONCE, (i + 1) * CHECK_AT_ONCE),
    )
    await each(chunks, checkChunk)
    if (!isStopped) await askWebPages()
    phase = 'ready'
  }

  /** Null takes the answers away. */
  async function choose(keys: string[], choice: Choice | null) {
    const before = keys.map((key) => [key, answers[key]] as const)
    const set = (key: string, value: Choice | null | undefined) => {
      if (value) answers[key] = value
      else delete answers[key]
    }
    keys.forEach((key) => set(key, choice))
    error = null
    try {
      await call({ action: 'answer', keys, choice })
    } catch (err) {
      before.forEach(([key, value]) => set(key, value))
      error = message(err)
    }
  }

  /** Has the photos read that weren't yet. This is the only thing here that costs money. */
  async function readPhotos() {
    if (reading) return
    const queue = [...readable]
    reading = { done: 0, total: queue.length }
    readingProblem = null
    await each(queue, async ({ id, keys }) => {
      if (isStopped || readingProblem === 'limit') return
      try {
        const result = await call<ReadResult>({ action: 'read', id, keys })
        Object.assign(readings, result.readings)
        spentUsd = Math.max(spentUsd, result.spentUsd)
        if (result.status === 'limit') readingProblem = 'limit'
        else if (result.status === 'failed') readingProblem ??= 'failed'
        else if (result.status === 'changed') await checkAgain(id)
      } catch {
        readingProblem ??= 'failed'
      }
      if (reading) reading.done++
    })
    reading = null
  }

  /** Corrects the chosen amounts, one recipe after the other. */
  async function fix() {
    const chosen = recipes
      .map(({ id }) => ({
        id,
        keys: rows.filter((row) => row.recipeId === id && row.choice === 'fix').map(({ key }) => key),
      }))
      .filter(({ keys }) => keys.length > 0)
    fixing = { done: 0, total: chosen.length }
    notes = []
    lastFixed = []
    error = null
    for (const { id, keys } of chosen) {
      const { title, version } = checked[id]
      try {
        const result = await call<FixResult>({ action: 'fix', id, version, keys })
        if (result.status === 'fixed') {
          lastFixed.push(result.fix)
          fixes = [result.fix, ...fixes]
        } else {
          notes.push(`${title} was changed since the check, so nothing was written there. It has been checked again.`)
        }
      } catch (err) {
        notes.push(`${title} was not changed. ${message(err)}`)
      }
      await checkAgain(id)
      fixing.done++
    }
    fixing = null
  }

  async function undo(id: string) {
    error = null
    const recipeId = fixes.find((entry) => entry.id === id)?.recipeId
    try {
      await call({ action: 'undo', id })
      fixes = fixes.filter((entry) => entry.id !== id)
      lastFixed = lastFixed.filter((entry) => entry.id !== id)
      if (!recipeId) return
      await checkAgain(recipeId)
      // Otherwise the next "Change" would do it again.
      const again = rows.filter((row) => row.recipeId === recipeId && row.choice === 'fix').map(({ key }) => key)
      if (again.length > 0) await choose(again, null)
    } catch (err) {
      error = message(err)
    }
  }

  return {
    get phase() { return phase },
    get error() { return error },
    get rows() { return rows },
    get fixes() { return fixes },
    get lastFixed() { return lastFixed },
    get notes() { return notes },
    get counts() { return counts },
    get missing() { return missing },
    get looked() { return Math.min(looked, titles.length) },
    get web() { return web },
    get fixing() { return fixing },
    get toRead() { return toRead },
    get reading() { return reading },
    get readingProblem() { return readingProblem },
    get spentUsd() { return spentUsd },
    load,
    checkMissing,
    choose,
    fix,
    readPhotos,
    undo,
    skipWeb: () => void (isSkipping = true),
    stop: () => void (isStopped = true),
  }
}
