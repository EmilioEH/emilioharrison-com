import { describe, expect, it } from 'vitest'
import { DEFAULT_PANTRY_STAPLES, isPantryStapleItem } from './pantry-staples'

describe('pantry-staples', () => {
  it('provides a non-empty default household staples list', () => {
    expect(DEFAULT_PANTRY_STAPLES).toContain('olive oil')
    expect(DEFAULT_PANTRY_STAPLES).toContain('salt')
    expect(DEFAULT_PANTRY_STAPLES).toContain('onion')
  })

  it('matches normalized keys and oil/salt/onion variants against householdStaples', () => {
    expect(isPantryStapleItem('extra virgin olive oil', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('kosher salt', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('yellow onions', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('freshly cracked black pepper', DEFAULT_PANTRY_STAPLES)).toBe(true)
    expect(isPantryStapleItem('chicken thighs', DEFAULT_PANTRY_STAPLES)).toBe(false)
  })

  it('stops matching immediately when a staple is removed from householdStaples', () => {
    const withoutOnion = DEFAULT_PANTRY_STAPLES.filter((s) => s !== 'onion')
    expect(isPantryStapleItem('yellow onions', withoutOnion)).toBe(false)
    expect(isPantryStapleItem('onion', withoutOnion)).toBe(false)
  })
})
