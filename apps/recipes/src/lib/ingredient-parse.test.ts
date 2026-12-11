import { describe, it, expect } from 'vitest'
import type { Ingredient } from './types'
import {
  parseIngredientLine,
  reconstructIngredientLine,
  splitNameAndPrep,
  ingredientFromLine,
  amountMeasure,
  withMeasuredIngredients,
} from './ingredient-parse'

describe('parseIngredientLine', () => {
  it('reads a plain measurement', () => {
    expect(parseIngredientLine('2 tablespoons olive oil')).toMatchObject({
      quantity: 2,
      unit: 'tbsp',
      name: 'olive oil',
      original: '2 tablespoons olive oil',
    })
  })

  it('reads fractions in every spelling the cookbooks use', () => {
    expect(parseIngredientLine('1/2 cup milk')).toMatchObject({ quantity: 0.5, unit: 'cup' })
    expect(parseIngredientLine('½ cup milk')).toMatchObject({ quantity: 0.5, unit: 'cup' })
    expect(parseIngredientLine('1 1/2 cups milk')).toMatchObject({ quantity: 1.5, unit: 'cup' })
    expect(parseIngredientLine('1½ cups milk')).toMatchObject({ quantity: 1.5, unit: 'cup' })
    expect(parseIngredientLine('2.5 cups milk')).toMatchObject({ quantity: 2.5, unit: 'cup' })
  })

  it('collapses a range to its low end', () => {
    expect(parseIngredientLine('3 to 4 cloves garlic')).toMatchObject({
      quantity: 3,
      unit: 'clove',
    })
    expect(parseIngredientLine('4-6 chicken thighs')).toMatchObject({ quantity: 4 })
  })

  it('reads a range whose upper bound is a mixed number', () => {
    // "1 to 1 1/2 lb carrots" read only the leading 1 and left "to 1 1/2 lb" in the name.
    expect(parseIngredientLine('1 to 1 1/2 lb (450-680g) carrots')).toMatchObject({
      quantity: 1,
      unit: 'lb',
      name: 'carrots',
    })
  })

  it('adds a measure the page joins with a plus', () => {
    // "2 tbsp + 2 tsp" — both parts are printed, so adding them is arithmetic, not invention.
    // Dropping the second silently understated the amount.
    expect(parseIngredientLine('2 tbsp + 2 tsp (40ml) fresh orange juice')).toMatchObject({
      quantity: 2.667,
      unit: 'tbsp',
      name: 'fresh orange juice',
    })
  })

  it('does not mistake a size description for a range', () => {
    // "1 to 1½ inches thick" describes the cut, not how many pork chops to buy.
    const parsed = parseIngredientLine('4 pork chops, 1 to 1½ inches thick')
    expect(parsed.quantity).toBe(4)
    expect(parsed.name).toContain('pork chops')
  })

  it('moves preparation out of the name and leaves the ingredient alone', () => {
    expect(parseIngredientLine('2 cloves garlic, minced')).toMatchObject({
      quantity: 2,
      unit: 'clove',
      name: 'garlic',
      prep: 'minced',
    })
  })

  it('keeps variety words, which change what the ingredient weighs', () => {
    // The weight table depends on these staying distinct — kosher salt is about half the density
    // of table salt, and all-purpose flour is not bread flour.
    expect(parseIngredientLine('1 teaspoon kosher salt').name).toBe('kosher salt')
    expect(parseIngredientLine('2 cups all-purpose flour').name).toBe('all-purpose flour')
    expect(parseIngredientLine('1 cup granulated sugar').name).toBe('granulated sugar')
    expect(parseIngredientLine('4 ounces unsalted butter').name).toBe('unsalted butter')
  })

  it('keeps the size adjective the page printed', () => {
    // "1 medium onion" must not become "1 onion" — the shopper is told which onion to pick up.
    expect(parseIngredientLine('1 medium onion').name).toBe('medium onion')
    expect(parseIngredientLine('1 small red onion').name).toBe('small red onion')
  })

  it('files a bracketed conversion as a note instead of the unit', () => {
    // The removed styling rule jammed these into the unit field: "cup (226g)".
    expect(parseIngredientLine('1 cup (4 oz / 113g) sharp Cheddar cheese')).toMatchObject({
      quantity: 1,
      unit: 'cup',
      name: 'sharp Cheddar cheese',
      note: '4 oz / 113g',
    })
  })

  it('reads a package size in both the bracketed and bare forms', () => {
    expect(parseIngredientLine('1 (15-ounce) can chickpeas')).toMatchObject({
      quantity: 1,
      unit: 'can',
      name: 'chickpeas',
      note: '15-ounce',
    })
    expect(parseIngredientLine('One 14.5-ounce can black beans')).toMatchObject({
      quantity: 1,
      unit: 'can',
      name: 'black beans',
    })
  })

  it('moves a prep clause printed between the measure and the ingredient', () => {
    // Removing the bracket leaves the line starting at its comma, with the prep in front of the
    // ingredient: the row read ", divided shredded mozzarella" with the comma still attached.
    expect(
      parseIngredientLine('1 cup (about 4 ounces), divided shredded part-skim mozzarella cheese'),
    ).toMatchObject({
      quantity: 1,
      unit: 'cup',
      name: 'shredded part-skim mozzarella cheese',
      prep: 'divided',
    })
    expect(
      parseIngredientLine('1 (18-ounce) tube, cut into 24 slices cooked polenta'),
    ).toMatchObject({
      unit: 'tube',
      name: 'cooked polenta',
      prep: 'cut into 24 slices',
    })
  })

  it('leaves a leading preparation word the page put in the name', () => {
    // Only a clause the page separated with a comma moves. "1½ cups chopped onion" is how the
    // book wrote it, and "chopped onion" is the thing being measured.
    expect(parseIngredientLine('1½ cups chopped onion').name).toBe('chopped onion')
  })

  it('files a restated measure as a note but keeps an additive one', () => {
    // Books that print weight and volume put them back to back. The second only restates the
    // first when it cannot be an addition to it — a different family, or the same size twice.
    expect(parseIngredientLine('170g 6 ounces white chocolate')).toMatchObject({
      quantity: 170,
      unit: 'g',
      name: 'white chocolate',
      note: '6 ounces',
    })
    expect(parseIngredientLine('5.6 oz 1¾ cups all-purpose flour')).toMatchObject({
      quantity: 5.6,
      unit: 'oz',
      name: 'all-purpose flour',
    })
    // "1 lb 2 oz" is a pound PLUS two ounces. Dropping the ounces would understate it by an
    // eighth, so the second measure stays visible.
    expect(parseIngredientLine('1 lb 2 oz Spaghetti').name).toContain('2 oz')
  })

  it('reads a package size that is followed by its metric equivalent', () => {
    expect(parseIngredientLine('One 7 oz (200 g) can diced green chiles')).toMatchObject({
      quantity: 1,
      unit: 'can',
      name: 'diced green chiles',
    })
  })

  it('reads a unit that is followed by a comma', () => {
    // "1/2 teaspoon, plus more to taste Table salt" — an unmatched "teaspoon," stayed in the name,
    // and the greedy "plus more…" prep rule then swallowed the salt, leaving a row whose name was
    // the word "teaspoon". Nine ingredients in the library have this shape.
    expect(parseIngredientLine('1/2 teaspoon, plus more to taste Table salt')).toMatchObject({
      quantity: 0.5,
      unit: 'tsp',
      name: 'Table salt',
      prep: 'plus more to taste',
    })
    expect(parseIngredientLine('1 1/2 cups, plus more reserved pasta water')).toMatchObject({
      quantity: 1.5,
      unit: 'cup',
      name: 'reserved pasta water',
    })
  })

  it('reads a US unit printed with its metric restatement', () => {
    // "½ cup/30 grams flour" — both name the same amount, so the second is a note. Left unhandled
    // this put "cup/30 grams" into the ingredient name and left the row with no unit at all.
    expect(parseIngredientLine('½ cup/30 grams unbleached white flour')).toMatchObject({
      quantity: 0.5,
      unit: 'cup',
      name: 'unbleached white flour',
      note: '30 grams',
    })
    expect(parseIngredientLine('6 cups/1.4 liters chicken stock')).toMatchObject({
      quantity: 6,
      unit: 'cup',
      name: 'chicken stock',
    })
  })

  it('files a bracketed preparation as prep, not as a note', () => {
    expect(parseIngredientLine('½ cup (packed) light brown sugar')).toMatchObject({
      quantity: 0.5,
      unit: 'cup',
      name: 'light brown sugar',
      prep: 'packed',
    })
  })

  it('keeps the hedge the page printed', () => {
    const parsed = parseIngredientLine('Scant 1 cup (120 grams) pecans')
    expect(parsed.quantity).toBe(1)
    expect(parsed.name).toBe('pecans')
    expect(parsed.note).toContain('Scant')
  })

  it('reads imprecise amounts without inventing a number', () => {
    const pinch = parseIngredientLine('Pinch white pepper')
    expect(pinch.unit).toBe('pinch')
    expect(pinch.quantity).toBeUndefined()
    expect(pinch.name).toBe('white pepper')
  })

  it('moves a leading qualifier out of the ingredient name', () => {
    expect(parseIngredientLine('to taste Salt')).toMatchObject({ unit: 'to_taste', name: 'Salt' })
    expect(parseIngredientLine('for dusting confectioners’ sugar')).toMatchObject({
      name: 'confectioners’ sugar',
      prep: 'for dusting',
    })
  })

  it('leaves a line it cannot read confidently without a quantity', () => {
    // A missing quantity is recoverable; an invented one is a silent error in a shopping list.
    const parsed = parseIngredientLine('Guacamole, for serving')
    expect(parsed.quantity).toBeUndefined()
    expect(parsed.name).toBe('Guacamole')
  })

  it('never invents a quantity from an article', () => {
    expect(parseIngredientLine('a grating of fresh nutmeg').quantity).toBeUndefined()
  })

  it('always keeps the printed line verbatim', () => {
    const line = '1 pound Yukon Gold potatoes, unpeeled, halved lengthwise'
    expect(parseIngredientLine(line).original).toBe(line)
  })

  it('strips control characters that survived OCR', () => {
    expect(parseIngredientLine('1 cup \b\b flour').name).toBe('flour')
  })

  it('handles an empty line', () => {
    expect(parseIngredientLine('')).toEqual({ original: '', name: '' })
  })
})

