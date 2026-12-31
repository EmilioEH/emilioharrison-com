import { describe, expect, it } from 'vitest'
import { readNames, scaleAmount, tidyAmount, tidyFood, tidyHeading, tidyTime, tidyTool } from './format-text'

describe('tidying amounts', () => {
  it.each([
    ['8 cup', '8 cups'], ['1 1/2 lb', '1½ lb'], ['1/2 teaspoon', '½ tsp'], ['2 tablespoons', '2 tbsp'], ['4 ears', '4 ears'],
    ['1½ cup', '1½ cups'], ['¼ cup plus 2 tbsp', '¼ cup plus 2 tbsp'], ['2¼ to 2½ pounds', '2¼ to 2½ lb'], ['1 (15-oz) can', '1 (15-oz) can'],
    ['2 large', '2 large'], ['35 to 40', '35 to 40'],
  ])('%s is %s', (from, to) => expect(tidyAmount(from)).toBe(to))
})

describe('cooking for more people', () => {
  it.each([
    ['⅓ cup', 2, '⅔ cup'], ['1 cup', 2, '2 cups'], ['¼ cup plus 2 tbsp', 2, '½ cup plus 4 tbsp'], ['35 to 40', 2, '70 to 80'],
    ['1 (15-oz) can', 2, '2 (15-oz) cans'], ['1 14-ounce can', 2, '2 14-ounce cans'], ['2 tsp', 3, '2 tbsp'], ['2 tsp', 2, '4 tsp'], ['2 tbsp', 2, '¼ cup'], ['¼ cup', 0.5, '2 tbsp'], ['1 tbsp', 0.5, '1½ tsp'], ['1 lb', 2, '2 lb'], ['2 quarts', 2, '4 quarts'], ['3 large', 2, '6 large'],
    ['to taste', 2, 'to taste'], ['1½ lb', 0.5, '12 oz'], ['', 2, ''],
  ])('%s times %s is %s', (from, factor, to) => expect(scaleAmount(from, factor)).toBe(to))
})

describe('names and headings', () => {
  const names = readNames('2 teaspoons Old Bay seasoning\nAdd the Parmesan and more Old Bay.\n1 cup Rice\nBoil the rice.')
  it('keeps capitals only for names the recipe itself writes that way', () => {
    expect(tidyFood('old bay seasoning', names)).toBe('Old Bay seasoning')
    expect(tidyFood('Rice', names)).toBe('rice')
    expect(tidyHeading('FOR THE OLD BAY BUTTER:', names)).toBe('Old Bay butter')
    expect(tidyHeading('Rest and Serve', names)).toBe('Rest and serve')
    expect(tidyHeading('for serving', names)).toBe('For serving')
  })
})

describe('times and tools', () => {
  it.each([
    ['90 min to 2 hr 30 min', '1½ to 2½ hours'], ['90 to 150 minutes', '1½ to 2½ hours'], ['10–15 min', '10 to 15 min'], ['30 to 35 min', '30 to 35 min'],
    ['2½ hours', '2½ hours'], ['1½ to 2½ hours', '1½ to 2½ hours'], ['1 hr', '1 hour'], ['1 hour 30 minutes', '1½ hours'], ['1 hr 20 min', '1 hr 20 min'], ['8 min a batch', '8 min a batch'],
    ['10 minutes', '10 min'], ['30 seconds', '30 seconds'], ['3 days', '3 days'], ['overnight', 'overnight'], ['1 to 2 hours', '1 to 2 hours'], ['45 min to 1 hour', '45 to 60 min'], ['', ''],
  ])('%s is %s', (from, to) => expect(tidyTime(from)).toBe(to))
  it('writes tools as part of a sentence', () => {
    expect(['Large bowl', 'Dutch oven', 'dutch oven', 'blender', 'KitchenAid mixer'].map(tidyTool)).toEqual(['large bowl', 'Dutch oven', 'Dutch oven', 'blender', 'KitchenAid mixer'])
  })
  it('does not take a heading for names', () => {
    const found = readNames('Make-Ahead, Freezing, and Notes\nMake Ahead, Freezing: chill it.\n1 cup Old Bay')
    expect(tidyHeading('Make-Ahead, Freezing', found)).toBe('Make-ahead, freezing')
  })
})
