import { describe, it, expect } from 'vitest'
import {
  mergeAiRecipeUpdate,
  snapshotRecipe,
  clampRecipeEnums,
  UnusableAiResultError,
} from './recipe-merge'
import type { Recipe } from '../types'

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'r1',
    title: 'Steak Tips with Ras el Hanout',
    servings: 4,
    prepTime: 10,
    cookTime: 15,
    ingredients: [{ name: 'sirloin steak tips', amount: '1.5 lbs' }],
    steps: ['Sear the steak.', 'Cook the couscous.'],
    protein: 'Beef',
    ...overrides,
  }
}

describe('mergeAiRecipeUpdate', () => {
  it('throws UnusableAiResultError when the AI result has no title, ingredients, or steps', () => {
    const original = makeRecipe()
    expect(() => mergeAiRecipeUpdate(original, {})).toThrow(UnusableAiResultError)
    expect(() => mergeAiRecipeUpdate(original, { ingredients: [], steps: [], title: '' })).toThrow(
      UnusableAiResultError,
    )
  })

  it('does not throw and applies a full, plausible AI result', () => {
    const original = makeRecipe()
    const aiResult = {
      title: 'Steak Tips with Ras el Hanout and Couscous',
      ingredients: [{ name: 'sirloin steak tips', amount: '1.5 lbs (680g)' }],
      steps: ['Sear the steak until browned.', 'Cook couscous in the same pan.'],
    }
    const merged = mergeAiRecipeUpdate(original, aiResult)
    expect(merged.title).toBe(aiResult.title)
    expect(merged.ingredients).toMatchObject(aiResult.ingredients)
    expect(merged.steps).toEqual(aiResult.steps)
  })

  it('keeps the full lists when a re-read comes back with only part of the recipe', () => {
    // What re-reading page 1 of a two-page recipe looks like.
    const original = makeRecipe({
      ingredients: ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => ({ name, amount: '1' })),
      steps: ['1', '2', '3', '4', '5', '6', '7', '8'],
    })
    const merged = mergeAiRecipeUpdate(original, {
      ingredients: [
        { name: 'a', amount: '1' },
        { name: 'b', amount: '1' },
      ],
      steps: ['1', '2', '3'],
    })
    expect(merged.ingredients.map((i) => i.name)).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
    expect(merged.steps).toHaveLength(8)
  })

  it('still accepts a re-read of about the same size', () => {
    const original = makeRecipe({ steps: ['1', '2', '3', '4', '5'] })
    const merged = mergeAiRecipeUpdate(original, { steps: ['one', 'two', 'three', 'four'] })
    expect(merged.steps).toEqual(['one', 'two', 'three', 'four'])
  })

  it('gives refreshed ingredients the numbers Serves scaling needs', () => {
    const merged = mergeAiRecipeUpdate(makeRecipe(), {
      ingredients: [
        { name: 'flour', amount: '1 1/2 cups' },
        { name: 'salt', amount: 'to taste' },
      ],
    })
    expect(merged.ingredients[0]).toMatchObject({ quantity: 1.5, unit: 'cup' })
    expect(merged.ingredients[1].quantity).toBeUndefined()
  })

  it('never blanks out an existing title when the AI result omits one', () => {
    const original = makeRecipe({ title: 'Real Recipe Title' })
    const merged = mergeAiRecipeUpdate(original, { steps: ['Do the thing.'] })
    expect(merged.title).toBe('Real Recipe Title')
  })

  describe('title plausibility (field report: AI commentary written into the title)', () => {
    it('keeps the original title when the AI narrates its difficulties into it', () => {
      // Real production value, truncated — the stored title ran to 3,167 characters.
      const polluted =
        'Chicken Thighs with Broccolini, Lemon, and Israeli Couscous (Incomplete Recipe Extract from Image Source - Instructions truncated in source image, completing based on common culinary practices for described dish components). Note: Recipe source stops at step 4, remaining steps inferred.'
      const original = makeRecipe({ title: 'Chicken Thighs with Broccolini' })

      const merged = mergeAiRecipeUpdate(original, {
        title: polluted,
        ingredients: [{ name: 'chicken thighs', amount: '4' }],
      })

      expect(merged.title).toBe('Chicken Thighs with Broccolini')
    })

    it('keeps the original title when the AI returns an essay instead of a name', () => {
      // The other production case: a plausible dish name with a marketing paragraph glued on.
      const original = makeRecipe({ title: 'Poached Chicken and Corn Soup' })
      const merged = mergeAiRecipeUpdate(original, {
        title:
          'Colombian-Style Chicken with Corn, Avocado, and Lime soup stew hybrid inspired by ajiaco featuring a clean, vibrant broth and creamy avocado accents for a comforting meal that is perfect for any night of the week and beyond',
        ingredients: [{ name: 'chicken', amount: '1 lb' }],
      })

      expect(merged.title).toBe('Poached Chicken and Corn Soup')
    })

    it('still accepts a normal improved title', () => {
      const original = makeRecipe({ title: 'Steak Tips' })
      const merged = mergeAiRecipeUpdate(original, {
        title: 'Steak Tips with Ras el Hanout and Couscous',
        ingredients: [{ name: 'steak', amount: '1 lb' }],
      })

      expect(merged.title).toBe('Steak Tips with Ras el Hanout and Couscous')
    })
  })

  it('drops a leading step that just repeats the description', () => {
    // Observed in production: a photo-imported recipe came back from background Enhancement
    // with clean `structuredSteps` but `steps[0]` set to the recipe's own blurb. Enhancement
    // overwrites `steps`, so this has to be caught here, not only at import time.
    const blurb =
      'Familiar flavors with a bit of color and acid make this an easy, delicious, and, dare I say, entertaining weeknight meal.'
    const original = makeRecipe()
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Chicken Thighs with Broccolini',
      description: blurb,
      steps: [blurb, 'Pat the chicken dry and season.', 'Heat the oil in a skillet.'],
    })

    expect(merged.steps).toEqual(['Pat the chicken dry and season.', 'Heat the oil in a skillet.'])
  })

  it('leaves steps untouched when none of them echo the description', () => {
    const original = makeRecipe()
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Chicken Thighs',
      description: 'A weeknight dinner that comes together in one skillet with bright lemon.',
      steps: ['Pat the chicken dry and season.', 'Heat the oil in a skillet.'],
    })

    expect(merged.steps).toEqual(['Pat the chicken dry and season.', 'Heat the oil in a skillet.'])
  })

  it('keeps the original ingredients when the AI result returns an empty array', () => {
    const original = makeRecipe()
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Updated Title',
      ingredients: [],
      steps: ['A new step so the result is not wholly empty.'],
    })
    expect(merged.ingredients).toMatchObject(original.ingredients)
  })

  it('keeps the original steps when the AI result returns an empty array', () => {
    const original = makeRecipe()
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Updated Title',
      ingredients: [{ name: 'new ingredient', amount: '1' }],
      steps: [],
    })
    expect(merged.steps).toEqual(original.steps)
  })

  it('keeps original structuredSteps/ingredientGroups/stepGroups when AI omits them', () => {
    const original = makeRecipe({
      structuredSteps: [{ text: 'Original macro-step', highlightedText: 'Original macro-step' }],
      ingredientGroups: [{ header: 'MAIN', startIndex: 0, endIndex: 0 }],
      stepGroups: [{ header: 'SEAR', startIndex: 0, endIndex: 0 }],
    })
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Updated Title',
      ingredients: original.ingredients,
      steps: original.steps,
    })
    expect(merged.structuredSteps).toEqual(original.structuredSteps)
    expect(merged.ingredientGroups).toEqual(original.ingredientGroups)
    expect(merged.stepGroups).toEqual(original.stepGroups)
  })

  it('preserves sourceUrl/sourceImage/images when the AI result does not provide them', () => {
    const original = makeRecipe({
      sourceUrl: 'https://example.com/recipe',
      sourceImage: '/protected/recipes/api/uploads/abc.jpg',
      images: ['/protected/recipes/api/uploads/abc.jpg'],
    })
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Updated Title',
      ingredients: original.ingredients,
      steps: original.steps,
    })
    expect(merged.sourceUrl).toBe(original.sourceUrl)
    expect(merged.sourceImage).toBe(original.sourceImage)
    expect(merged.images).toEqual(original.images)
  })

  it('bumps updatedAt on every merge', () => {
    const original = makeRecipe({ updatedAt: '2020-01-01T00:00:00.000Z' })
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Updated Title',
      ingredients: original.ingredients,
      steps: original.steps,
    })
    expect(merged.updatedAt).not.toBe('2020-01-01T00:00:00.000Z')
  })
})

