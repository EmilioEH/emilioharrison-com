import { describe, expect, it } from 'vitest'
import { ingredientFromLine, parseIngredientLine, withMeasuredIngredients } from './ingredient-parse'

describe('a whole number joined to a fraction', () => {
  it.each([
    ['1-1/2 pounds beef', 1.5, 'lb', 'beef'],
    ['1–1/2 cups flour', 1.5, 'cup', 'flour'],
    ['1 - 1/2 cups flour', 1.5, 'cup', 'flour'],
    ['1 and 1/2 cups flour', 1.5, 'cup', 'flour'],
    ['1 & 1/4 tsp salt', 1.25, 'tsp', 'salt'],
    ['2-3/4 cups stock', 2.75, 'cup', 'stock'],
    ['1-½ cups milk', 1.5, 'cup', 'milk'],
    ['1 1⁄2 cups milk', 1.5, 'cup', 'milk'],
    ['1 1/2 cups milk', 1.5, 'cup', 'milk'],
    ['1½ cups milk', 1.5, 'cup', 'milk'],
    ['1-1/2 to 2 pounds beef', 1.5, 'lb', 'beef'],
    ['1/2 cup milk', 0.5, 'cup', 'milk'],
  ])('%s', (line, quantity, unit, name) => {
    expect(parseIngredientLine(line)).toMatchObject({ quantity, unit, name })
  })

  it('still reads a range as its low end', () => {
    expect(parseIngredientLine('1-2 cups water')).toMatchObject({ quantity: 1, name: 'water' })
    expect(parseIngredientLine('4 - 6 cloves garlic')).toMatchObject({ quantity: 4, name: 'garlic' })
    expect(parseIngredientLine('2 - 2 1/2 cups water')).toMatchObject({ quantity: 2, name: 'water' })
    expect(parseIngredientLine('1 to 1-1/2 pounds beef')).toMatchObject({ quantity: 1, name: 'beef' })
    expect(parseIngredientLine('1/2 to 2 pounds beef')).toMatchObject({ quantity: 0.5, name: 'beef' })
  })

  it('does not add a size to a count', () => {
    expect(parseIngredientLine('4 - 1/2 inch thick pork chops').quantity).toBe(4)
    expect(parseIngredientLine('2 - 1/2 pound lobsters').quantity).toBe(2)
    expect(parseIngredientLine('1 - 1/4 ounce envelope active dry yeast').quantity).toBe(1)
  })

  it('leaves two foods joined by "and" alone', () => {
    expect(parseIngredientLine('1 and only onion')).toMatchObject({ quantity: 1 })
  })

  it('keeps the printed line and writes a clean amount', () => {
    expect(ingredientFromLine('1-1/2 pounds beef')).toMatchObject({
      amount: '1½ lbs',
      original: '1-1/2 pounds beef',
    })
    expect(withMeasuredIngredients([{ name: 'beef', amount: '1-1/2 lb' }])[0]).toMatchObject({
      quantity: 1.5,
      unit: 'lb',
    })
  })
})
