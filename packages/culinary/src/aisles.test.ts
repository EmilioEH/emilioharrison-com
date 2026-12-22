import { describe, expect, it } from 'vitest'
import { DEFAULT_AISLE_ORDER, classifyAisle } from './aisles'

describe('aisles', () => {
  it('exposes the canonical default aisle order', () => {
    expect(DEFAULT_AISLE_ORDER).toEqual([
      'Produce',
      'Meat & Seafood',
      'Dairy & Eggs',
      'Bakery',
      'Pantry',
      'Frozen',
      'Household',
      'Other',
    ])
  })

  it('maps stored legacy categories onto canonical aisles', () => {
    expect(classifyAisle('chicken breast', 'Meat')).toBe('Meat & Seafood')
    expect(classifyAisle('greek yogurt', 'Dairy')).toBe('Dairy & Eggs')
    expect(classifyAisle('smoked paprika', 'Spices')).toBe('Pantry')
    expect(classifyAisle('salmon fillet', 'Seafood')).toBe('Meat & Seafood')
    expect(classifyAisle('fresh thyme', 'Herbs')).toBe('Produce')
    expect(classifyAisle('paper towels', 'Paper & Household')).toBe('Household')
  })

  it('classifies legacy ingredient names by keyword when no stored category exists', () => {
    expect(classifyAisle('chicken broth')).toBe('Pantry')
    expect(classifyAisle('yellow onion')).toBe('Produce')
    expect(classifyAisle('paper towels')).toBe('Household')
    expect(classifyAisle('dish soap')).toBe('Household')
    expect(classifyAisle('corn tortillas')).toBe('Bakery')
    expect(classifyAisle('black pepper')).toBe('Pantry')
    expect(classifyAisle('bell pepper')).toBe('Produce')
    expect(classifyAisle('xyzzy mystery widget')).toBe('Other')
  })
})
