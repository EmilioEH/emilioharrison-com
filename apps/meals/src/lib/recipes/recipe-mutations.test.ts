import { describe, expect, it, vi } from 'vitest'
import { createMockBackend, TEST_FAMILY_ID, TEST_USER } from '$lib/firebase/test-fixtures'
import {
  capStringList,
  createManualRecipe,
  createRecipeFromText,
  createRecipeFromUrl,
  parseManualIngredientsText,
  recipeDocToEditInput,
  savePinnedNote,
  saveRecipeEdits,
  triggerNormalization,
} from './recipe-mutations'
import { toRenderableRecipe } from './recipe-view-model'

describe('recipe-mutations', () => {
  it('snapshots legacy ingredients/steps into sourceText ONCE before first edit, mirrors top-level fields, and updates meta/recipeIndex', async () => {
    const backend = createMockBackend()
    const legacy = (await backend.getRecipeDoc('recipe-legacy'))!
    expect(legacy.sourceText).toBeUndefined()

    const saved = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: legacy,
      edits: {
        title: 'Crispy Sheet Pan Sausage & Peppers',
        sourceLabel: 'Family Notebook',
        activeMinutes: 15,
        totalMinutes: 45,
        servings: 6,
        equipment: ['Sheet Pan', 'Chef Knife'],
        tags: ['Weeknight', 'Leftovers'],
        ingredientGroups: [
          {
            label: 'Sheet Pan',
            items: [
              { name: 'italian sausage', amount: '1.5 lbs' },
              { name: 'bell pepper', amount: '3', prep: 'sliced' },
              { name: 'olive oil', amount: '2 tbsp' },
            ],
          },
        ],
        stepPhases: [
          {
            title: 'Roast',
            steps: [
              {
                leadIn: 'Roast sausage and peppers',
                markup:
                  'Toss {{3}} sliced bell peppers and {{1.5 lbs}} Italian sausage with {{2 tbsp}} olive oil and roast until *deeply browned*.',
                techniqueNote: 'Use a preheated sheet pan for better caramelization.',
              },
            ],
          },
        ],
      },
    })

    // Immutable identity fields preserved
    expect(saved.id).toBe(legacy.id)
    expect(saved.familyId).toBe(legacy.familyId)
    expect(saved.createdBy).toBe(legacy.createdBy)
    expect(saved.createdAt).toBe(legacy.createdAt)

    // Legacy original recipe was snapshotted ONCE into sourceText BEFORE edits replaced top-level arrays
    expect(saved.sourceText).toBeTruthy()
    expect(saved.sourceText).toContain('Sheet Pan Roasted Sausage & Peppers')
    expect(saved.sourceText).toContain('1 lb italian sausage')
    expect(saved.sourceText).toContain('2 bell peppers, sliced')
    expect(saved.sourceText).toContain('Preheat the oven to 425°F')
    expect(saved.sourceText).not.toContain('1.5 lbs')

    // Top-level Chefboard-compatible fields mirrored from edits
    expect(saved.title).toBe('Crispy Sheet Pan Sausage & Peppers')
    expect(saved.prepTime).toBe(15)
    expect(saved.cookTime).toBe(30)
    expect(saved.servings).toBe(6)
    expect(saved.equipment).toEqual(['Sheet Pan', 'Chef Knife'])
    expect(saved.tags).toEqual(['Weeknight', 'Leftovers'])
    expect(saved.ingredients).toHaveLength(3)
    expect(saved.ingredients?.[0]).toMatchObject({
      name: 'italian sausage',
      quantity: 1.5,
      unit: 'lb',
    })
    expect(saved.ingredientGroups).toEqual([{ header: 'Sheet Pan', startIndex: 0, endIndex: 2 }])
    expect(saved.steps).toHaveLength(1)
    expect(saved.steps?.[0]).toContain('Roast sausage and peppers')
    expect(saved.stepGroups).toEqual([{ header: 'Roast', startIndex: 0, endIndex: 0 }])

    // Structured cookingLayout saved with parsed StepSegments
    expect(saved.cookingLayout?.stepPhases[0].steps[0].segments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'amount', quantity: 1.5, unit: 'lb' }),
        expect.objectContaining({ type: 'cue', value: 'deeply browned' }),
      ]),
    )

    // meta/recipeIndex updated atomically
    const indexDoc = await backend.getIndexDoc(TEST_FAMILY_ID)
    expect(indexDoc?.recipes[legacy.id]).toMatchObject({
      id: legacy.id,
      title: 'Crispy Sheet Pan Sausage & Peppers',
      activeMinutes: 15,
      totalMinutes: 45,
      equipment: ['Sheet Pan', 'Chef Knife'],
      tags: ['Weeknight', 'Leftovers'],
      hasCookingLayout: true,
    })

    // Second edit NEVER overwrites the snapshotted sourceText
    const originalSnapshot = saved.sourceText
    const savedAgain = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: saved,
      edits: {
        title: 'Sheet Pan Sausage & Peppers v2',
        activeMinutes: 15,
        totalMinutes: 45,
        servings: 6,
        equipment: ['Sheet Pan'],
        tags: ['Weeknight'],
        ingredientGroups: [
          { label: 'Sheet Pan', items: [{ name: 'italian sausage', amount: '2 lbs' }] },
        ],
        stepPhases: [
          { title: 'Roast', steps: [{ leadIn: 'Roast', markup: 'Roast {{2 lbs}} sausage.' }] },
        ],
      },
    })
    expect(savedAgain.sourceText).toBe(originalSnapshot)
  })

  it('never overwrites existing sourceText on an already-captured recipe', async () => {
    const backend = createMockBackend()
    const chicken = (await backend.getRecipeDoc('recipe-chicken'))!
    const originalSourceText = chicken.sourceText!
    expect(originalSourceText.length).toBeGreaterThan(20)

    const updated = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: chicken,
      edits: {
        title: 'Crispy Skillet Lemon Chicken',
        activeMinutes: 25,
        totalMinutes: 45,
        servings: 4,
        equipment: ['Cast Iron Skillet'],
        tags: ['Weeknight'],
        ingredientGroups: [
          {
            label: 'Chicken',
            items: [{ name: 'boneless chicken thighs', amount: '2 lbs' }],
          },
        ],
        stepPhases: [
          {
            title: 'Sear',
            steps: [
              {
                leadIn: 'Sear chicken',
                markup: 'Sear {{2 lbs}} chicken until *crisp and golden*.',
              },
            ],
          },
        ],
      },
    })

    expect(updated.sourceText).toBe(originalSourceText)
    expect(updated.title).toBe('Crispy Skillet Lemon Chicken')
  })

  it('keeps the photos a recipe was read from, all pages in order', async () => {
    const backend = createMockBackend()
    const created = await createRecipeFromText({
      backend,
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: 'Butter Rolls',
      sourceText: 'Butter Rolls\n3 cups flour',
      pagePhotos: {
        urls: ['/protected/meals/api/uploads/a.jpg', '/protected/meals/api/uploads/b.jpg'],
        thumbUrl: '/protected/meals/api/uploads/a-thumb.jpg',
      },
    })
    expect(created).toMatchObject({
      images: ['/protected/meals/api/uploads/a.jpg', '/protected/meals/api/uploads/b.jpg'],
      sourceImage: '/protected/meals/api/uploads/a.jpg',
      thumbUrl: '/protected/meals/api/uploads/a-thumb.jpg',
      normalizationStatus: 'pending',
    })
  })

  it('creates a pasted-text recipe with pending normalization and updates meta/recipeIndex', async () => {
    const backend = createMockBackend()
    const rawText = 'Grandma’s Braised Short Ribs\n\n3 lbs short ribs\n1 bottle red wine\nBraise 3 hours.'

    const created = await createRecipeFromText({
      backend,
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      sourceText: rawText,
      sourceLabel: 'Grandma’s Index Card',
    })

    expect(created.title).toBe('Grandma’s Braised Short Ribs')
    expect(created.sourceText).toBe(rawText)
    expect(created.sourceLabel).toBe('Grandma’s Index Card')
    expect(created.normalizationStatus).toBe('pending')

    const indexDoc = await backend.getIndexDoc(TEST_FAMILY_ID)
    expect(indexDoc?.recipes[created.id]).toMatchObject({
      id: created.id,
      title: 'Grandma’s Braised Short Ribs',
      normalizationStatus: 'pending',
    })
  })

  it('creates a URL-imported recipe via /api/import-url and updates meta/recipeIndex', async () => {
    const backend = createMockBackend()
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          title: 'Roasted Carrots with Dill',
          sourceUrl: 'https://example.com/carrots',
          sourceLabel: 'Example Kitchen',
          sourceText: 'Roasted Carrots with Dill\n- 1 lb carrots\n1. Roast at 425F.',
          prepTime: 10,
          cookTime: 25,
          servings: 4,
          ingredients: [{ name: 'carrots', amount: '1 lb', quantity: 1, unit: 'lb' }],
          steps: ['Roast at 425F.'],
          imageUrl: '/protected/meals/api/uploads/carrot.jpg',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    const created = await createRecipeFromUrl({
      backend,
      fetchImpl: mockFetch,
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      url: 'https://example.com/carrots',
    })

    expect(mockFetch).toHaveBeenCalledWith(
      '/protected/meals/api/import-url',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    )
    expect(created.title).toBe('Roasted Carrots with Dill')
    expect(created.normalizationStatus).toBe('pending')
    expect(created.images).toEqual(['/protected/meals/api/uploads/carrot.jpg'])

    const indexDoc = await backend.getIndexDoc(TEST_FAMILY_ID)
    expect(indexDoc?.recipes[created.id]?.title).toBe('Roasted Carrots with Dill')
  })

  it('raises the total time when the new hands-on time is longer', async () => {
    const created = await createManualRecipe({
      backend: createMockBackend(),
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: 'Simple Garlic Toast',
      activeMinutes: 30,
      totalMinutes: 20,
      equipment: [],
      tags: [],
      ingredientGroups: [{ label: 'Toast', items: [{ name: 'bread', amount: '2 slices' }] }],
      stepPhases: [{ title: 'Method', steps: [{ leadIn: '', markup: 'Toast the bread.' }] }],
    })
    expect(toRenderableRecipe(created, 1).totalMinutes).toBe(30)
  })

  it('creates a manual recipe with idle status and structured cookingLayout', async () => {
    const backend = createMockBackend()
    const created = await createManualRecipe({
      backend,
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: 'Simple Garlic Toast',
      activeMinutes: 5,
      totalMinutes: 10,
      servings: 2,
      equipment: ['Sheet Pan'],
      tags: ['Quick'],
      ingredientGroups: [
        { label: 'Toast', items: [{ name: 'sourdough bread', amount: '2 slices' }] },
      ],
      stepPhases: [
        {
          title: 'Toast',
          steps: [{ leadIn: 'Broil bread', markup: 'Toast {{2 slices}} bread until *golden*.' }],
        },
      ],
    })

    expect(created.normalizationStatus).toBe('idle')
    expect(created.cookingLayout?.ingredientGroups).toHaveLength(1)
    expect(created.ingredients).toHaveLength(1)
    expect(created.steps).toHaveLength(1)
  })

  it('triggers normalization on a legacy recipe and snapshots sourceText when absent', async () => {
    const backend = createMockBackend()
    const legacy = (await backend.getRecipeDoc('recipe-legacy'))!

    const updated = await triggerNormalization({
      backend,
      familyId: TEST_FAMILY_ID,
      recipe: legacy,
    })

    expect(updated.normalizationStatus).toBe('pending')
    expect(updated.sourceText).toContain('Sheet Pan Roasted Sausage & Peppers')

    const indexDoc = await backend.getIndexDoc(TEST_FAMILY_ID)
    expect(indexDoc?.recipes[legacy.id]?.normalizationStatus).toBe('pending')
  })

  it('delegates triggerNormalization to /api/recipes/[id]/normalize when fetchImpl is supplied and surfaces errors', async () => {
    const backend = createMockBackend()
    const legacy = (await backend.getRecipeDoc('recipe-legacy'))!
    const completedRecipe = { ...legacy, normalizationStatus: 'complete' as const }

    const okFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ status: 'complete', recipe: completedRecipe }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const result = await triggerNormalization({
      recipe: legacy,
      familyId: TEST_FAMILY_ID,
      fetchImpl: okFetch,
    })

    expect(okFetch).toHaveBeenCalledWith(
      '/protected/meals/api/recipes/recipe-legacy/normalize',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
    expect(result.normalizationStatus).toBe('complete')

    const errFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Formatting took too long. Please tap Retry to try again.' }), {
        status: 504,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(
      triggerNormalization({
        recipe: legacy,
        familyId: TEST_FAMILY_ID,
        fetchImpl: errFetch,
      }),
    ).rejects.toThrow('Formatting took too long.')
  })

  it('saves and clears pinnedNote in recipeData', async () => {
    const backend = createMockBackend()
    await savePinnedNote({
      backend,
      familyId: TEST_FAMILY_ID,
      recipeId: 'recipe-chicken',
      pinnedNote: '  Kids loved extra lemon zest!  ',
    })
    expect((await backend.getRecipeData(TEST_FAMILY_ID, 'recipe-chicken'))?.pinnedNote).toBe(
      'Kids loved extra lemon zest!',
    )

    await savePinnedNote({
      backend,
      familyId: TEST_FAMILY_ID,
      recipeId: 'recipe-chicken',
      pinnedNote: '   ',
    })
    expect((await backend.getRecipeData(TEST_FAMILY_ID, 'recipe-chicken'))?.pinnedNote).toBeNull()
  })

  it('preserves blank step leadIn without injecting a literal "Step" prefix when editing legacy recipes', async () => {
    const backend = createMockBackend()
    const legacy = (await backend.getRecipeDoc('recipe-legacy'))!
    const draft = recipeDocToEditInput(legacy)

    // Edit only the title on a legacy recipe whose steps have no lead-ins
    const saved = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: legacy,
      edits: {
        ...draft,
        title: 'Sheet Pan Sausage & Peppers (Updated)',
      },
    })

    const layoutSteps = saved.cookingLayout?.stepPhases[0]?.steps ?? []
    expect(layoutSteps.length).toBeGreaterThan(0)
    expect(layoutSteps.every((step) => step.leadIn === '')).toBe(true)

    // Mirrored top-level Chefboard steps[] must NOT be prefixed with "Step: "
    expect(saved.steps?.[0]).toBe('Preheat the oven to 425°F and line a sheet pan.')
    expect(saved.steps?.some((line) => line.startsWith('Step:'))).toBe(false)

    // Rendered view model keeps leadIn undefined when blank
    const view = toRenderableRecipe(saved, 1)
    expect(view.stepPhases[0].steps[0].leadIn).toBeUndefined()
  })

  it('writes explicit nulls to clear prepTime, cookTime, servings, and cookingLayout on edit', async () => {
    const backend = createMockBackend()
    const saveSpy = vi.spyOn(backend, 'saveRecipeDoc')
    const chicken = (await backend.getRecipeDoc('recipe-chicken'))!
    expect(chicken.prepTime).toBe(20)
    expect(chicken.cookTime).toBe(20)
    expect(chicken.servings).toBe(4)
    expect(chicken.cookingLayout).toBeTruthy()

    const saved = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: chicken,
      edits: {
        title: chicken.title,
        activeMinutes: null,
        totalMinutes: null,
        servings: null,
        equipment: [],
        tags: [],
        ingredientGroups: [{ label: 'Ingredients', items: [{ name: 'chicken', amount: '1 lb' }] }],
        stepPhases: [], // clearing all steps clears cookingLayout
      },
    })

    // Confirm updateDoc patch carries explicit nulls so Firestore clears stale fields
    const patchArg = saveSpy.mock.calls[0]?.[1]
    expect(patchArg).toMatchObject({
      prepTime: null,
      cookTime: null,
      servings: null,
      cookingLayout: null,
    })

    expect(saved.prepTime).toBeNull()
    expect(saved.cookTime).toBeNull()
    expect(saved.servings).toBeNull()
    expect(saved.cookingLayout).toBeNull()

    // View model and recipe index handle nulled fields cleanly
    const view = toRenderableRecipe(saved, 1)
    expect(view.activeMinutes).toBeNull()
    expect(view.totalMinutes).toBeNull()
    expect(view.baseServings).toBeNull()
    expect(view.isNormalized).toBe(false)

    const indexDoc = await backend.getIndexDoc(TEST_FAMILY_ID)
    expect(indexDoc?.recipes[chicken.id]?.activeMinutes).toBeUndefined()
    expect(indexDoc?.recipes[chicken.id]?.totalMinutes).toBeUndefined()
    expect(indexDoc?.recipes[chicken.id]?.hasCookingLayout).toBe(false)
  })

  it('formats fractional quantities and preserves imprecise units in manual ingredient parsing', async () => {
    const groups = parseManualIngredientsText(
      [
        '1/3 cup olive oil',
        '2 cups all-purpose flour',
        '1 1/2 lbs boneless chicken thighs',
        'pinch of kosher salt',
        'salt to taste',
        'to taste black pepper',
      ].join('\n'),
    )

    expect(groups).toHaveLength(1)
    expect(groups[0].items.map((item) => ({ amount: item.amount, name: item.name }))).toEqual([
      { amount: '⅓ cup', name: 'olive oil' },
      { amount: '2 cups', name: 'all-purpose flour' },
      { amount: '1½ lbs', name: 'boneless chicken thighs' },
      { amount: 'pinch', name: 'kosher salt' },
      { amount: 'to taste', name: 'salt' },
      { amount: 'to taste', name: 'black pepper' },
    ])

    // Verify end-to-end manual creation preserves formatted amounts and renders cleanly
    const backend = createMockBackend()
    const created = await createManualRecipe({
      backend,
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: 'Manual Herb Oil',
      equipment: [],
      tags: [],
      ingredientGroups: groups,
      stepPhases: [{ title: 'Method', steps: [{ leadIn: '', markup: 'Whisk everything together.' }] }],
    })

    const view = toRenderableRecipe(created, 1)
    expect(view.ingredientGroups[0].items[0].amountText).toBe('⅓ cup')
    expect(view.ingredientGroups[0].items[3].amountText).toBe('pinch')
    expect(view.ingredientGroups[0].items[4].amountText).toBe('to taste')
  })

  it('caps string lists by both item count and comma-joined character length', () => {
    expect(capStringList(['aa', 'bb', 'cc'], 5, 5)).toEqual(['aa', 'bb'])
    expect(capStringList(['aa', 'bb', 'cc'], 1, 100)).toEqual(['aa'])
    expect(capStringList(['a'.repeat(10), 'b'], 5, 6)).toEqual(['aaaaaa'])
    expect(capStringList([], 5, 10)).toEqual([])
  })

  it('enforces Firestore joined-character caps for equipment, tags, allergens, and steps on edit', async () => {
    const backend = createMockBackend()
    const existing = (await backend.getRecipeDoc('recipe-chicken'))!
    const existingWithAllergens = {
      ...existing,
      cookingLayout: {
        ...existing.cookingLayout!,
        allergens: ['a'.repeat(2000), 'b'.repeat(1000), 'c'],
      },
    }

    const saved = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: existingWithAllergens,
      edits: {
        title: existing.title,
        equipment: ['e'.repeat(2000), 'f'.repeat(1000)],
        tags: ['t'.repeat(2000), 'u'.repeat(1000)],
        ingredientGroups: [{ label: 'Ingredients', items: [{ name: 'salt', amount: '1 tsp' }] }],
        stepPhases: [
          {
            title: 'Phase 1',
            steps: [{ leadIn: '', markup: 's'.repeat(60000) }],
          },
          {
            title: 'Phase 2',
            steps: [
              { leadIn: '', markup: 'z'.repeat(40000) },
              { leadIn: '', markup: 'short step after limit' },
            ],
          },
        ],
      },
    })

    expect(saved.equipment).toHaveLength(1)
    expect(saved.equipment!.join(',').length).toBeLessThanOrEqual(3000)
    expect(saved.tags).toHaveLength(1)
    expect(saved.tags!.join(',').length).toBeLessThanOrEqual(3000)
    expect(saved.cookingLayout!.allergens).toHaveLength(1)
    expect(saved.cookingLayout!.allergens.join(',').length).toBeLessThanOrEqual(3000)
    expect(saved.steps).toHaveLength(1)
    expect(saved.steps!.join(',').length).toBeLessThanOrEqual(100000)
    expect(saved.cookingLayout!.stepPhases).toHaveLength(1)
    expect(saved.stepGroups).toEqual([{ header: 'Phase 1', startIndex: 0, endIndex: 0 }])

    await expect(
      saveRecipeEdits({
        backend,
        familyId: TEST_FAMILY_ID,
        existing,
        edits: {
          title: existing.title,
          equipment: [],
          tags: [],
          ingredientGroups: [{ label: 'Ingredients', items: [{ name: 'salt', amount: '1 tsp' }] }],
          stepPhases: [{ title: 'Method', steps: [{ leadIn: '', markup: 'x'.repeat(100001) }] }],
        },
      }),
    ).rejects.toThrow('100,000')
  })

  it('caps imported URL recipe steps to the joined-character limit', async () => {
    const backend = createMockBackend()
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          title: 'Very Verbose Recipe',
          sourceUrl: 'https://example.com/verbose',
          steps: ['a'.repeat(60000), 'b'.repeat(40000), 'c'],
          ingredients: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    const created = await createRecipeFromUrl({
      backend,
      fetchImpl: mockFetch,
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      url: 'https://example.com/verbose',
    })

    expect(created.steps).toHaveLength(1)
    expect(created.steps!.join(',').length).toBeLessThanOrEqual(100000)
  })

  it('normalizes, preserves when omitted, and clears protein on create and edit', async () => {
    const backend = createMockBackend()
    const created = await createManualRecipe({
      backend,
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: 'Herb Chicken Meatballs',
      protein: '  chicken ',
      equipment: [],
      tags: [],
      ingredientGroups: [{ label: 'Ingredients', items: [{ name: 'ground chicken', amount: '1 lb' }] }],
      stepPhases: [{ title: 'Bake', steps: [{ leadIn: '', markup: 'Bake until cooked through.' }] }],
    })
    expect(created.protein).toBe('Chicken')

    const preserved = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: created,
      edits: {
        title: created.title,
        equipment: [],
        tags: [],
        ingredientGroups: [{ label: 'Ingredients', items: [{ name: 'ground chicken', amount: '1 lb' }] }],
        stepPhases: [{ title: 'Bake', steps: [{ leadIn: '', markup: 'Bake until cooked through.' }] }],
      },
    })
    expect(preserved.protein).toBe('Chicken')

    const custom = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: preserved,
      edits: {
        title: created.title,
        protein: '  Lamb  ',
        equipment: [],
        tags: [],
        ingredientGroups: [{ label: 'Ingredients', items: [{ name: 'ground lamb', amount: '1 lb' }] }],
        stepPhases: [{ title: 'Bake', steps: [{ leadIn: '', markup: 'Bake until cooked through.' }] }],
      },
    })
    expect(custom.protein).toBe('Lamb')

    const cleared = await saveRecipeEdits({
      backend,
      familyId: TEST_FAMILY_ID,
      existing: custom,
      edits: {
        title: created.title,
        protein: '   ',
        equipment: [],
        tags: [],
        ingredientGroups: [{ label: 'Ingredients', items: [{ name: 'ground lamb', amount: '1 lb' }] }],
        stepPhases: [{ title: 'Bake', steps: [{ leadIn: '', markup: 'Bake until cooked through.' }] }],
      },
    })
    expect(cleared.protein).toBeNull()
  })
})

