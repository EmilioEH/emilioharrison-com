import { describe, expect, it } from 'vitest'
import { allSteps, checkSteps, readIngredients, readSteps } from './cooking-format'
import { finishSteps, repairIngredients, workOutMinutes } from './cooking-format-finish'
import { aboutRecipe, FORMAT_VERSION, isCookingFormat, stepSentence, toCookingLayout } from './cooking-format-layout'

/** Made-up recipes with the mistakes Gemini Helium made in the family's test. */

const part = (label: string, ...items: Array<[string, string, object?]>) => ({
  label,
  items: items.map(([name, amount, extra]) => ({ name, amount, state: '', prep: '', ...extra })),
})
const step = (from: number[], action: string, uses: string[] = [], extra = {}) => ({
  from,
  action,
  uses: uses.map((use) => ({ id: use.split(' ')[0], ...(use.includes(' ') ? { amount: use.slice(use.indexOf(' ') + 1) } : {}) })),
  ...extra,
})
function run(rawParts: object[], phases: object[], sourceSteps: string[], lines = '') {
  const source = [lines, ...sourceSteps].join('\n')
  const { parts } = readIngredients({ parts: rawParts }, source)
  const answer = readSteps({ phases, tools: [] }, parts, source)
  const problems = checkSteps(answer, parts, sourceSteps, source)
  const finished = finishSteps(answer.phases, parts, problems, sourceSteps)
  return { parts, problems, ...finished, steps: allSteps(finished.phases) }
}
const phase = (title: string, ...steps: object[]) => ({ title, steps })

describe('the same amount in two cooking steps', () => {
  const nuts = part('Cake', ['pecans', '3 cups', { state: 'chopped', prep: 'chop' }], ['flour', '1 cup'])
  const own = ['Mix the flour with 2 cups pecans.', 'Sprinkle the remaining 1 cup pecans on top.']

  it('is sent back, and then replaced by the recipe\'s own words', () => {
    const { problems, steps } = run(
      [nuts],
      [phase('Bake', step([], 'Chop the pecans', ['i1']), step([1], 'Mix the batter', ['i1', 'i2']), step([2], 'Top the cake', ['i1']))],
      own,
    )
    expect(problems).toMatchObject([{ kind: 'used-twice', item: 'i1', steps: [1, 2] }])
    expect(steps[0].uses).toMatchObject([{ amount: '3 cups', prep: 'chop' }])
    expect(steps[1]).toMatchObject({ uses: [{ amount: '' }, { amount: '1 cup' }], ownWords: own[0] })
    expect(steps[2]).toMatchObject({ uses: [{ amount: '' }], ownWords: own[1] })
  })

  it('is fine when the amounts are split, or when a piece of meat comes back', () => {
    const split = [phase('Bake', step([1], 'Mix the batter', ['i1 2 cups', 'i2']), step([2], 'Top the cake', ['i1 1 cup']))]
    expect(run([nuts], split, own).problems.filter(({ kind }) => kind !== 'prep-late')).toEqual([])
    const pork = run(
      [part('Pork', ['pork shoulder', '2 lb'])],
      [phase('Cook', step([1], 'Salt the pork', ['i1']), step([1], 'Brown the pork', ['i1']))],
      ['Salt the pork, then brown it.'],
    )
    expect(pork.problems).toEqual([])
  })

  it('gives "plus more" only to taste', () => {
    const { problems, steps } = run(
      [part('Fish', ['kosher salt', '½ tsp', { note: 'plus more for seasoning' }], ['rice', '1 cup'], ['cod', '1 lb'])],
      [phase('Cook', step([1], 'Boil the rice', ['i1', 'i2']), step([2], 'Season the cod', ['i3', 'i1']), step([2], 'Fry the cod'))],
      ['Boil the rice with the salt.', 'Season the cod with salt and fry it.'],
    )
    expect(problems).toEqual([])
    expect(steps[0].uses[0].amount).toBe('½ tsp')
    expect(steps[1].uses[1].amount).toBe('to taste')
  })
})

describe('the total time', () => {
  const read = (...phases: object[]) => workOutMinutes(readSteps({ phases }, []).phases)
  it('counts work during a wait once, and never less than the longest wait', () => {
    expect(
      read(phase('Cook', step([1], 'Braise', [], { time: '2 hours' })), {
        ...phase('While it braises', step([2], 'Rest the onions', [], { time: '30 minutes' })),
        during: '2 hours',
      }),
    ).toBe(120)
    expect(read(phase('Cook', step([1], 'Roast', [], { time: '20 to 25 min' }), step([1], 'Rest', [], { detail: 'Let it stand 5 minutes.' })))).toBe(30)
  })
  it('says days when there are days', () => {
    expect(read(phase('Bake', step([1], 'Bake', [], { time: '25 min' }), step([1], 'Dry the bread', [], { time: '3 days' })))).toBe(3 * 24 * 60)
  })
})

describe('bold lines the AI forgot', () => {
  const { steps } = run(
    [part('Fish', ['corn', '4 ears'], ['unsalted butter', '4 tbsp'], ['cod fillets', '4'])],
    [
      phase(
        'Cook',
        step([1], 'Roast the corn', ['i1'], { time: '20 min' }),
        step([1], 'Make the lime butter', ['i2']),
        step([1], 'Chill the cod', ['i3']),
        step([2], 'Coat the corn', [], { detail: 'Add 2 tablespoons lime butter to the corn.' }),
        step([2], 'Roast the fish', [], { detail: 'Place the cod on the sheet.' }),
        step([2], 'Serve', [], { detail: 'Dot the remaining lime butter over it.' }),
      ),
    ],
    ['Roast corn 20 minutes. Make lime butter.', 'Coat, roast, serve.'],
  )
  it('come back when food goes in again', () => {
    expect(steps[3].uses).toEqual([{ id: 'i1', name: 'corn', amount: '4 ears' }, { name: 'lime butter', amount: '2 tbsp' }])
    expect(steps[4].uses).toEqual([{ id: 'i3', name: 'cod fillets', amount: '4' }])
    expect(steps[5].uses).toEqual([{ name: 'lime butter', amount: 'the rest' }])
  })
  it('are not added for food that only gets mentioned', () => expect(steps[1].uses).toHaveLength(1))
})

