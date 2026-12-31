import type { FilterPicks } from '../recipe-filters'
import type { SearchResult } from './recipe-search'

const quoted = (words: readonly string[], joint: string) => {
  const marked = words.map((word) => `“${word}”`)
  return marked.length > 1
    ? `${marked.slice(0, -1).join(', ')} ${joint} ${marked.at(-1)}`
    : marked[0]
}

export function countLabel(count: number, { close }: SearchResult): string {
  if (close) return `${count} close ${count === 1 ? 'match' : 'matches'}`
  return `${count} ${count === 1 ? 'recipe' : 'recipes'}`
}

/** One plain line when the list isn't exactly what was typed, so it never looks like a mistake. */
export function searchNote(search: string, result: SearchResult): string {
  const { close, corrections, foods, missing } = result
  const lines: string[] = []
  if (corrections.length > 0) {
    const typed = corrections.map((word) => word.typed)
    const read = corrections.map((word) => word.read)
    lines.push(`Nothing says ${quoted(typed, 'or')}, so these are for ${quoted(read, 'and')}.`)
  }
  if (foods > 0) lines.push('Recipes with the most of these come first.')
  if (missing.length > 0) lines.push(`Nothing here has ${quoted(missing, 'or')}.`)
  else if (close) lines.push(`No recipe has all of “${search.trim()}”.`)
  if (close) lines.push('These are the closest.')
  return lines.join(' ')
}

/** Why there is nothing to show, and which part to clear to get out of it. */
export function describeEmpty(
  picks: FilterPicks,
  result: SearchResult,
  /** How many recipes the search finds without the filters. */
  found: number,
): { text: string; clear: 'search' | 'filters' } {
  const search = picks.search.trim()
  if (!search) return { text: describeFilters(picks), clear: 'filters' }
  if (found === 0) return { text: `Nothing here has “${search}” in it.`, clear: 'search' }
  if (result.close) {
    return {
      text: `No recipe has all of “${search}”, and the closest ones don’t fit the filters you picked.`,
      clear: 'filters',
    }
  }
  return {
    text: `${found} ${found === 1 ? 'recipe matches' : 'recipes match'} “${search}”, but not the filters you picked.`,
    clear: 'filters',
  }
}

function describeFilters(picks: FilterPicks): string {
  const mains = picks.filters.filter((filter) => filter.kind === 'main')
  const time = picks.filters.find((filter) => filter.kind === 'time')
  const only = picks.filters.length === mains.length + (time ? 1 : 0) && !picks.hideAvoided
  if (!only || !time) return 'Nothing fits all the filters you picked.'
  const names = mains.map((main) => main.value.toLowerCase())
  const what = names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]
  return `No ${what ? `${what} ` : ''}recipe takes ${
    time.value === '60' ? 'an hour' : `${time.value} minutes`
  } or less.`
}

/** The filters can hide some of what a search finds, and that looks like missing recipes too. */
export function moreWithoutFilters(search: string, found: number, shown: number): string {
  const more = found - shown
  if (!search.trim() || more <= 0) return ''
  return `${more} more ${more === 1 ? 'matches' : 'match'} “${search.trim()}” without your filters.`
}
