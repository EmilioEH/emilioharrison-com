import { describe, expect, it } from 'vitest'
import { acceptNotes, isNoteStep, splitNotes, withoutKeeping } from './cooking-format-notes'
import { HARD_NOTES, NOTES, STEPS } from './cooking-format-notes.fixtures'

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

  it('looks past a last line with nothing to do in it', () => {
    const wait = 'Refrigerate for up to 2 days.'
    expect(splitNotes([...cook, wait, 'Page 212.']).notes).toEqual([wait])
    // Here the cook goes on, so the wait is part of the dish.
    expect(splitNotes([...cook, wait, 'When ready to eat, slice and fry it.']).notes).toEqual([])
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

describe('the many ways to word a note', () => {
  it.each(NOTES)('takes "%s" from the end', (note) => expect(splitNotes([...cook, note]).notes).toEqual([note]))
  it.each(STEPS)('keeps "%s"', (step) => {
    expect(splitNotes([...cook, step]).notes).toEqual([])
    expect(splitNotes([cook[0], step, cook[1]]).notes).toEqual([])
  })
  it('leaves the hard ones for the AI', () => {
    const steps = [...cook, ...HARD_NOTES]
    expect(splitNotes(steps).notes).toEqual([])
    expect(acceptNotes([3, 4, 5, 6, 7, 8], steps, new Set([1, 2]), [])).toEqual([3, 4, 5, 6, 7, 8])
  })
})

describe('what a note may never take along', () => {
  it('keeps the only step with an ingredient', () => {
    const steps = [...cook, 'Variation: Fold in the walnuts.', 'Store in the fridge.']
    expect(splitNotes(steps, '', ['batter', 'walnut']).notes).toEqual([steps[3]])
    expect(splitNotes(steps, '', ['batter']).notes).toEqual(steps.slice(2))
  })
  it('believes the AI only where no cooking is lost', () => {
    const steps = ['Salt the ham.', 'Refrigerate it for 5 days.', 'Roast it for 2 hours.', 'Whisk the mustard glaze.', 'Good cold, too.']
    // In the middle, already cooked from, the only mustard, no such step.
    expect(acceptNotes([2, 3, 4, 5, 9], steps, new Set([1, 3]), ['ham', 'mustard'])).toEqual([5])
    expect(acceptNotes([4, 5], steps, new Set([1, 2, 3]), ['ham'])).toEqual([4, 5])
  })
  it('drops a step the AI made from a note', () => {
    const step = (action: string, from: number[] = []) => ({ action, from, uses: [] })
    expect(isNoteStep(step('Freeze the leftovers'))).toBe(true)
    expect(isNoteStep(step('Make the filling ahead'))).toBe(true)
    expect(isNoteStep(step('Freeze the leftovers', [3]))).toBe(false)
    expect(isNoteStep(step('Preheat the oven'))).toBe(false)
  })
})

it('counts the least of a long wait', () => {
  expect(withoutKeeping('4 hours to 2 days')).toBe('4 hours')
  expect(withoutKeeping('Marinate 2 hours or up to 2 days, then drain.')).toBe('Marinate 2 hours , then drain.')
})
