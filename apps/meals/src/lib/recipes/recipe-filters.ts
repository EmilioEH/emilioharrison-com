import { matchesProteinFilter, sortProteinOptions, type RecipeIndexEntry } from '@emilio/culinary'

export type FilterKind = 'time' | 'main' | 'tag' | 'pan'

export interface Filter {
  kind: FilterKind
  /** Minutes for "time", otherwise the word saved with the recipes. */
  value: string
}

/**
 * The filters in the row under the search box, first one first. This is a guess at the ones used
 * most: change this list to change the row. Any that no recipe has are left out, and the other main
 * ingredients follow after these.
 */
export const QUICK_FILTERS: readonly Filter[] = [
  { kind: 'time', value: '20' },
  { kind: 'main', value: 'Chicken' },
  { kind: 'main', value: 'Fish' },
  { kind: 'main', value: 'Seafood' },
  { kind: 'main', value: 'Beef' },
  { kind: 'main', value: 'Vegetarian' },
  { kind: 'tag', value: 'Kid-Friendly' },
]

export const TIME_LIMITS = ['20', '35', '60'] as const

export interface FilterPicks {
  search: string
  filters: Filter[]
  /** Leave out recipes with foods this family avoids. */
  hideAvoided: boolean
}

export const NO_PICKS: FilterPicks = { search: '', filters: [], hideAvoided: false }

export const filterId = (filter: Filter) => `${filter.kind}:${filter.value.toLowerCase()}`

export function filterLabel(filter: Filter): string {
  if (filter.kind !== 'time') return filter.value
  return filter.value === '60' ? '1 hour or less' : `${filter.value} min or less`
}

export function isPicked(picks: FilterPicks, filter: Filter): boolean {
  return picks.filters.some((pick) => filterId(pick) === filterId(filter))
}

export function hasPicks(picks: FilterPicks): boolean {
  return picks.search.trim() !== '' || picks.filters.length > 0 || picks.hideAvoided
}

/** Turns one filter on or off. Only one time limit can be on. */
export function togglePick(picks: FilterPicks, filter: Filter): FilterPicks {
  if (isPicked(picks, filter)) {
    return { ...picks, filters: picks.filters.filter((pick) => filterId(pick) !== filterId(filter)) }
  }
  const others =
    filter.kind === 'time' ? picks.filters.filter((pick) => pick.kind !== 'time') : picks.filters
  return { ...picks, filters: [...others, filter] }
}

const sameWord = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function fits(entry: RecipeIndexEntry, filter: Filter): boolean {
  switch (filter.kind) {
    case 'time': {
      const minutes = entry.activeMinutes ?? entry.totalMinutes
      return typeof minutes === 'number' && minutes <= Number(filter.value)
    }
    case 'main':
      return matchesProteinFilter(entry.protein, filter.value)
    case 'tag':
      return entry.tags.some((tag) => sameWord(tag, filter.value))
    case 'pan':
      return entry.equipment.some((pan) => sameWord(pan, filter.value))
  }
}

/**
 * Main ingredients and pans widen the list: chicken or fish. Everything else narrows it: kid-friendly
 * and good for leftovers.
 */
export function matchesPicks(
  entry: RecipeIndexEntry,
  picks: FilterPicks,
  isAvoided: (entry: RecipeIndexEntry) => boolean = () => false,
): boolean {
  if (picks.hideAvoided && isAvoided(entry)) return false
  for (const kind of ['time', 'main', 'tag', 'pan'] as const) {
    const wanted = picks.filters.filter((filter) => filter.kind === kind)
    if (wanted.length === 0) continue
    const matched =
      kind === 'main' || kind === 'pan'
        ? wanted.some((filter) => fits(entry, filter))
        : wanted.every((filter) => fits(entry, filter))
    if (!matched) return false
  }
  const search = picks.search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (search.length === 0) return true
  const text = [
    entry.title,
    entry.protein ?? '',
    ...entry.ingredientNames,
    ...entry.equipment,
    ...entry.tags,
  ]
    .join(' ')
    .toLowerCase()
  return search.every((word) => text.includes(word))
}

