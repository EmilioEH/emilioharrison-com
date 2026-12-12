import { describe, expect, it } from 'vitest'
import { nameForCount, readableAmountText } from './grocery-names'

describe('nameForCount', () => {
  it('makes the name agree with the count', () => {
    expect(nameForCount('Lemons', 1)).toBe('Lemon')
    expect(nameForCount('Chicken Breast', 2)).toBe('Chicken Breasts')
    expect(nameForCount('bell pepper', 3)).toBe('bell peppers')
    expect(nameForCount('tomatoes', 1)).toBe('tomato')
    expect(nameForCount('tomato', 2)).toBe('tomatoes')
    expect(nameForCount('bay leaf', 2)).toBe('bay leaves')
    expect(nameForCount('bay leaves', 1)).toBe('bay leaf')
    expect(nameForCount('limes', 3)).toBe('limes')
  })

  it('leaves mass nouns and names with notes alone', () => {
    expect(nameForCount('celery', 3)).toBe('celery')
    expect(nameForCount('fresh cilantro', 2)).toBe('fresh cilantro')
    expect(nameForCount('chives', 1)).toBe('chives')
    expect(nameForCount('onion (yellow)', 2)).toBe('onion (yellow)')
  })
})

describe('readableAmountText', () => {
  it('writes decimals as fractions and leaves the rest word for word', () => {
    expect(readableAmountText('0.5 cup celery')).toBe('½ cup celery')
    expect(readableAmountText('1.25 lb ground turkey')).toBe('1¼ lb ground turkey')
    expect(readableAmountText('0.75 cup half-and-half')).toBe('¾ cup half-and-half')
    expect(readableAmountText('3 Celery')).toBe('3 Celery')
    expect(readableAmountText('1 (14.5 oz) can tomatoes')).toBe('1 (14½ oz) can tomatoes')
    expect(readableAmountText(undefined)).toBe('')
  })
})
