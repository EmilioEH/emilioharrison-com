import { describe, expect, it } from 'vitest'
import type { IngredientItem } from '@emilio/culinary'
import { asCleanedUp } from './clean-up'
import type { SavedRecipe } from './evidence'
import { checkRecipe } from './find'
import { cleanedUp, madeUpRecipe, type MadeUp } from './made-up-recipes'

const check = (recipe: MadeUp, webLines?: string[]) => checkRecipe(madeUpRecipe(recipe), 'v1', webLines).view
const only = (recipe: MadeUp, webLines?: string[]) => check(recipe, webLines).findings[0]

describe('the clean-up as it ran', () => {
  it.each([
    ['1 1/2 pounds beef', '1/2 pounds beef'],
    ['1 1/4 cups flour', '1/4 cups flour'],
    ['2 2/3 cups flour', '2/3 cups flour'],
    ['1 14-ounce can tomatoes', '14-ounce can tomatoes'],
    ['2 28-ounce cans tomatoes', '28-ounce cans tomatoes'],
    ['1 cup milk plus 1 cup cream', '1 cup cream'],
    ['1½ pounds beef', '1½ pounds beef'],
    ['2 1/2 cups flour', '2 1/2 cups flour'],
    ['1.5 pounds beef', '1.5 pounds beef'],
    ['¼ cup ¼ cup oil', '¼ cup oil'],
  ])('%s', (before, after) => expect(asCleanedUp(before)).toBe(after))
})

