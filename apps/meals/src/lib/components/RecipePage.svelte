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
  import { buildFormatPhases } from '$lib/recipes/format-steps'
  import { canStepPeople, peopleText, stepPeople, yieldText } from '$lib/recipes/people'
  import { createPeopleSaver } from '$lib/recipes/people-saver.svelte'
  import { togglePlanned } from '$lib/recipes/plan-actions'
  import { requestServerNormalization, triggerNormalization } from '$lib/recipes/recipe-mutations'
  import { photos } from '$lib/recipes/photos.svelte'
  import { toRenderableRecipe } from '$lib/recipes/recipe-view-model'
  import { weekLabel } from '$lib/recipes/week-label'
  import { authStore } from '$lib/stores/auth.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'
  import DietNote from './DietNote.svelte'
  import FamilyNote from './FamilyNote.svelte'
  import FamilyVerdict from './FamilyVerdict.svelte'
  import FormatSteps from './FormatSteps.svelte'
  import OriginalTextDrawer from './OriginalTextDrawer.svelte'
  import PhotoLightbox from './PhotoLightbox.svelte'
  import ServingsStepper from './ServingsStepper.svelte'
  import TopBar from './TopBar.svelte'

  const STALE_PROCESSING_MS = 90_000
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
  /** The last try from this page ended in an error, so a waiting recipe isn't being worked on. */
  let formatStopped = $state(false)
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
  // A planned dinner keeps its number of people on the plan, so the shopping list and everyone's
  // phone agree.
  const peopleSaver = createPeopleSaver((message) => (actionError = message))
  const multiplier = $derived(
    peopleSaver.multiplierFor(recipe.id) ?? planned?.servingsMultiplier ?? ownMultiplier,
  )

  $effect(() => {
    ownMultiplier = Number.isFinite(initialScale) && initialScale > 0 ? Math.min(initialScale, 100) : 1
  })

  const view = $derived(toRenderableRecipe(recipe, multiplier))
  const formatPhases = $derived(view.isCookingFormat ? buildFormatPhases(recipe, multiplier) : [])
  const phases = $derived(view.isCookingFormat ? [] : buildCookingPhases(view, recipe))
  const shownPhotos = $derived(photos.working(view.galleryImages))

  // The viewer goes away with its last photo; it must not open by itself if one comes back.
  $effect(() => {
    if (shownPhotos.length === 0) lightboxOpen = false
  })
  const isScaled = $derived(Math.abs(multiplier - 1) > 1e-6)
  const week = $derived(weekLabel(weeklyPlanStore.weekStartDate))

  function setMultiplier(next: number) {
    actionError = null
    if (planned) peopleSaver.set(recipe.id, next)
    else ownMultiplier = next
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
      formatStopped = false
      noteOnTop = null
      lightboxOpen = false
      lightboxIndex = 0
    })
    return () => void untrack(() => peopleSaver.flush())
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
  const allSteps = $derived([...phases, ...formatPhases].flatMap((phase): Array<{ id: string }> => phase.steps))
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
      (view.normalizationStatus === 'pending' && !formatStopped) ||
      (view.normalizationStatus === 'processing' && !isStaleProcessing),
  )
  const formatFailed = $derived(
    !isFormatting && (view.normalizationStatus === 'error' || isStaleProcessing || view.normalizationStatus === 'pending'),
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
    formatStopped = false
    actionError = null
    try {
      await start()
    } catch (err) {
      formatStopped = true
      actionError = err instanceof Error ? err.message : 'Could not format this recipe.'
    } finally {
      normalizing = false
    }
  }

  function formatRecipe() {
    const familyId = authStore.familyId
    if (familyId) void runFormatting(() => triggerNormalization({ recipe, familyId, force: view.isNormalized }))
  }

  // --- Plan ---

  async function togglePlan() {
    planBusy = true
    actionError = null
    try {
      if (planned) ownMultiplier = multiplier
      await togglePlanned(recipe.id, multiplier)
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
    if (total >= 24 * 60) {
      const days = Math.round(total / (24 * 60))
      return { short: `${days} ${days === 1 ? 'day' : 'days'}`, full: `${days} ${days === 1 ? 'day' : 'days'}` }
    }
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
</script>

<svelte:window onpagehide={() => void peopleSaver.flush()} />

<TopBar title={titleGone ? view.title : 'Recipe'}>
  {#snippet left()}<a href={backHref} onclick={onback}>Back</a>{/snippet}
  {#snippet right()}<a href="{base}/recipes/{recipe.id}/edit">Edit</a>{/snippet}
</TopBar>

<main class="mx-auto max-w-5xl pb-[calc(7rem+env(safe-area-inset-bottom))]">
  <article>
    {#if shownPhotos.length > 0}
      <button
        type="button"
        class="relative block h-[168px] w-full cursor-zoom-in overflow-hidden bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge min-[680px]:h-[240px]"
        aria-label={shownPhotos.length > 1
          ? `Open the ${shownPhotos.length} photos`
          : `Open the photo of ${view.title}`}
        onclick={() => {
          lightboxIndex = 0
          lightboxOpen = true
        }}
      >
        <img
          src={shownPhotos[0]}
          alt=""
          class="h-full w-full object-cover"
          onerror={() => photos.markFailed(shownPhotos[0])}
        />
        {#if shownPhotos.length > 1}
          <span
            class="absolute bottom-2.5 right-3 rounded-full bg-black/70 px-3 py-1 text-[15px] font-semibold text-white"
          >
            {shownPhotos.length} photos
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
        {#if (!view.isCookingFormat || view.hasBetterFormat) && !isFormatting && !formatFailed}
          <button type="button" class="text-link" onclick={formatRecipe}>
            {view.hasBetterFormat ? 'Update the format' : view.isNormalized ? 'Try the new format' : 'Format this recipe'}
          </button>
        {/if}
      </div>

      <section
        aria-label="Time and servings"
        class="mt-2 grid border-y border-gold py-[11px] text-center min-[680px]:max-w-md {handsOn
          ? 'grid-cols-[minmax(0,1fr)_9.25rem_minmax(0,1fr)]'
          : 'grid-cols-2'}"
      >
        {#if handsOn}
          <div class="border-r border-gold">
            <p class="text-[15px] leading-snug text-muted">Hands-on</p>
            <p class="text-[18px] font-bold leading-[44px] text-heading">
              <span aria-hidden="true">{handsOn.short}</span>
              <span class="sr-only">{handsOn.full}</span>
            </p>
          </div>
        {/if}
        <div class="border-r border-gold px-1">
          <p class="text-[15px] leading-snug text-muted">
            {view.makesOf ? `Makes, ${view.makesOf}` : view.serves === null ? 'Amounts' : 'Serves'}
          </p>
          <ServingsStepper
            value={view.makesOf && view.baseServings !== null
              ? yieldText(multiplier, view.baseServings)
              : peopleText(multiplier, view.serves)}
            canLess={canStepPeople(multiplier, view.serves, -1)}
            canMore={canStepPeople(multiplier, view.serves, 1)}
            onless={() => setMultiplier(stepPeople(multiplier, view.serves, -1))}
            onmore={() => setMultiplier(stepPeople(multiplier, view.serves, 1))}
            {...view.serves === null ? { lessLabel: 'Make less', moreLabel: 'Make more' } : {}}
          />
        </div>
        <div>
          <p class="text-[15px] leading-snug text-muted">{view.isTotalWorkedOut ? 'Total, about' : 'Total'}</p>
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
          <p role="alert" class="alert-box">{actionError}</p>
        {/if}
        {#if isFormatting}
          <p role="status" class="text-[16px] text-muted">Putting this recipe in your format…</p>
        {:else if formatFailed}
          <div class="alert-box">
            <p>{view.normalizationError || 'This recipe isn’t in your format yet.'}</p>
            <button type="button" class="text-link" onclick={formatRecipe}>Try again</button>
          </div>
        {/if}
        {#if avoided.length > 0 || dietNotChecked}
          <div class="alert-box">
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

        {#if view.gaps.length > 0}
          <div class="border-l-4 border-edge bg-soft px-3.5 py-2.5 text-[17px] leading-snug">
            <p class="font-bold text-heading">Before you start</p>
            {#each view.gaps as gap (gap)}<p>{gap}</p>{/each}
          </div>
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
                  class="row grid-cols-[76px_87px_minmax(0,1fr)] gap-x-2 py-[10.5px] text-[18px] leading-[1.35] max-[379px]:grid-cols-[74px_86px_minmax(0,1fr)] max-[379px]:gap-x-1.5"
                  onclick={() => toggle(crossedIngredients, ingredientMark(item))}
                >
                  <span class="min-w-0 break-words font-bold text-heading">{item.amountText}</span>
                  <span class="aside !text-[15px] leading-[1.62]">{item.weight?.replace(/ g$/, '\u00a0g') ?? ''}</span>
                  <span class="min-w-0 break-words">
                    <strong>{item.name}</strong>{#if item.prep}, {item.prep}{/if}{#if item.note}<span class="aside">{' '}({item.note})</span>{/if}{#if item.isOptional}<span class="aside">{' '}(optional)</span>{/if}{#if item.madeIn}<span class="aside block">You make this in the {item.madeIn} part</span>{/if}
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
        <FormatSteps
          phases={formatPhases}
          isDone={(id) => doneSteps.has(id)}
          ontoggle={(id) => toggle(doneSteps, id)}
        />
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

        {#if view.notes.length > 0}
          <section aria-labelledby="notes-heading">
            <h3 id="notes-heading" class="part-heading">Notes</h3>
            {#each view.notes as { label, text } (label + text)}
              <p class="break-words border-b border-gold py-3 text-[17px] leading-[1.42]">
                {#if label}<strong class="text-heading">{label}</strong>{/if}{text}
              </p>
            {/each}
          </section>
        {/if}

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

{#if shownPhotos.length > 0}
  <PhotoLightbox
    bind:open={lightboxOpen}
    images={shownPhotos}
    onfail={(url) => photos.markFailed(url)}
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
