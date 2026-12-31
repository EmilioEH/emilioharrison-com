import { NO_PICKS, readPicks, togglePick, type Filter, type FilterPicks } from './recipe-filters'

const KEY = 'our-table:filters'

function load(): FilterPicks {
  try {
    return readPicks(sessionStorage.getItem(KEY))
  } catch {
    return NO_PICKS
  }
}

let picks = $state.raw<FilterPicks>(load())

function set(next: FilterPicks) {
  picks = next
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Private windows can refuse. The picks still last until the app is closed.
  }
}

/** What's picked on Recipes. It stays while she opens a recipe, looks at Plan or reloads. */
export const filterPicks = {
  get current() {
    return picks
  },
  toggle: (filter: Filter) => set(togglePick(picks, filter)),
  setSearch: (search: string) => set({ ...picks, search }),
  setHideAvoided: (hideAvoided: boolean) => set({ ...picks, hideAvoided }),
  /** Keeps what was typed. */
  clearFilters: () => set({ ...NO_PICKS, search: picks.search }),
  clear: () => set(NO_PICKS),
}
