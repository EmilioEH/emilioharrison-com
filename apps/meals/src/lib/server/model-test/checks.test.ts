import type { GoogleGenAI } from '@google/genai'
import { describe, expect, it } from 'vitest'
import { normalizeRecipeCore } from '@emilio/culinary'
import { braisedBeef, handPies } from '../../../../tests/ai-test/good-answers'
import { checkRecipe } from './checks'
import { KNOWN_RECIPES } from './known-recipes'
import { isSerious } from './pass-mark'

type Answer = ReturnType<typeof handPies> | ReturnType<typeof braisedBeef>

/** Runs an answer through the app's own code, the way the test page does. */
async function problemsIn(key: 'k1' | 'k2', answer: Answer) {
  const known = KNOWN_RECIPES.find((recipe) => recipe.key === key)!
  const text = JSON.stringify(answer)
  const gemini = { models: { generateContent: async () => ({ text }) } } as unknown as GoogleGenAI
  const { cookingLayout } = await normalizeRecipeCore(gemini, known.input, { timeoutMs: 1000 })
  return checkRecipe(
    cookingLayout,
    {
      ingredients: known.ingredients,
      steps: known.steps,
      source: known.input.sourceText!,
      isAnswerKey: true,
      order: known.order,
    },
    text,
  )
}
const changed = <T extends Answer>(answer: T, change: (answer: T) => void) => {
  change(answer)
  return answer
}

describe('checkRecipe on the recipes with an answer key', () => {
  it('finds nothing wrong with a right answer', async () => {
    expect(await problemsIn('k1', handPies())).toEqual([])
    expect((await problemsIn('k2', braisedBeef())).filter(isSerious)).toEqual([])
  })

  it('catches a missing ingredient', async () => {
    const answer = changed(handPies(), (a) => void a.ingredientGroups[0].items.splice(6, 1))
    expect(await problemsIn('k1', answer)).toContainEqual({ kind: 'missing', text: '2 tsp cornstarch' })
  })

  it('catches the amounts of the double batch', async () => {
    const answer = changed(handPies(), (a) => {
      Object.assign(a.ingredientGroups[1].items[0], { amount: '6 cups', quantity: 6 })
    })
    expect(await problemsIn('k1', answer)).toEqual([
      { kind: 'amount', text: '"3 cups all-purpose flour" became "6 cups all-purpose flour"' },
    ])
  })

  it('catches a teaspoon that became a tablespoon', async () => {
    const answer = changed(handPies(), (a) => {
      Object.assign(a.ingredientGroups[1].items[1], { amount: '1½ tbsp', unit: 'tbsp' })
    })
    expect((await problemsIn('k1', answer)).map((p) => p.kind)).toEqual(['amount'])
  })

  it('catches an ingredient from the notes', async () => {
    const answer = changed(handPies(), (a) => {
      a.ingredientGroups[1].items.push({ name: 'lard', amount: '1 cup', quantity: 1, unit: 'cup', aisle: 'Other' })
    })
    expect(await problemsIn('k1', answer)).toEqual([{ kind: 'added', text: '1 cup lard' }])
  })

  it('catches a storage time that ends up in the steps', async () => {
    const answer = changed(handPies(), (a) => {
      a.stepPhases[2].steps.push({ leadIn: 'Reheat from frozen', markup: 'Reheat from frozen at 325°F for 18 minutes.' })
    })
    const kinds = (await problemsIn('k1', answer)).map((p) => p.kind)
    expect(kinds).toContain('time-added')
  })

  it('catches a lost step and its time', async () => {
    const answer = changed(handPies(), (a) => void a.stepPhases[0].steps.splice(1, 1))
    const problems = await problemsIn('k1', answer)
    expect(problems).toContainEqual({ kind: 'time-lost', text: '1 hour' })
    expect(problems.map((p) => p.kind)).toContain('step-lost')
  })

  it('catches steps in the wrong order', async () => {
    const answer = changed(handPies(), (a) => void a.stepPhases.reverse())
    expect((await problemsIn('k1', answer)).map((p) => p.kind)).toContain('step-order')
  })

  it('catches made-up signs of doneness, tips and long steps as smaller problems', async () => {
    const answer = changed(handPies(), (a) => {
      const [first, second] = a.stepPhases[2].steps as Array<{ markup: string; techniqueNote?: string }>
      first.markup += ' It should feel *springy like velvet*.'
      second.techniqueNote = 'Avoid crowding the baking sheet so steam escapes.'
    })
    const problems = await problemsIn('k1', answer)
    expect(problems.filter(isSerious)).toEqual([])
    expect(problems.map((p) => p.kind).sort()).toEqual(['step-long', 'tip-added', 'tip-added'])
  })
})

describe('checkRecipe on a saved recipe', () => {
  const layout = (lines: Array<[number | undefined, string | undefined, string]>, markup = 'Mix it all.') => ({
    equipment: [], tags: [], allergens: [],
    ingredientGroups: [
      { label: 'All', items: lines.map(([quantity, unit, name]) => ({ name, amount: `${quantity ?? ''} ${unit ?? ''}`.trim(), quantity, unit })) },
    ],
    stepPhases: [{ title: 'Cook', steps: [{ leadIn: 'Mix', segments: [{ type: 'text' as const, value: markup }] }] }],
  })
  const facts = (ingredients: string[], source = '') => ({
    ingredients, steps: ['Mix it all.'], source: [...ingredients, 'Mix it all.', source].join('\n'), isAnswerKey: false,
  })

  it('accepts either end of a range and either unit that is printed', () => {
    const lines = facts(['~35–40 dried corn husks (soaked 1 hr)', '1⅓ tbsp (4 tsp) fine salt', '1 lb (450 g) carrots'])
    expect(checkRecipe(layout([[40, undefined, 'dried corn husks'], [4, 'tsp', 'fine salt'], [450, 'g', 'carrots']]), lines)).toEqual([])
  })

  it('accepts butter listed twice as one line, and one line split in two', () => {
    expect(checkRecipe(layout([[5, 'tbsp', 'butter']]), facts(['2 tbsp butter', '3 tbsp butter']))).toEqual([])
    expect(checkRecipe(layout([[2, 'tbsp', 'butter'], [3, 'tbsp', 'butter']]), facts(['5 tbsp butter, divided']))).toEqual([])
  })

  it('does not take garlic powder for garlic', () => {
    expect(checkRecipe(layout([[1, 'tsp', 'garlic powder']]), facts(['3 cloves garlic', '1 tsp garlic powder'])))
      .toEqual([{ kind: 'missing', text: '3 cloves garlic' }])
  })

  it('allows water that only the steps mention, and flags food nobody mentioned', () => {
    const lines = facts(['1 cup rice'], 'Boil the rice in 2 cups water.')
    expect(checkRecipe(layout([[1, 'cup', 'rice'], [2, 'cup', 'water']]), lines)).toEqual([])
    expect(checkRecipe(layout([[1, 'cup', 'rice'], [1, 'tbsp', 'butter']]), lines))
      .toEqual([{ kind: 'added', text: '1 tbsp butter' }])
  })
})
