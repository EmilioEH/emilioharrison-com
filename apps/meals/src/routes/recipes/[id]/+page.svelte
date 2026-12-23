<script lang="ts">
  import { base } from '$app/paths'
  import { page } from '$app/state'
  import type { RecipeDoc } from '@emilio/culinary'
  import RecipePage from '$lib/components/RecipePage.svelte'
  import { getMealsBackend, type RecipeDataDoc } from '$lib/firebase/client'
  import { authStore } from '$lib/stores/auth.svelte'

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

{#if loading && !recipe}
  <div class="space-y-6" aria-busy="true" aria-label="Loading recipe">
    <div class="h-10 w-2/3 animate-pulse rounded-xl bg-elevated-subtle"></div>
    <div class="h-28 animate-pulse rounded-2xl border border-gold bg-elevated-subtle"></div>
    <div class="grid gap-6 min-[900px]:grid-cols-[minmax(280px,35%)_1fr]">
      <div class="h-72 animate-pulse rounded-2xl bg-elevated-subtle"></div>
      <div class="h-96 animate-pulse rounded-2xl bg-elevated-subtle"></div>
    </div>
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
    <p class="mt-2 text-sm text-muted">
      This recipe may have been moved or belongs to a different household.
    </p>
    <a
      href="{base}/"
      class="mt-5 inline-flex min-h-[44px] items-center rounded-full border border-gold bg-canvas px-5 text-sm font-medium text-heading hover:bg-surface"
    >
      Back to Recipes
    </a>
  </section>
{:else}
  <RecipePage {recipe} {recipeData} {initialScale} />
{/if}
