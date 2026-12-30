import { describe, expect, it } from 'vitest'
import { loadProgress, saveProgress } from './cooking-progress'

function memory(): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as unknown as Storage
}

describe('cooking progress', () => {
  it('keeps marks for a day, for each recipe on its own', () => {
    const storage = memory()
    saveProgress('soup', { ingredients: ['a'], steps: ['1'] }, storage, 0)
    saveProgress('pie', { ingredients: [], steps: ['2'] }, storage, 1000)

    expect(loadProgress('soup', storage, 60_000)).toEqual({ ingredients: ['a'], steps: ['1'] })
    expect(loadProgress('pie', storage, 60_000).steps).toEqual(['2'])
    expect(loadProgress('soup', storage, 25 * 60 * 60 * 1000)).toEqual({ ingredients: [], steps: [] })
  })

  it('forgets a recipe whose marks were cleared', () => {
    const storage = memory()
    saveProgress('soup', { ingredients: ['a'], steps: [] }, storage, 0)
    saveProgress('soup', { ingredients: [], steps: [] }, storage, 0)
    expect(loadProgress('soup', storage, 1).ingredients).toEqual([])
  })

  it('starts clean when storage is broken, full or missing', () => {
    const broken = { getItem: () => '{oops', setItem: () => { throw new Error('full') } } as unknown as Storage
    expect(loadProgress('soup', broken)).toEqual({ ingredients: [], steps: [] })
    expect(() => saveProgress('soup', { ingredients: ['a'], steps: [] }, broken)).not.toThrow()
    expect(loadProgress('soup', null)).toEqual({ ingredients: [], steps: [] })
  })
})
