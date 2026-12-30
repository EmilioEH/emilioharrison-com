<script lang="ts">
  import { untrack } from 'svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import { base } from '$app/paths'
  import {
    canCheckDiet,
    formatQuantity,
    matchDietaryExclusions,
    type RecipeDoc,
  } from '@emilio/culinary'
  import { isTestModeActive, type RecipeDataDoc } from '$lib/firebase/client'
  import { keepScreenOn } from '$lib/keep-screen-on'
  import { loadProgress, saveProgress } from '$lib/recipes/cooking-progress'
  import { buildCookingPhases } from '$lib/recipes/cooking-steps'
  import { requestServerNormalization, triggerNormalization } from '$lib/recipes/recipe-mutations'
  import { toRenderableRecipe } from '$lib/recipes/recipe-view-model'
  import { weekLabel } from '$lib/recipes/week-label'
  import { authStore } from '$lib/stores/auth.svelte'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'
  import DietNote from './DietNote.svelte'
  import FamilyNote from './FamilyNote.svelte'
  import FamilyVerdict from './FamilyVerdict.svelte'
  import OriginalTextDrawer from './OriginalTextDrawer.svelte'
  import PhotoLightbox from './PhotoLightbox.svelte'
  import ServingsStepper from './ServingsStepper.svelte'
  import TopBar from './TopBar.svelte'

  const STALE_PROCESSING_MS = 90_000
  const SERVINGS_SAVE_DELAY_MS = 700
  const MAX_PEOPLE = 100
  const autoResumedIds = new Set<string>()

  interface Props {
    recipe: RecipeDoc
    recipeData?: RecipeDataDoc | null
    initialScale?: number
    onback?: (event: MouseEvent) => void
    backHref?: string
  }

  let {
    recipe,
    recipeData = null,
    initialScale = 1,
    onback,
    backHref = `${base}/`,
  }: Props = $props()

  let originalOpen = $state(false)
  let lightboxOpen = $state(false)
  let lightboxIndex = $state(0)
  let planBusy = $state(false)
  let normalizing = $state(false)
  let actionError = $state<string | null>(null)

  const crossedIngredients = new SvelteSet<string>()
  const doneSteps = new SvelteSet<string>()
  let openRecipeId = $state<string | null>(null)
  let noteOnTop = $state<boolean | null>(null)

  let titleEl = $state<HTMLElement | undefined>(undefined)
  let ingredientsEl = $state<HTMLElement | undefined>(undefined)
  let titleGone = $state(false)
  let ingredientsStarted = $state(false)
  let ingredientsGone = $state(false)

  // --- How many people ---

  const planned = $derived(weeklyPlanStore.meals.find((meal) => meal.recipeId === recipe.id))
  let ownMultiplier = $state(1)
  let unsavedMultiplier = $state<number | null>(null)
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  const multiplier = $derived(unsavedMultiplier ?? planned?.servingsMultiplier ?? ownMultiplier)

  $effect(() => {
    ownMultiplier = Number.isFinite(initialScale) && initialScale > 0 ? Math.min(initialScale, 100) : 1
  })

  const view = $derived(toRenderableRecipe(recipe, multiplier))
  const phases = $derived(buildCookingPhases(view, recipe))
  const people = $derived(view.baseServings === null ? null : view.baseServings * multiplier)
  const isScaled = $derived(Math.abs(multiplier - 1) > 1e-6)
  const week = $derived(weekLabel(weeklyPlanStore.weekStartDate))

  /**
   * A planned dinner keeps its number of people on the plan, so the shopping list and everyone's
   * phone agree. Tapping + three times saves once, because each save rebuilds the shopping list.
   */
  function setMultiplier(next: number) {
    actionError = null
    if (!planned) {
      ownMultiplier = next
      return
    }
    unsavedMultiplier = next
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => void saveMultiplier(recipe.id), SERVINGS_SAVE_DELAY_MS)
  }

  async function saveMultiplier(recipeId: string) {
    clearTimeout(saveTimer)
    saveTimer = undefined
    const wanted = unsavedMultiplier
    if (wanted === null) return
    const editedWeek = weeklyPlanStore.weekStartDate
    try {
      const meals = await weeklyPlanStore.setMultiplier(recipeId, wanted)
      syncGroceries(meals, editedWeek)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not save the number of people.'
    } finally {
      if (unsavedMultiplier === wanted) unsavedMultiplier = null
    }
  }

  function stepPeople(change: 1 | -1) {
    if (view.baseServings === null || people === null) {
      setMultiplier(Math.min(Math.max(multiplier + change * 0.5, 0.5), 100))
      return
    }
    // From 4½ people, + goes to 5 and − to 4.
    const next = change > 0 ? Math.floor(people + 1e-6) + 1 : Math.ceil(people - 1e-6) - 1
    setMultiplier(Math.min(Math.max(next, 1), MAX_PEOPLE) / view.baseServings)
  }

  function syncGroceries(meals: typeof weeklyPlanStore.meals, editedWeek: string) {
    groceryListStore.syncFromPlan(meals, householdStore.pantryStaples, editedWeek).catch(() => {})
  }

  // --- Opening and leaving a recipe ---

  $effect(() => {
    const id = recipe.id
    untrack(() => {
      if (id === openRecipeId) return
      openRecipeId = id
      const saved = loadProgress(id)
      crossedIngredients.clear()
      doneSteps.clear()
      saved.ingredients.forEach((mark) => crossedIngredients.add(mark))
      saved.steps.forEach((mark) => doneSteps.add(mark))
      actionError = null
      noteOnTop = null
      lightboxOpen = false
      lightboxIndex = 0
    })
    return () => {
      if (untrack(() => unsavedMultiplier) !== null) void saveMultiplier(id)
    }
  })

  $effect(() => keepScreenOn())

  $effect(() => {
    const title = titleEl
    const list = ingredientsEl
    if (!title || !list) return
    let frame: number | null = null
    const BAR = 90
    const measure = () => {
      frame = null
      titleGone = title.getBoundingClientRect().bottom < BAR
      const box = list.getBoundingClientRect()
      ingredientsStarted = window.scrollY > 40 && box.top < window.innerHeight * 0.4
      ingredientsGone = box.bottom < BAR
    }
    const schedule = () => {
      frame ??= requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  })

  // --- Crossing things off ---

  /** The name is part of the mark, so editing the list never crosses off a different food. */
  const ingredientMark = (item: { id: string; name: string }) => `${item.id}:${item.name}`

  const allIngredients = $derived(view.ingredientGroups.flatMap((group) => group.items))
  const allSteps = $derived(phases.flatMap((phase) => phase.steps))
  const readyCount = $derived(
    allIngredients.filter((item) => crossedIngredients.has(ingredientMark(item))).length,
  )
  const doneCount = $derived(allSteps.filter((step) => doneSteps.has(step.id)).length)

  function toggle(marks: SvelteSet<string>, mark: string) {
    if (!marks.delete(mark)) marks.add(mark)
    saveProgress(recipe.id, { ingredients: [...crossedIngredients], steps: [...doneSteps] })
  }

  function startOver() {
    crossedIngredients.clear()
    doneSteps.clear()
    saveProgress(recipe.id, { ingredients: [], steps: [] })
  }

  // --- AI format ---

  const isStaleProcessing = $derived.by(() => {
    if (view.normalizationStatus !== 'processing') return false
    const claimedAt = Date.parse(recipe.normalizationClaimedAt ?? '')
    return !Number.isFinite(claimedAt) || Date.now() - claimedAt >= STALE_PROCESSING_MS
  })
  const isFormatting = $derived(
    normalizing ||
      view.normalizationStatus === 'pending' ||
      (view.normalizationStatus === 'processing' && !isStaleProcessing),
  )
  const formatFailed = $derived(
    !isFormatting && (view.normalizationStatus === 'error' || isStaleProcessing),
  )

  // A recipe that is still waiting to be formatted gets started when someone opens it, once.
  $effect(() => {
    const id = recipe.id
    const waiting = view.normalizationStatus === 'pending' && !view.isNormalized
    const familyId = authStore.familyId
    untrack(() => {
      if (isTestModeActive() || !familyId || !waiting || autoResumedIds.has(id)) return
      autoResumedIds.add(id)
      void runFormatting(() => requestServerNormalization({ recipeId: id }))
    })
  })

  async function runFormatting(start: () => Promise<unknown>) {
    normalizing = true
    actionError = null
    try {
      await start()
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not format this recipe.'
    } finally {
      normalizing = false
    }
  }

  function formatRecipe() {
    const familyId = authStore.familyId
    if (familyId) void runFormatting(() => triggerNormalization({ recipe, familyId }))
  }

  // --- Plan ---

  async function togglePlan() {
    planBusy = true
    actionError = null
    const editedWeek = weeklyPlanStore.weekStartDate
    try {
      if (planned) ownMultiplier = multiplier
      const meals = planned
        ? await weeklyPlanStore.removeMeal(recipe.id)
        : await weeklyPlanStore.addMeal(recipe.id, null, multiplier)
      syncGroceries(meals, editedWeek)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update the week.'
    } finally {
      planBusy = false
    }
  }

  // --- Words on the page ---

  function minutes(value: number | null): { short: string; full: string } | null {
    if (value === null || value <= 0) return null
    const total = Math.round(value)
    const hours = Math.floor(total / 60)
    const rest = total % 60
    if (hours === 0) return { short: `${rest} min`, full: `${rest} minutes` }
    return {
      short: rest ? `${hours} h ${rest}` : `${hours} h`,
      full: `${hours} ${hours === 1 ? 'hour' : 'hours'}${rest ? ` ${rest} minutes` : ''}`,
    }
  }

  const handsOn = $derived(minutes(view.activeMinutes))
  const total = $derived(minutes(view.totalMinutes))

  const subtitle = $derived.by(() => {
    const text = view.subtitle
    if (!text) return null
    const squash = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
    return squash(view.title).includes(squash(text)) ? null : text
  })

  const avoided = $derived(
    householdStore.dietaryExclusions.length > 0
      ? matchDietaryExclusions(
          view.ingredientNames,
          view.tags,
          householdStore.dietaryExclusions,
          view.allergens,
        )
      : [],
  )
  const dietNotChecked = $derived(
    householdStore.dietaryExclusions.length > 0 && !canCheckDiet(view.ingredientNames),
  )

  // The note sits above the ingredients when there is one, and out of the way when there isn't.
  // It stays put while the page is open, so saving a first note doesn't make it jump.
  $effect(() => {
    if (recipeData && untrack(() => noteOnTop) === null) noteOnTop = Boolean(recipeData.pinnedNote)
  })
  const note = $derived(recipeData?.pinnedNote?.trim() ?? '')

  const alertBox =
    'rounded-2xl border-[1.5px] border-warn-edge bg-warn px-4 py-3 text-[16px] leading-snug text-ink'
</script>

<svelte:window onpagehide={() => void saveMultiplier(recipe.id)} />

<TopBar title={titleGone ? view.title : 'Recipe'}>
  {#snippet left()}<a href={backHref} onclick={onback}>Back</a>{/snippet}
  {#snippet right()}<a href="{base}/recipes/{recipe.id}/edit">Edit</a>{/snippet}
</TopBar>

<main class="mx-auto max-w-5xl pb-[calc(7rem+env(safe-area-inset-bottom))]">
  <article>
    {#if view.heroImageUrl}
      <button
        type="button"
        class="relative block h-[168px] w-full cursor-zoom-in overflow-hidden bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge min-[680px]:h-[240px]"
        aria-label={view.galleryImages.length > 1
          ? `Open the ${view.galleryImages.length} photos`
          : `Open the photo of ${view.title}`}
        onclick={() => {
          lightboxIndex = 0
          lightboxOpen = true
        }}
      >
        <img src={view.heroImageUrl} alt="" class="h-full w-full object-cover" />
        {#if view.galleryImages.length > 1}
          <span
            class="absolute bottom-2.5 right-3 rounded-full bg-black/70 px-3 py-1 text-[15px] font-semibold text-white"
          >
            {view.galleryImages.length} photos
          </span>
        {/if}
      </button>
    {/if}

    <div class="px-4 pt-[15px] sm:px-6">
      <h1
        bind:this={titleEl}
        class="break-words text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]"
      >
        {view.title}
      </h1>
      {#if subtitle}
        <p class="mt-1.5 text-[18px] leading-snug text-muted">{subtitle}</p>
      {/if}

      <div class="mt-1 flex flex-wrap items-center gap-x-5">
        <button type="button" class="text-link" onclick={() => (originalOpen = true)}>
          Original recipe
        </button>
        {#if !view.isNormalized && !isFormatting && !formatFailed}
          <button type="button" class="text-link" onclick={formatRecipe}>Format this recipe</button>
        {/if}
      </div>

      <section
        aria-label="Time and servings"
        class="mt-2 grid grid-cols-[minmax(0,1fr)_9.25rem_minmax(0,1fr)] border-y border-gold py-[11px] text-center min-[680px]:max-w-md"
      >
        <div>
          <p class="text-[15px] leading-snug text-muted">Hands-on</p>
          <p class="text-[18px] font-bold leading-[44px] text-heading">
            <span aria-hidden="true">{handsOn?.short ?? '–'}</span>
            <span class="sr-only">{handsOn?.full ?? 'not known'}</span>
          </p>
        </div>
        <div class="border-x border-gold">
          <p class="text-[15px] leading-snug text-muted">{people === null ? 'Amounts' : 'Serves'}</p>
          <ServingsStepper
            value={people === null
              ? `${formatQuantity(multiplier)}×`
              : formatQuantity(Math.round(people * 4) / 4)}
            canLess={people === null ? multiplier > 0.5 : people > 1}
            canMore={people === null ? multiplier < 100 : people < MAX_PEOPLE}
            onless={() => stepPeople(-1)}
            onmore={() => stepPeople(1)}
            {...people === null ? { lessLabel: 'Make less', moreLabel: 'Make more' } : {}}
          />
        </div>
        <div>
          <p class="text-[15px] leading-snug text-muted">Total</p>
          <p class="text-[18px] font-bold leading-[44px] text-heading">
            <span aria-hidden="true">{total?.short ?? '–'}</span>
            <span class="sr-only">{total?.full ?? 'not known'}</span>
          </p>
        </div>
      </section>
      {#if isScaled}
        <button type="button" class="text-link mt-1" onclick={() => setMultiplier(1)}>
          {view.baseServings === null
            ? 'Back to the recipe’s amounts'
            : `Back to the recipe’s ${formatQuantity(view.baseServings)}`}
        </button>
      {/if}

      <div class="mt-4 space-y-4 empty:hidden">
        {#if actionError}
          <p role="alert" class={alertBox}>{actionError}</p>
        {/if}
        {#if isFormatting}
          <p role="status" class="text-[16px] text-muted">Putting this recipe in your format…</p>
        {:else if formatFailed}
          <div class={alertBox}>
            <p>{view.normalizationError || 'This recipe isn’t in your format yet.'}</p>
            <button type="button" class="text-link" onclick={formatRecipe}>Try again</button>
          </div>
        {/if}
        {#if avoided.length > 0 || dietNotChecked}
          <div class={alertBox}>
            <p class="font-bold">
              {avoided.length > 0
                ? `Contains ${avoided.join(', ')}`
                : 'Not checked for foods you avoid: no ingredients yet'}
            </p>
            <DietNote class="mt-1 !text-[15px] !text-ink" />
          </div>
        {:else}
          <DietNote class="!text-[15px]" />
        {/if}

        <FamilyVerdict recipeId={recipe.id} reviews={recipeData?.reviews} />
        {#if noteOnTop}
          <FamilyNote recipeId={recipe.id} {note} />
        {/if}
      </div>
    </div>

    <div
      class="px-4 sm:px-6 min-[680px]:grid min-[680px]:grid-cols-[minmax(270px,38%)_minmax(0,1fr)] min-[680px]:items-start min-[680px]:gap-8"
    >
      <section
        id="ingredients"
        bind:this={ingredientsEl}
        aria-labelledby="ingredients-heading"
        class="scroll-mt-[calc(3.75rem+env(safe-area-inset-top))] min-[680px]:sticky min-[680px]:top-[calc(3.75rem+env(safe-area-inset-top))] min-[680px]:max-h-[calc(100dvh-4.5rem)] min-[680px]:overflow-y-auto"
      >
        <div class="section-head">
          <h2 id="ingredients-heading">Ingredients</h2>
          <p>{readyCount > 0 ? `${readyCount} of ${allIngredients.length} ready` : allIngredients.length || ''}</p>
        </div>

        {#if allIngredients.length === 0}
          <p class="py-4 text-[18px] text-muted">
            {isFormatting ? 'These show up once the recipe is ready.' : 'No ingredients yet. Tap Edit to add them.'}
          </p>
        {/if}
        {#each view.ingredientGroups as group, groupIndex (`${groupIndex}-${group.label}`)}
          {#if view.ingredientGroups.length > 1}
            <h3 class="part-heading">{group.label}</h3>
          {/if}
          <ul>
            {#each group.items as item (item.id)}
              <li>
                <button
                  type="button"
                  aria-pressed={crossedIngredients.has(ingredientMark(item))}
                  class="row grid-cols-[84px_minmax(0,1fr)] gap-3 py-[10.5px] text-[18px] leading-[1.35]"
                  onclick={() => toggle(crossedIngredients, ingredientMark(item))}
                >
                  <span class="text-right">{item.amountText}</span>
                  <span class="min-w-0 break-words">
                    <strong>{item.name}</strong>{#if item.prep}<span class="aside">, {item.prep}</span>{/if}{#if item.note}<span class="aside">{' '}({item.note})</span>{/if}{#if item.isOptional}<span class="aside">{' '}(optional)</span>{/if}{#if item.grams !== null}{' '}<span class="aside ml-1 whitespace-nowrap">{item.grams} g</span>{/if}
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        {/each}
        {#if view.equipment.length > 0}
          <p class="py-3.5 text-[16px] leading-snug text-muted">
            <span class="font-bold text-heading">Pans and tools:</span>
            {view.equipment.join(', ')}
          </p>
        {/if}
      </section>

      <section id="instructions" aria-labelledby="instructions-heading">
        <div class="section-head">
          <h2 id="instructions-heading">Instructions</h2>
          <p>{doneCount > 0 ? `${doneCount} of ${allSteps.length} done` : ''}</p>
        </div>

        {#if allSteps.length === 0}
          <p class="py-4 text-[18px] text-muted">
            {isFormatting ? 'These show up once the recipe is ready.' : 'No steps yet. Tap Edit to add them.'}
          </p>
        {:else if isScaled && !view.isNormalized}
          <p class="border-b border-gold py-3 text-[16px] leading-snug text-muted">
            Amounts written inside these steps are still the recipe’s own. Go by the ingredients.
          </p>
        {/if}
        {#each phases as phase, phaseIndex (`${phaseIndex}-${phase.title}`)}
          {#if phase.title}
            <h3 class="part-heading">{phase.title}</h3>
          {/if}
          <ol start={phase.steps[0]?.number}>
            {#each phase.steps as step (step.id)}
              <li>
                <button
                  type="button"
                  aria-pressed={doneSteps.has(step.id)}
                  class="row grid-cols-[26px_minmax(0,1fr)] gap-3 py-3.5"
                  onclick={() => toggle(doneSteps, step.id)}
                >
                  <span
                    class="number text-right font-serif text-[23px] font-semibold leading-[1.25]"
                    aria-label="Step {step.number}"
                  >
                    {step.number}
                  </span>
                  <span class="min-w-0 break-words">
                    <span class="block text-[19px] leading-[1.48]">
                      {#if step.opening}<strong>{step.opening}</strong>{/if}{#each step.segments as segment, i (i)}{#if segment.type === 'amount'}<b class="font-bold">{segment.value}</b>{:else}{segment.value}{/if}{/each}
                    </span>
                    {#if step.tip}
                      <span class="aside mt-1.5 block text-[16px] leading-snug">{step.tip}</span>
                    {/if}
                    {#if step.ingredients.length > 0}
                      <span class="mt-2.5 flex flex-wrap gap-x-[5px] gap-y-1.5">
                        {#each step.ingredients as item (item.id)}
                          <span class="pill">{item.amount} <strong>{item.name}</strong></span>
                        {/each}
                      </span>
                    {/if}
                  </span>
                </button>
              </li>
            {/each}
          </ol>
        {/each}

        <div class="mt-3 flex flex-wrap items-center gap-x-5">
          <button type="button" class="text-link" onclick={() => (originalOpen = true)}>
            See the original
          </button>
          {#if readyCount + doneCount > 0}
            <button type="button" class="text-link" onclick={startOver}>Clear the marks</button>
          {/if}
        </div>
        {#if !noteOnTop}
          <div class="mt-2"><FamilyNote recipeId={recipe.id} {note} /></div>
        {/if}
      </section>
    </div>
  </article>
</main>

<!-- Out of the way once she starts cooking. -->
{#if !ingredientsStarted}
  <div
    class="fixed inset-x-0 bottom-0 z-10 border-t border-gold bg-canvas px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3"
  >
    <div class="mx-auto flex max-w-md items-center gap-3">
      {#if planned}
        <p class="flex-1 text-[17px] font-bold leading-tight text-heading">On {week}’s plan</p>
        <button type="button" class="btn-second" disabled={planBusy} onclick={togglePlan}>
          Take it off
        </button>
      {:else}
        <button type="button" class="btn-main w-full" disabled={planBusy} onclick={togglePlan}>
          Add to {week}
        </button>
      {/if}
    </div>
  </div>
{/if}

{#if ingredientsGone}
  <button
    type="button"
    class="chip fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-10 shadow-md min-[680px]:hidden"
    onclick={() => ingredientsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
  >
    Ingredients <span aria-hidden="true" class="ml-1.5">↑</span>
  </button>
{/if}

<OriginalTextDrawer
  bind:open={originalOpen}
  title={view.title}
  sourceLabel={view.sourceLabel}
  sourceUrl={view.sourceUrl}
  originalText={view.originalTextDisplay}
/>

{#if view.galleryImages.length > 0}
  <PhotoLightbox
    bind:open={lightboxOpen}
    images={view.galleryImages}
    bind:index={lightboxIndex}
    title={view.title}
  />
{/if}

<style lang="postcss">
  .section-head {
    @apply flex items-baseline justify-between gap-3 border-b-[1.5px] border-edge pb-2 pt-[18px];
  }

  .section-head h2 {
    @apply text-[26px] font-semibold leading-[1.2];
  }

  .section-head p {
    @apply shrink-0 text-[16px] font-semibold text-muted;
  }

  .part-heading {
    @apply border-b border-gold pb-1.5 pt-4 font-sans text-[16px] font-bold leading-snug tracking-normal;
  }

  .row {
    @apply grid min-h-[44px] w-full cursor-pointer items-start border-b border-gold text-left;
  }

  .row:focus-visible {
    outline: 3px solid var(--edge);
    outline-offset: -3px;
  }

  .row strong,
  .number {
    @apply font-bold text-heading;
  }

  .number {
    @apply font-semibold;
  }

  .aside {
    @apply text-[16px] text-muted;
  }

  .pill {
    @apply rounded-[17px] border border-gold bg-soft px-[11px] py-1 text-[16px] leading-[1.4];
  }

  .row[aria-pressed='true'],
  .row[aria-pressed='true'] strong,
  .row[aria-pressed='true'] b,
  .row[aria-pressed='true'] .number {
    @apply font-normal text-muted line-through;
  }

  /* The list under a crossed-off step only adds noise. */
  .row[aria-pressed='true'] .pill {
    display: none;
  }
</style>
