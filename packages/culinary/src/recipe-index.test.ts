import { describe, expect, it } from 'vitest'
import { buildRecipeIndexEntry } from './recipe-index'
import type { RecipeDoc } from './types'

describe('buildRecipeIndexEntry', () => {
  it('builds a compact index entry from a normalized recipe without undefined fields', () => {
    const recipe: RecipeDoc = {
      id: 'rec-1',
      title: 'Garlic Butter Salmon',
      thumbUrl: '/protected/meals/api/uploads/thumb-1',
      images: ['/protected/meals/api/uploads/full-1'],
      protein: 'fish',
      prepTime: 10,
      cookTime: 15,
      equipment: ['Sheet pan'],
      tags: ['dinner'],
      normalizationStatus: 'complete',
      updatedAt: '2026-12-22T12:00:00.000Z',
      cookingLayout: {
        activeMinutes: 12,
        totalMinutes: 25,
        servings: 4,
        equipment: ['Sheet Pan', 'sheet pan'],
        tags: ['weeknight', 'seafood'],
        allergens: ['Fish', 'Dairy'],
        ingredientGroups: [
          {
            label: 'Main',
            items: [
              { name: 'Salmon fillet', amount: '1 lb', quantity: 1, unit: 'lb' },
              { name: 'Unsalted butter', amount: '2 tbsp', quantity: 2, unit: 'tbsp' },
            ],
          },
        ],
        stepPhases: [
          {
            title: 'Roast',
            steps: [{ leadIn: 'Bake', segments: [{ type: 'text', value: 'Bake 15 min.' }] }],
          },
        ],
      },
    }

    const entry = buildRecipeIndexEntry(recipe)
    expect(entry).toEqual({
      id: 'rec-1',
      title: 'Garlic Butter Salmon',
      thumbUrl: '/protected/meals/api/uploads/thumb-1',
      imageUrl: '/protected/meals/api/uploads/full-1',
      protein: 'Fish',
      activeMinutes: 12,
      totalMinutes: 25,
      equipment: ['Sheet Pan'],
      tags: ['weeknight', 'seafood'],
      ingredientNames: ['salmon fillet', 'unsalted butter'],
      allergens: ['Fish', 'Dairy'],
      hasCookingLayout: true,
      normalizationStatus: 'complete',
      updatedAt: '2026-12-22T12:00:00.000Z',
    })
  })

  it('builds a compact index entry from a legacy recipe lacking cookingLayout', () => {
    const legacy: RecipeDoc = {
      id: 'legacy-2',
      title: 'Old Chili',
      prepTime: 15,
      cookTime: 45,
      equipment: ['Dutch Oven'],
      tags: ['comfort'],
      ingredients: [
        { name: 'Beef chuck', amount: '2 lb' },
        { name: 'Kidney beans', amount: '1 can' },
      ],
      createdAt: '2025-01-10T00:00:00.000Z',
    }

    const entry = buildRecipeIndexEntry(legacy)
    expect(entry).toEqual({
      id: 'legacy-2',
      title: 'Old Chili',
      protein: null,
      activeMinutes: 15,
      totalMinutes: 60,
      equipment: ['Dutch Oven'],
      tags: ['comfort'],
      ingredientNames: ['beef chuck', 'kidney beans'],
      allergens: [],
      hasCookingLayout: false,
      normalizationStatus: 'idle',
      updatedAt: '2025-01-10T00:00:00.000Z',
    })
    expect('thumbUrl' in entry).toBe(false)
    expect('imageUrl' in entry).toBe(false)
    expect('protein' in entry).toBe(true)
  })

  it('safely skips malformed legacy ingredients and falls back past empty image strings', () => {
    const messyLegacy = {
      id: 'legacy-messy',
      title: 'Grandma Notes',
      images: [''],
      finishedImage: '   ',
      sourceImage: '/protected/recipes/api/uploads/source.jpg',
      equipment: ['Skillet', null, 42, '  '],
      tags: ['dinner', undefined, {}],
      ingredients: [
        null,
        undefined,
        42,
        '  Sea Salt  ',
        { amount: '1 cup' },
        { name: 123, amount: '2 tbsp' },
        { name: '   ', amount: '1 tsp' },
        { name: 'Garlic', amount: '2 cloves' },
      ],
    } as unknown as RecipeDoc

    const entry = buildRecipeIndexEntry(messyLegacy)
    expect(entry.imageUrl).toBe('/protected/recipes/api/uploads/source.jpg')
    expect(entry.ingredientNames).toEqual(['sea salt', 'garlic'])
    expect(entry.equipment).toEqual(['Skillet'])
    expect(entry.tags).toEqual(['dinner'])

    const finishedFallback = buildRecipeIndexEntry({
      id: 'legacy-finished',
      title: 'Finished Photo',
      images: [''],
      finishedImage: 'https://cdn.example.com/finished.jpg',
      sourceImage: 'https://cdn.example.com/source.jpg',
    })
    expect(finishedFallback.imageUrl).toBe('https://cdn.example.com/finished.jpg')

    const allBlankImages = buildRecipeIndexEntry({
      id: 'legacy-no-img',
      title: 'No Photo',
      images: ['   '],
      finishedImage: '',
      sourceImage: '  ',
    })
    expect('imageUrl' in allBlankImages).toBe(false)
  })
})
