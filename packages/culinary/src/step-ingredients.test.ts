import { describe, expect, it } from 'vitest'
import { formatStepMarkup, parseStepMarkup } from './cooking-layout'
import { listStepIngredients, type StepIngredientSource } from './step-ingredients'

function read(sources: StepIngredientSource[], markup: string[]) {
  return listStepIngredients(sources, markup.map(parseStepMarkup)).map((step) => ({
    text: formatStepMarkup(step.segments),
    uses: step.uses.map((use) =>
      [
        sources[use.ingredient].name,
        use.mode,
        ...(use.quantity !== undefined ? [`${use.quantity} ${use.unit ?? ''}`.trim()] : []),
      ].join(' / '),
    ),
  }))
}

const potPie: StepIngredientSource[] = [
  { name: 'yellow onion', quantity: 1, unit: 'piece', prep: 'diced' },
  { name: 'carrots', quantity: 3, unit: 'piece', prep: 'peeled and sliced' },
  { name: 'celery', quantity: 2, unit: 'stalk' },
  { name: 'garlic cloves', quantity: 3, unit: 'clove' },
  { name: 'fresh thyme', quantity: 1, unit: 'tbsp' },
  { name: 'unsalted butter', quantity: 5, unit: 'tbsp' },
  { name: 'all-purpose flour', quantity: 1 / 3, unit: 'cup' },
  { name: 'chicken broth', quantity: 2, unit: 'cup' },
  { name: 'heavy cream', quantity: 0.5, unit: 'cup' },
  { name: 'kosher salt', quantity: 1, unit: 'tsp' },
  { name: 'black pepper', quantity: 0.5, unit: 'tsp' },
  { name: 'cooked chicken', quantity: 3, unit: 'cup' },
]

