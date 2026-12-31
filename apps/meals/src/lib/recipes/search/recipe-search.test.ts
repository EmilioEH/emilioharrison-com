import { describe, expect, it } from 'vitest'
import { GOLDEN } from './golden-searches'
import { MADE_UP_LIBRARY } from './made-up-library'
import { buildSearchIndex, searchRecipes, type SearchHit } from './recipe-search'

const index = buildSearchIndex(MADE_UP_LIBRARY)
const search = (text: string) => searchRecipes(index, text)
const titles = (text: string) => search(text).hits.map((hit) => hit.entry.title)
const known = new Set(MADE_UP_LIBRARY.map((entry) => entry.title))

for (const [group, searches] of Object.entries(GOLDEN)) {
  describe(group, () => {
    it.each(searches)('$type', ({ type, finds = [], not = [], first, close, nothing }) => {
      for (const title of [...finds, ...not, ...(first ? [first] : [])])
        expect(known).toContain(title)
      const result = search(type)
      const found = result.hits.map((hit) => hit.entry.title)
      expect(found).toEqual(expect.arrayContaining(finds))
      expect(found.filter((title) => not.includes(title))).toEqual([])
      if (first) expect(found[0]).toBe(first)
      if (nothing) expect(found).toEqual([])
      else expect(found.length).toBeGreaterThan(0)
      expect(result.close).toBe(close ?? false)
    })
  })
}

describe('order', () => {
  it('puts names first, then the main ingredient, then other ingredients', () => {
    const found = titles('beef')
    const at = (title: string) => found.indexOf(title)
    expect(at('Beef Tacos')).toBeLessThan(at('Sloppy Joes'))
    expect(at("Shepherd's Pie")).toBe(-1)
    const lemon = titles('lemon')
    expect(lemon.slice(0, 2).sort()).toEqual(['Lemon Chicken Piccata', 'Roast Chicken with Lemon'])
  })

  it('puts the exact words above other names for the same thing', () => {
    const found = titles('shrimp')
    expect(found.indexOf('Shrimp Tacos')).toBeLessThan(found.indexOf('Prawn Curry'))
  })

  it('puts a dish above dishes only made with it', () => {
    const found = titles('meatloaf')
    expect(found.at(-1)).toBe('Meatloaf Sandwiches')
  })

  it('finds something for every word of every name, with that recipe first or close to it', () => {
    for (const { title } of MADE_UP_LIBRARY) expect(titles(title)[0]).toBe(title)
  })

  it('never empties the list on the way to a name', () => {
    for (const { title } of MADE_UP_LIBRARY) {
      for (let end = 1; end <= title.length; end++) {
        const typed = title.slice(0, end)
        expect(search(typed).hits.length, `after typing “${typed}”`).toBeGreaterThan(0)
      }
    }
  })
})

describe('what the screen says', () => {
  const why = (text: string, title: string) =>
    search(text)
      .hits.find((hit: SearchHit) => hit.entry.title === title)!
      .why.map((part) => (part.strong ? `[${part.text}]` : part.text))
      .join('')

  it('says nothing when the name or the line under it already shows the match', () => {
    expect(why('meatloaf', 'Mini Meatloaves')).toBe('')
    expect(why('beef', 'Sloppy Joes')).toBe('')
    expect(why('chicken pasta', 'Garlicky Chicken Pasta')).toBe('')
  })

  it('shows the ingredient that matched', () => {
    expect(why('ground beef', 'Lasagna')).toBe('has [ground beef]')
    expect(why('ground turkey', 'Turkey Chili with Pumpkin')).toBe('has [ground turkey]')
    expect(why('scallions', 'Fried Rice')).toBe('has [green onions]')
    expect(why('garlic', 'Hummus')).toBe('has [garlic]')
    expect(why('pasta', 'Slow Beef Ragu')).toBe('has [pappardelle]')
    expect(why('tomatoes', 'Baked Tilapia with Tomatoes')).toBe('')
    expect(why('tomatoes', 'Sausage Gnocchi Skillet')).toBe('has cherry [tomatoes]')
    expect(why('jalapeno', 'Beef Chili')).toBe('has [jalapeño]')
    expect(why('broc', 'Beef Stir Fry')).toBe('has [broccoli]')
    expect(why('cilantro lime', 'Guacamole')).toBe('has [cilantro] and [lime]')
  })

  it('says it for tags and pans too', () => {
    expect(why('weeknight', 'Pad Thai')).toBe('tagged [Weeknight]')
    expect(why('dutch oven', 'Beef Stew')).toBe('uses [Dutch Oven]')
    expect(why('kid friendly onion', 'Mini Meatloaves')).toBe(
      'has yellow [onion] · tagged [Kid-Friendly]',
    )
  })

  it('lists which of the foods a recipe has', () => {
    expect(why('chicken, spinach, feta', 'Garlicky Chicken Pasta')).toBe(
      'has [chicken] thighs and [spinach]',
    )
    expect(why('chicken, spinach, feta', 'Shakshuka')).toBe('has [feta] cheese')
    expect(why('coconut milk, chickpeas, spinach', 'Coconut Chickpea Curry')).toBe(
      'has [coconut milk], [chickpeas] and [spinach]',
    )
  })

  it('says which word it read instead of a typo', () => {
    expect(search('brocoli').corrections).toEqual([{ typed: 'brocoli', read: 'broccoli' }])
    expect(search('chiken parmesean').corrections).toEqual([
      { typed: 'chiken', read: 'chicken' },
      { typed: 'parmesean', read: 'parmesan' },
    ])
    expect(search('broccoli').corrections).toEqual([])
    expect(search('meatl').corrections).toEqual([])
  })

  it('names the words nothing has', () => {
    expect(search('salmon quinoa').missing).toEqual(['quinoa'])
    expect(search('lamb lasagna').missing).toEqual([])
    expect(search('chicken, durian').missing).toEqual(['durian'])
    expect(search('boneless chicken thighs, limes').missing).toEqual([])
  })
})

describe('using up what we have', () => {
  it('counts how many of the foods each recipe has, most first', () => {
    const { hits, foods } = search('chicken, spinach, feta')
    expect(foods).toBe(3)
    const counts = hits.map((hit) => hit.foods)
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
    expect(counts[0]).toBe(2)
  })

  it('is one search without a comma, or with nothing after it', () => {
    expect(search('chicken soup').foods).toBe(0)
    expect(search('chicken,').foods).toBe(0)
    expect(titles('chicken,')).toEqual(titles('chicken'))
    expect(titles(', ,')).toEqual(titles(''))
  })
})

it('leaves the list alone when nothing is typed', () => {
  expect(titles('  ')).toEqual(MADE_UP_LIBRARY.map((entry) => entry.title))
  expect(titles('!')).toEqual(MADE_UP_LIBRARY.map((entry) => entry.title))
})

it('copes with odd words and very long text', () => {
  for (const word of ['constructor', 'toString', '__proto__', '½', '12345', '🍝', 'a']) search(word)
  expect(search('constructor').hits).toEqual([])
  const started = performance.now()
  search('unfindable wordings '.repeat(2000))
  search('unfindable, '.repeat(2000))
  expect(performance.now() - started).toBeLessThan(1000)
})

it('copes with recipes that are missing parts', () => {
  const bare = {
    ...MADE_UP_LIBRARY[0],
    title: undefined,
    protein: null,
    ingredientNames: undefined,
    tags: undefined,
    equipment: undefined,
  }
  expect(searchRecipes(buildSearchIndex([bare as never]), 'meatloaf').hits).toEqual([])
})
