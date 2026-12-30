import { expect, it } from 'vitest'
import { canStepPeople, peopleText, stepPeople } from './people'

it('goes up and down one person at a time', () => {
  expect(peopleText(1, 4)).toBe('4')
  expect(stepPeople(1, 4, 1)).toBe(1.25)
  expect(stepPeople(1, 4, -1)).toBe(0.75)
  // 1½ times a recipe for 3 is 4½ people
  expect(stepPeople(1.5, 3, 1) * 3).toBeCloseTo(5)
  expect(stepPeople(1.5, 3, -1) * 3).toBeCloseTo(4)
  // A third can't be written down exactly, and must not stick at the same number
  const five = stepPeople(4 / 3, 3, 1)
  expect(peopleText(five, 3)).toBe('5')
  expect(peopleText(stepPeople(five, 3, 1), 3)).toBe('6')
})

it('stops at one person and at a hundred', () => {
  expect(canStepPeople(0.25, 4, -1)).toBe(false)
  expect(stepPeople(0.25, 4, -1)).toBe(0.25)
  expect(canStepPeople(25, 4, 1)).toBe(false)
})

it('uses times the recipe when it does not say how many it serves', () => {
  expect(peopleText(1.5, null)).toBe('1½×')
  expect(stepPeople(1, null, 1)).toBe(1.5)
  expect(canStepPeople(0.5, null, -1)).toBe(false)
})
