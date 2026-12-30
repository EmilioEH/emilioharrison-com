import { test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
const OUT = '../../chef'
mkdirSync(OUT, { recursive: true })
const log: Record<string, unknown> = {}
const now = '2026-12-21T12:00:00.000Z'
const r = (id: string, title: string, protein: string, prepTime: number, cookTime: number, mealType: string, difficulty: string, cuisine: string, occasion: string[], photo = true) => ({
  id: `s-${id}`, createdBy: 'TestUser', title, protein, prepTime, cookTime, servings: 4, mealType, difficulty, cuisine, occasion, notes: '', thisWeek: false, createdAt: now, updatedAt: now,
  ...(photo ? { images: [`/shot-photo-${id}.png`], thumbUrl: `/shot-photo-${id}.png` } : {}),
  ingredients: [{ name: 'olive oil', amount: '2 tbsp' }, { name: 'garlic', amount: '3 cloves' }], steps: ['Cook everything until done.'],
})
const pie = {
  ...r('pie', 'Sunday Chicken Pot Pie', 'Chicken', 35, 45, 'Dinner', 'Medium', 'American', ['Kid-Friendly']), servings: 6, subtitle: 'Puff pastry lid, thyme cream sauce',
  ingredients: [
    { name: 'yellow onion', amount: '1', quantity: 1, prep: 'diced' }, { name: 'carrots', amount: '3', quantity: 3, prep: 'peeled and sliced' }, { name: 'celery', amount: '2 stalks', quantity: 2, unit: 'stalk', prep: 'sliced' },
    { name: 'garlic', amount: '3 cloves', quantity: 3, unit: 'clove', prep: 'minced' }, { name: 'fresh thyme', amount: '1 tbsp', quantity: 1, unit: 'tbsp', prep: 'leaves only' }, { name: 'frozen peas', amount: '1 cup', quantity: 1, unit: 'cup' },
    { name: 'unsalted butter', amount: '5 tbsp', quantity: 5, unit: 'tbsp' }, { name: 'all-purpose flour', amount: '1/3 cup', quantity: 0.3333, unit: 'cup' }, { name: 'chicken broth', amount: '2 cups', quantity: 2, unit: 'cup' },
    { name: 'heavy cream', amount: '1/2 cup', quantity: 0.5, unit: 'cup' }, { name: 'kosher salt', amount: '1 tsp', quantity: 1, unit: 'tsp' }, { name: 'black pepper', amount: '1/2 tsp', quantity: 0.5, unit: 'tsp' },
    { name: 'cooked chicken', amount: '3 cups', quantity: 3, unit: 'cup', prep: 'shredded' }, { name: 'puff pastry', amount: '1 sheet', quantity: 1, unit: 'sheet', prep: 'thawed' }, { name: 'egg', amount: '1', quantity: 1, prep: 'beaten' },
  ],
  steps: [
    'Set the oven to 400°F and put a rack in the middle.',
    'Melt the butter in a Dutch oven over medium heat. Add the onion, carrots and celery with the salt and cook until soft but not browned, about 8 minutes.',
    'Stir in the garlic and thyme until fragrant, about 1 minute.',
    'Sprinkle in the flour and stir until it smells a little nutty, about 2 minutes.',
    'Pour in the broth a little at a time, stirring. Add the cream and simmer until it coats the back of a spoon, about 5 minutes.',
    'Stir in the chicken and peas. Taste and add the pepper.',
    'Lay the puff pastry over the pot, trim the edge and cut four small slits.',
    'Brush with the beaten egg, set on a sheet pan and bake until deep golden and bubbling at the edge, 30 to 35 minutes.',
    'Let it stand 10 minutes so the sauce thickens.',
  ],
}
const recipes = [
  pie, r('lemon', 'Skillet Lemon Herb Chicken Thighs', 'Chicken', 20, 20, 'Dinner', 'Easy', 'American', ['Weeknight']),
  r('tacos', 'Smoky Black Bean Tacos', 'Vegetarian', 10, 15, 'Dinner', 'Easy', 'Mexican', ['Weeknight', 'Quick']), r('salmon', 'Honey Mustard Salmon', 'Fish', 10, 12, 'Dinner', 'Easy', 'American', ['Quick']),
  r('ragu', 'Slow Beef Ragu with Pappardelle', 'Beef', 30, 180, 'Dinner', 'Medium', 'Italian', []), r('soup', 'Tomato Soup & Grilled Cheese', 'Vegetarian', 20, 20, 'Dinner', 'Easy', 'American', ['Kid-Friendly']),
  r('curry', 'Coconut Chickpea Curry', 'Vegetarian', 15, 20, 'Dinner', 'Easy', 'Indian', ['Quick']), r('meatballs', 'Turkey Meatballs with Orzo', 'Turkey', 25, 20, 'Dinner', 'Medium', 'Italian', ['Kid-Friendly']),
  r('shrimp', 'Garlic Butter Shrimp Rice Bowls', 'Seafood', 20, 10, 'Dinner', 'Easy', 'Asian', ['Quick']), r('chili', "Nana's White Bean Chili", 'Chicken', 20, 40, 'Dinner', 'Easy', 'American', [], false),
  r('pancakes', 'Saturday Buttermilk Pancakes', 'Vegetarian', 20, 0, 'Breakfast', 'Easy', 'American', []), r('stirfry', 'Pork & Green Bean Stir-Fry', 'Pork', 20, 5, 'Dinner', 'Easy', 'Asian', ['Weeknight']),
]
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#4d6b52"/><circle cx="400" cy="250" r="210" fill="#f4efe4"/><circle cx="400" cy="250" r="170" fill="#d8a04e"/></svg>'
async function setup(page: Page, height = 844) {
  await page.setViewportSize({ width: 390, height })
  await page.context().addCookies(Object.entries({ site_auth: 'true', site_user: 'TestUser', site_email: 'test@example.com', skip_family_setup: 'true' }).map(([name, value]) => ({ name, value, domain: '127.0.0.1', path: '/' })))
  const plans: Record<string, object> = {}
  const family = { success: true, family: { id: 'f', name: 'Test Family', members: ['TestUser'], createdBy: 'TestUser', createdAt: now }, members: [{ id: 'TestUser', email: 'test@example.com', displayName: 'Test', familyId: 'f', role: 'creator', joinedAt: now }], currentUserId: 'TestUser', incomingInvites: [], outgoingInvites: [] }
  await page.addInitScript(() => { (window as unknown as { isPlaywright: boolean }).isPlaywright = true })
  await page.route('**/shot-photo-*', (x) => x.fulfill({ contentType: 'image/svg+xml', body: svg }))
  await page.route('**/api/**', async (x) => {
    const u = x.request().url(), m = x.request().method(), id = u.match(/recipes\/api\/recipes\/([^/?]+)/)?.[1] ?? ''
    const wp = () => plans[id] ?? { isPlanned: false }
    if (u.includes('/api/bootstrap')) return x.fulfill({ json: { success: true, user: { displayName: 'Test', isAdmin: false }, recipes, planned: [], family } })
    if (u.includes('/families/current')) return x.fulfill({ json: family })
    if (u.includes('/week-plan')) { if (m === 'POST') plans[id] = { ...(x.request().postDataJSON() as object), isPlanned: true, addedBy: 'TestUser', addedByName: 'Test' }; else delete plans[id]; return x.fulfill({ json: { success: true, data: { id, weekPlan: wp() } } }) }
    if (u.includes('/family-data')) return x.fulfill({ json: { success: true, data: { id, notes: [], ratings: [], reviews: [], weekPlan: wp(), cookingHistory: [] } } })
    if (u.includes('/week/planned')) return x.fulfill({ json: { success: true, planned: [] } })
    if (id) return x.fulfill({ json: { success: true, recipe: recipes.find((q) => q.id === id) } })
    if (/\/api\/recipes(\?|$)/.test(u)) return x.fulfill({ json: { recipes } })
    return x.fulfill({ json: { success: true } })
  })
  await page.goto('/protected/recipes')
  await page.getByTestId('recipe-card-s-pie').waitFor()
  await page.waitForTimeout(900)
}
const snap = async (page: Page, n: string) => { await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${n}.png` }) }
const top = (page: Page, id: string) => page.getByTestId(id).first().evaluate((e) => Math.round(e.getBoundingClientRect().top))
const save = () => writeFileSync(`${OUT}/log.json`, JSON.stringify(log, null, 1))
test.afterEach(save)
test('library and week', async ({ page }) => {
  await setup(page)
  await snap(page, '1-library')
  log.firstCardY = await page.locator('[data-testid^="recipe-card-s-"]').first().evaluate((e) => Math.round(e.getBoundingClientRect().top))
  const pill = (n: string) => page.getByRole('button', { name: new RegExp(`^${n}\\s*\\d+$`) })
  await pill('Chicken').click(); await pill('Fish').click()
  await page.getByTestId('add-to-week-s-lemon').click(); await page.waitForTimeout(500)
  await page.getByTestId('add-to-week-s-salmon').click()
  await snap(page, '2-library-two-filters-two-added')
  log.cardsAfterTwoPills = await page.locator('[data-testid^="recipe-card-s-"]').count()
  await page.getByTestId('recipe-card-s-lemon').click(); await page.getByTestId('overview-ingredients-section').waitFor()
  await page.goBack(); await page.waitForTimeout(900)
  log.cardsAfterBack = await page.locator('[data-testid^="recipe-card-s-"]').count()
  await snap(page, '3-library-after-back'); save()
  await page.getByRole('button', { name: 'Open Filters' }).click(); await page.waitForTimeout(600)
  await snap(page, '4-filter-sheet')
  const chip = page.getByRole('dialog').getByRole('button', { name: 'Kid-Friendly', exact: true })
  await chip.scrollIntoViewIfNeeded(); await chip.click(); await snap(page, '5-filter-sheet-lower')
  await page.getByRole('button', { name: 'Show Recipes' }).click(); await page.waitForTimeout(600)
  await snap(page, '6-library-kid-friendly')
  log.kidCards = await page.locator('[data-testid^="recipe-card-s-"]').count()
  await page.getByTestId('recipe-card-s-soup').click(); await page.getByTestId('overview-ingredients-section').waitFor()
  await page.goBack(); await page.waitForTimeout(900)
  log.kidCardsAfterBack = await page.locator('[data-testid^="recipe-card-s-"]').count(); save()
  await page.getByRole('button', { name: /^this week$/i }).last().click(); await page.waitForTimeout(900)
  await snap(page, '7-week')
})
test('recipe', async ({ page }) => {
  await setup(page)
  await page.getByTestId('recipe-card-s-pie').click(); await page.getByTestId('overview-ingredients-section').waitFor(); await page.waitForTimeout(700)
  await snap(page, 'r1-top')
  log.recipe = { firstIngredientY: await top(page, 'ingredient-row'), firstStepY: await top(page, 'instruction-step-card'),
    stepSize: await page.locator('[data-testid=instruction-step-card] p').first().evaluate((e) => getComputedStyle(e).fontSize), nameSize: await page.getByTestId('ingredient-name').first().evaluate((e) => getComputedStyle(e).fontSize),
    pageHeight: await page.getByTestId('overview-instructions-section').evaluate((e) => Math.round(e.getBoundingClientRect().bottom)) }
  save()
  for (const i of [0, 1, 2]) await page.getByTestId('ingredient-row').nth(i).click()
  await page.getByTestId('ingredient-row').first().evaluate((e) => e.scrollIntoView({ block: 'center' })); await snap(page, 'r2-ingredients')
  await page.getByTestId('instruction-step-toggle').first().click()
  await page.getByTestId('instruction-step-card').nth(1).evaluate((e) => e.scrollIntoView({ block: 'center' })); await snap(page, 'r3-steps')
})
test('recipe whole', async ({ page }) => {
  await setup(page, 3000)
  await page.getByTestId('recipe-card-s-pie').click(); await page.getByTestId('overview-ingredients-section').waitFor(); await page.waitForTimeout(900)
  await snap(page, 'r0-whole')
})
