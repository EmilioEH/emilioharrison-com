import { describe, expect, it } from 'vitest'
import { DIETARY_CATEGORIES, matchDietaryExclusions } from './dietary-exclusions'

describe('dietary-exclusions', () => {
  it('defines curated dietary/allergen categories', () => {
    const labels = DIETARY_CATEGORIES.map((c) => c.label)
    expect(labels).toEqual(
      expect.arrayContaining([
        'Dairy',
        'Gluten',
        'Tree Nuts',
        'Peanuts',
        'Shellfish',
        'Fish',
        'Eggs',
        'Soy',
        'Pork',
        'Red Meat',
      ]),
    )
  })

  it('matches curated category keywords against ingredient names', () => {
    expect(
      matchDietaryExclusions(['unsalted butter', 'parmesan cheese'], [], ['Dairy']),
    ).toEqual(['Dairy'])

    expect(
      matchDietaryExclusions(['soy sauce', 'all-purpose flour'], [], ['Gluten']),
    ).toEqual(['Gluten'])
  })

  it('matches custom keyword exclusions against normalized ingredient names', () => {
    expect(
      matchDietaryExclusions(['fresh cilantro, chopped', 'lime juice'], [], ['cilantro']),
    ).toEqual(['cilantro'])
  })

  it('matches explicit allergens and tags when provided', () => {
    expect(matchDietaryExclusions(['rice'], ['contains soy'], ['Soy'])).toEqual(['Soy'])
    expect(matchDietaryExclusions(['tofu'], [], ['Peanuts'], ['peanuts'])).toEqual(['Peanuts'])
  })

  it('does not trigger exclusions on negated -free or space-free tags', () => {
    expect(
      matchDietaryExclusions(
        ['rice', 'broccoli'],
        ['soy-free', 'egg-free', 'fish-free', 'peanut-free', 'pork-free', 'cilantro-free', 'soy free'],
        ['Soy', 'Eggs', 'Fish', 'Peanuts', 'Pork', 'cilantro'],
      ),
    ).toEqual([])
    expect(
      matchDietaryExclusions(['tofu'], ['soy-free'], ['Soy']),
    ).toEqual(['Soy'])
    expect(
      matchDietaryExclusions(['rice'], ['soy-free soy sauce'], ['Soy']),
    ).toEqual(['Soy'])
  })

  it('returns an empty array when nothing matches', () => {
    expect(
      matchDietaryExclusions(['olive oil', 'lemon juice', 'zucchini'], ['weeknight'], [
        'Dairy',
        'Gluten',
        'cilantro',
      ]),
    ).toEqual([])
  })
})
