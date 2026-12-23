<script lang="ts">
  import { base } from '$app/paths'
  import { page } from '$app/state'
  import type { RecipeDoc } from '@emilio/culinary'
  import RecipeEditForm from '$lib/components/RecipeEditForm.svelte'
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

{#if loading}
  <div class="space-y-4" aria-busy="true" aria-label="Loading recipe editor">
    <div class="h-10 w-1/2 animate-pulse rounded-xl bg-elevated-subtle"></div>
    <div class="h-64 animate-pulse rounded-2xl border border-gold bg-elevated-subtle"></div>
  </div>
{:else if error}
  <section class="rounded-2xl border border-copper-soft bg-copper-tint p-6 text-center">
    <h1 class="font-serif text-2xl font-semibold text-heading">Could not load recipe</h1>
    <p class="mt-2 text-sm text-copper">{error}</p>
    <a
      href="{base}/"
      class="mt-5 inline-flex min-h-[44px] items-center rounded-full border border-gold bg-canvas px-5 text-sm font-medium text-heading hover:bg-surface"
    >
      Back to Recipes
    </a>
  </section>
{:else if !recipe}
  <section class="rounded-2xl border border-gold bg-elevated-card p-8 text-center">
    <h1 class="font-serif text-2xl font-semibold text-heading">Recipe not found</h1>
    <a
      href="{base}/"
      class="mt-5 inline-flex min-h-[44px] items-center rounded-full border border-gold bg-canvas px-5 text-sm font-medium text-heading hover:bg-surface"
    >
      Back to Recipes
    </a>
  </section>
{:else}
  <RecipeEditForm {recipe} />
{/if}
