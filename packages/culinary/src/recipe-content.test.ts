import { describe, expect, it } from 'vitest'
import { isLayoutWrittenByPerson, recipeContentFingerprint } from './recipe-content'
import type { RecipeDoc } from './types'

const imported: RecipeDoc = {
  id: 'r1',
  title: 'Cookies',
  servings: 4,
  prepTime: 10,
  cookTime: 20,
  ingredients: [
    { name: 'sugar', amount: '1/2 cup', original: '1/2 cup sugar' },
    { name: 'flour', amount: '2 cups', original: '2 cups flour, sifted', prep: 'sifted' },
  ],
  steps: ['Mix everything.', 'Bake until golden.'],
}

/** What the edit form writes back when nothing about the food was changed. */
const savedFromForm: RecipeDoc = {
  ...imported,
  title: 'Grandma’s cookies',
  images: ['https://example.com/new.jpg'],
  equipment: [],
  tags: [],
  ingredients: [
    { id: 'ing-1', name: 'sugar', amount: '½ cup', quantity: 0.5, unit: 'cup', aisle: 'Pantry', original: '½ cup sugar' },
    { id: 'ing-2', name: 'flour', amount: '2 cups', quantity: 2, unit: 'cup', prep: 'sifted', aisle: 'Pantry', original: '2 cups flour, sifted' },
  ],
  ingredientGroups: [{ header: 'Ingredients', startIndex: 0, endIndex: 1 }],
  stepGroups: [{ header: 'Method', startIndex: 0, endIndex: 1 }],
}

describe('recipeContentFingerprint', () => {
  it('stays the same when only the title or photo changed', () => {
    expect(recipeContentFingerprint(savedFromForm)).toBe(recipeContentFingerprint(imported))
  })

  it.each<[string, Partial<RecipeDoc>]>([
    ['an ingredient was swapped', { ingredients: [{ name: 'honey', amount: '1/2 cup' }, imported.ingredients![1]] }],
    ['an amount changed', { ingredients: [{ name: 'sugar', amount: '1/3 cup' }, imported.ingredients![1]] }],
    ['an ingredient was removed', { ingredients: [imported.ingredients![0]] }],
    ['a step changed', { steps: ['Mix everything.', 'Bake until dark.'] }],
    ['servings changed', { servings: 6 }],
    ['the cooking time changed', { cookTime: 25 }],
    ['tags were added', { tags: ['Holiday'] }],
    ['equipment was added', { equipment: ['Mixer'] }],
    ['ingredients were grouped', { ingredientGroups: [{ header: 'Dough', startIndex: 0, endIndex: 1 }] }],
  ])('changes when %s', (_what, change) => {
    expect(recipeContentFingerprint({ ...imported, ...change })).not.toBe(
      recipeContentFingerprint(imported),
    )
  })

  it('copes with old and half-empty recipes', () => {
    const odd = {
      id: 'r2',
      title: 'Odd',
      ingredients: ['2 eggs', null],
      steps: [null, 'Cook'],
      servings: null,
    } as unknown as RecipeDoc
    expect(() => recipeContentFingerprint(odd)).not.toThrow()
    expect(recipeContentFingerprint({})).toBe(
      recipeContentFingerprint({ ingredients: [], steps: [] }),
    )
  })
})

describe('isLayoutWrittenByPerson', () => {
  const layout = (items: RecipeDoc['ingredients']) => ({
    equipment: [],
    tags: [],
    allergens: [],
    ingredientGroups: [{ label: 'Ingredients', items: items ?? [] }],
    stepPhases: [
      { title: 'Method', steps: [{ leadIn: '', segments: [{ type: 'text' as const, value: 'Mix.' }] }] },
    ],
  })

  it('is true when the saved ingredients and the cooking layout say the same', () => {
    expect(
      isLayoutWrittenByPerson({ ...savedFromForm, cookingLayout: layout(savedFromForm.ingredients) }),
    ).toBe(true)
  })

  it('is false for a layout the AI made from the original text, or no layout', () => {
    expect(
      isLayoutWrittenByPerson({
        ...imported,
        ingredients: [],
        cookingLayout: layout([{ name: 'granulated sugar', amount: '½ cup' }]),
      }),
    ).toBe(false)
    expect(isLayoutWrittenByPerson(imported)).toBe(false)
  })
})
