import type { GoogleGenAI } from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import { parseStepMarkup } from './cooking-layout'
import { normalizeRecipeCore } from './normalize-recipe-core'
import { findAddedDetails, findLostDetails, isTipFromRecipe, sharedWords } from './recipe-fidelity'
import type { CookingLayout } from './types'

const layout = (...steps: string[]): CookingLayout => ({
  equipment: [],
  tags: [],
  allergens: [],
  ingredientGroups: [{ label: 'Main', items: [{ name: 'chicken', amount: '1 lb' }] }],
  stepPhases: [
    { title: 'Cook', steps: steps.map((s) => ({ leadIn: '', segments: parseStepMarkup(s) })) },
  ],
})

describe('findAddedDetails', () => {
  it.each([
    ['Bake 25 to 30 minutes at 425°F.', 'Bake at 425 degrees for 25-30 min.'],
    ['Simmer for 90 minutes.', 'Simmer for 1 1/2 hours.'],
    ['Simmer for 1½ hours.', 'Simmer an hour and a half.'],
    ['Cook for 1 hour 15 minutes.', 'Cook 75 minutes.'],
    ['Rest 30 minutes.', 'Let rest half an hour.'],
    ['Chill 1 hour.', 'Chill for an hour.'],
    ['Cook two minutes.', 'Cook for 2 minutes.'],
    ['Bake at 200°C.', 'Bake at 400F.'],
    ['Bake at 400°F.', 'Bake at 200°C (gas mark 6).'],
    ['Cut into {{1}}-inch cubes and cook until *soft*.', 'Cube it and cook until soft.'],
    ['Stir every 30 seconds for 5 minutes.', 'For five minutes, stir every thirty seconds.'],
  ])('accepts "%s" from "%s"', (step, source) => {
    expect(findAddedDetails(layout(step), source)).toEqual([])
  })

  it.each([
    ['Sear about 5 minutes per side.', 'Sear until golden.', ['5 minutes']],
    ['Bake at 375°F until done.', 'Bake until done.', ['375°F']],
    ['Bake at 425°F for 20 minutes.', 'Bake at 350°F for 20 minutes.', ['425°F']],
    ['Simmer 10 to 12 minutes.', 'Simmer 10 minutes.', ['10 to 12 minutes']],
  ])('catches what "%s" adds to "%s"', (step, source, added) => {
    expect(findAddedDetails(layout(step), source)).toEqual(added)
  })
})

describe('isTipFromRecipe', () => {
  const recipe = 'Pat the chicken dry. Sear without crowding the skillet, or it will steam. Rest 5 minutes.'
  it('keeps what the recipe says and drops what it does not', () => {
    expect(isTipFromRecipe('Don’t crowd the skillet, or the chicken will steam.', recipe)).toBe(true)
    expect(isTipFromRecipe('Drying the thighs first keeps the crust crisp.', recipe)).toBe(false)
    expect(isTipFromRecipe('Rest 10 minutes.', recipe)).toBe(false)
    expect(isTipFromRecipe('', recipe)).toBe(false)
  })
})

describe('normalizeRecipeCore', () => {
  const answer = (markup: string) =>
    JSON.stringify({
      equipment: [],
      tags: [],
      allergens: [],
      ingredientGroups: [{ label: 'Main', items: [{ name: 'chicken', amount: '1 lb' }] }],
      stepPhases: [{ title: 'Cook', steps: [{ leadIn: 'Bake', markup }] }],
    })
  const ai = (...answers: string[]) => {
    const generateContent = vi.fn()
    for (const text of answers) generateContent.mockResolvedValueOnce({ text })
    return { generateContent, gemini: { models: { generateContent } } as unknown as GoogleGenAI }
  }
  const input = { sourceText: 'Bake the chicken for 40 minutes.' }

  it('sends an invented temperature back once and uses the corrected version', async () => {
    const { gemini, generateContent } = ai(
      answer('Bake the chicken at 400°F for 40 minutes.'),
      answer('Bake the chicken for 40 minutes.'),
    )
    const result = await normalizeRecipeCore(gemini, input, { timeoutMs: 1000 })
    expect(generateContent).toHaveBeenCalledTimes(2)
    expect(JSON.stringify(generateContent.mock.calls[1][0].contents)).toContain('400°F')
    expect(result.cookingLayout.stepPhases[0].steps[0].segments[0].value).toBe(
      'Bake the chicken for 40 minutes.',
    )
  })

  it('refuses the result when the AI keeps inventing it', async () => {
    const { gemini, generateContent } = ai(answer('Bake at 400°F.'), answer('Bake at 425°F.'))
    await expect(normalizeRecipeCore(gemini, input, { timeoutMs: 1000 })).rejects.toThrow(
      /added details/,
    )
    expect(generateContent).toHaveBeenCalledTimes(2)
  })

  it('asks only once when nothing was added', async () => {
    const { gemini, generateContent } = ai(answer('Bake the chicken for 40 minutes.'))
    await normalizeRecipeCore(gemini, input, { timeoutMs: 1000 })
    expect(generateContent).toHaveBeenCalledTimes(1)
  })
})

describe('what a formatted recipe lost', () => {
  it('lists times and heat the steps give and the format leaves out', () => {
    const steps = 'Bake at 400°F for 25 minutes. Rest for half an hour.'
    expect(findLostDetails(layout('Bake at 400°F for 25 minutes.', 'Rest 30 minutes.'), steps)).toEqual([])
    expect(findLostDetails(layout('Bake until golden.', 'Rest.'), steps)).toEqual(['25 minutes', '30 minutes', '400°F'])
  })

  it('accepts one of two printed temperature scales', () => {
    expect(findLostDetails(layout('Bake at 400°F.'), 'Bake at 400°F (200°C).')).toEqual([])
  })

  it('measures how much of a sentence comes from the recipe', () => {
    const recipe = 'Whisk the cornstarch into the milk and simmer until thick.'
    expect(sharedWords('Whisk cornstarch into milk, then simmer.', recipe)).toBe(1)
    expect(sharedWords('Garnish generously with toasted hazelnuts.', recipe)).toBe(0)
    expect(sharedWords('Serve.', recipe)).toBeNull()
  })
})