describe('clampRecipeEnums', () => {
  it('clamps an unrecognized protein to "Other" rather than saving the hallucinated value', () => {
    const clamped = clampRecipeEnums({ protein: 'Turkey' })
    expect(clamped.protein).toBe('Other')
  })

  it('matches protein case-insensitively and normalizes casing', () => {
    const clamped = clampRecipeEnums({ protein: 'chicken' })
    expect(clamped.protein).toBe('Chicken')
  })

  it('leaves a valid protein untouched', () => {
    const clamped = clampRecipeEnums({ protein: 'Vegan' })
    expect(clamped.protein).toBe('Vegan')
  })

  it('leaves protein unset when the recipe has none', () => {
    const clamped = clampRecipeEnums<Partial<Recipe>>({})
    expect(clamped.protein).toBeUndefined()
  })

  it('clears an unrecognized mealType/dishType instead of mislabeling (no catch-all option)', () => {
    const clamped = clampRecipeEnums({ mealType: 'Late Night Snack Attack', dishType: 'Entree' })
    expect(clamped.mealType).toBeUndefined()
    expect(clamped.dishType).toBeUndefined()
  })

  it('keeps a valid mealType/dishType, matched case-insensitively', () => {
    const clamped = clampRecipeEnums({ mealType: 'dinner', dishType: 'Main' })
    expect(clamped.mealType).toBe('Dinner')
    expect(clamped.dishType).toBe('Main')
  })

  it('normalizes structuredIngredients categories to the fixed grocery category set', () => {
    const clamped = clampRecipeEnums({
      structuredIngredients: [
        {
          original: '1 lb ground turkey',
          name: 'ground turkey',
          amount: 1,
          unit: 'lb',
          category: 'Seafood', // legacy category name (see grocery-logic.ts LEGACY_CATEGORY_MAP)
        },
      ],
    })
    expect(clamped.structuredIngredients?.[0].category).toBe('Meat')
  })

  it('is applied automatically by mergeAiRecipeUpdate', () => {
    const original = makeRecipe({ protein: 'Beef' })
    const merged = mergeAiRecipeUpdate(original, {
      title: 'Updated Title',
      ingredients: original.ingredients,
      steps: original.steps,
      protein: 'Turkey',
    })
    expect(merged.protein).toBe('Other')
  })
})

describe('snapshotRecipe', () => {
  it('captures the AI-mutable fields and a reason/timestamp', () => {
    const original = makeRecipe()
    const snapshot = snapshotRecipe(original, 'refresh')
    expect(snapshot.reason).toBe('refresh')
    expect(typeof snapshot.savedAt).toBe('string')
    expect(snapshot.data.title).toBe(original.title)
    expect(snapshot.data.ingredients).toEqual(original.ingredients)
    expect(snapshot.data.steps).toEqual(original.steps)
    expect(snapshot.data.protein).toBe('Beef')
  })

  it('omits fields that are undefined on the original recipe', () => {
    const original = makeRecipe()
    const snapshot = snapshotRecipe(original, 'enhance')
    expect(snapshot.data).not.toHaveProperty('cuisine')
    expect(snapshot.data).not.toHaveProperty('structuredSteps')
  })

  it('does not capture identity/ownership fields', () => {
    const original = makeRecipe({ createdBy: 'user-1', id: 'r1' })
    const snapshot = snapshotRecipe(original, 'refresh')
    expect(snapshot.data).not.toHaveProperty('id')
    expect(snapshot.data).not.toHaveProperty('createdBy')
  })
})