describe('splitNameAndPrep', () => {
  it('stops at the first clause that is not preparation', () => {
    // Scanning from the end must not eat the middle of a name.
    expect(splitNameAndPrep('chicken, breast side up, trimmed')).toEqual({
      name: 'chicken, breast side up',
      prep: 'trimmed',
    })
  })

  it('takes several trailing prep clauses together', () => {
    expect(splitNameAndPrep('kosher salt, divided, plus more as needed')).toEqual({
      name: 'kosher salt',
      prep: 'divided, plus more as needed',
    })
  })

  it('never returns an empty name', () => {
    expect(splitNameAndPrep('divided, minced').name).toBeTruthy()
  })
})

describe('reconstructIngredientLine', () => {
  it('joins the stored amount and name', () => {
    expect(reconstructIngredientLine({ amount: '2 tbsp', name: 'olive oil' })).toBe(
      '2 tbsp olive oil',
    )
  })

  it('does not repeat an amount the name already carries', () => {
    expect(reconstructIngredientLine({ amount: '1 pound', name: '1 pound carrots, peeled' })).toBe(
      '1 pound carrots, peeled',
    )
  })

  it('removes a measurement the stored name wrote twice', () => {
    expect(
      reconstructIngredientLine({ amount: '', name: '¼ cup ¼ cup extra-virgin olive oil' }),
    ).toBe('¼ cup extra-virgin olive oil')
    expect(
      reconstructIngredientLine({
        amount: '',
        name: '1 fennel bulb 1 fennel bulb, stalks discarded',
      }),
    ).toBe('1 fennel bulb, stalks discarded')
  })

  it('removes a repeat whose first copy picked up an extra word', () => {
    expect(
      reconstructIngredientLine({
        amount: '',
        name: '4 (12-ounce) chops 4 (12-ounce) bone-in pork rib chops',
      }),
    ).toBe('4 (12-ounce) bone-in pork rib chops')
  })

  it('prefers the preserved printed line once one exists', () => {
    // What makes re-running safe: a parser fix applies to the original text, not to whatever the
    // previous run left in `amount` and `name`.
    expect(
      reconstructIngredientLine({
        amount: '½ tsp',
        name: 'teaspoon',
        original: '1/2 teaspoon, plus more to taste Table salt',
      }),
    ).toBe('1/2 teaspoon, plus more to taste Table salt')
  })

  it('does not treat a genuinely repeated number as a duplicate', () => {
    // "2 eggs, 2 yolks" repeats the 2 but says two different things.
    expect(reconstructIngredientLine({ amount: '', name: '2 eggs, 2 yolks' })).toBe(
      '2 eggs, 2 yolks',
    )
  })
})

