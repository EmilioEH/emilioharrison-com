import { expect, it } from 'vitest'
import { markStep, stepToText, textToStep } from './step-text'

const before = {
  leadIn: 'Coat the chicken',
  markup: 'Toss {{1 lb}} chicken thighs with {{1/2 tsp}} salt until *evenly coated*.',
}

it('shows a step as a plain sentence', () => {
  const text = stepToText(before)
  expect(text).toContain('Toss 1 lb chicken thighs with 1/2 tsp salt until evenly coated.')
  expect(text).not.toMatch(/[{}*]/)
})

it('leaves a step nobody touched exactly as it was', () => {
  expect(textToStep(stepToText(before), before)).toEqual(before)
})

it('marks the amounts again in a changed step', () => {
  const changed = textToStep(stepToText(before).replace('1/2 tsp', '1 tsp'), before)
  expect(changed.leadIn).toBe('Coat the chicken')
  expect(changed.markup).toContain('{{1 lb}} chicken')
  expect(changed.markup).toContain('{{1 tsp}} salt')
  expect(changed.markup).toContain('*evenly coated*')
})

it('marks amounts in a new step, and leaves times, heat and pan sizes alone', () => {
  expect(markStep('Warm 2 tbsp oil, then add 1 1/2 cups rice.')).toBe(
    'Warm {{2 tbsp}} oil, then add {{1 1/2 cups}} rice.',
  )
  const plain = 'Bake at 400°F for 25 to 30 minutes in a 9-inch pan or a 2 quart dish.'
  expect(markStep(plain)).toBe(plain)
})
