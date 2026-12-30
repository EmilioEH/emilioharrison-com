import { describe, expect, it } from 'vitest'
import { addMissingIngredients } from './grocery-coverage'
import type { GroceryItem, IngredientItem, RecipeDoc } from './types'

type Line = string | [amount: string, name: string]

function recipe(id: string, lines: Line[]): RecipeDoc {
  return {
    id,
    title: `${id} title`,
    ingredients: lines.map(
      (line): IngredientItem =>
        typeof line === 'string' ? { name: line, amount: '1 cup' } : { amount: line[0], name: line[1] },
    ),
  }
}

/** A row as the AI returns it: a store name, plus which recipes it says the row is for. */
function row(name: string, recipeIds: string[] = ['soup'], original = '1 cup'): GroceryItem {
  return {
    key: name,
    name,
    displayName: name,
    aisle: 'Produce',
    quantity: 1,
    unit: 'piece',
    family: 'count',
    amountText: '1',
    sourceRecipeIds: recipeIds,
    sourceBreakdown: recipeIds.map((id) => ({
      recipeId: id,
      recipeTitle: `${id} title`,
      amountText: original,
    })),
    isPantryStaple: false,
    pantrySweepReviewed: false,
    isPantrySkipped: false,
    isChecked: false,
    isManual: false,
    isStoreOptimized: true,
    planSignature: 'v1:x',
  }
}

const opts = { householdStaples: ['olive oil'], planSignature: 'v1:x' }

function added(recipes: RecipeDoc[], rows: GroceryItem[], multiplier = 1): string[] {
  const meals = recipes.map((r) => ({ recipe: r, servingsMultiplier: multiplier, isCooked: false }))
  return addMissingIngredients(rows, meals, opts)
    .filter((item) => !rows.some((r) => r.key === item.key))
    .map((item) => `${item.amountText} ${item.displayName}`.trim())
}