describe('ingredientFromLine', () => {
  it('produces the stored shape with numeric fields and the printed line', () => {
    expect(ingredientFromLine('1½ cups all-purpose flour')).toMatchObject({
      name: 'all-purpose flour',
      amount: '1½ cups',
      quantity: 1.5,
      unit: 'cup',
      original: '1½ cups all-purpose flour',
    })
  })

  it('never puts the count inside the name', () => {
    const carrot = ingredientFromLine('1 carrot')
    expect(carrot.name).toBe('carrot')
    expect(carrot.quantity).toBe(1)
  })
})

describe('amountMeasure', () => {
  it('reads quantity and unit from an amount typed on its own', () => {
    expect(amountMeasure('2 tbsp')).toEqual({ quantity: 2, unit: 'tbsp' })
    expect(amountMeasure('3')).toEqual({ quantity: 3 })
    expect(amountMeasure('')).toEqual({})
  })
})

describe('withMeasuredIngredients', () => {
  it('fills quantity and unit from a clean amount', () => {
    const [ing] = withMeasuredIngredients([{ name: 'milk', amount: '1½ cups' }])
    expect(ing).toMatchObject({ name: 'milk', amount: '1½ cups', quantity: 1.5, unit: 'cup' })
  })

  it('keeps the package size as a note', () => {
    const [ing] = withMeasuredIngredients<Ingredient>([
      { name: 'tomatoes', amount: '1 (15-ounce) can' },
    ])
    expect(ing.quantity).toBe(1)
    expect(ing.unit).toBe('can')
    expect(ing.note).toBeTruthy()
  })

  it('leaves amounts it cannot read in full alone', () => {
    const input = [
      { name: 'eggs', amount: '2 large' },
      { name: 'salt', amount: 'to taste' },
      { name: 'oil', amount: '' },
    ]
    expect(withMeasuredIngredients(input)).toEqual(input)
  })

  it('never overwrites an ingredient that already has a quantity', () => {
    const ing = { name: 'butter', amount: '3 tbsp', quantity: 2, unit: 'tbsp' }
    expect(withMeasuredIngredients([ing])[0]).toBe(ing)
  })

  it('passes undefined through', () => {
    expect(withMeasuredIngredients(undefined)).toBeUndefined()
  })
})
