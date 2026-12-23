import { describe, expect, it } from 'vitest'
import { DEFAULT_PANTRY_STAPLES, isPantryStapleItem } from './pantry-staples'

describe('pantry-staples', () => {
  it('provides a non-empty default household staples list', () => {
    expect(DEFAULT_PANTRY_STAPLES).toContain('olive oil')
    expect(DEFAULT_PANTRY_STAPLES).toContain('salt')
    expect(DEFAULT_PANTRY_STAPLES).toContain('onion')
  })

  it('matches normalized keys and safe culinary qualifier variants against householdStaples', () => {
    expect(isPantryStapleItem('extra virgin olive oil', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('organic extra virgin olive oil', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('kosher salt', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('sea salt', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('flaky salt', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('flaky sea salt', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('unsalted butter', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('salted butter', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('yellow onions', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('white onion', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('all-purpose flour', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('unbleached all-purpose flour', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('freshly cracked black pepper', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('all-purpose flour', ['flour'])).toBe(true)
    expect(isPantryStapleItem('black pepper', ['pepper'])).toBe(true)
    expect(isPantryStapleItem('cracked black pepper', ['pepper'])).toBe(true)
    expect(isPantryStapleItem('chicken thighs', DEFAULT_PANTRY_STAPLES)).toBe(false)
  })

  it('rejects non-staple compound ingredients that only share a suffix', () => {
    const staples = [...DEFAULT_PANTRY_STAPLES, 'potato', 'flour', 'pepper', 'oil']
    expect(isPantryStapleItem('peanut butter', staples)).toBe(false)
    expect(isPantryStapleItem('almond butter', staples)).toBe(false)
    expect(isPantryStapleItem('apple butter', staples)).toBe(false)
    expect(isPantryStapleItem('green onion', staples)).toBe(false)
    expect(isPantryStapleItem('red onion', staples)).toBe(false)
    expect(isPantryStapleItem('pearl onion', staples)).toBe(false)
    expect(isPantryStapleItem('black garlic', staples)).toBe(false)
    expect(isPantryStapleItem('sweet potato', staples)).toBe(false)
    expect(isPantryStapleItem('garlic salt', staples)).toBe(false)
    expect(isPantryStapleItem('bell pepper', staples)).toBe(false)
    expect(isPantryStapleItem('almond flour', staples)).toBe(false)
    expect(isPantryStapleItem('powdered sugar', staples)).toBe(false)
    expect(isPantryStapleItem('truffle oil', staples)).toBe(false)
  })

  it('stops matching immediately when a staple is removed from householdStaples', () => {
    const withoutOnion = DEFAULT_PANTRY_STAPLES.filter((s) => s !== 'onion')
    expect(isPantryStapleItem('yellow onions', withoutOnion)).toBe(false)
    expect(isPantryStapleItem('onion', withoutOnion)).toBe(false)
  })
})