/** How many recipes a main ingredient would show, with the other picks as they are. */
export function countForMain(
  entries: readonly RecipeIndexEntry[],
  picks: FilterPicks,
  main: Filter,
  isAvoided?: (entry: RecipeIndexEntry) => boolean,
): number {
  const asked = {
    ...picks,
    filters: [...picks.filters.filter((filter) => filter.kind !== 'main'), main],
  }
  return entries.filter((entry) => matchesPicks(entry, asked, isAvoided)).length
}

/** Every filter these recipes can use, the most common tags and pans first. */
export function listFilters(
  entries: readonly RecipeIndexEntry[],
): Record<'main' | 'tag' | 'pan', Filter[]> {
  const byUse = (kind: 'tag' | 'pan', lists: string[][]): Filter[] => {
    const uses = new Map<string, { value: string; count: number }>()
    for (const value of lists.flat()) {
      const key = value.trim().toLowerCase()
      if (!key) continue
      const seen = uses.get(key)
      if (seen) seen.count += 1
      else uses.set(key, { value: value.trim(), count: 1 })
    }
    return [...uses.values()]
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
      .map(({ value }) => ({ kind, value }))
  }
  return {
    main: sortProteinOptions(entries.map((entry) => entry.protein)).map((value) => ({
      kind: 'main',
      value,
    })),
    tag: byUse('tag', entries.map((entry) => entry.tags)),
    pan: byUse('pan', entries.map((entry) => entry.equipment)),
  }
}

/** The row under the search box: what's picked, then the quick ones, then other main ingredients. */
export function quickRow(
  picks: FilterPicks,
  available: Record<'main' | 'tag' | 'pan', Filter[]>,
): Filter[] {
  const quick = QUICK_FILTERS.flatMap((filter) => {
    if (filter.kind === 'time') return [filter]
    return available[filter.kind].filter((other) => filterId(other) === filterId(filter))
  })
  const row = new Map<string, Filter>()
  for (const filter of [...picks.filters, ...quick, ...available.main]) {
    if (!row.has(filterId(filter))) row.set(filterId(filter), filter)
  }
  return [...row.values()]
}

/** Says why the list is empty, in the words of what was picked. */
export function describeNoMatch(picks: FilterPicks): string {
  const search = picks.search.trim()
  const mains = picks.filters.filter((filter) => filter.kind === 'main')
  const time = picks.filters.find((filter) => filter.kind === 'time')
  const only = picks.filters.length === mains.length + (time ? 1 : 0) && !picks.hideAvoided
  if (search) {
    return picks.filters.length > 0 || picks.hideAvoided
      ? `Nothing with “${search}” fits the filters you picked.`
      : `Nothing here has “${search}” in it.`
  }
  if (!only || !time) return 'Nothing fits all the filters you picked.'
  const names = mains.map((main) => main.value.toLowerCase())
  const what = names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]
  return `No ${what ? `${what} ` : ''}recipe takes ${
    time.value === '60' ? 'an hour' : `${time.value} minutes`
  } or less.`
}

/** Reads picks saved earlier in this visit, and drops anything that doesn't look right. */
export function readPicks(raw: string | null): FilterPicks {
  try {
    const saved = JSON.parse(raw ?? '') as Partial<FilterPicks>
    const kinds: readonly string[] = ['time', 'main', 'tag', 'pan']
    return {
      search: typeof saved.search === 'string' ? saved.search : '',
      filters: (Array.isArray(saved.filters) ? saved.filters : [])
        .filter((filter) => kinds.includes(filter?.kind) && typeof filter.value === 'string')
        .map(({ kind, value }) => ({ kind, value })),
      hideAvoided: saved.hideAvoided === true,
    }
  } catch {
    return NO_PICKS
  }
}
