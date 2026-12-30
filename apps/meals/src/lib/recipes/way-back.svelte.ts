import { base } from '$app/paths'

/**
 * Where Back goes from a recipe: the screen it was opened from (Recipes, Plan or Shop), even after
 * a stop on the Edit page in between.
 */
let previous = $state<string | null>(null)
let canStepBack = false

const isRecipe = (path: string) => path.startsWith(`${base}/recipes/`)

export function rememberWayBack(from: URL | undefined, to: URL | undefined): void {
  if (!to || !isRecipe(to.pathname)) return
  canStepBack = Boolean(from && !isRecipe(from.pathname))
  if (from && !isRecipe(from.pathname)) previous = `${from.pathname}${from.search}`
}

export function backTo(): string {
  return previous ?? `${base}/`
}

/** Steps back in the browser when it can, which also returns to the same place in the list. */
export function goBack(event: MouseEvent): void {
  if (!canStepBack || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
  event.preventDefault()
  history.back()
}
