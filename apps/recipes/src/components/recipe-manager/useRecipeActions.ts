import { useState } from 'react'
import type { Recipe } from '../../lib/types'
import { recipeSavePayload } from '../../lib/recipe-payload'
import type { HeaderAction } from '../recipe-details/types'
import { confirm, alert } from '../../lib/dialogStore'
import { isPlannedForActiveWeek, weekState } from '../../lib/weekStore'
import { weekPhrase } from '../../lib/week-labels'

interface UseRecipeActionsProps {
  recipe: Recipe
  onUpdate: (recipe: Recipe, action: 'save' | 'edit' | 'silent' | 'hydrate') => void
  onDelete: (id: string) => void
  onToggleThisWeek: (id?: string) => void
}

export const useRecipeActions = ({
  recipe,
  onUpdate,
  onDelete,
  onToggleThisWeek,
}: UseRecipeActionsProps) => {
  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshProgress, setRefreshProgress] = useState<string>('')

  const handleAction = async (action: HeaderAction) => {
    switch (action) {
      case 'delete': {
        const confirmed = await confirm('Are you certain you want to delete this recipe?')
        if (confirmed) {
          onDelete(recipe.id)
        }
        break
      }
      case 'edit':
        setIsEditing(true)
        break
      case 'addToWeek': {
        // On the recipe page this is usually tonight's dinner, and the big "Added" button sits
        // where a thumb rests — removing it took one tap with no way back.
        if (isPlannedForActiveWeek(recipe.id)) {
          const remove = await confirm(
            `Remove "${recipe.title}" from ${weekPhrase(weekState.get().activeWeekStart)}?`,
            'Remove from week?',
          )
          if (!remove) break
        }
        onToggleThisWeek(recipe.id)
        break
      }
      case 'move':
        onUpdate({ ...recipe }, 'edit')
        break
      case 'share':
        setShareDialogOpen(true)
        break
      case 'refresh':
        await handleRefresh()
        break
      case 'restore':
        await handleRestore()
        break
    }
  }

  const handleRefresh = async () => {
    const confirmed = await confirm(
      "This regenerates the recipe from its original source. Any manual edits you've made since the last import may be overwritten. You can restore the previous version afterward if needed.",
      'Refresh with AI?',
    )
    if (!confirmed) return

    setIsRefreshing(true)
    setRefreshProgress('Preparing to refresh...')

    const baseUrl = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`

    try {
      setRefreshProgress('Analyzing recipe content...')
      const res = await fetch(`${baseUrl}api/recipes/${recipe.id}/refresh`, { method: 'POST' })
      setRefreshProgress('Applying AI enhancements...')
      const data = await res.json()

      if (data.success && data.recipe) {
        setRefreshProgress('Done!')
        await new Promise((r) => setTimeout(r, 1000))
        onUpdate(data.recipe, 'silent')

        if (data.usedTextFallback) {
          await alert(
            "We couldn't re-read the original photo or link, so this refresh was regenerated from the recipe's saved text instead.",
            'Refreshed from Saved Text',
          )
        }
      } else {
        throw new Error(data.error || 'Refresh failed')
      }
    } catch (e) {
      console.error('Refresh error:', e)
      const errorMsg = e instanceof Error ? e.message : String(e)
      if (errorMsg.includes('too large')) {
        await alert(
          'The recipe image is too large (>9MB) for our AI to process. Please edit the recipe and upload a smaller image.',
          'Image Too Large',
        )
      } else {
        await alert(`Failed to refresh recipe: ${errorMsg}`, 'Error')
      }
    } finally {
      setIsRefreshing(false)
      setRefreshProgress('')
    }
  }

  const handleRestore = async () => {
    const confirmed = await confirm(
      'Restore this recipe to how it was before the last AI refresh or enhancement? The current version will be discarded.',
      'Restore Previous Version?',
    )
    if (!confirmed) return

    const baseUrl = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`

    try {
      const res = await fetch(`${baseUrl}api/recipes/${recipe.id}/restore`, { method: 'POST' })
      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Restore failed')
      }

      onUpdate(data.recipe, 'silent')
      await alert('Recipe restored to the previous version.', 'Restored')
    } catch (e) {
      console.error('Restore error:', e)
      const errorMsg = e instanceof Error ? e.message : String(e)
      await alert(`Failed to restore recipe: ${errorMsg}`, 'Error')
    }
  }

  const handleSaveRecipe = async (updated: Recipe) => {
    const baseUrl = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`

    const res = await fetch(`${baseUrl}api/recipes/${updated.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recipeSavePayload(recipe, updated)),
    })

    if (!res.ok) {
      alert('Failed to save recipe')
      return
    }

    // Already saved above — only the local copy needs updating. Passing 'save' here wrote the
    // recipe a second time and navigated to the library, out of the recipe being cooked.
    onUpdate({ ...updated, updatedAt: new Date().toISOString() }, 'hydrate')
    setIsEditing(false)
  }

  return {
    handleAction,
    handleSaveRecipe,
    state: {
      shareDialogOpen,
      isEditing,
      isRefreshing,
      refreshProgress,
    },
    setters: {
      setShareDialogOpen,
      setIsEditing,
    },
  }
}
