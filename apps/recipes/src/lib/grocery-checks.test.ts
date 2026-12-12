import { describe, it, expect } from 'vitest'
import { applyCheckChange, parseCheckChange } from './grocery-checks'

describe('applyCheckChange', () => {
  it('ticks and unticks without disturbing other ticks', () => {
    expect(applyCheckChange(['a'], { action: 'set', keys: ['b'], checked: true })).toEqual([
      'a',
      'b',
    ])
    expect(applyCheckChange(['a', 'b'], { action: 'set', keys: ['a'], checked: false })).toEqual([
      'b',
    ])
  })

  it('clears everything', () => {
    expect(applyCheckChange(['a', 'b'], { action: 'clear' })).toEqual([])
  })
})

describe('parseCheckChange', () => {
  it('accepts the two shapes and nothing else', () => {
    expect(parseCheckChange({ action: 'clear' })).toEqual({ action: 'clear' })
    expect(parseCheckChange({ action: 'set', keys: ['a'], checked: false })).toEqual({
      action: 'set',
      keys: ['a'],
      checked: false,
    })
    expect(parseCheckChange({ action: 'set', keys: ['a'] })).toBeNull()
    expect(parseCheckChange({ action: 'drop' })).toBeNull()
    expect(parseCheckChange(null)).toBeNull()
  })
})