describe('listStepIngredients', () => {
  it('finds ingredients by the short names steps use, including the ones Chefboard misses', () => {
    const steps = read(potPie, [
      'Set the oven to 400°F.',
      'Melt the butter. Add the onion, carrots and celery with the salt and cook 8 minutes.',
      'Stir in the garlic and thyme.',
      'Sprinkle in the flour.',
      'Pour in the broth. Add the cream and simmer.',
      'Fold in the chicken.',
    ])
    expect(steps.map((s) => s.uses)).toEqual([
      [],
      [
        'unsalted butter / all',
        'yellow onion / all',
        'carrots / all',
        'celery / all',
        'kosher salt / all',
      ],
      ['garlic cloves / all', 'fresh thyme / all'],
      ['all-purpose flour / all'],
      ['chicken broth / all', 'heavy cream / all'],
      ['cooked chicken / all'],
    ])
  })

  it('moves an amount that repeats the list out of the sentence', () => {
    const [step] = read(
      [
        { name: 'boneless chicken thighs', quantity: 1, unit: 'lb' },
        { name: 'all-purpose flour', quantity: 1, unit: 'cup' },
        { name: 'yellow onion', quantity: 1, unit: 'piece' },
      ],
      [
        'Pat {{1 lb}} boneless chicken thighs dry and toss with {{1 cup}} all-purpose flour. {{1}} yellow onion goes in last.',
      ],
    )
    expect(step.text).toBe(
      'Pat the boneless chicken thighs dry and toss with the all-purpose flour. The yellow onion goes in last.',
    )
    expect(step.uses).toHaveLength(3)
  })

  it('leaves amounts that say more than how much', () => {
    const [step] = read(
      [
        { name: 'butter', quantity: 4, unit: 'tbsp' },
        { name: 'dough', quantity: 1, unit: 'piece' },
        { name: 'broth', quantity: 2, unit: 'cup' },
      ],
      [
        'Melt another {{2 tbsp}} butter, add {{1 cup}} of the broth, and cut the dough into {{4}} pieces.',
      ],
    )
    expect(step.text).toContain('another {{2 tbsp}} butter')
    expect(step.text).toContain('{{1 cup}} of the broth')
    expect(step.text).toContain('{{4}} pieces')
    expect(step.uses).toEqual(['butter / part / 2 tbsp', 'broth / part / 1 cup', 'dough / all'])
  })

  it('splits a divided ingredient between steps and never repeats the full amount', () => {
    const steps = read(
      [{ name: 'butter', quantity: 4, unit: 'tbsp', prep: 'divided' }],
      ['Melt {{1 tbsp}} butter.', 'Swirl the pan so the butter browns.', 'Stir in the remaining butter.'],
    )
    expect(steps.map((s) => s.uses)).toEqual([
      ['butter / part / 1 tbsp'],
      [],
      ['butter / rest'],
    ])
  })

  it('does not claim the full amount when a later step measures its own', () => {
    const steps = read(
      [{ name: 'kosher salt', quantity: 2, unit: 'tsp' }],
      ['Season the beef with salt.', 'Add {{1 tsp}} salt to the sauce.'],
    )
    expect(steps[0].uses).toEqual(['kosher salt / some'])
    expect(steps[1].uses).toEqual(['kosher salt / part / 1 tsp'])
  })

  it('does not list something again when it only comes back into the pan', () => {
    const steps = read(
      [{ name: 'chicken thighs', quantity: 1, unit: 'lb' }],
      ['Sear the chicken.', 'Return the chicken to the pan.'],
    )
    expect(steps[1].uses).toEqual([])
  })

  it('keeps foods that share a word apart', () => {
    const steps = read(
      [
        { name: 'chicken thighs', quantity: 1, unit: 'lb' },
        { name: 'chicken broth', quantity: 1, unit: 'cup' },
        { name: 'garlic powder', quantity: 1, unit: 'tsp' },
        { name: 'garlic cloves', quantity: 2, unit: 'clove' },
        { name: 'cream cheese', quantity: 4, unit: 'oz' },
        { name: 'heavy cream', quantity: 1, unit: 'cup' },
        { name: 'red bell peppers', quantity: 2, unit: 'piece' },
        { name: 'black pepper', quantity: 1, unit: 'tsp' },
      ],
      [
        'Rub the chicken with garlic powder and pepper.',
        'Add the garlic, chicken broth and cream cheese.',
        'Stir in the cream and the peppers.',
      ],
    )
    expect(steps.map((s) => s.uses)).toEqual([
      ['chicken thighs / all', 'garlic powder / all', 'black pepper / all'],
      ['garlic cloves / all', 'chicken broth / all', 'cream cheese / all'],
      ['heavy cream / all', 'red bell peppers / all'],
    ])
  })

  it('knows the endings people leave out, but not when that changes the food', () => {
    const steps = read(
      [
        { name: 'Parmesan cheese' },
        { name: 'Thai basil leaves', quantity: 0.25, unit: 'cup' },
        { name: 'cream cheese', quantity: 4, unit: 'oz' },
      ],
      ['Stir in the cream.', 'Top with Parmesan and basil.'],
    )
    expect(steps.map((s) => s.uses)).toEqual([[], ['Parmesan cheese / all', 'Thai basil leaves / all']])
  })

  it('stays quiet when a word could mean two different foods or none of them', () => {
    const steps = read(
      [
        { name: 'olive oil', quantity: 1, unit: 'tbsp' },
        { name: 'sesame oil', quantity: 1, unit: 'tsp' },
        { name: 'soy sauce', quantity: 1, unit: 'tbsp' },
        { name: 'rice', quantity: 1, unit: 'cup' },
        { name: 'water', quantity: 1, unit: 'cup' },
      ],
      ['Heat the oil.', 'Simmer the sauce.', 'Bring a large pot of water to a boil.', 'Splash in the rice vinegar.'],
    )
    expect(steps.map((s) => s.uses)).toEqual([[], [], [], []])
  })

  it('uses the same food listed twice in the order it is needed', () => {
    const steps = read(
      [
        { name: 'kosher salt', quantity: 1, unit: 'tsp' },
        { name: 'kosher salt', quantity: 0.25, unit: 'tsp' },
      ],
      ['Rub the meat with salt.', 'Whisk the dressing with salt.'],
    )
    const list = listStepIngredients(
      [
        { name: 'kosher salt', quantity: 1, unit: 'tsp' },
        { name: 'kosher salt', quantity: 0.25, unit: 'tsp' },
      ],
      ['Rub the meat with salt.', 'Whisk the dressing with salt.'].map(parseStepMarkup),
    )
    expect(steps).toHaveLength(2)
    expect(list.map((s) => s.uses[0].ingredient)).toEqual([0, 1])
  })

  it('reads amounts in steps that nobody has formatted, and leaves the words alone', () => {
    const [step] = read(
      [{ name: 'butter', quantity: 4, unit: 'tbsp' }],
      ['Melt 1 tablespoon of the butter in a skillet.'],
    )
    expect(step.text).toBe('Melt 1 tablespoon of the butter in a skillet.')
    expect(step.uses).toEqual(['butter / part / 1 tbsp'])
  })

  it('handles amounts next to cues, empty steps and missing ingredients', () => {
    expect(read([], ['Stir {{1 cup}} broth until *thick*.'])[0]).toEqual({
      text: 'Stir {{1 cup}} broth until *thick*.',
      uses: [],
    })
    expect(listStepIngredients([{ name: '' }], [[]])).toEqual([{ segments: [], uses: [] }])
  })

  it('does not take the vegetables or the chicken for the broth they flavor', () => {
    const broth: StepIngredientSource[] = [
      { name: 'white onion', quantity: 1, unit: 'piece' },
      { name: 'vegetable or chicken broth', quantity: 4.75, unit: 'cup' },
    ]
    const steps = read(broth, [
      'Add the diced vegetables and the white onion.',
      'Shred the chicken.',
      'Pour in the chicken broth.',
    ])
    expect(steps.map((step) => step.uses)).toEqual([
      ['white onion / all'],
      [],
      ['vegetable or chicken broth / all'],
    ])
  })
})
