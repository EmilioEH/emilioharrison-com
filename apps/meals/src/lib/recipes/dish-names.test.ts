import { expect, it } from 'vitest'
import { shortDishName, shortDishNames } from './dish-names'

it('shortens a long recipe name to the dish', () => {
  expect(shortDishName('Skillet Lemon Herb Chicken Thighs')).toBe('Chicken Thighs')
  expect(shortDishName('Slow Cooker Beef Stew with Root Vegetables')).toBe('Beef Stew')
  expect(shortDishName('Mac & Cheese Bake Supper')).toBe('Mac & Cheese')
  expect(shortDishName('  Miso   Salmon ')).toBe('Miso Salmon')
  expect(shortDishName('')).toBe('')
})

it('keeps the full names when two dinners would look the same', () => {
  const name = shortDishNames([
    'Skillet Lemon Herb Chicken Thighs',
    'Sticky Honey Soy Chicken Thighs',
    'Slow Cooker Beef Stew with Root Vegetables',
    'Slow Cooker Beef Stew with Root Vegetables',
  ])
  expect(name('Skillet Lemon Herb Chicken Thighs')).toBe('Skillet Lemon Herb Chicken Thighs')
  expect(name('Slow Cooker Beef Stew with Root Vegetables')).toBe('Beef Stew')
})
