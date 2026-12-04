import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useRecipeActions } from './useRecipeActions'
import type { Recipe } from '../../lib/types'
import * as dialogStore from '../../lib/dialogStore'

// Mock dependencies
vi.mock('../../lib/dialogStore', () => ({
  confirm: vi.fn(),
  alert: vi.fn(),
}))

const planned = vi.hoisted(() => ({ value: false }))
vi.mock('../../lib/weekStore', () => ({
  isPlannedForActiveWeek: () => planned.value,
  weekState: { get: () => ({ activeWeekStart: '2026-11-30' }) },
}))

const mockRecipe: Recipe = {
  id: 'recipe-123',
  title: 'Test Recipe',

  ingredients: [],
  steps: [],
  createdAt: '2023-01-01',
  updatedAt: '2023-01-01',
  rating: 0,
  description: '',
  prepTime: 0,
  cookTime: 0,
  servings: 2,
  tags: [],
  images: [],
  createdBy: 'user-1',
}

describe('useRecipeActions', () => {
  const onUpdate = vi.fn()
  const onDelete = vi.fn()
  const onToggleThisWeek = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    planned.value = false
    // Reset fetch mock
    global.fetch = vi.fn()
  })

  it('initializes with default state', () => {
    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    expect(result.current.state.shareDialogOpen).toBe(false)
    expect(result.current.state.isEditing).toBe(false)
    expect(result.current.state.isRefreshing).toBe(false)
  })

  it('handles edit action', async () => {
    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('edit')
    })
    expect(result.current.state.isEditing).toBe(true)
  })

  it('handles delete action (confirmed)', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(true)
    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('delete')
    })
    expect(onDelete).toHaveBeenCalledWith(mockRecipe.id)
  })

  it('handles delete action (cancelled)', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(false)
    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('delete')
    })
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('asks before removing a planned recipe, and keeps it when declined', async () => {
    planned.value = true
    vi.mocked(dialogStore.confirm).mockResolvedValue(false)
    const { result } = renderHook(() =>
      useRecipeActions({ recipe: mockRecipe, onUpdate, onDelete, onToggleThisWeek }),
    )

    await act(async () => {
      await result.current.handleAction('addToWeek')
    })

    expect(dialogStore.confirm).toHaveBeenCalled()
    expect(onToggleThisWeek).not.toHaveBeenCalled()
  })

  it('handles addToWeek action', async () => {
    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('addToWeek')
    })
    expect(onToggleThisWeek).toHaveBeenCalledWith(mockRecipe.id)
  })

  it('handles share action', async () => {
    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('share')
    })
    expect(result.current.state.shareDialogOpen).toBe(true)
  })

  it('handles save recipe success', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true }),
    })

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    // Set editing true first
    act(() => {
      result.current.setters.setIsEditing(true)
    })

    await act(async () => {
      await result.current.handleSaveRecipe({ ...mockRecipe, title: 'Updated' })
    })

    // Saved once, by the PUT above; the parent only syncs its local copy ('hydrate') and does
    // not write again or navigate away from the recipe.
    expect(global.fetch).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ title: 'Updated' }), 'hydrate')
    expect(onUpdate).not.toHaveBeenCalledWith(expect.anything(), 'save')
    expect(result.current.state.isEditing).toBe(false)
  })

  it('handles save recipe failure', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
    })

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleSaveRecipe(mockRecipe)
    })

    expect(dialogStore.alert).toHaveBeenCalledWith('Failed to save recipe')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('handles refresh action success', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(true)
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true, recipe: { ...mockRecipe, title: 'Refreshed' } }),
    })

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('refresh')
    })

    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ title: 'Refreshed' }), 'silent')
  })

  it('handles refresh action failure', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(true)
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: false, error: 'Some error' }),
    })

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('refresh')
    })

    expect(dialogStore.alert).toHaveBeenCalledWith(expect.stringContaining('Some error'), 'Error')
  })

  it('does not refresh when the confirmation is cancelled', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(false)
    global.fetch = vi.fn()

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('refresh')
    })

    expect(global.fetch).not.toHaveBeenCalled()
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('handles restore action (confirmed)', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(true)
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({ success: true, recipe: { ...mockRecipe, title: 'Restored Title' } }),
    })

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('restore')
    })

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining(`/api/recipes/${mockRecipe.id}/restore`),
      expect.objectContaining({ method: 'POST' }),
    )
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Restored Title' }),
      'silent',
    )
  })

  it('does not restore when the confirmation is cancelled', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(false)
    global.fetch = vi.fn()

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('restore')
    })

    expect(global.fetch).not.toHaveBeenCalled()
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('handles restore action failure', async () => {
    vi.spyOn(dialogStore, 'confirm').mockResolvedValue(true)
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: 'No previous version to restore.' }),
    })

    const { result } = renderHook(() =>
      useRecipeActions({
        recipe: mockRecipe,
        onUpdate,
        onDelete,
        onToggleThisWeek,
      }),
    )

    await act(async () => {
      await result.current.handleAction('restore')
    })

    expect(dialogStore.alert).toHaveBeenCalledWith(
      expect.stringContaining('No previous version to restore.'),
      'Error',
    )
    expect(onUpdate).not.toHaveBeenCalled()
  })
})
