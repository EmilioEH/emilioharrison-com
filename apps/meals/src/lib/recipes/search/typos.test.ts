import { describe, expect, it } from 'vitest'
import { typoCost } from './typos'

describe('typos', () => {
  it.each([
    ['brocoli', 'broccoli'],
    ['zuchini', 'zucchini'],
    ['parmesean', 'parmesan'],
    ['lasanga', 'lasagna'],
    ['cinammon', 'cinnamon'],
    ['worchestershire', 'worcestershire'],
    ['tumeric', 'turmeric'],
    ['beaf', 'beef'],
  ])('%s is close to %s', (typed, word) => {
    expect(typoCost(typed, word, false)).not.toBeNull()
  })

  it.each([
    ['lime', 'lamb'],
    ['cake', 'kale'],
    ['tuna', 'tofu'],
    ['pork', 'pops'],
    ['quinoa', 'quiche'],
    ['beans', 'beets'],
    ['radish', 'raisin'],
    ['xyzzy', 'pizza'],
  ])('%s is not %s', (typed, word) => {
    expect(typoCost(typed, word, true)).toBeNull()
  })

  it('likes a doubled letter or a wrong vowel better than another letter', () => {
    expect(typoCost('beaf', 'beef', false)!).toBeLessThan(typoCost('beaf', 'bean', false)!)
  })

  it('compares half a word with the beginning only while it is being typed', () => {
    expect(typoCost('brocol', 'broccoli', true)!).toBeLessThan(
      typoCost('brocol', 'broccoli', false) ?? 9,
    )
  })
})