describe('prep and parts', () => {
  const { parts, problems, steps, gaps } = run(
    [
      part('Cornbread', ['cornmeal', '2 cups']),
      part('Pudding', ['stale cornbread', '8 cups', { state: 'cubed', prep: 'cube', note: 'recipe below' }], ['bacon', '3 slices', { state: 'crumbled', prep: 'crumble' }]),
    ],
    [
      phase('Bake', step([1], 'Bake the cornbread', ['i1'], { time: '20 min' }), step([1], 'Cut up the cornbread', [], { detail: 'Into squares.' })),
      phase('Prep', step([], 'Prep', ['i2', 'i3'], { detail: 'Cube the cornbread and crumble the bacon.' })),
      phase('Finish', step([2], 'Bake the pudding', ['i2'], { time: '40 min' }), step([3], 'Stir in the bacon', ['i3'], { detail: 'Off the heat, with the baking soda.' })),
    ],
    ['Bake the cornbread for 20 minutes. Cut it up into squares.', 'Bake the pudding for 40 minutes.', 'Stir in the bacon crumbles off the heat.'],
  )
  it('points back to the part that makes it, and does not repeat its prep', () => {
    expect(parts[1].items[0]).toMatchObject({ madeIn: 'Cornbread' })
    expect(parts[1].items[0].note).toBeUndefined()
    expect(problems).toMatchObject([{ kind: 'prep-twice', item: 'i2' }])
    expect(steps[2]).toEqual({ action: 'Prep', from: [], uses: [{ id: 'i3', name: 'bacon', amount: '3 slices', prep: 'crumble', weight: 'about 84 g' }] })
  })
  it('says what the recipe leaves out', () => expect(gaps).toEqual(['The recipe doesn’t say when to cook the bacon.']))
})

describe('putting the recipe back', () => {
  it('adds a lost step and a lost ingredient in its own words', () => {
    const { steps } = run([part('Soup', ['rice', '1 cup'])], [phase('Cook', step([1], 'Boil the rice', ['i1']))], ['Boil the rice.', 'Chill it overnight in a jar.'])
    expect(steps[1]).toMatchObject({ action: 'Follow the recipe here', ownWords: 'Chill it overnight in a jar.' })
    const { parts } = readIngredients({ parts: [part('Soup', ['rice', '1 cup'])] }, '')
    const fixed = repairIngredients(parts, [{ kind: 'ingredient-missing', text: '2 tablespoons olive oil' }])
    expect(fixed[1]).toEqual({ label: 'Also in the recipe', items: [{ id: 'i2', name: 'olive oil', amount: '2 tbsp' }] })
  })
})

describe('saving it', () => {
  const format = {
    makes: { amount: '35', of: 'tamales' }, isIncomplete: false, tools: ['steamer'], tags: ['Weekend'], allergens: ['Pork'], gaps: [],
    aboutMinutes: 200,
    parts: [{ label: 'Filling', items: [
      { id: 'i1', name: 'pork shoulder', amount: '4 lb', weight: '1815 g', state: 'cut up' },
      { id: 'i2', name: 'masa', amount: '2 cups', weight: '999 g' },
      { id: 'i3', name: 'red sauce', amount: '1 cup', madeIn: 'Red sauce' },
    ] }],
    phases: [{ title: 'Cook', steps: [{ action: 'Braise the pork', uses: [{ id: 'i1', name: 'pork shoulder', amount: '4 lb' }], time: '3 hours', detail: 'Cover it.', from: [1] }] }],
  }
  const layout = toCookingLayout(format)
  it('fits the layout the rest of the app reads', () => {
    expect(isCookingFormat(layout)).toBe(true)
    expect(layout).toMatchObject({ servings: 35, totalMinutes: 200, equipment: ['steamer'], allergens: ['Pork'] })
    expect(Object.keys(layout).sort()).toEqual(['allergens', 'equipment', 'ingredientGroups', 'servings', 'stepPhases', 'tags', 'totalMinutes'])
    expect(aboutRecipe(layout)).toEqual({ makesOf: 'tamales', isTotalWorkedOut: true, version: FORMAT_VERSION })
    const [pork, masa] = layout.ingredientGroups[0].items
    expect(pork).toMatchObject({ quantity: 4, unit: 'lb', prep: 'cut up', aisle: 'Meat & Seafood' })
    expect(pork.weight).toBeUndefined()
    expect(masa.weight).toBe('999 g')
    expect(stepSentence(layout.stepPhases[0].steps[0])).toBe('Braise the pork: {{4 lb}} pork shoulder. 3 hours. Cover it.')
  })
  it('trusts a printed total unless one wait is longer', () => {
    expect(toCookingLayout(format, { minutes: 240 })).toMatchObject({ totalMinutes: 240 })
    expect(aboutRecipe(toCookingLayout(format, { minutes: 240 })).isTotalWorkedOut).toBeUndefined()
    expect(toCookingLayout(format, { minutes: 60 }).totalMinutes).toBe(200)
  })
})
