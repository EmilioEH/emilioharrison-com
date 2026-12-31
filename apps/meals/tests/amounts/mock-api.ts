import type { Page } from '@playwright/test'

/** Stands in for the amount check's server in browser tests. Every recipe here is made up. */
interface Finding {
  key: string; recipeId: string; food: string; now: string; was: string
  level: 'sure' | 'likely' | 'unclear'; reasons: string[]; askWeb: boolean; fits: boolean; line: string; steps: string[]
}

const finding = (
  recipeId: string, food: string, now: string, was: string,
  level: Finding['level'], reasons: string[] = [], askWeb = false, fits = false,
): Finding => ({ key: `${recipeId}_${food.replace(/\W/g, '')}`, recipeId, food, now, was, level, reasons, askWeb, fits, line: `${now} ${food}`, steps: [`Step 1: Add the ${food}.`] })

const FINDINGS: Finding[] = [
  finding('m1', 'Brussels sprouts', '½ lb', '1½ lbs', 'sure', [
    'The shopping details saved with this recipe say 1½ lbs.',
    'It is saved as “1/2 pounds”. A recipe would write “1/2 pound”, so a number in front is missing.',
  ]),
  finding('m1', 'smoked paprika', '¼ tsp', '1¼ tsp', 'sure', ['A step says “Rub the sprouts with 1 1/4 teaspoons smoked paprika.”']),
  finding('m2', 'crushed tomatoes', '28-ounce cans crushed tomatoes', '2 28-ounce cans crushed tomatoes', 'likely', [
    '28 is the size. The number of cans in front of it is gone.',
  ]),
  finding('m3', 'heavy cream', '½ cup', '1½ cups', 'likely', [
    'It is saved as “1/2 cups”. A recipe would write “1/2 cup”, so a number in front is missing.',
  ]),
  finding('m4', 'kosher salt', '½ tsp', '1½ tsp', 'unclear', [], true),
  finding('m5', 'granulated sugar', '¼ cup', '1¼ cups', 'unclear'),
  finding('m5', 'unsalted butter', '¼ cup', '1¼ cups', 'unclear', ['It is written as “1/4 cup”, and that fits.'], false, true),
]
const TITLES: Record<string, string> = {
  m1: 'Smoky Sprout Tacos', m2: 'Weeknight Tomato Sauce for a Crowd', m3: 'Creamy Corn Chowder',
  m4: 'Lemon Chicken Soup', m5: 'Blueberry Hand Pies',
}
const ALL = 473
/** A printed page, drawn here so that no real one is needed. */
const PAGE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760"><rect width="600" height="760" fill="#f6efdf"/>
<g fill="#2b2620" font-family="Georgia, serif"><text x="50" y="90" font-size="40">Made-up page</text>
<g font-size="26"><text x="50" y="170">1½ cups heavy cream</text><text x="50" y="215">2 tablespoons butter</text>
<text x="50" y="260">½ teaspoon salt</text><text x="50" y="305">¼ cup sugar</text><text x="50" y="350">4 ears of corn</text></g>
<g font-size="20"><text x="50" y="430">1. Melt the butter in a large pot.</text><text x="50" y="465">2. Add the corn, the cream and the salt.</text>
<text x="50" y="500">3. Simmer for 20 minutes, then serve.</text></g></g></svg>`
const PHOTO = '/protected/recipes/api/uploads/made-up-page.jpg'
const PHOTOS: Record<string, string[]> = { m3: [PHOTO], m5: [PHOTO, `${PHOTO}?2`] }
const READINGS: Record<string, { says: string; lines: string[]; second?: string[] }> = {
  m3_heavycream: { says: 'was', lines: ['1½ cups heavy cream'] },
  m5_granulatedsugar: { says: 'now', lines: ['¼ cup granulated sugar'] },
  m5_unsaltedbutter: { says: 'unsure', lines: ['1¼ cups unsalted butter'], second: ['¼ cup unsalted butter'] },
}

export async function mockAmounts(page: Page, opts: { changed?: string; failFirst?: boolean } = {}) {
  const recipes = Array.from({ length: ALL }, (_, i) => ({ id: `m${i + 1}`, title: TITLES[`m${i + 1}`] ?? `Recipe ${i + 1}` }))
  const requests: Array<Record<string, unknown>> = []
  const answers: Record<string, string> = {}
  let left = [...FINDINGS]
  let fixes: Array<Record<string, unknown>> = []
  let changed = opts.changed
  let readings: typeof READINGS = {}
  await page.route(`**${PHOTO}*`, (route) => route.fulfill({ contentType: 'image/svg+xml', body: PAGE }))
  let failures = opts.failFirst ? 3 : 0

  const view = (id: string, isWebRead = false) => ({
    id, title: recipes.find((recipe) => recipe.id === id)?.title, version: 'v1', isNewer: false,
    findings: left
      .filter((entry) => entry.recipeId === id)
      .map((entry) => (isWebRead ? { ...entry, askWeb: false, level: 'sure', reasons: ['Its web page says “1 1/2 teaspoons kosher salt”'] } : entry)),
    right: Number(id.slice(1)) % 3 === 0 ? 3 : 1,
    rare: id === 'm7' ? 4 : 0,
    unread: id === 'm8' ? ['1⁄2 cups oat milk'] : [],
    photos: PHOTOS[id] ?? [],
    ...(id === 'm4' ? { sourceUrl: 'https://example.com/lemon-soup' } : {}),
  })

  await page.route('**/api/amounts', async (route) => {
    const request = route.request()
    if (request.method() === 'GET') return route.fulfill({ json: { recipes, answers, fixes, readings, spentUsd: Object.keys(readings).length * 0.008 } })
    const body = request.postDataJSON() as { action: string; id: string; ids: string[]; keys: string[]; choice: string | null }
    requests.push(body)
    if (body.action === 'check') {
      if (body.ids.includes('m1') && failures-- > 0) return route.fulfill({ status: 500, json: { error: 'That did not work.' } })
      return route.fulfill({ json: { recipes: body.ids.map((id) => view(id)) } })
    }
    if (body.action === 'read') {
      const read = Object.fromEntries(body.keys.map((key) => [key, READINGS[key]]))
      readings = { ...readings, ...read }
      return route.fulfill({ json: { status: 'read', readings: read, spentUsd: Object.keys(readings).length * 0.008 } })
    }
    if (body.action === 'web') return route.fulfill({ json: { isRead: true, recipe: view(body.id, true) } })
    if (body.action === 'answer') {
      body.keys.forEach((key) => {
        if (body.choice) answers[key] = body.choice
        else delete answers[key]
      })
      return route.fulfill({ json: { saved: true } })
    }
    if (body.action === 'undo') {
      const fix = fixes.find((entry) => entry.id === body.id)!
      left = [...left, ...FINDINGS.filter((entry) => entry.recipeId === fix.recipeId)]
      fixes = fixes.filter((entry) => entry !== fix)
      return route.fulfill({ json: { undone: true } })
    }
    if (body.id === changed) {
      changed = undefined
      return route.fulfill({ json: { status: 'changed' } })
    }
    const done = left.filter((entry) => body.keys.includes(entry.key))
    left = left.filter((entry) => !done.includes(entry))
    const fix = {
      id: `fix-${body.id}`, recipeId: body.id, title: TITLES[body.id], fixedAt: '2026-12-31T03:00:00.000Z', notInFormatted: [],
      items: done.map(({ food, now, was }) => ({ food, now, was })),
    }
    fixes = [fix, ...fixes]
    return route.fulfill({ json: { status: 'fixed', fix } })
  })
  return { requests }
}
