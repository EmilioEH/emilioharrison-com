import type { GoogleGenAI } from '@google/genai'
import { describe, expect, it } from 'vitest'
import { allSteps } from './cooking-format'
import { formatForCooking } from './cooking-format-core'
import { FORMAT_VERSION, toCookingLayout } from './cooking-format-layout'

/**
 * A made-up recipe with everything that went wrong in the first real recipe, on Dec 31, 2026: a
 * total of "2 days", the water of the sauce on every step with water, notes as numbered steps, no
 * weight for "~2 cups", and whole paragraphs in one step.
 */
const recipe = {
  title: 'Red Beef Dumplings',
  servings: 30,
  ingredients: [
    '2 lb beef chuck, fat trimmed, cut into chunks', '3 oz dried red chiles, stemmed', '~2 cups water, plus more for soaking', '1 tsp ground cumin',
    '4 cups all-purpose flour', '~1½ cups chicken, beef, or vegetable broth', '~30–35 dried bamboo leaves',
  ].map((line) => ({ name: line, original: line })),
  steps: [
    'Soak the bamboo leaves in a bowl of hot water for 1 hour until soft.',
    'Blend the chiles with ~2 cups water and the cumin until smooth.',
    'Put the beef in a pot and pour in the sauce. Cover and braise for 2 hours until tender.',
    'Shred the beef in the pot. Let it cool slightly.',
    'Stir the flour and broth into a soft dough.',
    'Pat a soaked leaf dry and lay it shiny side up. Spread a thin, even layer of dough across the middle, leaving the edges bare. Spoon beef filling down the center. Fold both sides over the filling, then tuck the end under.',
    'Fill a steamer with water to just below the basket and bring to a simmer. Stand the dumplings in the basket and steam over the simmering water. Check starting at 60 minutes (up to 1 hr 30 min) until the leaf peels away. Let cool 10 minutes before unwrapping.',
    'Make the filling ahead: Cook the beef up to 2 days ahead and refrigerate.',
    'Reheating: Steam thawed dumplings 10–15 min (or frozen 20–25 min).',
    'Dough for 60 dumplings: 8 cups flour • 1 tbsp salt • ~3 cups broth',
    'Original recipe source: A Friend — https://example.com/dumplings',
    'What to drink with it: Cold beer.',
  ],
}

const item = (amount: string, name: string, extra = {}) => ({ name, amount, state: '', prep: '', ...extra })
const ingredients = {
  isIncomplete: false,
  makes: { amount: '30', of: 'dumplings' },
  parts: [
    { label: 'Red sauce', items: [item('3 oz', 'dried red chiles', { state: 'stemmed' }), item('~2 cups', 'water', { note: 'plus more for soaking' }), item('1 tsp', 'ground cumin')] },
    { label: 'Beef filling', items: [item('2 lb', 'beef chuck', { state: 'fat trimmed, cut into chunks' })] },
    { label: 'Dough', items: [item('4 cups', 'all-purpose flour'), item('~1½ cups', 'chicken, beef, or vegetable broth')] },
    { label: 'Wrappers', items: [item('~30–35', 'dried bamboo leaves')] },
  ],
  tags: [],
  allergens: [],
}
const step = (from: number[], action: string, uses: string[], detail = '', time = '', extra = {}) => ({
  from, action, uses: uses.map((id) => ({ id })), detail, time, ...extra,
})
const [, , , , , fold, steam] = recipe.steps
const steps = {
  tools: ['Large pot', 'Dutch oven', 'Steamer'],
  // Only the last one is left for the AI to point out. Step 5 is cooking, so that one isn't believed.
  notes: [8, 5],
  unclear: ['The recipe says to leave the edges bare, and to spread to the edges.', 'It takes 45 minutes at https://example.com'],
  phases: [
    {
      title: 'Make the Sauce, Braise and Fold',
      steps: [
        step([2], 'Blend the red sauce', ['i1', 'i2', 'i3'], 'Until smooth.'),
        step([3], 'Braise the beef', ['i4'], 'Pour in the sauce and cover, until tender.', '2 hours'),
      ],
    },
    {
      title: 'While the beef braises',
      during: '2 hours',
      steps: [
        step([1], 'Soak the bamboo leaves', ['i7'], 'Place the leaves in a bowl and cover with hot water until soft.', '1 hour', { when: 'When the braise has 1 hour left' }),
        step([5], 'Mix the dough', ['i5', 'i6'], 'Until soft.'),
      ],
    },
    {
      title: 'Fold and steam',
      steps: [
        step([4], 'Shred the beef in the pot', ['i4'], 'Let it cool slightly.'),
        step([6], 'Assemble the dumplings', ['i7', 'i4', 'i2'], fold),
        step([7], 'Steam and rest the dumplings', ['i2'], steam, '60 min to 1 hr 30 min'),
        step([], 'Make the filling ahead', [], 'Cook the beef up to 2 days ahead.'),
      ],
    },
  ],
}

