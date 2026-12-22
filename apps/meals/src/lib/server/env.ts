export function getEnv(platform: App.Platform | undefined, key: string): string {
  const cfEnv = platform?.env?.[key]
  if (typeof cfEnv === 'string' && cfEnv.length > 0) {
    return cfEnv
  }

  if (typeof process !== 'undefined' && process.env?.[key]) {
    return process.env[key] as string
  }

  if (key === 'PUBLIC_TEST_MODE') {
    return import.meta.env?.PUBLIC_TEST_MODE || ''
  }

  const dynamicEnv = (import.meta.env as Record<string, unknown> | undefined)?.[key]
  if (typeof dynamicEnv === 'string' && dynamicEnv.length > 0) {
    return dynamicEnv
  }

  return ''
}

export function getEmailList(platform: App.Platform | undefined, key: string): string[] {
  const raw = getEnv(platform, key)
  if (!raw) return []
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
}
