import type { GoogleGenAI } from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import { addMissingPrep, checkIngredients, checkSteps, readIngredients, readSteps } from './cooking-format'
import { weightText } from './ingredient-weights'
import { formatForCooking, ingredientsPrompt, numberedSteps, readSections, stepsPrompt } from './cooking-format-core'

const input = {
  title: 'Braised Beef',
  sourceText: 'Braised Beef\nServes 6. Store up to 3 days.',
  ingredients: [
    { name: 'beef chuck', original: '3 lb beef chuck, cut into chunks' },
    { name: 'kosher salt', original: '2½ tsp kosher salt, divided' },
    { name: 'olive oil', original: '2 tbsp olive oil' },
    { name: 'red onion', original: '1 red onion, thinly sliced' },
    { name: 'black pepper', original: 'Black pepper' },
  ],
  steps: [
    '1. Season the beef with 1¼ tsp salt and pepper. Brown it in the oil.',
    '2. Cover and braise for 2 hours, until tender.',
    '3. Toss the onion with the remaining salt and rest for 30 minutes.',
  ],
}
const item = (name: string, amount: string, extra = {}) => ({ name, amount, state: '', prep: '', ...extra })
const goodParts = () => ({
  isIncomplete: false,
  makes: { amount: '6', of: 'servings' },
  parts: [
    {
      label: 'Beef',
      items: [
        item('beef chuck', '3 lb', { state: 'cut into chunks', prep: 'cut into chunks' }),
        item('kosher salt', '1¼ tsp'),
        item('olive oil', '2 tbsp'),
        item('black pepper', ''),
      ],
    },
    {
      label: 'Onions',
      items: [item('red onion', '1', { state: 'thinly sliced', prep: 'thinly slice' }), item('kosher salt', '1¼ tsp')],
    },
  ],
})
const goodSteps = () => ({
  tools: ['Dutch oven'],
  phases: [
    {
      title: 'Cook the beef',
      steps: [
        { from: [], action: 'Cut up the beef', uses: [{ id: 'i1' }], detail: 'Into chunks.' },
        { from: [1], action: 'Season the beef', uses: [{ id: 'i1' }, { id: 'i2' }, { id: 'i4' }] },
        { from: [1], action: 'Brown the beef', uses: [{ id: 'i3' }] },
        { from: [2], action: 'Braise the beef', uses: [], time: '2 hours', detail: 'Cover. Cook until tender.' },
      ],
    },
    {
      title: 'While the beef braises',
      during: '2 hours',
      steps: [
        { from: [], action: 'Slice the onion', uses: [{ id: 'i5' }], detail: 'Thinly.' },
        { from: [3], when: 'When 30 minutes are left', action: 'Salt the onion', uses: [{ id: 'i5' }, { id: 'i6' }], time: '30 minutes' },
      ],
    },
  ],
})
const source = [input.sourceText, ...input.ingredients.map((i) => i.original), ...input.steps].join('\n')
const steps = numberedSteps(input)

const gemini = (...answers: unknown[]) => {
  const generateContent = vi.fn(async (_request: { contents: Array<{ parts: Array<{ text: string }> }> }) => {
    const next = answers.shift()
    return { text: typeof next === 'string' ? next : JSON.stringify(next), usageMetadata: {} }
  })
  return { client: { models: { generateContent } } as unknown as GoogleGenAI, generateContent }
}