describe('a lost first number', () => {
  it('is sure when the shopping details still have it', () => {
    const finding = only({ lines: ['1 1/2 lb beef chuck'], shopping: [[1.5, 'pound', 'beef chuck']] })
    expect(finding).toMatchObject({ level: 'sure', food: 'beef chuck', now: '½ lb', was: '1½ lbs' })
    expect(finding.reasons).toEqual(['The shopping details saved with this recipe say 1½ lbs.'])
  })

  it('is right, and not listed, when the shopping details say 1/2 too', () => {
    const view = check({ lines: ['1/2 lb beef chuck'], shopping: [[0.5, 'lb', 'beef chuck']] })
    expect(view).toMatchObject({ findings: [], right: 1 })
  })

  it('is sure when a step has the whole amount', () => {
    const finding = only({
      lines: ['1 1/2 lb Brussels sprouts', '2 tbsp olive oil'],
      steps: ['Heat the oven. Toss 1 1/2 pounds Brussels sprouts with the oil.'],
    })
    expect(finding.level).toBe('sure')
    expect(finding.reasons).toEqual(['A step says “Toss 1 1/2 pounds Brussels sprouts with the oil.”'])
  })

  it('is likely when one step uses more than the list has', () => {
    const finding = only({ lines: ['1 1/2 tsp ground cumin'], steps: ['Stir in 1 teaspoon ground cumin.'] })
    expect(finding.level).toBe('likely')
  })

  it('is likely from "1/2 pounds" alone, and probably right from "1/2 pound"', () => {
    expect(only({ lines: ['1 1/2 pounds beef', '1 cup rice'] })).toMatchObject({ level: 'likely' })
    const fits = check({ lines: ['1/2 pound beef', '1 cup rice'] })
    expect(fits).toMatchObject({ findings: [{ level: 'unclear', fits: true }], right: 0 })
  })

  it('does not trust the plural in a recipe that writes everything that way', () => {
    expect(only({ lines: ['1/2 teaspoons salt', '3/4 cups milk'] })).toMatchObject({ level: 'unclear' })
    const view = check({
      lines: ['1/2 teaspoons salt', '1/4 teaspoons pepper'],
      shopping: [[0.5, 'teaspoons', 'salt']],
    })
    expect(view.right).toBe(1)
    expect(view.findings).toMatchObject([{ food: 'pepper', level: 'unclear' }])
  })

  it('works back from a weight in the same line', () => {
    expect(only({ lines: ['1 1/2 lb (680 g) beef'] })).toMatchObject({ level: 'sure' })
    expect(check({ lines: ['1/2 lb (225 g) beef'] })).toMatchObject({ findings: [], right: 1 })
    expect(only({ lines: ['1 1/2 cups (190 g) all-purpose flour'] })).toMatchObject({ level: 'sure' })
    expect(check({ lines: ['1/2 cup (65 g) all-purpose flour'] })).toMatchObject({ findings: [], right: 1 })
  })

  it('uses a copy from before the clean-up, and no copy from after it', () => {
    const lines = ['1 1/2 tsp salt']
    expect(only({ lines, olderCopy: ['1 1/2 tsp salt'] }).level).toBe('sure')
    expect(only({ lines, olderCopy: ['1/2 tsp salt'], copiedAt: '2026-12-15T00:00:00.000Z' }).level).toBe('unclear')
  })

  it('says it can’t tell when nothing shows it, and asks the web page', () => {
    const recipe: MadeUp = { lines: ['1 1/2 tsp salt'], extra: { sourceUrl: 'https://example.com/soup' } }
    expect(only(recipe)).toMatchObject({ level: 'unclear', reasons: [], askWeb: true })
    expect(only(recipe, ['1 ½ tsp salt, divided'])).toMatchObject({ level: 'sure', askWeb: false })
    expect(check(recipe, ['½ tsp salt'])).toMatchObject({ findings: [], right: 1 })
    expect(only(recipe, ['2 cups water'])).toMatchObject({ level: 'unclear', askWeb: false })
  })

  it('is likely when a step says so and the shopping details don’t', () => {
    const finding = only({
      lines: ['1 1/2 tsp salt'],
      shopping: [[0.5, 'tsp', 'salt']],
      steps: ['Add 1 1/2 tsp salt.'],
    })
    expect(finding.level).toBe('likely')
    expect(finding.reasons).toHaveLength(2)
  })

  it('believes a step that uses more than the list has over the shopping details', () => {
    const finding = only({
      lines: ['1 1/2 teaspoons table salt, divided', '1 tablespoon chili powder'].map((line) => line.replace('teaspoons', 'teaspoon')),
      shopping: [[0.5, 'tsp', 'table salt']],
      steps: ['Combine chili powder and remaining 1 teaspoon salt in bowl.'],
    })
    expect(finding).toMatchObject({ level: 'likely', now: '½ tsp', was: '1½ tsp' })
  })

  it('does not mix up two lines of the same food', () => {
    const view = check({
      lines: ['1/2 tsp salt', '1½ tsp salt'],
      shopping: [[0.5, 'tsp', 'salt'], [1.5, 'tsp', 'salt']],
      steps: ['Add 1 1/2 tsp salt.'],
    })
    expect(view.findings).toMatchObject([{ level: 'unclear', reasons: [] }])
  })

  it('counts the rare ones without listing them', () => {
    expect(check({ lines: ['3/4 tsp salt', '2/3 c milk'] })).toMatchObject({ findings: [], rare: 2 })
    expect(only({ lines: ['2 2/3 cups milk'], shopping: [[2.67, 'cups', 'milk']] })).toMatchObject({
      level: 'sure',
      was: '2⅔ cups',
    })
  })
})

describe('what a person needs to compare', () => {
  it('has the saved line and the steps that name the food', () => {
    const finding = only({
      lines: ['1 1/2 teaspoons ground cumin'],
      steps: ['Heat the ground beef.', 'Add the cumin.', 'Serve.'],
    })
    expect(finding).toMatchObject({ line: '1/2 teaspoons ground cumin', steps: ['Step 2: Add the cumin.'] })
  })
})

describe('foods with nearly the same name', () => {
  it('does not take brown sugar for sugar', () => {
    const view = check({
      lines: ['1/2 cup sugar', '1 1/2 cup brown sugar'],
      shopping: [[1.5, 'cup', 'brown sugar']],
    })
    expect(view.findings).toMatchObject([
      { food: 'sugar', level: 'unclear', reasons: [] },
      { food: 'brown sugar', level: 'sure' },
    ])
  })

  it('takes a looser name only as a hint', () => {
    expect(only({ lines: ['1 1/2 lb beef chuck'], shopping: [[1.5, 'lb', 'chuck']] }).level).toBe('likely')
  })
})

