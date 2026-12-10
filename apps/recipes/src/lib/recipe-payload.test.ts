import { describe, it, expect } from 'vitest'
import { recipeSavePayload } from './recipe-payload'
import type { Recipe } from './types'

const base: Recipe = {
  id: 'r1',
  title: 'Soup',
  servings: 4,
  prepTime: 10,
  cookTime: 20,
  ingredients: [],
  steps: [],
  sourceImage: 'https://example.test/page.jpg',
}

describe('recipeSavePayload', () => {
  it('sends null for fields the user cleared, so the server deletes them', () => {
    const updated: Recipe = {
      ...base,
      cookTime: undefined as unknown as number,
      sourceImage: undefined,
    }
    const body = JSON.parse(JSON.stringify(recipeSavePayload(base, updated)))
    expect(body.cookTime).toBeNull()
    expect(body.sourceImage).toBeNull()
    expect(body.prepTime).toBe(10)
  })

  it('treats NaN as cleared', () => {
    const body = recipeSavePayload(base, { ...base, prepTime: Number.NaN })
    expect(body.prepTime).toBeNull()
  })

  it('leaves untouched recipes unchanged', () => {
    expect(recipeSavePayload(base, { ...base })).toEqual(base)
  })
})
