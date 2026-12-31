import { describe, expect, it } from 'vitest'
import type { RecipeDoc } from '@emilio/culinary'
import { createInitialTestRecipes } from '$lib/firebase/test-fixtures'
import { sanitizeHttpUrl, sanitizeImageUrl, toRenderableRecipe } from './recipe-view-model'

describe('toRenderableRecipe', () => {
  it('keeps sizes and ranges as the recipe prints them', () => {
    const doc = {
      id: 'r',
      title: 'Tamales',
      ingredients: [],
      steps: [],
      cookingLayout: {
        equipment: [],
        tags: [],
        allergens: [],
        ingredientGroups: [
          {
            label: 'Ingredients',
            items: [
              { name: 'corn husks', amount: '~35–40', quantity: 35, aisle: 'Pantry' },
              { name: 'jalapeño', amount: '1 large', quantity: 1, aisle: 'Produce' },
              { name: 'white onion', amount: '⅔ medium', quantity: 0.667, aisle: 'Produce' },
              { name: 'broth', amount: '~5 cups', quantity: 5, unit: 'cup', aisle: 'Pantry' },
            ],
          },
        ],
        stepPhases: [{ title: 'Cook', steps: [{ leadIn: '', segments: [{ type: 'text', value: 'Cook.' }] }] }],
      },
    } as unknown as RecipeDoc
    const amounts = (multiplier: number) =>
      toRenderableRecipe(doc, multiplier).ingredientGroups[0].items.map((item) => item.amountText)

    expect(amounts(1)).toEqual(['~35–40', '1 large', '⅔ medium', '5 cups'])
    expect(amounts(2)).toEqual(['70', '2 large', '1¼ medium', '10 cups'])
  })

  it('scales normalized Gather quantities, inline step amounts, and USDA gram hints at 2x', () => {
    const chicken = createInitialTestRecipes().find((r) => r.id === 'recipe-chicken')!
    const view = toRenderableRecipe(chicken, 2)

    expect(view.isNormalized).toBe(true)
    expect(view.baseServings).toBe(4)
    expect(view.scaledServings).toBe(8)
    expect(view.multiplier).toBe(2)
    expect(view.activeMinutes).toBe(20)
    expect(view.totalMinutes).toBe(40)
    expect(view.originalTextDisplay).toBe(chicken.sourceText)

    expect(view.ingredientGroups).toHaveLength(1)
    expect(view.ingredientGroups[0].label).toBe('For the Chicken')

    const items = view.ingredientGroups[0].items
    const thighs = items.find((i) => i.name === 'boneless chicken thighs')!
    const flour = items.find((i) => i.name === 'all-purpose flour')!
    const onion = items.find((i) => i.name === 'yellow onion')!
    const salt = items.find((i) => i.name === 'kosher salt')!

    expect(thighs.amountText).toBe('2 lbs')
    expect(thighs.grams).toBeNull()
    expect(thighs.gramHint).toBeNull()

    expect(flour.amountText).toBe('2 cups')
    expect(flour.grams).toBe(250)
    expect(flour.gramHint).toBe('(250g)')

    expect(onion.amountText).toBe('2')
    expect(onion.prep).toBe('thinly sliced')
    expect(onion.grams).toBeNull()

    expect(salt.amountText).toBe('1 tsp')

    // Inline step amount segments double cleanly too
    const firstStep = view.stepPhases[0].steps[0]
    expect(firstStep.leadIn).toBe('Coat the chicken')
    const amountSegments = firstStep.segments.filter((s) => s.type === 'amount')
    expect(amountSegments.map((s) => s.value)).toEqual(['2 lbs', '2 cups', '1 tsp'])

    // Sensory cues are preserved
    const secondStep = view.stepPhases[1].steps[0]
    expect(secondStep.segments.some((s) => s.type === 'cue' && s.value === 'deep golden brown')).toBe(
      true,
    )
  })

  it('renders legacy recipes without cookingLayout or sourceText, honoring ingredientGroups and stepGroups', () => {
    const legacyDoc: RecipeDoc = {
      id: 'legacy-grouped',
      familyId: 'test-family',
      createdBy: 'test-user',
      title: 'Weeknight Tomato Pasta',
      description: 'Simple pantry pasta.',
      servings: 4,
      prepTime: 10,
      cookTime: 20,
      equipment: ['Dutch Oven'],
      tags: ['Weeknight'],
      ingredients: [
        { name: 'all-purpose flour', amount: '1 cup' },
        { name: 'yellow onion', amount: '1', prep: 'diced' },
        { name: 'crushed tomatoes', amount: '28 oz', quantity: 28, unit: 'oz' },
        { name: 'fresh basil', amount: 'to taste' },
      ],
      ingredientGroups: [
        { header: 'Base', startIndex: 0, endIndex: 1 },
        { header: 'Sauce', startIndex: 2, endIndex: 3 },
      ],
      steps: [
        'Soften onion in olive oil.',
        'Dust with flour and stir.',
        'Simmer crushed tomatoes for 15 minutes.',
        'Top with fresh basil.',
      ],
      stepGroups: [
        { header: 'Build Base', startIndex: 0, endIndex: 1 },
        { header: 'Simmer & Finish', startIndex: 2, endIndex: 3 },
      ],
    }

    const view = toRenderableRecipe(legacyDoc, 2)

    expect(view.isNormalized).toBe(false)
    expect(view.activeMinutes).toBe(10)
    expect(view.totalMinutes).toBe(30)
    expect(view.scaledServings).toBe(8)

    expect(view.ingredientGroups.map((g) => g.label)).toEqual(['Base', 'Sauce'])
    expect(view.ingredientGroups[0].items[0].amountText).toBe('2 cups')
    expect(view.ingredientGroups[0].items[0].gramHint).toBe('(250g)')
    expect(view.ingredientGroups[1].items[1].amountText).toBe('to taste')

    expect(view.stepPhases.map((p) => p.title)).toEqual(['Build Base', 'Simmer & Finish'])
    expect(view.stepPhases[0].steps).toHaveLength(2)
    expect(view.stepPhases[1].steps).toHaveLength(2)
    expect(view.stepPhases[1].steps[1].number).toBe(4)

    expect(view.originalTextDisplay).toContain('Weeknight Tomato Pasta')
    expect(view.originalTextDisplay).toContain('Base')
    expect(view.originalTextDisplay).toContain('1 cup all-purpose flour')
    expect(view.originalTextDisplay).toContain('Simmer & Finish')
    expect(view.originalTextDisplay).toContain('Simmer crushed tomatoes for 15 minutes.')
  })

  it('sanitizes image and source URLs against XSS and path traversal', () => {
    expect(sanitizeImageUrl('https://cdn.example.com/photo.jpg')).toBe(
      'https://cdn.example.com/photo.jpg',
    )
    expect(sanitizeImageUrl('/protected/meals/api/uploads/abc-123.jpg')).toBe(
      '/protected/meals/api/uploads/abc-123.jpg',
    )
    expect(sanitizeImageUrl('/protected/recipes/api/uploads/old-photo.png')).toBe(
      '/protected/recipes/api/uploads/old-photo.png',
    )
    expect(sanitizeImageUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeImageUrl('data:image/svg+xml,<svg/>')).toBeNull()
    expect(sanitizeImageUrl('/protected/meals/api/uploads/../secrets.txt')).toBeNull()
    expect(sanitizeImageUrl('/protected/meals/api/uploads/%2e%2e/secrets.txt')).toBeNull()
    expect(sanitizeImageUrl('/protected/meals/api/uploads/.%2e/secrets.txt')).toBeNull()
    expect(sanitizeImageUrl('/protected/meals/api/uploads/%2e./secrets.txt')).toBeNull()
    expect(sanitizeImageUrl('/protected/meals/api/uploads/%252e%252e/secrets.txt')).toBeNull()
    expect(sanitizeImageUrl('/protected/meals/api/uploads/%252E%252E/secrets.txt')).toBeNull()
    expect(sanitizeImageUrl('/protected/recipes/api/uploads/.%2E/secrets.txt')).toBeNull()
    expect(sanitizeImageUrl('/protected/meals/api/uploads/foo%2ebar.jpg')).toBeNull()

    expect(sanitizeHttpUrl('https://cooking.nytimes.com/recipes/123')).toBe(
      'https://cooking.nytimes.com/recipes/123',
    )
    expect(sanitizeHttpUrl('javascript:void(0)')).toBeNull()
    expect(sanitizeHttpUrl('/protected/meals/api/uploads/abc.jpg')).toBeNull()
  })

  it('normalizes protein and deduplicates sanitized galleryImages with thumbUrl fallback', () => {
    const multiPhotoDoc: RecipeDoc = {
      id: 'multi-photo',
      title: 'Herb Roast Chicken',
      protein: 'chicken',
      images: [
        '/protected/meals/api/uploads/hero.png',
        'javascript:alert(1)',
        '/protected/meals/api/uploads/page-2.png',
        '/protected/meals/api/uploads/hero.png',
      ],
      finishedImage: '/protected/meals/api/uploads/hero.png',
      sourceImage: 'https://cdn.example.com/source.jpg',
      thumbUrl: '/protected/meals/api/uploads/thumb.png',
    }
    const multiView = toRenderableRecipe(multiPhotoDoc)
    expect(multiView.protein).toBe('Chicken')
    expect(multiView.heroImageUrl).toBe('/protected/meals/api/uploads/hero.png')
    expect(multiView.galleryImages).toEqual([
      '/protected/meals/api/uploads/hero.png',
      '/protected/meals/api/uploads/page-2.png',
      'https://cdn.example.com/source.jpg',
    ])
    expect(multiView.thumbUrl).toBe('/protected/meals/api/uploads/thumb.png')

    const thumbOnlyDoc: RecipeDoc = {
      id: 'thumb-only',
      title: 'Quick Eggs',
      protein: '   ',
      thumbUrl: '/protected/meals/api/uploads/only-thumb.png',
    }
    const thumbView = toRenderableRecipe(thumbOnlyDoc)
    expect(thumbView.protein).toBeNull()
    expect(thumbView.heroImageUrl).toBe('/protected/meals/api/uploads/only-thumb.png')
    expect(thumbView.galleryImages).toEqual(['/protected/meals/api/uploads/only-thumb.png'])
  })
})
