import { expect, it } from 'vitest'
import { weekLabel } from './week-label'

it('names the week a dinner goes to', () => {
  const wednesday = new Date(2026, 11, 30)
  expect(weekLabel('2026-12-28', wednesday)).toBe('this week')
  expect(weekLabel('2027-01-04', wednesday)).toBe('next week')
  expect(weekLabel('2027-01-11', wednesday)).toBe('the week of Jan 11')
})
