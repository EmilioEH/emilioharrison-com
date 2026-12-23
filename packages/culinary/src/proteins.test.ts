import { describe, expect, it } from 'vitest'
import {
  matchesProteinFilter,
  normalizeProtein,
  PROTEIN_OPTIONS,
  sortProteinOptions,
} from './proteins'

describe('proteins helpers', () => {
  it('normalizes known proteins case-insensitively and preserves custom labels capped at 100 chars', () => {
    expect(PROTEIN_OPTIONS).toContain('Chicken')
    expect(normalizeProtein('chicken')).toBe('Chicken')
    expect(normalizeProtein('  BEEF  ')).toBe('Beef')
    expect(normalizeProtein('seafood')).toBe('Seafood')
    expect(normalizeProtein('Turkey')).toBe('Turkey')
    expect(normalizeProtein('   ')).toBeNull()
    expect(normalizeProtein(null)).toBeNull()
    expect(normalizeProtein(undefined)).toBeNull()
    expect(normalizeProtein(42)).toBeNull()
    expect(normalizeProtein('a'.repeat(120))?.length).toBe(100)
  })

  it('matches exact and substring proteins without matching missing values', () => {
    expect(matchesProteinFilter('Chicken', 'Chicken')).toBe(true)
    expect(matchesProteinFilter('ground beef', 'Beef')).toBe(true)
    expect(matchesProteinFilter('Pork', 'Chicken')).toBe(false)
    expect(matchesProteinFilter(null, 'Chicken')).toBe(false)
    expect(matchesProteinFilter(undefined, 'Chicken')).toBe(false)
    expect(matchesProteinFilter('', 'Chicken')).toBe(false)
    expect(matchesProteinFilter('Chicken', '')).toBe(false)
  })

  it('deduplicates and sorts canonical options first, then custom labels alphabetically', () => {
    expect(
      sortProteinOptions([
        'Turkey',
        'pork',
        'Chicken',
        'chicken',
        null,
        undefined,
        '  ',
        'Lamb',
        'Vegetarian',
        'Beef',
        'turkey',
      ]),
    ).toEqual(['Chicken', 'Beef', 'Pork', 'Vegetarian', 'Lamb', 'Turkey'])
  })
})
