<script lang="ts">
  import { untrack } from 'svelte'
  import { base } from '$app/paths'
  import { page } from '$app/state'
  import type { RecipeDoc } from '@emilio/culinary'
  import RecipePage from '$lib/components/RecipePage.svelte'
  import { getMealsBackend, type RecipeDataDoc } from '$lib/firebase/client'
  import { authStore } from '$lib/stores/auth.svelte'
  import { backTo, goBack } from '$lib/recipes/way-back.svelte'
  import TopBar from '$lib/components/TopBar.svelte'

  let recipe = $state.raw<RecipeDoc | null>(null)
  let recipeData = $state.raw<RecipeDataDoc | null>(null)
  let loading = $state(true)
  let error = $state<string | null>(null)

  const recipeId = $derived(page.params.id ?? '')

  const initialScale = $derived.by(() => {
    const raw = page.url.searchParams.get('scale')
    if (!raw) return 1
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 100) : 1
  })

  // Live subscription to recipes/{id} — automatically updates when background normalization completes
  $effect(() => {
    const id = recipeId
    if (!id || !authStore.ready || !authStore.familyId) return

    loading = true
    error = null
    // Not a dependency: every live update would otherwise start the subscription again.
    if (untrack(() => recipe?.id) !== id) recipe = null
    const unsub = getMealsBackend().subscribeRecipe(
      id,
      (doc) => {
        recipe = doc
        loading = false
      },
      (err) => {
        error = err.message
        loading = false
      },
    )

    return () => unsub()
  })

  // Live subscription to families/{familyId}/recipeData/{id} for Pinned Family Notes
  $effect(() => {
    const id = recipeId
    const familyId = authStore.familyId
    if (!id || !familyId || !authStore.ready) {
      recipeData = null
      return
    }

    const unsub = getMealsBackend().subscribeRecipeData(
      familyId,
      id,
      (doc) => {
        recipeData = doc
      },
      () => {
        // Non-blocking: pinned note read error shouldn't block cooking
      },
    )

    return () => unsub()
  })
</script>

<svelte:head>
  <title>{recipe?.title ? `${recipe.title} · Our Table` : 'Recipe · Our Table'}</title>
</svelte:head>

{#if recipe}
  <RecipePage {recipe} {recipeData} {initialScale} backHref={backTo()} onback={goBack} />
{:else}
  <TopBar title="Recipe">
    {#snippet left()}<a href={backTo()} onclick={goBack}>Back</a>{/snippet}
  </TopBar>
  <main class="mx-auto max-w-5xl px-4 pt-8 text-center sm:px-6">
    {#if loading}
      <p role="status" class="text-[18px] text-muted">Opening the recipe…</p>
    {:else}
      <h1 class="text-[29px] font-semibold leading-tight">
        {error ? 'Could not open this recipe' : 'Recipe not found'}
      </h1>
      <p class="mt-2 text-[18px] text-muted">
        {error ?? 'It may have been moved, or it belongs to another family.'}
      </p>
      <a href="{base}/" class="btn-main mt-6">Back to Recipes</a>
    {/if}
  </main>
{/if}
