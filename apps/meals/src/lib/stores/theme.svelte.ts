export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'color-scheme'

export interface ThemeStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface MetaColorSchemeElement {
  content: string
}

export interface MediaQueryLike {
  readonly matches: boolean
  addEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void
  removeEventListener(type: 'change', listener: (event: { matches: boolean }) => void): void
}

export interface ThemeControllerDeps {
  storage?: ThemeStorage | null
  getMetaElement?: () => MetaColorSchemeElement | null
  matchMedia?: (query: string) => MediaQueryLike | null
  addStorageListener?: (
    listener: (event: { key: string | null; newValue: string | null }) => void,
  ) => () => void
}

function parseStoredPreference(raw: string | null | undefined): ThemePreference {
  if (raw === 'light' || raw === 'dark') return raw
  return 'system'
}

function metaContentFor(pref: ThemePreference): 'light dark' | 'light' | 'dark' {
  return pref === 'system' ? 'light dark' : pref
}

function defaultStorage(): ThemeStorage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

function defaultGetMetaElement(): MetaColorSchemeElement | null {
  if (typeof document === 'undefined') return null
  const existing = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (existing) return existing
  const meta = document.createElement('meta')
  meta.name = 'color-scheme'
  meta.content = 'light dark'
  document.head.appendChild(meta)
  return meta
}

function defaultMatchMedia(query: string): MediaQueryLike | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null
  return window.matchMedia(query)
}

function defaultAddStorageListener(
  listener: (event: { key: string | null; newValue: string | null }) => void,
): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = (event: StorageEvent) => {
    listener({ key: event.key, newValue: event.newValue })
  }
  window.addEventListener('storage', handler)
  return () => window.removeEventListener('storage', handler)
}

function safeReadStorage(storage: ThemeStorage | null): ThemePreference {
  if (!storage) return 'system'
  try {
    return parseStoredPreference(storage.getItem(STORAGE_KEY))
  } catch {
    return 'system'
  }
}

function safeWriteStorage(storage: ThemeStorage | null, pref: ThemePreference): void {
  if (!storage) return
  try {
    if (pref === 'system') {
      storage.removeItem(STORAGE_KEY)
    } else {
      storage.setItem(STORAGE_KEY, pref)
    }
  } catch {
    // Ignore SecurityError / QuotaExceededError when storage is restricted.
  }
}

export function createThemeController(deps: ThemeControllerDeps = {}) {
  let preference = $state<ThemePreference>('system')
  let systemTheme = $state<ResolvedTheme>('light')
  const resolved = $derived<ResolvedTheme>(preference === 'system' ? systemTheme : preference)

  const getStorage = () => (deps.storage === undefined ? defaultStorage() : deps.storage)
  const getMeta = deps.getMetaElement ?? defaultGetMetaElement
  const getMedia = deps.matchMedia ?? defaultMatchMedia
  const addStorage = deps.addStorageListener ?? defaultAddStorageListener

  function applyMeta(pref: ThemePreference) {
    const meta = getMeta()
    if (meta) {
      meta.content = metaContentFor(pref)
    }
  }

  function init(): () => void {
    preference = safeReadStorage(getStorage())
    applyMeta(preference)

    const mql = getMedia('(prefers-color-scheme: dark)')
    if (mql) {
      systemTheme = mql.matches ? 'dark' : 'light'
    }

    const onMediaChange = (event: { matches: boolean }) => {
      systemTheme = event.matches ? 'dark' : 'light'
    }
    mql?.addEventListener('change', onMediaChange)

    const removeStorageListener = addStorage((event) => {
      if (event.key === null || event.key === STORAGE_KEY) {
        preference = parseStoredPreference(event.newValue)
        applyMeta(preference)
      }
    })

    return () => {
      mql?.removeEventListener('change', onMediaChange)
      removeStorageListener()
    }
  }

  function setPreference(next: ThemePreference): void {
    preference = next
    applyMeta(next)
    safeWriteStorage(getStorage(), next)
  }

  return {
    get preference() {
      return preference
    },
    get systemTheme() {
      return systemTheme
    },
    get resolved() {
      return resolved
    },
    init,
    setPreference,
  }
}

export const themeStore = createThemeController()
