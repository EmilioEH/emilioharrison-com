import { describe, expect, it } from 'vitest'
import { baseForm, splitWords } from './word-forms'

describe('one form for every way to write a word', () => {
  it.each([
    'loaf loaves',
    'meatloaf meatloaves',
    'leaf leaves',
    'half halves',
    'knife knives',
    'potato potatoes potatos',
    'tomato tomatoes',
    'berry berries',
    'cookie cookies',
    'brownie brownies',
    'curry curries curried',
    'peach peaches',
    'radish radishes',
    'sandwich sandwiches',
    'cheese cheeses',
    'olive olives',
    'clove cloves',
    'pie pies',
    'lime limes',
    'roast roasted roasts',
    'bake baked',
    'grill grilled grilling',
    'braise braised braising',
    'stuff stuffed',
    'shred shredded shredding',
    'chop chopped chops chopping',
    'fry fried frying',
    'mash mashed',
    'glaze glazed',
    'smoke smoked',
    'spice spiced',
    'puree pureed',
  ])('%s', (words) => {
    expect(new Set(words.split(' ').map(baseForm)).size).toBe(1)
  })

  it.each([
    'pasta paste',
    'corn corned',
    'bread breaded bred',
    'fried fries',
    'baked baking',
    'green greens',
    'stuffed stuffing',
    'bean beet beef',
    'lime lima limb',
    'pea pear peach',
    'plum plump',
    'grape grapefruit',
    'chive chili',
    'wing wine',
    'string stir',
    'hummus hum',
    'asparagus sparrow',
    'bass basil',
    'couscous course',
  ])('keeps %s apart', (words) => {
    const list = words.split(' ')
    expect(new Set(list.map(baseForm)).size).toBe(list.length)
  })
})

it('splits words without accents, hyphens or apostrophes, and remembers where they were', () => {
  const texts = (text: string) => splitWords(text).map((word) => word.text)
  expect(texts('Shepherd’s Pie')).toEqual(['shepherds', 'pie'])
  expect(texts('Jalapeño stir-fry & Crème Brûlée')).toEqual([
    'jalapeno',
    'stir',
    'fry',
    'creme',
    'brulee',
  ])
  expect(texts('Mac ’n’ Cheese (easy!)')).toEqual(['mac', 'n', 'cheese', 'easy'])
  const [word] = splitWords('  jalapen\u0303os')
  expect('  jalapen\u0303os'.slice(word.start, word.end)).toBe('jalapen\u0303os')
})
