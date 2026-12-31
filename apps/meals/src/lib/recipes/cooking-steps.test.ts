import { describe, expect, it } from 'vitest'
import type { RecipeDoc } from '@emilio/culinary'
import { createInitialTestRecipes } from '$lib/firebase/test-fixtures'
import { buildCookingPhases } from './cooking-steps'
import { toRenderableRecipe } from './recipe-view-model'

const recipe = (id: string) => createInitialTestRecipes().find((r) => r.id === id)!

function read(doc: RecipeDoc, multiplier = 1) {
  return buildCookingPhases(toRenderableRecipe(doc, multiplier), doc)
}
const text = (step: ReturnType<typeof read>[number]['steps'][number]) =>
  step.opening + step.segments.map((s) => s.value).join('')
const pills = (step: ReturnType<typeof read>[number]['steps'][number]) =>
  step.ingredients.map((i) => `${i.amount} ${i.name}`.trim())

describe('buildCookingPhases', () => {
  it('keeps the headings, puts the opening in bold once, and lists what goes in', () => {
    const phases = read(recipe('recipe-potpie'))
    expect(phases.map((p) => p.title)).toEqual(['Make the filling', 'Top and bake'])

    const melt = phases[0].steps[1]
    expect(melt.opening).toBe('Melt the unsalted butter')
    expect(text(melt)).toMatch(/^Melt the unsalted butter in a Dutch oven/)
    expect(pills(melt)).toEqual([
      '4 tbsp unsalted butter',
      '1 yellow onion',
      '3 carrots',
      '2 stalks celery',
      '1 tsp kosher salt',
    ])
    expect(pills(phases[0].steps[5])).toEqual([
      '3 cups cooked chicken',
      '1 cup frozen peas',
      'the rest of the unsalted butter',
    ])
    expect(phases[0].steps[2].opening).toBe('Stir in the garlic')
  })

  it('keeps a name with a choice in it whole', () => {
    const doc = recipe('recipe-chicken')
    const [group] = doc.cookingLayout!.ingredientGroups
    const broth = { name: 'chicken, beef, or vegetable broth', amount: '5 cups', quantity: 5, unit: 'cup', aisle: 'Pantry' }
    const phases = read({
      ...doc,
      cookingLayout: {
        ...doc.cookingLayout!,
        ingredientGroups: [{ ...group, items: [broth] }],
        stepPhases: [
          {
            title: 'Make the masa',
            steps: [
              { leadIn: '', segments: [{ type: 'text', value: 'Mix in the chicken, beef, or vegetable broth.' }] },
            ],
          },
        ],
      },
    })
    // "5 cups chicken" would be another recipe.
    expect(pills(phases[0].steps[0])).toEqual(['5 cups chicken, beef, or vegetable broth'])
  })

  it('scales the amounts under a step with the number of people', () => {
    const phases = read(recipe('recipe-chicken'), 2)
    expect(pills(phases[0].steps[0])).toEqual([
      '2 lbs boneless chicken thighs',
      '2 cups all-purpose flour',
      '1 tsp kosher salt',
    ])
  })

  it('hides tips the recipe never gave, and keeps ones it did', () => {
    const invented = recipe('recipe-chicken')
    expect(read(invented).flatMap((p) => p.steps.map((s) => s.tip))).toEqual([null, null, null])

    const own = { ...invented, sourceText: `${invented.sourceText}\nAvoid crowding the skillet so the exterior browns evenly.` }
    expect(read(own)[1].steps[0].tip).toBe('Avoid crowding the skillet so the exterior browns evenly.')
  })

  it('shows a tip that a person wrote on the Edit page', () => {
    const doc = recipe('recipe-chicken')
    const edited: RecipeDoc = {
      ...doc,
      steps: doc.cookingLayout!.stepPhases.flatMap((phase) =>
        phase.steps.map((s) => `${s.leadIn}: ${s.segments.map((x) => x.value).join('')}`),
      ),
    }
    expect(read(edited)[0].steps[0].tip).toMatch(/^Drying the thighs/)
  })

  it('leaves the words of an unformatted recipe alone', () => {
    const doc = recipe('recipe-legacy')
    const [only] = read(doc, 2)
    expect(only.title).toBeNull()
    expect(text(only.steps[1])).toBe(doc.steps![1])
    expect(pills(only.steps[1])).toEqual(['4 bell pepper', '2 lbs italian sausage', '4 tbsp olive oil'])
  })
})