describe('reading the ingredients', () => {
  it('numbers them and works out the weights itself', () => {
    const { parts } = readIngredients(goodParts(), source)
    expect(parts.flatMap((p) => p.items.map((i) => i.id))).toEqual(['i1', 'i2', 'i3', 'i4', 'i5', 'i6'])
    expect(parts[0].items[0].weight).toBe('1360 g')
    expect(parts[0].items[2].weight).toBe('27 g')
    expect(weightText('garlic powder', '½ tsp')).toBe('2 g')
    expect(weightText('something odd', '1 cup')).toBeUndefined()
    expect(weightText('eggs', '2')).toBe('about 100 g')
  })

  it('keeps a weight the recipe prints and drops one the AI made up', () => {
    const answer = { parts: [{ label: 'Dough', items: [item('flour', '2 cups', { weight: '250 g' }), item('odd', '1 cup', { weight: '999 g' })] }] }
    const items = readIngredients(answer, '2 cups (250 g) flour\n1 cup odd').parts[0].items
    expect(items[0].weight).toBe('250 g')
    expect(items[1].weight).toBeUndefined()
  })

  it('never lets marks through', () => {
    const answer = { parts: [{ label: '*Dough*', items: [item('{{1 cup}} flour', '{{1 cup}}')] }] }
    expect(JSON.stringify(readIngredients(answer, ''))).not.toMatch(/\{\{|\*/)
  })
})

describe('checking the ingredients', () => {
  const check = (change: (raw: ReturnType<typeof goodParts>) => void) => {
    const raw = goodParts()
    change(raw)
    return checkIngredients(readIngredients(raw, source).parts, input)
  }
  it('accepts an amount split between two parts', () => expect(check(() => {})).toEqual([]))
  it('finds a wrong split', () =>
    expect(check((raw) => (raw.parts[1].items[1].amount = '2 tsp'))).toMatchObject([{ kind: 'amount-wrong' }]))
  it('finds a missing ingredient, with or without an amount', () => {
    expect(check((raw) => raw.parts[0].items.splice(2, 1))).toMatchObject([{ kind: 'ingredient-missing', text: '2 tbsp olive oil' }])
    expect(check((raw) => raw.parts[0].items.splice(3, 1))).toMatchObject([{ kind: 'ingredient-missing', text: 'Black pepper' }])
  })
  it('accepts amounts with two measures, and ranges', () => {
    const lines = { ingredients: [{ name: '', original: '1 cup plus 2 tbsp sugar' }, { name: '', original: '~35 to 40 dried corn husks' }] }
    const parts = readIngredients({ parts: [{ label: 'x', items: [item('sugar', '1 cup plus 2 tbsp'), item('dried corn husks', '35 to 40')] }] }, '').parts
    expect(checkIngredients(parts, lines)).toEqual([])
  })
  it('adds up "½ plus ⅛ teaspoon"', () => {
    const lines = { ingredients: [{ name: '', original: '½ plus ⅛ teaspoon pepper, divided' }] }
    const split = (...amounts: string[]) =>
      checkIngredients(readIngredients({ parts: amounts.map((amount) => ({ label: 'x', items: [item('pepper', amount)] })) }, '').parts, lines)
    expect(split('¼ tsp plus ⅛ tsp', '¼ tsp')).toEqual([])
    expect(split('⅜ tsp', '¼ tsp')).toEqual([])
    expect(split('½ tsp')).toHaveLength(1)
  })
})

describe('checking the steps', () => {
  const { parts } = readIngredients(goodParts(), source)
  const check = (change: (raw: ReturnType<typeof goodSteps>) => void) => {
    const raw = goodSteps()
    change(raw)
    return checkSteps(readSteps(raw, parts), parts, steps, source)
  }
  it('accepts a good answer', () => expect(check(() => {})).toEqual([]))
  it('finds a time the recipe never gives, and one that was lost', () => {
    const problems = check((raw) => (raw.phases[0].steps[3].time = '3 hours'))
    expect(problems.map((p) => p.kind).sort()).toEqual(['detail-added', 'detail-lost'])
  })
  it('lets "when" add up the recipe\'s own times, and nothing else', () => {
    const at = (when: string) => check((raw) => void Object.assign(raw.phases[1].steps[1], { when }))
    expect(at('When the beef has 90 minutes left')).toEqual([])
    expect(at('When the beef has 40 minutes left')).toMatchObject([{ kind: 'detail-added' }])
  })
  it('finds a step of the recipe that nobody covered', () =>
    expect(check((raw) => (raw.phases[1].steps[1].from = []))).toMatchObject([{ kind: 'step-missing' }]))
  it('finds ingredients nobody uses and ids that do not exist', () => {
    const problems = check((raw) => (raw.phases[0].steps[2].uses = [{ id: 'i99' }]))
    expect(problems.map((p) => p.kind)).toEqual(['unknown-ingredient', 'ingredient-unused'])
  })
  it('finds prep that comes too late, and puts it at the start', () => {
    const raw = goodSteps()
    raw.phases[1].steps.shift()
    const { phases } = readSteps(raw, parts)
    expect(checkSteps({ phases, tools: [] }, parts, steps, source)).toMatchObject([{ kind: 'prep-late' }])
    const fixed = addMissingPrep(parts, phases)
    expect(fixed[0]).toMatchObject({ title: 'Get ready', steps: [{ uses: [{ name: 'red onion', prep: 'thinly slice' }] }] })
    expect(addMissingPrep(parts, readSteps(goodSteps(), parts).phases)[0].title).toBe('Cook the beef')
  })
  it('reads "another minute" as one minute', () => {
    const { parts: egg } = readIngredients({ parts: [{ label: 'x', items: [item('egg whites', '3')] }] }, '')
    const whip = { phases: [{ title: 'Whip', steps: [{ from: [1], action: 'Whip the egg whites', uses: [{ id: 'i1' }], time: '1 min' }] }] }
    expect(checkSteps(readSteps(whip, egg), egg, ['Whip the whites for another minute.'], 'Whip for another minute.')).toEqual([])
  })
  it('fills in the amounts, also for a part of an ingredient', () => {
    const raw = goodSteps()
    raw.phases[0].steps[2].uses = [{ id: 'i3', amount: '1 tbsp' } as never]
    const use = readSteps(raw, parts).phases[0].steps[2].uses[0]
    expect(use).toEqual({ id: 'i3', name: 'olive oil', amount: '1 tbsp', weight: '14 g' })
  })
})

describe('asking', () => {
  it('needs two questions when both answers are good', async () => {
    const { client, generateContent } = gemini(goodParts(), goodSteps())
    const result = await formatForCooking(client, input, { timeoutMs: 1000 })
    expect(result).toMatchObject({ asks: 2, first: [], left: [] })
    expect(result.format).toMatchObject({ makes: { amount: '6', of: 'servings' }, aboutMinutes: 135, isIncomplete: false })
    expect(generateContent.mock.calls[1][0].contents[0].parts[0].text).toContain('i1: 3 lb beef chuck, cut into chunks [first: cut into chunks]')
  })

  it('sends a wrong answer back once, saying what is wrong', async () => {
    const bad = goodParts()
    bad.parts[0].items.splice(2, 1)
    const { client, generateContent } = gemini(bad, goodParts(), goodSteps())
    const result = await formatForCooking(client, input, { timeoutMs: 1000 })
    expect(generateContent.mock.calls[1][0].contents.at(-1)!.parts[0].text).toContain('not in your list: 2 tbsp olive oil')
    expect(result).toMatchObject({ asks: 3, first: [{ kind: 'ingredient-missing' }], left: [] })
  })

  it('keeps the first answer when the second is worse or unreadable', async () => {
    const bad = goodSteps()
    bad.phases[0].steps[3].time = '3 hours'
    const { client } = gemini(goodParts(), bad, 'not json')
    const result = await formatForCooking(client, input, { timeoutMs: 1000 })
    expect(result.left.map((p) => p.kind).sort()).toEqual(['detail-added', 'detail-lost'])
  })

  it('shows the recipe\'s own words where the second answer is wrong too', async () => {
    const bad = goodSteps()
    bad.phases[0].steps[3].time = '3 hours'
    const { client } = gemini(goodParts(), bad, bad)
    const { format } = await formatForCooking(client, input, { timeoutMs: 1000 })
    const braise = format.phases[0].steps[3]
    expect(braise.time).toBeUndefined()
    expect(braise.ownWords).toBe('Cover and braise for 2 hours, until tender.')
  })

  it('fails when no answer can be read', async () => {
    const { client } = gemini('nope', '{"parts":[]}')
    await expect(formatForCooking(client, input, { timeoutMs: 1000 })).rejects.toThrow(/no ingredients/)
  })

  it('checks pasted text by its own headings', async () => {
    const sourceText = 'Soup\n\nIngredients:\nBroth\n- 1 cup rice\n- 2 cups broth\n\nDirections\n1. Boil the rice in the broth for 10 minutes.\n2. Serve it in a bowl.'
    expect(readSections(sourceText)).toEqual({
      ingredients: ['1 cup rice', '2 cups broth'],
      steps: ['1. Boil the rice in the broth for 10 minutes.', '2. Serve it in a bowl.'],
    })
    expect(readSections('Soup\nBoil the rice.')).toBeNull()
    const { client, generateContent } = gemini({ parts: [{ label: 'Soup', items: [item('rice', '1 cup')] }] }, 'x', 'x', 'x')
    await formatForCooking(client, { sourceText }, { timeoutMs: 1000 }).catch(() => {})
    expect(generateContent.mock.calls[1][0].contents.at(-1)!.parts[0].text).toContain('not in your list: 2 cups broth')
  })

  it('works from the text alone when a recipe has no lists', () => {
    expect(numberedSteps({ sourceText: 'Soup\n1 cup rice\nBoil the rice in plenty of salted water for 10 minutes.' })).toHaveLength(1)
    expect(numberedSteps({ steps: ['1 Adjust the rack.', '2) Bake.', '3 Eggs go in.', '2 Eggs go in.'] })).toEqual([
      'Adjust the rack.', 'Bake.', 'Eggs go in.', '2 Eggs go in.',
    ])
    expect(ingredientsPrompt(input, steps)).toContain('1. Season the beef')
    expect(stepsPrompt(input, [], steps)).toContain('3. Toss the onion')
  })
})
