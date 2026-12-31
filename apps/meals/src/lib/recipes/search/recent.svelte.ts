import { addRecent, readRecent } from './recent-searches'

const KEY = 'our-table:recent-searches'

function load(): string[] {
  try {
    return readRecent(localStorage.getItem(KEY))
  } catch {
    return []
  }
}

let list = $state.raw<string[]>(load())

function set(next: string[]) {
  list = next
  try {
    if (next.length > 0) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Private windows can refuse. The searches still last until the app is closed.
  }
}

/** The last few searches that led somewhere. They stay on this phone. */
export const recentSearches = {
  get list() {
    return list
  },
  add: (search: string) => set(addRecent(list, search)),
  clear: () => set([]),
}
