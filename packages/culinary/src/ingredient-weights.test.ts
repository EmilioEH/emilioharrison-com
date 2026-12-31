import { describe, expect, it } from 'vitest'
import { FOOD_WEIGHTS } from './food-weights'
import { findFoodWeight, gramsForIngredient, gramsPerCup, weightText } from './ingredient-weights'

const food = (name: string) => findFoodWeight(name)?.name

describe('the list of foods', () => {
  it('finds every food by every name it has', () => {
    const wrong = FOOD_WEIGHTS.flatMap((entry) =>
      [entry.name, ...(entry.other ?? [])].filter((name) => findFoodWeight(name) !== entry),
    )
    expect(wrong).toEqual([])
  })

  it('has a source and a sensible weight for each', () => {
    for (const { name, source, cup, each, per } of FOOD_WEIGHTS) {
      expect(source, name).not.toBe('')
      expect(cup ?? each ?? per, name).toBeDefined()
      if (cup) expect(cup > 5 && cup < 350, name).toBe(true)
    }
  })

  it.each([
    ['peanuts', 146],
    ['long grain white rice', 185],
    ['cooked long grain white rice', 158],
    ['chicken or ham broth', 249],
    ['tomatoes', 180],
    ['crushed tomatoes', 242],
    ['panko breadcrumbs', 50],
    ['cooked chicken', 140],
    ['frozen peas', 134],
    ['sharp cheddar', 113],
    ['flour', 125],
  ])('weighs a cup of %s as %d g', (name, grams) => {
    expect(gramsPerCup(name)).toBe(grams)
  })
})

describe('matching names', () => {
  it.each([
    ['bread crumbs', 'bread crumb'],
    ['breadcrumbs', 'bread crumb'],
    ['green onions', 'scallion'],
    ['garbanzo beans, cooked', undefined],
    ['confectioners’ sugar', 'powdered sugar'],
    ['jalapeños', 'jalapeno'],
    ['chile powder', 'chili powder'],
    ['freshly grated Parmigiano-Reggiano', 'parmesan'],
    ['good-quality extra-virgin olive oil', 'olive oil'],
    ['red or yellow bell pepper', 'bell pepper'],
    ['kale or spinach', 'kale'],
    ['tomato or marinara sauce', 'tomato sauce'],
    ['beef or chicken broth', 'beef broth'],
    ['crushed red pepper flakes', 'cayenne pepper'],
    ['fresh breadcrumbs', 'soft bread crumb'],
    ['fresh coriander', 'cilantro'],
  ])('reads "%s" as %s', (name, wanted) => {
    expect(food(name)).toBe(wanted)
  })

  it.each([
    ['garlic powder', 'garlic'],
    ['onion powder', 'onion'],
    ['ground ginger', 'ginger'],
    ['dried thyme', 'thyme'],
    ['cooked rice', 'long grain rice'],
    ['ground almonds', 'almond'],
    ['whipped cream', 'heavy cream'],
    ['peanut butter', 'peanut'],
    ['almond milk', 'almond'],
    ['tomato paste', 'tomato'],
    ['sun-dried tomatoes', 'tomato'],
    ['chicken bouillon', 'chicken broth'],
    ['cornflour', 'cornstarch'],
    ['dry mustard', 'mustard'],
    ['hot red pepper', 'bell pepper'],
    ['butter lettuce', 'butter'],
    ['celery salt', 'salt'],
    ['frozen spinach', 'spinach'],
    ['cauliflower rice', 'cauliflower'],
    ['coconut', 'coconut milk'],
    ['garlc', 'garlic'],
  ])('never gives "%s" the weight of %s', (name, other) => {
    expect(food(name)).not.toBe(other)
  })

  it.each(['chicken', 'chicken bouillon', 'cornflour', 'dry mustard', 'whipped cream', 'black beans', 'Old Bay seasoning', 'orzo', 'cheese', 'garlc'])(
    'leaves "%s" blank',
    (name) => {
      expect(gramsPerCup(name)).toBeUndefined()
    },
  )
})

describe('weightText', () => {
  it.each([
    ['carrots', '1 cup', 'grated', '110 g'],
    ['carrots', '1 cup', 'chopped', '130 g'],
    ['kosher salt', '1 tbsp', '', '8 g'],
    ['Morton kosher salt', '1 tbsp', '', '14 g'],
    ['salt', '1 tbsp', '', '18 g'],
    ['pepper', '½ plus ⅛ tsp', '', '1 g'],
    ['flour', '1 cup plus 2 tbsp', '', '140 g'],
    ['olive oil', '2 to 3 tbsp', '', '27 to 41 g'],
    ['beef chuck', '3 lb', '', '1360 g'],
    ['chickpeas', '1 (15-oz) can', '', '425 g'],
    ['salmon fillets', '4 (6-oz)', '', '680 g'],
    ['butter', '1 stick', '', '115 g'],
  ])('%s, %s %s', (name, amount, state, wanted) => {
    expect(weightText(name, amount, state)).toBe(wanted)
  })

  it.each([
    ['yellow onion', '1', 'about 110 g'],
    ['red onions', '2 large', 'about 300 g'],
    ['medium onion', '½', 'about 55 g'],
    ['garlic', '4 cloves', 'about 12 g'],
    ['garlic cloves', '3 to 4', 'about 9 to 12 g'],
    ['celery', '2 stalks', 'about 80 g'],
    ['celery ribs', '2', 'about 80 g'],
    ['eggs', '2', 'about 100 g'],
    ['large eggs', '2', 'about 100 g'],
    ['medium eggs', '3', 'about 130 g'],
    ['egg yolk', '1', 'about 17 g'],
    ['cauliflower', '1 large head', 'about 840 g'],
    ['puff pastry', '1 sheet', 'about 245 g'],
    ['bacon', '3 slices', 'about 84 g'],
  ])('gives counted %s (%s) an average', (name, amount, wanted) => {
    expect(weightText(name, amount)).toBe(wanted)
  })

  it.each([
    ['chicken breasts', '4'],
    ['lemons', '2'],
    ['cilantro', '1 bunch'],
    ['diced tomatoes', '1 can'],
    ['garlic', '1 head'],
    ['baby carrots', '10'],
    ['cinnamon stick', '1'],
    ['flour', '250 g'],
    ['salt', ''],
  ])('leaves %s (%s) blank', (name, amount) => {
    expect(weightText(name, amount)).toBeUndefined()
  })
})

it('gramsForIngredient still wants a volume', () => {
  expect(gramsForIngredient('flour', 1, 'cup')).toBe(125)
  expect(gramsForIngredient('flour', 1, 'lb')).toBeNull()
  expect(gramsForIngredient('onion', 1, 'piece')).toBeNull()
})

describe('rough amounts and choices', () => {
  it.each([
    ['water', '~2 cups', 'about 475 g'],
    ['water', 'about 2 cups', 'about 475 g'],
    ['water', 'approx. 2 cups', 'about 475 g'],
    ['chicken, beef, or vegetable broth', '~5 cups', 'about 1245 g'],
    ['chicken, beef or vegetable broth', '1 cup', '250 g'],
    ['onions', '~2', 'about 220 g'],
    ['flour, sugar, or cocoa powder', '1 cup', undefined],
  ])('%s, %s', (name, amount, weight) => expect(weightText(name, amount)).toBe(weight))
})
