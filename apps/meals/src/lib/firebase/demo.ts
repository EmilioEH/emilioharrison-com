import { parseStepMarkup, withMeasuredIngredients, type RecipeDoc } from '@emilio/culinary'
import { markStep } from '$lib/recipes/step-text'
import data from './demo.json'

const AISLES: Record<string, string> = { P: 'Produce', M: 'Meat & Seafood', D: 'Dairy & Eggs', K: 'Pantry' }

const MORE: Record<string, { serves: number; total: number; pans: string[]; tags: string[] }> = {
  'Honey Mustard Salmon': { serves: 4, total: 25, pans: ['Sheet Pan'], tags: ['Weeknight', 'Kid-Friendly'] },
  'Skillet Lemon Herb Chicken with Potatoes and Olives': { serves: 4, total: 55, pans: ['Skillet'], tags: ['Weeknight'] },
  'Nana’s White Bean Chili': { serves: 6, total: 45, pans: ['Stock Pot'], tags: ['Leftovers', 'Freezes well'] },
  'Sheet Pan Chicken Fajitas': { serves: 4, total: 40, pans: ['Sheet Pan'], tags: ['Weeknight', 'Kid-Friendly'] },
  'Garlicky Chicken Pasta': { serves: 4, total: 30, pans: ['Skillet', 'Stock Pot'], tags: ['Weeknight', 'Kid-Friendly'] },
  'Coconut Chickpea Curry': { serves: 4, total: 35, pans: ['Skillet'], tags: ['Weeknight', 'Leftovers'] },
  'Tomato Soup and Grilled Cheese': { serves: 4, total: 45, pans: ['Stock Pot', 'Skillet'], tags: ['Kid-Friendly', 'Comfort Food'] },
  'Slow Beef Ragu with Pappardelle': { serves: 6, total: 210, pans: ['Dutch Oven'], tags: ['Leftovers', 'Comfort Food'] },
}

/** Made-up recipes for the sample and the pictures only. */
export function demoRecipes(): RecipeDoc[] {
  return data.map((r, index) => {
    const more = MORE[r.n]
    const items = r.g.map(([amount, name, prep, aisle]) => {
      const [measured] = withMeasuredIngredients([{ name, amount, ...(prep ? { prep } : {}) }])
      return { ...measured, aisle: AISLES[aisle] }
    })
    const steps = r.p.map(([text]) => String(text))
    const at = new Date(Date.UTC(2026, 11, 29) - index * 86400000).toISOString()
    return {
      id: `demo-${index}`,
      familyId: 'test-family',
      createdBy: 'test-user',
      title: r.n,
      protein: r.m,
      servings: more.serves,
      prepTime: r.t,
      cookTime: more.total - r.t,
      equipment: more.pans,
      tags: more.tags,
      ...(r.ph
        ? {
            images: [`/protected/meals/api/uploads/demo-${r.ph}.png`],
            thumbUrl: `/protected/meals/api/uploads/demo-${r.ph}.png`,
          }
        : {}),
      ingredients: items,
      steps,
      sourceText: [
        r.n,
        ...r.g.map(([a, n, p]) => `${a} ${n}${p ? `, ${p}` : ''}`),
        ...steps,
      ].join('\n'),
      normalizationStatus: 'complete',
      createdAt: at,
      updatedAt: at,
      cookingLayout: {
        activeMinutes: r.t,
        totalMinutes: more.total,
        servings: more.serves,
        equipment: more.pans,
        tags: more.tags,
        allergens: [],
        ingredientGroups: [{ label: 'Ingredients', items }],
        stepPhases: [
          {
            title: 'Method',
            steps: steps.map((text) => ({
              leadIn: '',
              segments: parseStepMarkup(markStep(text)),
            })),
          },
        ],
      },
    } as RecipeDoc
  })
}
