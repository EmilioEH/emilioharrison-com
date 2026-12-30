<script lang="ts">
  import { base } from '$app/paths'
  import { page } from '$app/state'
  import type { RecipeDoc } from '@emilio/culinary'
  import RecipeEditForm from '$lib/components/RecipeEditForm.svelte'
  import TopBar from '$lib/components/TopBar.svelte'
  import { getMealsBackend } from '$lib/firebase/client'
  import { authStore } from '$lib/stores/auth.svelte'

  let recipe = $state.raw<RecipeDoc | null>(null)
  let loading = $state(true)
  let error = $state<string | null>(null)

  const recipeId = $derived(page.params.id ?? '')

  $effect(() => {
    const id = recipeId
    if (!id || !authStore.ready || !authStore.familyId) return

    let cancelled = false
    loading = true
    error = null

    getMealsBackend()
      .getRecipeDoc(id)
      .then((doc) => {
        if (cancelled) return
        recipe = doc
        loading = false
      })
      .catch((err) => {
        if (cancelled) return
        error = err instanceof Error ? err.message : 'Failed to load recipe.'
        loading = false
      })

    return () => {
      cancelled = true
    }
  })
</script>

<svelte:head>
  <title>{recipe?.title ? `Edit ${recipe.title} · Our Table` : 'Edit Recipe · Our Table'}</title>
</svelte:head>

{#if recipe}
  <RecipeEditForm {recipe} />
{:else}
  <TopBar title="Edit recipe">
    {#snippet left()}<a href="{base}/recipes/{recipeId}">Cancel</a>{/snippet}
  </TopBar>
  <main class="mx-auto max-w-2xl px-4 pt-8 text-center sm:px-6">
    {#if loading}
      <p role="status" class="text-[18px] text-muted">Opening the recipe…</p>
    {:else}
      <h1 class="text-[29px] font-semibold leading-tight">
        {error ? 'Could not open this recipe' : 'Recipe not found'}
      </h1>
      {#if error}<p class="mt-2 text-[18px] text-muted">{error}</p>{/if}
      <a href="{base}/" class="btn-main mt-6">Back to Recipes</a>
    {/if}
  </main>
{/if}
