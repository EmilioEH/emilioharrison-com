import { expect, it } from 'vitest'
import { weekDates, weekLabel, weekTitle } from './week-label'

const wednesday = new Date(2026, 11, 30)

it('names the week a dinner goes to', () => {
  expect(weekLabel('2026-12-28', wednesday)).toBe('this week')
  expect(weekLabel('2027-01-04', wednesday)).toBe('next week')
  expect(weekLabel('2027-01-11', wednesday)).toBe('the week of Jan 11')
})

it('names the week on a button', () => {
  expect(weekTitle('2026-12-28', wednesday)).toBe('This week')
  expect(weekTitle('2027-01-04', wednesday)).toBe('Next week')
  expect(weekTitle('2027-01-11', wednesday)).toBe('Week of Jan 11')
})

it('gives the dates of a week', () => {
  expect(weekDates('2027-01-04')).toBe('Jan 4 to 10')
  expect(weekDates('2026-12-28')).toBe('Dec 28 to Jan 3')
})
