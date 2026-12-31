import { expect, it } from 'vitest'
import { addRecent, MOST_RECENT, readRecent } from './recent-searches'

it('puts the newest first and keeps only a few', () => {
  const many = ['a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1'].reduce(addRecent, [] as string[])
  expect(many[0]).toBe('g1')
  expect(many).toHaveLength(MOST_RECENT)
})

it('keeps one of each, however it was written', () => {
  expect(addRecent(['Meatloaf', 'jalapeño dip'], ' meatloaf ')).toEqual([
    'meatloaf',
    'jalapeño dip',
  ])
  expect(addRecent(['meatloaf', 'jalapeño dip'], 'Jalapeno  Dip')).toEqual([
    'Jalapeno Dip',
    'meatloaf',
  ])
})

it('leaves out empty ones and a comma at the end', () => {
  expect(addRecent(['soup'], '  ')).toEqual(['soup'])
  expect(addRecent(['soup'], ' , ')).toEqual(['soup'])
  expect(addRecent([], 'chicken, feta, ')).toEqual(['chicken, feta'])
})

it('ignores saved searches that do not look right', () => {
  expect(readRecent(null)).toEqual([])
  expect(readRecent('{')).toEqual([])
  expect(readRecent('{"a":1}')).toEqual([])
  expect(readRecent('["soup",3,null,"","pie"]')).toEqual(['soup', 'pie'])
})
