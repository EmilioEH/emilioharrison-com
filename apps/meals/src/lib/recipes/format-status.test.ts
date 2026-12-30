import { describe, expect, it } from 'vitest'
import { FORMATTING_MAX_MS, listFormatStatus } from './format-status'

const NOW = Date.parse('2026-12-30T18:00:00.000Z')
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

describe('listFormatStatus', () => {
  it('says a recipe is being formatted only while that can be true', () => {
    for (const normalizationStatus of ['pending', 'processing'] as const) {
      expect(listFormatStatus({ normalizationStatus, updatedAt: at(10_000) }, NOW)).toBe(
        'formatting',
      )
      expect(listFormatStatus({ normalizationStatus, updatedAt: at(FORMATTING_MAX_MS) }, NOW)).toBe(
        'waiting',
      )
      expect(listFormatStatus({ normalizationStatus, updatedAt: '' }, NOW)).toBe('waiting')
    }
  })

  it('says nothing for a recipe that is done, failed, or was never sent', () => {
    for (const normalizationStatus of ['complete', 'error', 'idle'] as const) {
      expect(listFormatStatus({ normalizationStatus, updatedAt: at(0) }, NOW)).toBeNull()
    }
  })
})
