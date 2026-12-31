import { describe, expect, it } from 'vitest'
import { readNames, scaleAmount, tidyAmount, tidyFood, tidyHeading } from './format-text'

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
