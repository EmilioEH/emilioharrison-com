import { describe, expect, it, vi } from 'vitest'
import type { GoogleGenAI } from '@google/genai'
import { GEMINI_TEXT_MODEL, normalizeRecipeCore } from './normalize-recipe-core'

function mockGemini(response: unknown, impl?: (...args: unknown[]) => Promise<unknown>): GoogleGenAI {
  const generateContent = impl
    ? vi.fn(impl)
    : vi.fn(async () => ({ text: JSON.stringify(response) }))
  return { models: { generateContent } } as unknown as GoogleGenAI
}

describe('normalizeRecipeCore', () => {
  it('uses the model and settings picked in the blind test', async () => {
    expect(GEMINI_TEXT_MODEL).toBe('gemini-3.5-flash-lite')

    const gemini = mockGemini(null, async () => ({ text: '' }))
    await expect(
      normalizeRecipeCore(gemini, { sourceText: 'Salt.' }, { timeoutMs: 5000 }),
    ).rejects.toThrow(/empty/i)

    const [request] = vi.mocked(gemini.models.generateContent).mock.calls[0]
    expect(request.model).toBe(GEMINI_TEXT_MODEL)
    expect(request.config?.thinkingConfig).toEqual({ thinkingLevel: 'MINIMAL' })
    expect(request.config).not.toHaveProperty('maxOutputTokens')
  })

  it('keeps a tip the recipe prints after its last step, and drops one it never gives', async () => {
    const step = (techniqueNote: string) => ({
      leadIn: 'Take it off',
      markup: 'Take it off the heat and beat in the butter.',
      techniqueNote,
    })
    const gemini = mockGemini({
      ingredientGroups: [{ items: [{ name: 'coarse polenta', amount: '1¼ cups' }] }],
      stepPhases: [
        {
          title: 'Make the polenta',
          steps: [
            step('If the polenta gets stiff while it waits, whisk in a splash of hot water.'),
            step('Use a heavy pan so nothing scorches on the bottom.'),
          ],
        },
      ],
    })

    const { cookingLayout } = await normalizeRecipeCore(
      gemini,
      {
        sourceText: `1¼ cups coarse polenta
Take it off the heat and beat in the butter.
Tip: If the polenta gets stiff while it waits, whisk in a splash of hot water.
Leftovers keep 4 days in the refrigerator.`,
      },
      { timeoutMs: 5000 },
    )

    expect(cookingLayout.stepPhases[0].steps.map((s) => s.techniqueNote)).toEqual([
      'If the polenta gets stiff while it waits, whisk in a splash of hot water.',
      undefined,
    ])
    const [request] = vi.mocked(gemini.models.generateContent).mock.calls[0]
    expect(JSON.stringify(request.contents)).toContain('even when the recipe prints it after the last step')
  })

  it('normalizes returned ingredient units, aisles, and inline step amount segments', async () => {
    const gemini = mockGemini({
      suggestedTitle: 'Skillet Chicken',
      activeMinutes: 20,
      totalMinutes: 35,
      servings: 4,
      equipment: ['Skillet'],
      tags: ['weeknight'],
      allergens: ['Dairy'],
      ingredientGroups: [
        {
          label: 'Main',
          items: [
            {
              name: 'chicken breast',
              amount: '1.5 pounds',
              quantity: 1.5,
              unit: 'pounds',
              aisle: 'Meat',
            },
            {
              name: 'unsalted butter',
              amount: '2 tablespoons',
              quantity: 2,
              unit: 'tablespoons',
              aisle: 'Dairy',
            },
          ],
        },
      ],
      stepPhases: [
        {
          title: 'Sear',
          steps: [
            {
              leadIn: 'Sear chicken',
              markup: 'Melt {{2 tablespoons}} butter and sear {{1.5 pounds}} chicken until *golden brown*.',
              techniqueNote: 'Do not crowd the pan.',
            },
          ],
        },
      ],
    })

    const result = await normalizeRecipeCore(
      gemini,
      {
        sourceText: 'Melt 2 tbsp butter and sear 1.5 lbs chicken.',
        servings: 4,
      },
      { timeoutMs: 5000 },
    )

    expect(result.suggestedTitle).toBe('Skillet Chicken')
    expect(result.cookingLayout.ingredientGroups[0].items[0]).toMatchObject({
      name: 'chicken breast',
      quantity: 1.5,
      unit: 'lb',
      aisle: 'Meat & Seafood',
    })
    expect(result.cookingLayout.ingredientGroups[0].items[1]).toMatchObject({
      name: 'unsalted butter',
      quantity: 2,
      unit: 'tbsp',
      aisle: 'Dairy & Eggs',
    })
    expect(result.cookingLayout.stepPhases[0].steps[0].segments).toEqual([
      { type: 'text', value: 'Melt ' },
      { type: 'amount', value: '2 tbsp', quantity: 2, unit: 'tbsp', family: 'volume' },
      { type: 'text', value: ' butter and sear ' },
      { type: 'amount', value: '1½ lbs', quantity: 1.5, unit: 'lb', family: 'weight' },
      { type: 'text', value: ' chicken until ' },
      { type: 'cue', value: 'golden brown' },
      { type: 'text', value: '.' },
    ])
    // The recipe never said this, so it is left out.
    expect(result.cookingLayout.stepPhases[0].steps[0].techniqueNote).toBeUndefined()

    const generateContent = gemini.models.generateContent as ReturnType<typeof vi.fn>
    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        model: GEMINI_TEXT_MODEL,
        config: expect.objectContaining({
          responseMimeType: 'application/json',
          abortSignal: expect.any(AbortSignal),
        }),
      }),
    )
  })

  it('omits internal piece unit label for bare-count inline markup', async () => {
    const gemini = mockGemini({
      equipment: [],
      tags: [],
      allergens: ['Eggs'],
      ingredientGroups: [
        {
          label: 'Main',
          items: [{ name: 'eggs', amount: '2', quantity: 2, unit: 'piece', aisle: 'Dairy & Eggs' }],
        },
      ],
      stepPhases: [
        {
          title: 'Cook',
          steps: [{ leadIn: 'Crack', markup: 'Crack {{2}} eggs into the bowl.' }],
        },
      ],
    })

    const result = await normalizeRecipeCore(
      gemini,
      { sourceText: 'Crack 2 eggs into the bowl.' },
      { timeoutMs: 5000 },
    )

    expect(result.cookingLayout.stepPhases[0].steps[0].segments).toEqual([
      { type: 'text', value: 'Crack ' },
      { type: 'amount', value: '2', quantity: 2, unit: 'piece', family: 'count' },
      { type: 'text', value: ' eggs into the bowl.' },
    ])
  })

  it('rejects empty ingredientGroups or stepPhases', async () => {
    const gemini = mockGemini({
      equipment: [],
      tags: [],
      allergens: [],
      ingredientGroups: [],
      stepPhases: [],
    })

    await expect(
      normalizeRecipeCore(gemini, { sourceText: 'Salt and pepper.' }, { timeoutMs: 5000 }),
    ).rejects.toThrow(/ingredientGroups|stepPhases|empty/i)
  })

  it('forwards externalSignal cancellation and timeout cleanly', async () => {
    const externalController = new AbortController()
    const gemini = mockGemini(null, async (req) => {
      const signal = (req as { config?: { abortSignal?: AbortSignal } }).config?.abortSignal
      return new Promise((_, reject) => {
        if (signal?.aborted) {
          reject(signal.reason ?? new Error('Aborted'))
          return
        }
        signal?.addEventListener('abort', () => {
          reject(signal.reason ?? new Error('Aborted'))
        })
      })
    })

    const promise = normalizeRecipeCore(
      gemini,
      { sourceText: 'Test recipe' },
      { timeoutMs: 5000, externalSignal: externalController.signal },
    )
    externalController.abort(new Error('Cancelled by caller'))
    await expect(promise).rejects.toThrow(/Cancelled by caller/)

    const slowGemini = mockGemini(null, async (req) => {
      const signal = (req as { config?: { abortSignal?: AbortSignal } }).config?.abortSignal
      return new Promise((_, reject) => {
        signal?.addEventListener('abort', () => {
          reject(signal.reason ?? new Error('Timed out'))
        })
      })
    })
    await expect(
      normalizeRecipeCore(slowGemini, { sourceText: 'Slow recipe' }, { timeoutMs: 20 }),
    ).rejects.toThrow(/timed out/i)
  })
})