describe('addMissingIngredients', () => {
  it('adds back food the AI left off, scaled to the plan and marked with its recipe', () => {
    const soup = recipe('soup', [['2 lb', 'chicken thighs'], ['3', 'carrots'], ['8 oz', 'egg noodles']])
    const result = addMissingIngredients(
      [row('chicken thighs')],
      [{ recipe: soup, servingsMultiplier: 2, isCooked: false }],
      opts,
    )
    expect(result.map((i) => `${i.amountText} ${i.displayName}`)).toEqual([
      '1 chicken thighs',
      '6 carrots',
      '1 lb egg noodles',
    ])
    const noodles = result.find((i) => i.displayName === 'egg noodles')!
    expect(noodles.sourceBreakdown).toEqual([
      { recipeId: 'soup', recipeTitle: 'soup title', amountText: '16 oz' },
    ])
    // Same stamp as the AI's rows, or the app would think the list is out of date forever.
    expect(noodles).toMatchObject({ isStoreOptimized: true, planSignature: 'v1:x', isChecked: false })
  })

  it('changes nothing when everything is there', () => {
    const rows = [row('carrots')]
    expect(
      addMissingIngredients(
        rows,
        [{ recipe: recipe('soup', ['carrots']), servingsMultiplier: 1, isCooked: false }],
        opts,
      ),
    ).toEqual(rows)
  })

  it.each<[recipeSays: string, storeRow: string]>([
    ['carrots, diced', 'carrots'],
    ['garlic cloves, minced', 'garlic'],
    ['fresh lemon juice', 'lemons'],
    ['juice of 1 lime', 'lime'],
    ['lemon zest', 'lemon'],
    ['white or yellow onion', 'yellow onions'],
    ['yellow onion', 'onion'],
    ['unsalted butter', 'butter'],
    ['butter', 'unsalted butter'],
    ['boneless skinless chicken thighs', 'chicken thighs'],
    ['low-sodium chicken stock', 'chicken broth'],
    ['scallions', 'green onions'],
    ['parmesan cheese, grated', 'parmesan'],
    ['Parmigiano-Reggiano', 'parmesan cheese'],
    ['freshly grated Gruyère', 'gruyere cheese'],
    ['heavy cream', 'heavy whipping cream'],
    ['egg yolks', 'eggs'],
    ['fresh thyme sprigs', 'fresh thyme'],
    ['celery ribs', 'celery'],
    ['broccoli florets', 'broccoli'],
    ['jalapeño', 'jalapeno peppers'],
    ['cremini mushrooms', 'cremini'],
    ['penne', 'penne pasta'],
    ['extra-virgin olive oil', 'olive oil'],
    ['ground cumin', 'cumin'],
    ['garbanzo beans', 'chickpeas'],
    ['prawns', 'shrimp'],
    ['red bell pepper', 'bell peppers'],
    ['all-purpose flour', 'flour'],
    ['canned diced tomatoes', 'diced tomatoes'],
    ['half-and-half', 'half and half'],
  ])('knows that "%s" is covered by "%s"', (says, store) => {
    expect(added([recipe('soup', [says])], [row(store)])).toEqual([])
  })

  it.each<[missing: string, others: string[]]>([
    ['chicken broth', ['chicken thighs']],
    ['coconut milk', ['milk']],
    ['milk', ['coconut milk']],
    ['brown sugar', ['sugar']],
    ['almond flour', ['all-purpose flour']],
    ['garlic powder', ['garlic']],
    ['red onion', ['yellow onion']],
    ['cream cheese', ['heavy cream']],
    ['ground beef', ['beef broth']],
    ['dried thyme', ['fresh thyme']],
    ['rice vinegar', ['rice']],
    ['tomato paste', ['tomatoes']],
    ['peanut butter', ['butter']],
    ['egg noodles', ['eggs']],
    ['sesame oil', ['olive oil']],
  ])('notices "%s" is missing next to %s', (missing, others) => {
    expect(added([recipe('soup', [missing, ...others])], others.map((o) => row(o)))).toEqual([
      `1 cup ${missing}`,
    ])
  })

  it('never adds water, ice, salt or black pepper, which are left off on purpose', () => {
    expect(
      added(
        [
          recipe('soup', [
            'water',
            'warm water',
            'ice cubes',
            'kosher salt',
            'salt and freshly ground black pepper',
            'pepper',
            'reserved pasta water',
            'carrots',
          ]),
        ],
        [row('carrots')],
      ),
    ).toEqual([])
    expect(added([recipe('soup', ['coconut water', 'cayenne pepper'])], [])).toHaveLength(2)
  })

  it('notices each recipe on its own, and shows a recipe the AI forgot to credit', () => {
    const result = addMissingIngredients(
      [row('carrots', ['soup'])],
      ['soup', 'stew'].map((id) => ({
        recipe: recipe(id, [['3', 'carrots']]),
        servingsMultiplier: 1,
        isCooked: false,
      })),
      opts,
    )
    expect(result).toHaveLength(1)
    expect(result[0].sourceRecipeIds).toEqual(['soup', 'stew'])
    expect(result[0].sourceBreakdown[1]).toEqual({
      recipeId: 'stew',
      recipeTitle: 'stew title',
      amountText: '3',
    })
  })

  it('adds one row when two recipes miss the same food, and skips cooked meals', () => {
    const a = recipe('soup', [['2 cups', 'peas']])
    const b = recipe('stew', [['1 cup', 'peas']])
    expect(added([a, b], [])).toEqual(['3 cups peas'])
    expect(
      addMissingIngredients([], [{ recipe: a, servingsMultiplier: 1, isCooked: true }], opts),
    ).toEqual([])
  })

  it('trusts rows that name no recipe at all', () => {
    expect(added([recipe('soup', ['carrots'])], [{ ...row('carrots'), sourceRecipeIds: [], sourceBreakdown: [] }])).toEqual([])
  })
})
