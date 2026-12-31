import { expect, it } from 'vitest'
import { asCleanedUp } from './clean-up'
import { checkRecipe } from './find'
import { madeUpRecipe, type MadeUp } from './made-up-recipes'

/** 300 made-up recipes with planted mistakes, always the same ones. */
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]

const FOODS = {
  cup: ['all-purpose flour', 'granulated sugar', 'whole milk', 'chicken broth', 'long-grain rice', 'water'],
  teaspoon: ['kosher salt', 'ground cumin', 'black pepper', 'smoked paprika', 'baking powder', 'chili powder'],
  tablespoon: ['olive oil', 'unsalted butter', 'soy sauce', 'tomato paste', 'lemon juice', 'honey'],
  pound: ['ground beef', 'boneless chicken thighs', 'Brussels sprouts', 'carrots, peeled', 'shrimp'],
} as const
const SHORT = { cup: 'cup', teaspoon: 'tsp', tablespoon: 'tbsp', pound: 'lb' } as const
const AMOUNTS = {
  '1/2': 0.5, '1/4': 0.25, '1/3': 0.33, '3/4': 0.75, '1': 1, '2': 2,
  '1 1/2': 1.5, '1 1/4': 1.25, '1 1/3': 1.33, '2 1/2': 2.5, '1 3/4': 1.75,
} as const

it('never calls a lost number right, and never calls a right amount lost for sure', () => {
  const wrong: string[] = []
  let lost = 0
  let found = 0
  for (let n = 0; n < 300; n++) {
    const style = pick(['spelled', 'short', 'always plural'] as const)
    const recipe: Required<Pick<MadeUp, 'lines' | 'shopping' | 'steps'>> = { lines: [], shopping: [], steps: [] }
    for (const unit of Object.keys(FOODS) as Array<keyof typeof FOODS>) {
      for (const food of new Set([pick(FOODS[unit]), pick(FOODS[unit])])) {
        const written = pick(Object.keys(AMOUNTS) as Array<keyof typeof AMOUNTS>)
        const amount = AMOUNTS[written]
        const word = style === 'short' ? SHORT[unit] : style === 'spelled' && amount <= 1 ? unit : `${unit}s`
        const name = food.split(',')[0]
        recipe.lines.push(`${written} ${word} ${food}`)
        if (random() < 0.7) recipe.shopping.push([amount, pick([unit, `${unit}s`, SHORT[unit]]), name.toLowerCase()])
        recipe.steps.push(random() < 0.2 ? `Add ${written} ${word} ${name}.` : `Stir in the ${name}.`)
      }
    }
    const { view, suspects } = checkRecipe(madeUpRecipe(recipe), 'v')
    const levels = new Map([...suspects].map(([key, { index }]) => [index, view.findings.find((f) => f.key === key)?.level]))
    recipe.lines.forEach((line, index) => {
      const isLost = asCleanedUp(line) !== line
      const level = levels.get(index)
      if (isLost) lost++
      if (isLost && (level === 'sure' || level === 'likely')) found++
      if (isLost ? !level : level === 'sure') wrong.push(`${style}: ${line} (${level ?? 'right'})`)
    })
  }
  expect(wrong).toEqual([])
  expect(lost).toBeGreaterThan(400)
  expect(found / lost).toBeGreaterThan(0.75)
})
