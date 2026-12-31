import { describe, expect, it } from 'vitest'
import { NO_PICKS, type FilterPicks } from '../recipe-filters'
import type { SearchResult } from './recipe-search'
import { countLabel, describeEmpty, moreWithoutFilters, searchNote } from './search-notes'

const result = (more: Partial<SearchResult> = {}): SearchResult => ({
  hits: [],
  close: false,
  missing: [],
  corrections: [],
  foods: 0,
  ...more,
})
const picks = (search: string, ...mains: string[]): FilterPicks => ({
  ...NO_PICKS,
  search,
  filters: mains.map((value) => ({ kind: 'main', value })),
})

it('counts the recipes, and says when they are only close', () => {
  expect(countLabel(1, result())).toBe('1 recipe')
  expect(countLabel(12, result())).toBe('12 recipes')
  expect(countLabel(1, result({ close: true }))).toBe('1 close match')
  expect(countLabel(9, result({ close: true }))).toBe('9 close matches')
})

describe('the line above the list', () => {
  it('is empty when the search found just what was typed', () => {
    expect(searchNote('meatloaf', result())).toBe('')
  })

  it('says how a typo was read', () => {
    expect(
      searchNote('brocoli', result({ corrections: [{ typed: 'brocoli', read: 'broccoli' }] })),
    ).toBe('Nothing says “brocoli”, so these are for “broccoli”.')
    const two = [
      { typed: 'chiken', read: 'chicken' },
      { typed: 'parmesean', read: 'parmesan' },
    ]
    expect(searchNote('chiken parmesean', result({ corrections: two }))).toBe(
      'Nothing says “chiken” or “parmesean”, so these are for “chicken” and “parmesan”.',
    )
  })

  it('says that close is not exact', () => {
    expect(searchNote('salmon quinoa', result({ close: true, missing: ['quinoa'] }))).toBe(
      'Nothing here has “quinoa”. These are the closest.',
    )
    expect(searchNote(' lamb lasagna ', result({ close: true }))).toBe(
      'No recipe has all of “lamb lasagna”. These are the closest.',
    )
  })

  it('says how a list of foods is sorted, and which ones nothing has', () => {
    expect(searchNote('chicken, feta', result({ foods: 2 }))).toBe(
      'Recipes with the most of these come first.',
    )
    expect(searchNote('chicken, durian', result({ foods: 2, missing: ['durian'] }))).toBe(
      'Recipes with the most of these come first. Nothing here has “durian”.',
    )
  })
})

describe('nothing to show', () => {
  it('blames the filters when they hide what the search found', () => {
    expect(describeEmpty(picks('meatloaf', 'Fish'), result(), 5)).toEqual({
      text: '5 recipes match “meatloaf”, but not the filters you picked.',
      clear: 'filters',
    })
    expect(describeEmpty(picks('meatloaf', 'Fish'), result(), 1)).toEqual({
      text: '1 recipe matches “meatloaf”, but not the filters you picked.',
      clear: 'filters',
    })
    expect(describeEmpty(picks('lamb lasagna', 'Fish'), result({ close: true }), 4)).toEqual({
      text: 'No recipe has all of “lamb lasagna”, and the closest ones don’t fit the filters you picked.',
      clear: 'filters',
    })
  })

  it('says so when no recipe has it', () => {
    expect(describeEmpty(picks('okra'), result({ missing: ['okra'] }), 0)).toEqual({
      text: 'Nothing here has “okra” in it.',
      clear: 'search',
    })
    expect(describeEmpty(picks('okra', 'Fish'), result({ missing: ['okra'] }), 0).clear).toBe(
      'search',
    )
  })

  it('names the filters when nothing was typed', () => {
    expect(describeEmpty(picks('', 'Fish'), result(), 40)).toEqual({
      text: 'Nothing fits all the filters you picked.',
      clear: 'filters',
    })
    const time = { kind: 'time', value: '20' } as const
    const quick = { ...picks('', 'Fish'), filters: [...picks('', 'Fish').filters, time] }
    expect(describeEmpty(quick, result(), 40).text).toBe('No fish recipe takes 20 minutes or less.')
    const hour = {
      ...picks(''),
      filters: [...picks('', 'Fish', 'Beef').filters, { ...time, value: '60' }],
    }
    expect(describeEmpty(hour, result(), 40).text).toBe(
      'No fish or beef recipe takes an hour or less.',
    )
  })
})

it('offers what the filters leave out of a search', () => {
  expect(moreWithoutFilters('chicken', 12, 5)).toBe('7 more match “chicken” without your filters.')
  expect(moreWithoutFilters('chicken', 6, 5)).toBe('1 more matches “chicken” without your filters.')
  expect(moreWithoutFilters('chicken', 5, 5)).toBe('')
  expect(moreWithoutFilters('', 40, 5)).toBe('')
})
