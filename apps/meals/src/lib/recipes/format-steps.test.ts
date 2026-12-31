import { consolidateGroceryList, type RecipeDoc } from '@emilio/culinary'
import { describe, expect, it, vi } from 'vitest'
import type { MealsBackend } from '$lib/firebase/client'
import { createInitialTestRecipes } from '$lib/firebase/test-fixtures'
import { boldTimes, buildFormatPhases } from './format-steps'
import { recipeDocToEditInput, saveRecipeEdits } from './recipe-mutations'
import { toRenderableRecipe } from './recipe-view-model'

const beef = () => structuredClone(createInitialTestRecipes().find((recipe) => recipe.id === 'recipe-beef')!)

describe('a recipe in the cooking format', () => {
  it('shows volume and weight, and both follow the number of people', () => {
    const view = toRenderableRecipe(beef(), 2)
    const items = view.ingredientGroups.flatMap((group) => group.items)
    expect(items.find((item) => item.name === 'beef chuck')).toMatchObject({ amountText: '6 lb', weight: '2720 g' })
    expect(items.find((item) => item.name === 'red wine vinegar')).toMatchObject({ amountText: '1 cup', weight: '240 g' })
    // Diamond Crystal, the brand the family buys.
    expect(items.find((item) => item.name === 'kosher salt')?.weight).toBe('11 g')
    expect(view).toMatchObject({ isCookingFormat: true, isTotalWorkedOut: true, serves: 6, gaps: [expect.any(String)] })
  })

  it('shows notes apart from the steps, and tidies what the first version saved', () => {
    const recipe = beef()
    recipe.cookingLayout!.equipment = ['Large bowl', 'Dutch oven']
    recipe.cookingLayout!.stepPhases[0].steps[3].time = '90 min to 2 hr 30 min'
    const view = toRenderableRecipe(recipe)
    expect(view.notes).toEqual([{ label: 'Make ahead:', text: expect.stringContaining('up to 2 days ahead') }])
    expect(view.equipment).toEqual(['large bowl', 'Dutch oven'])
    expect(buildFormatPhases(recipe, 1)[0].steps[3].time).toBe('1½ to 2½ hours')
  })

  it('offers to update a recipe from the first version, but not one she changed herself', () => {
    const recipe = beef()
    delete recipe.cookingLayout!.ingredientGroups[0].about!.version
    // Her own list and the page's are the same after she edits it.
    expect(toRenderableRecipe(recipe).hasBetterFormat).toBe(false)
    recipe.ingredients = recipe.ingredients!.slice(1)
    expect(toRenderableRecipe(recipe).hasBetterFormat).toBe(true)
    recipe.cookingLayout!.ingredientGroups[0].about!.version = 2
    expect(toRenderableRecipe(recipe).hasBetterFormat).toBe(false)
  })

  it('lists what goes in at each step, for twice as many people too', () => {
    const phases = buildFormatPhases(beef(), 2)
    expect(phases[1]).toMatchObject({ title: 'While the beef braises', during: '2½ hours' })
    expect(phases[0].steps[2]).toMatchObject({ number: 3, action: 'Brown the beef in batches', time: '8 min a batch' })
    expect(phases[0].steps[2].uses).toEqual([
      { amount: '6 lb', weight: '2720 g', name: 'beef chuck' },
      { amount: '4 tsp', weight: '11 g', name: 'kosher salt' },
      { amount: '¼ cup', weight: '54 g', name: 'olive oil' },
    ])
    expect(phases[2].steps[0].number).toBe(8)
  })

  it('puts every time in the small text in bold', () => {
    const bold = (text: string) => boldTimes(text).filter((part) => part.isTime).map((part) => part.text)
    expect(bold('Cook undisturbed for 2 minutes. Flip, then cook 1 minute more.')).toEqual(['2 minutes', '1 minute'])
    expect(bold('Wait half an hour, or 20 to 25 minutes at 350°F for 2 people.')).toEqual(['half an hour', '20 to 25 minutes'])
    expect(boldTimes('Bake it.')).toEqual([{ text: 'Bake it.', isTime: false }])
    expect(boldTimes()).toEqual([])
  })

  it('does not put something the recipe makes itself on the shopping list', () => {
    const recipe = beef()
    recipe.cookingLayout!.ingredientGroups[2].items.push({ name: 'quick onions', amount: '1 cup', madeIn: 'Quick onions' })
    const names = consolidateGroceryList([{ recipe, servingsMultiplier: 1, isCooked: false }], { householdStaples: [] }).map((row) => row.key)
    expect(names).toContain('beef chuck')
    expect(names).not.toContain('quick onion')
  })
})

describe('editing it', () => {
  async function save(change: (edits: ReturnType<typeof recipeDocToEditInput>) => void, existing = beef()) {
    const edits = recipeDocToEditInput(existing)
    change(edits)
    const backend = {
      saveRecipeDoc: vi.fn(async (_id: string, patch: Partial<RecipeDoc>) => ({ ...existing, ...patch })),
      upsertIndexEntry: vi.fn(async () => {}),
    } as unknown as MealsBackend
    return saveRecipeEdits({ existing, edits, familyId: 'f', backend })
  }

  it('changes nothing when nothing was changed', async () => {
    const before = beef()
    const saved = await save(() => {})
    expect(saved.cookingLayout!.stepPhases).toEqual(before.cookingLayout!.stepPhases)
    expect(saved.cookingLayout!.ingredientGroups.map(({ label, about }) => ({ label, about }))).toEqual(
      before.cookingLayout!.ingredientGroups.map(({ label, about }) => ({ label, about })),
    )
    expect(saved.cookingLayout!.totalMinutes).toBe(195)
    // The database rules allow only these on the layout itself.
    const allowed = ['activeMinutes', 'totalMinutes', 'servings', 'equipment', 'tags', 'allergens', 'ingredientGroups', 'stepPhases']
    expect(Object.keys(saved.cookingLayout!).filter((key) => !allowed.includes(key))).toEqual([])
  })

  it('takes a new amount from the ingredient list into the steps', async () => {
    const saved = await save((edits) => (edits.ingredientGroups[0].items[2].amount = '3 tbsp'))
    expect(saved.cookingLayout!.stepPhases[0].steps[2].uses![2]).toEqual({ item: 'i3', name: 'olive oil', amount: '3 tbsp' })
    expect(saved.steps![2]).toContain('3 tbsp olive oil')
  })

  it('reads a line she typed, and drops an empty step and a gap she filled', async () => {
    const saved = await save((edits) => {
      edits.stepPhases[2].steps[0].format!.goesIn = '1/4 cup fresh parsley\n1 tbsp butter'
      edits.stepPhases[1].steps[0].format = { action: ' ', time: '', goesIn: '', detail: '', before: [] }
      edits.totalMinutes = 200
    })
    const { stepPhases, ingredientGroups, totalMinutes } = saved.cookingLayout!
    expect(stepPhases[2].steps[0].uses).toEqual([
      { item: 'i11', name: 'fresh parsley', amount: '¼ cup' },
      { name: 'butter', amount: '1 tbsp' },
    ])
    expect(stepPhases[1].steps).toHaveLength(2)
    expect(totalMinutes).toBe(200)
    // The notes are not what she changed.
    expect(ingredientGroups[0].about).toEqual({ notes: [expect.stringContaining('Make ahead')], version: 2 })
  })
})