describe('a lost number of cans', () => {
  it('finds the count, and leaves a 1-inch piece alone', () => {
    expect(only({ lines: ['1 14-ounce can diced tomatoes'] })).toMatchObject({
      level: 'likely',
      food: 'diced tomatoes',
      now: '14-ounce can diced tomatoes',
      was: '1 14-ounce can diced tomatoes',
    })
    expect(only({ lines: ['2 28-ounce cans tomatoes'] })).toMatchObject({ level: 'likely' })
    expect(only({ lines: ['4 4-ounce salmon fillets'] })).toMatchObject({ level: 'likely' })
    expect(
      check({ lines: ['1 1-inch piece ginger', '28-ounce can tomatoes', '12 ounces spaghetti', '8-ounce steak'] }).findings,
    ).toEqual([])
  })

  it('leaves ordinary weights alone', () => {
    const lines = ['3 pounds pork chops', '4 lb chicken thighs', '8 oz chicken breasts', '2 1/2 pounds beef']
    expect(check({ lines }).findings).toEqual([])
  })

  it('finds other ways to write a size', () => {
    for (const line of ['1 15oz can chickpeas', '1 14 1/2-ounce can tomatoes', '1 10 3/4-ounce can soup', '4 4 oz salmon fillets']) {
      expect(only({ lines: [line] })).toMatchObject({ level: 'likely', was: line })
    }
  })

  it('is sure when the shopping details have the cans', () => {
    const finding = only({ lines: ['1 14-ounce can beans'], shopping: [[1, 'can', 'beans']] })
    expect(finding.level).toBe('sure')
  })
})

describe('other amounts', () => {
  it('finds "1-1/2" and "1 and 1/2", which were read as 1, also in newer recipes', () => {
    for (const line of ['1-1/2 pounds beef', '1 and 1/2 pounds beef']) {
      const row = { name: 'beef', amount: '1 lb', quantity: 1, unit: 'lb', original: line }
      const view = check({ rows: [row], extra: { createdAt: '2026-11-01T00:00:00.000Z' } })
      expect(view.findings).toMatchObject([{ level: 'sure', now: '1 lb', was: '1½ lbs' }])
    }
  })

  it('does not turn a count and a size into one number', () => {
    const row = (line: string) => ({ name: 'x', amount: line[0], quantity: Number(line[0]), original: line })
    expect(check({ rows: [row('4 - 1/2 inch thick pork chops'), row('2 - 1/2 pound lobsters')] }).findings).toEqual([])
    expect(only({ rows: [row('2-1/2 pound lobsters')] })).toMatchObject({ level: 'likely' })
  })

  it('names the lines it can’t read', () => {
    const row = { name: '⁄2 cups flour', amount: '1', quantity: 1, original: '1⁄2 cups flour' }
    expect(check({ rows: [row] })).toMatchObject({ findings: [], unread: ['1⁄2 cups flour'] })
  })

  it('finds a line that lost its first half', () => {
    const finding = only({ lines: ['1 cup milk plus 1 cup cream'], olderCopy: ['1 cup milk plus 1 cup cream'] })
    expect(finding).toMatchObject({ level: 'sure', now: '1 cup cream', was: '1 cup milk plus 1 cup cream' })
    expect(check({ lines: ['¼ cup ¼ cup oil'], olderCopy: ['¼ cup ¼ cup oil'] }).findings).toEqual([])
  })

  it('leaves alone what the clean-up never ran on, and what somebody changed since', () => {
    const newer = check({ lines: ['1/2 pounds beef'], extra: { createdAt: '2026-11-01T00:00:00.000Z' } })
    expect(newer).toMatchObject({ findings: [], right: 0, isNewer: true })
    const [row] = cleanedUp(['1 1/2 pounds beef'])
    expect(check({ rows: [{ ...row, amount: '1½ lb', quantity: 1.5 }] }).findings).toEqual([])
  })

  it('checks a recipe that was edited in Our Table after the clean-up', () => {
    const row: IngredientItem = { id: 'ing-1', name: 'beef', amount: '½ lb', quantity: 0.5, unit: 'lb', original: '½ lb beef' }
    expect(only({ rows: [row], shopping: [[1.5, 'lb', 'beef']] })).toMatchObject({ level: 'sure', was: '1½ lbs' })
  })

  it('copes with old or broken records', () => {
    const broken = { id: 'x', title: '', ingredients: ['1/2 cup milk', null, { name: 'salt' }], steps: null }
    expect(() => checkRecipe(broken as unknown as SavedRecipe, 'v')).not.toThrow()
    expect(checkRecipe({ id: 'y', title: 'No list' }, 'v').view.findings).toEqual([])
  })
})
