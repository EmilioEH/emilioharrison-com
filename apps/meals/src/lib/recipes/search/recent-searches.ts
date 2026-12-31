import { plain } from '@emilio/culinary'

export const MOST_RECENT = 5

const tidy = (search: string) => search.replace(/\s+/g, ' ').replace(/^[\s,;]+|[\s,;]+$/g, '')

/** The newest first, one of each. */
export function addRecent(recent: readonly string[], search: string): string[] {
  const text = tidy(search)
  if (!text) return [...recent]
  return [text, ...recent.filter((other) => plain(other) !== plain(text))].slice(0, MOST_RECENT)
}

export function readRecent(raw: string | null): string[] {
  try {
    const saved: unknown = JSON.parse(raw ?? '')
    if (!Array.isArray(saved)) return []
    return saved
      .filter((item) => typeof item === 'string' && tidy(item) !== '')
      .slice(0, MOST_RECENT)
  } catch {
    return []
  }
}
