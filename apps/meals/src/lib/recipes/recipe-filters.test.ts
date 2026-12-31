import type { RecipeIndexEntry } from '@emilio/culinary'
import { describe, expect, it } from 'vitest'
import {
  countForMain,
  fitsFilters,
  listFilters,
  NO_PICKS,
  quickRow,
  readPicks,
  togglePick,
  type Filter,
  type FilterPicks,
} from './recipe-filters'

const entry = (title: string, more: Partial<RecipeIndexEntry>): RecipeIndexEntry =>
  ({
    id: title,
    title,
    protein: null,
    activeMinutes: null,
    totalMinutes: null,
    equipment: [],
    tags: [],
    ingredientNames: [],
    ...more,
  }) as RecipeIndexEntry

const tacos = entry('Tacos', {
  protein: 'Beef',
  activeMinutes: 15,
  totalMinutes: 90,
  tags: ['Kid-Friendly', 'Weeknight'],
  equipment: ['Skillet'],
  ingredientNames: ['ground beef', 'cilantro'],
})
const roast = entry('Roast Chicken', {
  protein: 'Chicken',
  totalMinutes: 80,
  tags: ['Kid-Friendly'],
  equipment: ['Sheet Pan'],
})
const pasta = entry('Pasta', { protein: 'Vegetarian', activeMinutes: 20 })
const all = [tacos, roast, pasta]

const main = (value: string): Filter => ({ kind: 'main', value })
const tag = (value: string): Filter => ({ kind: 'tag', value })
const time = (value: string): Filter => ({ kind: 'time', value })
const pick = (...filters: Filter[]): FilterPicks => ({ ...NO_PICKS, filters })
const titles = (picks: FilterPicks) =>
  all.filter((recipe) => fitsFilters(recipe, picks)).map((recipe) => recipe.title)

describe('picking several filters', () => {
  it('shows either main ingredient, but asks for every "good for"', () => {
    expect(titles(pick(main('Chicken'), main('Beef')))).toEqual(['Tacos', 'Roast Chicken'])
    expect(titles(pick(tag('kid-friendly')))).toEqual(['Tacos', 'Roast Chicken'])
    expect(titles(pick(tag('Kid-Friendly'), tag('Weeknight')))).toEqual(['Tacos'])
    expect(titles(pick(main('Chicken'), tag('Weeknight')))).toEqual([])
  })

  it('goes by hands-on time, or the total when that is all there is', () => {
    expect(titles(pick(time('20')))).toEqual(['Tacos', 'Pasta'])
    expect(titles(pick(time('60')))).toEqual(['Tacos', 'Pasta'])
  })

  it('can hide recipes with foods the family avoids', () => {
    const picks = { ...NO_PICKS, hideAvoided: true }
    expect(all.filter((recipe) => fitsFilters(recipe, picks, (r) => r === tacos))).toEqual([
      roast,
      pasta,
    ])
  })

  it('turns one off on a second tap, and keeps one time limit at a time', () => {
    const two = togglePick(pick(main('Chicken')), main('Beef'))
    expect(togglePick(two, main('Chicken')).filters).toEqual([main('Beef')])
    expect(togglePick(pick(time('20')), time('35')).filters).toEqual([time('35')])
  })
})

it('counts each main ingredient with the other picks as they are', () => {
  expect(countForMain(all, pick(main('Beef')), main('Chicken'))).toBe(1)
  expect(countForMain(all, pick(tag('Weeknight')), main('Chicken'))).toBe(0)
})

it('puts what is picked first in the row, then the quick ones these recipes have', () => {
  const row = quickRow(pick(tag('Weeknight')), listFilters(all)).map((filter) => filter.value)
  expect(row[0]).toBe('Weeknight')
  expect(row).toContain('Chicken')
  expect(row).not.toContain('Fish')
  expect(new Set(row).size).toBe(row.length)
})

it('ignores saved picks that do not look right', () => {
  expect(readPicks(null)).toEqual(NO_PICKS)
  expect(readPicks('{')).toEqual(NO_PICKS)
  expect(
    readPicks('{"search":3,"filters":[{"kind":"main","value":"Beef"},{"kind":"x","value":"y"},null]}'),
  ).toEqual(pick(main('Beef')))
})
