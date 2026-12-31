import type { NormalizationStatus } from '@emilio/culinary'

/** Formatting takes well under a minute. Past this, whoever started it is no longer working on it. */
export const FORMATTING_MAX_MS = 5 * 60_000

/**
 * What a recipe list can say about the AI format. The list only knows the last saved status, so a
 * recipe left "pending" or "processing" by a closed page would otherwise claim forever that it is
 * being worked on.
 */
export function listFormatStatus(
  entry: { normalizationStatus?: NormalizationStatus; updatedAt?: string },
  nowMs = Date.now(),
): 'formatting' | 'waiting' | null {
  if (entry.normalizationStatus !== 'pending' && entry.normalizationStatus !== 'processing') {
    return null
  }
  const updatedAt = Date.parse(entry.updatedAt ?? '')
  return Number.isFinite(updatedAt) && nowMs - updatedAt < FORMATTING_MAX_MS
    ? 'formatting'
    : 'waiting'
}
