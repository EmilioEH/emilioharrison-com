import { describe, expect, it } from 'vitest'
import { splitNotes, withoutKeeping } from './cooking-format-notes'

const cook = ['Mix the batter.', 'Bake for 20 minutes.']

describe('notes among the steps', () => {
  it.each([
    'Make ahead: Mix the batter the day before.',
    'Freeze the baked cakes: Wrap them well.',
    'To reheat: Warm in the oven for 5 minutes.',
    'Storage. Keep in a tin.',
    'Notes: Use a dark pan.',
    'Keeps for 3 days in a tin.',
    'Store in an airtight container for up to 5 days.',
    'Wrap and freeze for up to 2 months.',
    'Adapted from: a friend',
    'From https://example.com/cake',
    '4 cups flour • 2 cups sugar • 2 tsp salt',
  ])('moves "%s" out', (note) => {
    expect(splitNotes([...cook, note])).toEqual({ steps: cook, notes: [note] })
  })

  it.each([
    'Freeze until firm, about 4 hours.',
    'Freeze until firm. Serve in bowls.',
    'Chill for at least 4 hours or up to 2 days.',
    'Refrigerate for 2 days, turning once a day.',
    'Reheat the sauce and pour it over the pasta.',
    'Store-bought pesto goes on top.',
    'Note the smell: it should be nutty.',
    'Tip the batter into the pan.',
    'Let the cake cool and serve it.',
  ])('keeps "%s" as a step', (step) => {
    expect(splitNotes([...cook, step])).toEqual({ steps: [...cook, step], notes: [] })
  })

  it('keeps a wait in the middle, whatever it sounds like', () => {
    const steps = ['Salt the ham.', 'Refrigerate it for up to 5 days.', 'Roast it for 2 hours.']
    expect(splitNotes(steps).steps).toEqual(steps)
  })

  it('goes by the headings of the whole text', () => {
    const text = 'Cake\nSteps:\n1. Mix the batter.\n2. Bake for 20 minutes.\nTips & Notes\nA dark pan browns faster than a light one.'
    const steps = [...cook, 'A dark pan browns faster than a light one.']
    expect(splitNotes(steps, text).notes).toEqual([steps[2]])
  })

  it('never takes every step', () => expect(splitNotes(['Notes: Mix and bake.']).steps).toHaveLength(1))
})

it('leaves how long food keeps out of the time', () => {
  expect(withoutKeeping('Simmer 5 minutes. Keeps for 3 days in the fridge.')).toBe('Simmer 5 minutes.')
  expect(withoutKeeping('Chill at least 4 hours or up to 2 days.')).toContain('4 hours')
  expect(withoutKeeping('Chill at least 4 hours or up to 2 days.')).not.toContain('2 days')
})
