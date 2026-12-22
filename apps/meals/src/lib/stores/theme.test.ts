import { describe, expect, it, vi } from 'vitest'
import { createThemeController, type ThemeStorage } from './theme.svelte'

function makeEnv(options?: {
  initialStored?: string | null
  prefersDark?: boolean
  throwOnStorage?: boolean
}) {
  const store = new Map<string, string>()
  if (options?.initialStored != null) {
    store.set('color-scheme', options.initialStored)
  }

  let metaContent = 'light dark'
  const meta = {
    get content() {
      return metaContent
    },
    set content(value: string) {
      metaContent = value
    },
  }

  const storageListeners = new Set<(event: { key: string | null; newValue: string | null }) => void>()
  const mediaListeners = new Set<(event: { matches: boolean }) => void>()
  let matchesDark = options?.prefersDark ?? false

  const storage: ThemeStorage = {
    getItem(key) {
      if (options?.throwOnStorage) throw new DOMException('Blocked', 'SecurityError')
      return store.get(key) ?? null
    },
    setItem(key, value) {
      if (options?.throwOnStorage) throw new DOMException('Blocked', 'SecurityError')
      store.set(key, value)
    },
    removeItem(key) {
      if (options?.throwOnStorage) throw new DOMException('Blocked', 'SecurityError')
      store.delete(key)
    },
  }

  const controller = createThemeController({
    storage,
    getMetaElement: () => meta,
    matchMedia: () => ({
      get matches() {
        return matchesDark
      },
      addEventListener: (_type, listener) => {
        mediaListeners.add(listener)
      },
      removeEventListener: (_type, listener) => {
        mediaListeners.delete(listener)
      },
    }),
    addStorageListener: (listener) => {
      storageListeners.add(listener)
      return () => storageListeners.delete(listener)
    },
  })

  return {
    controller,
    store,
    meta,
    setSystemDark(dark: boolean) {
      matchesDark = dark
      for (const listener of mediaListeners) {
        listener({ matches: dark })
      }
    },
    emitStorage(key: string | null, newValue: string | null) {
      for (const listener of storageListeners) {
        listener({ key, newValue })
      }
    },
  }
}

describe('theme controller', () => {
  it('defaults to system preference and sets meta content to light dark', () => {
    const env = makeEnv({ prefersDark: true })
    const cleanup = env.controller.init()

    expect(env.controller.preference).toBe('system')
    expect(env.controller.systemTheme).toBe('dark')
    expect(env.controller.resolved).toBe('dark')
    expect(env.meta.content).toBe('light dark')
    expect(env.store.has('color-scheme')).toBe(false)

    cleanup()
  })

  it('switches across light, dark, and back to system while removing storage on system', () => {
    const env = makeEnv({ prefersDark: false })
    env.controller.init()

    env.controller.setPreference('dark')
    expect(env.controller.preference).toBe('dark')
    expect(env.controller.resolved).toBe('dark')
    expect(env.meta.content).toBe('dark')
    expect(env.store.get('color-scheme')).toBe('dark')

    env.controller.setPreference('light')
    expect(env.controller.preference).toBe('light')
    expect(env.controller.resolved).toBe('light')
    expect(env.meta.content).toBe('light')
    expect(env.store.get('color-scheme')).toBe('light')

    env.controller.setPreference('system')
    expect(env.controller.preference).toBe('system')
    expect(env.controller.resolved).toBe('light')
    expect(env.meta.content).toBe('light dark')
    expect(env.store.has('color-scheme')).toBe(false)
  })

  it('restores stored value and preserves pinned override when system preference changes to match', () => {
    const env = makeEnv({ initialStored: 'dark', prefersDark: false })
    env.controller.init()

    expect(env.controller.preference).toBe('dark')
    expect(env.meta.content).toBe('dark')

    env.setSystemDark(true)
    expect(env.controller.preference).toBe('dark')
    expect(env.store.get('color-scheme')).toBe('dark')
    expect(env.meta.content).toBe('dark')

    env.setSystemDark(false)
    expect(env.controller.preference).toBe('dark')
    expect(env.controller.resolved).toBe('dark')
  })

  it('ignores invalid stored values and syncs valid storage events across tabs', () => {
    const env = makeEnv({ initialStored: 'sepia', prefersDark: false })
    const cleanup = env.controller.init()

    expect(env.controller.preference).toBe('system')
    expect(env.meta.content).toBe('light dark')

    env.emitStorage('color-scheme', 'dark')
    expect(env.controller.preference).toBe('dark')
    expect(env.meta.content).toBe('dark')

    env.emitStorage('color-scheme', null)
    expect(env.controller.preference).toBe('system')
    expect(env.meta.content).toBe('light dark')

    cleanup()
    env.emitStorage('color-scheme', 'light')
    expect(env.controller.preference).toBe('system')
  })

  it('survives localStorage SecurityError while still updating meta and in-memory state', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const env = makeEnv({ throwOnStorage: true, prefersDark: false })

    expect(() => env.controller.init()).not.toThrow()
    expect(env.controller.preference).toBe('system')
    expect(env.meta.content).toBe('light dark')

    expect(() => env.controller.setPreference('dark')).not.toThrow()
    expect(env.controller.preference).toBe('dark')
    expect(env.controller.resolved).toBe('dark')
    expect(env.meta.content).toBe('dark')

    expect(() => env.controller.setPreference('system')).not.toThrow()
    expect(env.controller.preference).toBe('system')
    expect(env.meta.content).toBe('light dark')

    warnSpy.mockRestore()
  })
})