async function run() {
  const answers = [ingredients, steps, steps].map((answer) => JSON.stringify(answer))
  const prompts: string[] = []
  const client = {
    models: {
      generateContent: async ({ contents }: { contents: Array<{ parts: Array<{ text: string }> }> }) => {
        prompts.push(contents.at(-1)!.parts[0].text)
        return { text: answers.shift() }
      },
    },
  } as unknown as GoogleGenAI
  const result = await formatForCooking(client, recipe, { timeoutMs: 1000 })
  const layout = toCookingLayout(result.format, { servings: 30, minutes: 180 })
  return { ...result, prompts, layout, steps: allSteps(result.format.phases) }
}

describe('a long recipe with a filling, a dough and notes', async () => {
  const { format, layout, steps: shown, prompts, asks } = await run()
  const find = (action: string) => shown.find((one) => one.action.startsWith(action))!

  it('counts only cooking and waiting, and work during a wait once', () => {
    // 2 hours of braising, up to 1½ of steaming, and a little for the rest.
    expect(format.aboutMinutes).toBe(225)
    // The saved 3 hours leave the steaming out.
    expect(layout.totalMinutes).toBe(225)
    expect(layout.ingredientGroups[0].about).toMatchObject({ isTotalWorkedOut: true, version: FORMAT_VERSION })
  })

  it('lists the water of the sauce only in the sauce', () => {
    const withWater = shown.filter((one) => one.uses.some((use) => use.name === 'water'))
    expect(withWater.map((one) => one.action)).toEqual(['Blend the red sauce'])
    expect(find('Soak').detail).toContain('cover with hot water')
    expect(find('Fill a steamer').detail).toContain('To just below the basket')
  })

  it('keeps notes word for word, and never as a step', () => {
    expect(format.notes).toEqual(recipe.steps.slice(7))
    expect(layout.ingredientGroups[0].about?.notes).toEqual(recipe.steps.slice(7))
    expect(shown.map((one) => one.action).join()).not.toMatch(/ahead|reheat|source/i)
    expect(prompts[0]).not.toContain('Make the filling ahead:')
    expect(prompts[1]).toContain('8. What to drink with it')
  })

  it('weighs rough amounts, and a choice of broths', () => {
    expect(format.parts[0].items[1].weight).toBe('about 475 g')
    expect(format.parts[2].items[1].weight).toBe('about 375 g')
  })

  it('asks for short steps once, and otherwise makes them itself', () => {
    expect(asks).toBe(3)
    expect(prompts[2]).toContain('Assemble the dumplings')
    expect(shown.slice(5)).toMatchObject([
      { action: 'Pat a soaked leaf dry', detail: 'Lay it shiny side up.', uses: [{ amount: '~30–35' }] },
      { action: 'Spread a thin, even layer of dough', detail: 'Across the middle, leaving the edges bare.' },
      { action: 'Spoon beef filling down the center' },
      { action: 'Fold both sides over the filling', detail: 'Tuck the end under.' },
      { action: 'Fill a steamer with water', detail: 'To just below the basket. Bring to a simmer.' },
      { action: 'Stand the dumplings in the basket', time: '1 to 1½ hours' },
      { action: 'Let cool before unwrapping', time: '10 min' },
    ])
  })

  it('stops weighing the beef once it is braised', () => {
    expect(find('Braise the beef').uses).toMatchObject([{ amount: '2 lb', weight: '905 g' }])
    const after = shown.slice(shown.indexOf(find('Shred')))
    expect(after.flatMap((one) => one.uses).some((use) => use.name.includes('beef'))).toBe(false)
  })

  it('says where the recipe contradicts itself, with nothing it does not say', () => {
    expect(format.gaps).toEqual(['The recipe says to leave the edges bare, and to spread to the edges.'])
    expect(format.phases[0].title).toBe('Make the sauce, braise and fold')
    expect(format.tools).toEqual(['large pot', 'Dutch oven', 'steamer'])
  })
})
