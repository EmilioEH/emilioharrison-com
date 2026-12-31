<script lang="ts">
  import { goto } from '$app/navigation'
  import { base } from '$app/paths'
  import { PROTEIN_OPTIONS, type RecipeDoc } from '@emilio/culinary'
  import {
    recipeDocToEditInput,
    saveRecipeEdits,
    type EditImageSelection,
    type EditIngredientGroupInput,
    type EditStepInput,
  } from '$lib/recipes/recipe-mutations'
  import { emptyFormatStep, type FormatStepInput } from '$lib/recipes/format-edit'
  import { makeThumb, uploadPhoto } from '$lib/recipes/photo-files'
  import { photos } from '$lib/recipes/photos.svelte'
  import { sanitizeImageUrl, toRenderableRecipe } from '$lib/recipes/recipe-view-model'
  import { stepToText, textToStep } from '$lib/recipes/step-text'
  import { authStore } from '$lib/stores/auth.svelte'
  import Icon from './Icon.svelte'
  import TopBar from './TopBar.svelte'

  interface Props {
    recipe: RecipeDoc
  }

  /** A step as she edits it, with what was saved before, so a step nobody touched stays the same. */
  interface EditableStep {
    text: string
    tip: string
    before: EditStepInput
    /** Set for a recipe in the cooking format, whose steps have a field for each part. */
    format?: FormatStepInput
  }

  let { recipe }: Props = $props()

  let title = $state('')
  let sourceLabel = $state('')
  let protein = $state('')
  let activeMinutesText = $state('')
  let totalMinutesText = $state('')
  let servingsText = $state('')
  let equipmentText = $state('')
  let tagsText = $state('')
  let ingredientGroups = $state<EditIngredientGroupInput[]>([])
  let stepPhases = $state<Array<{ title: string; during?: string; steps: EditableStep[] }>>([])
  let openPart = $state<'about' | 'ingredients' | 'steps' | null>('about')

  // Photo state: undefined = unchanged, null = removed, object = newly uploaded
  let stagedImage = $state<EditImageSelection | null | undefined>(undefined)
  let uploadingPhoto = $state(false)
  let saving = $state(false)
  let errorMessage = $state<string | null>(null)
  let hydratedRecipeId = $state<string | null>(null)

  const proteinOptions = $derived.by(() => {
    const trimmed = protein.trim()
    if (!trimmed) return [...PROTEIN_OPTIONS]
    if (PROTEIN_OPTIONS.some((opt) => opt.toLowerCase() === trimmed.toLowerCase())) {
      return [...PROTEIN_OPTIONS]
    }
    return [...PROTEIN_OPTIONS, trimmed]
  })

  $effect(() => {
    if (recipe.id === hydratedRecipeId) return
    hydratedRecipeId = recipe.id
    const draft = recipeDocToEditInput(recipe)
    title = draft.title
    sourceLabel = draft.sourceLabel ?? ''
    protein = draft.protein ?? ''
    activeMinutesText = draft.activeMinutes !== null && draft.activeMinutes !== undefined ? String(draft.activeMinutes) : ''
    totalMinutesText = draft.totalMinutes !== null && draft.totalMinutes !== undefined ? String(draft.totalMinutes) : ''
    servingsText = draft.servings !== null && draft.servings !== undefined ? String(draft.servings) : ''
    equipmentText = draft.equipment.join(', ')
    tagsText = draft.tags.join(', ')
    ingredientGroups = draft.ingredientGroups
    stepPhases = draft.stepPhases.map((phase) => ({
      title: phase.title,
      during: phase.during,
      steps: phase.steps.map((step) => ({
        ...(step.format ? { format: step.format } : {}),
        text: stepToText(step),
        tip: step.techniqueNote ?? '',
        before: step,
      })),
    }))
    stagedImage = undefined
    errorMessage = null
  })

  const view = $derived(toRenderableRecipe(recipe))

  const currentPhotoPreview = $derived.by(() => {
    if (stagedImage === null) return null
    if (stagedImage !== undefined) return sanitizeImageUrl(stagedImage.thumbUrl ?? stagedImage.imageUrl)
    return sanitizeImageUrl(
      recipe.images?.[0] ?? recipe.finishedImage ?? recipe.sourceImage ?? recipe.thumbUrl,
    )
  })

  function parseOptionalNumber(raw: string): number | null {
    const trimmed = raw.trim()
    if (!trimmed) return null
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  }

  function parseCsv(raw: string): string[] {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }

  async function handlePhotoSelected(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    uploadingPhoto = true
    errorMessage = null
    try {
      stagedImage = await uploadPhoto(file, await makeThumb(file))
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not upload photo.'
    } finally {
      uploadingPhoto = false
      input.value = ''
    }
  }

  // The app names a single list "Ingredients" and a single set of steps "Method". Those names only
  // matter once there is more than one part.
  const partNames = /^(ingredients|method|cook|instructions)$/i
  const showGroupNames = $derived(
    ingredientGroups.length > 1 || !partNames.test(ingredientGroups[0]?.label ?? 'Ingredients'),
  )
  const showPhaseNames = $derived(
    stepPhases.length > 1 || !partNames.test(stepPhases[0]?.title ?? 'Method'),
  )
  const ingredientCount = $derived(
    ingredientGroups.flatMap((group) => group.items).filter((item) => item.name.trim()).length,
  )
  const stepCount = $derived(
    stepPhases.flatMap((phase) => phase.steps).filter((step) => (step.format?.action ?? step.text).trim()).length,
  )
  const firstNumbers = $derived(
    stepPhases.map((_, index) =>
      stepPhases.slice(0, index).reduce((sum, phase) => sum + phase.steps.length, 1),
    ),
  )

  const newItem = () => ({ name: '', amount: '', prep: '' })
  const newStep = (): EditableStep => ({
    text: '',
    tip: '',
    before: { leadIn: '', markup: '' },
    ...(view.isCookingFormat ? { format: emptyFormatStep() } : {}),
  })

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!title.trim()) {
      errorMessage = 'Give the recipe a name first.'
      openPart = 'about'
      return
    }
    const familyId = authStore.familyId
    if (!familyId) {
      errorMessage = 'No linked household found.'
      return
    }
    saving = true
    errorMessage = null

    try {
      await saveRecipeEdits({
        existing: recipe,
        familyId,
        edits: {
          title,
          sourceLabel,
          protein: protein.trim() || null,
          activeMinutes: parseOptionalNumber(activeMinutesText),
          totalMinutes: parseOptionalNumber(totalMinutesText),
          servings: parseOptionalNumber(servingsText),
          equipment: parseCsv(equipmentText),
          tags: parseCsv(tagsText),
          ...(stagedImage !== undefined ? { image: $state.snapshot(stagedImage) } : {}),
          ingredientGroups: $state.snapshot(ingredientGroups),
          stepPhases: $state.snapshot(stepPhases).map((phase) => ({
            title: phase.title,
            during: phase.during,
            steps: phase.steps.map((step) =>
              step.format
                ? { leadIn: '', markup: '', format: $state.snapshot(step.format) }
                : { ...textToStep(step.text, step.before), techniqueNote: step.tip },
            ),
          })),
        },
      })
      await goto(`${base}/recipes/${recipe.id}`)
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not save the recipe. Please try again.'
    } finally {
      saving = false
    }
  }
</script>

{#snippet partButton(part: 'about' | 'ingredients' | 'steps', name: string, count: number | null)}
  <h2 class="font-serif">
    <button
      type="button"
      aria-expanded={openPart === part}
      aria-controls="edit-{part}"
      class="flex min-h-[56px] w-full items-center justify-between gap-3 text-left text-[21px] font-semibold leading-tight text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge"
      onclick={() => (openPart = openPart === part ? null : part)}
    >
      <span>
        {name}
        {#if count !== null}
          <span class="font-sans text-[16px] font-normal text-muted">{count}</span>
        {/if}
      </span>
      <Icon name={openPart === part ? 'up' : 'down'} class="h-5 w-5" />
    </button>
  </h2>
{/snippet}

{#snippet removeButton(label: string, onclick: () => void)}
  <button
    type="button"
    aria-label={label}
    class="inline-flex h-12 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-soft hover:text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
    {onclick}
  >
    <Icon name="close" class="h-5 w-5" />
  </button>
{/snippet}

{#snippet formatFields(step: FormatStepInput, number: number)}
  <div class="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
    <input
      type="text"
      bind:value={step.action}
      aria-label="Step {number}"
      placeholder="Brown the beef"
      class="field text-[18px] font-bold"
    />
    <input type="text" bind:value={step.time} aria-label="How long, step {number}" placeholder="10 min" class="field !px-2.5" />
  </div>
  {#if step.when !== undefined}
    <input type="text" bind:value={step.when} aria-label="When, step {number}" placeholder="While it simmers" class="field" />
  {/if}
  <textarea
    bind:value={step.goesIn}
    rows="2"
    aria-label="What goes in, step {number}. One to a line"
    placeholder="What goes in, one to a line"
    class="field text-[17px] [field-sizing:content]"
  ></textarea>
  <textarea
    bind:value={step.detail}
    rows="2"
    aria-label="The rest of step {number}"
    placeholder="The rest: where, what heat, how to tell it's done"
    class="field text-[17px] [field-sizing:content]"
  ></textarea>
  {#if step.ownWords !== undefined}
    <textarea
      bind:value={step.ownWords}
      rows="2"
      aria-label="The recipe's own words, step {number}"
      placeholder="The recipe's own words"
      class="field text-[17px] [field-sizing:content]"
    ></textarea>
  {/if}
{/snippet}

<TopBar title="Edit recipe">
  {#snippet left()}<a href="{base}/recipes/{recipe.id}">Cancel</a>{/snippet}
</TopBar>

<main class="mx-auto max-w-2xl px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-1 sm:px-6">
  <h1 class="sr-only">Edit {recipe.title}</h1>
  <form id="edit-recipe" novalidate onsubmit={handleSubmit}>
    {#if errorMessage}
      <p role="alert" class="alert-box mt-3">{errorMessage}</p>
    {/if}

    <section class="border-b border-gold">
      {@render partButton('about', 'Name and times', null)}
      <div id="edit-about" class="space-y-4 pb-5 pt-1" hidden={openPart !== 'about'}>
        <div>
          <label for="edit-title" class="field-label">Name</label>
          <input id="edit-title" type="text" maxlength="300" bind:value={title} class="field" />
        </div>
        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label for="edit-servings" class="field-label">{view.makesOf ? 'Makes' : 'Serves'}</label>
            <input
              id="edit-servings"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              bind:value={servingsText}
              class="field"
            />
          </div>
          <div>
            <label for="edit-active-time" class="field-label">Hands-on</label>
            <input
              id="edit-active-time"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="min"
              bind:value={activeMinutesText}
              class="field"
            />
          </div>
          <div>
            <label for="edit-total-time" class="field-label">Total</label>
            <input
              id="edit-total-time"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder={view.isTotalWorkedOut ? `about ${view.totalMinutes}` : 'min'}
              bind:value={totalMinutesText}
              class="field"
            />
          </div>
        </div>
        <div>
          <label for="edit-protein" class="field-label">Main ingredient</label>
          <select id="edit-protein" bind:value={protein} class="field">
            <option value="">Not chosen</option>
            {#each proteinOptions as option (option)}
              <option value={option}>{option}</option>
            {/each}
          </select>
        </div>
        <div>
          <label for="edit-tags" class="field-label">Good for</label>
          <input
            id="edit-tags"
            type="text"
            bind:value={tagsText}
            placeholder="Weeknight, Kid-Friendly, Leftovers"
            class="field"
          />
        </div>
        <div>
          <label for="edit-equipment" class="field-label">Pans and tools</label>
          <input
            id="edit-equipment"
            type="text"
            bind:value={equipmentText}
            placeholder="Skillet, Dutch Oven"
            class="field"
          />
        </div>
        <div>
          <label for="edit-source-label" class="field-label">Where it's from</label>
          <input
            id="edit-source-label"
            type="text"
            maxlength="200"
            bind:value={sourceLabel}
            placeholder="Family notebook"
            class="field"
          />
        </div>
        <div>
          <p class="field-label">Photo</p>
          <div class="flex flex-wrap items-center gap-3">
            {#if currentPhotoPreview && !photos.pick(currentPhotoPreview)}
              <p class="w-full text-[16px] leading-snug text-muted">
                This recipe has a photo, but it can't be shown right now.
              </p>
            {:else if currentPhotoPreview}
              <img
                src={currentPhotoPreview}
                alt=""
                class="h-[84px] w-[112px] rounded-xl bg-soft object-cover"
                onerror={() => photos.markFailed(currentPhotoPreview)}
              />
            {/if}
            <label
              class="btn-second cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-edge"
            >
              {uploadingPhoto ? 'Uploading…' : currentPhotoPreview ? 'Change photo' : 'Add a photo'}
              <input
                type="file"
                accept="image/*"
                disabled={uploadingPhoto}
                class="sr-only"
                onchange={handlePhotoSelected}
              />
            </label>
            {#if currentPhotoPreview}
              <button type="button" class="text-link" onclick={() => (stagedImage = null)}>
                Remove photo
              </button>
            {/if}
          </div>
        </div>
      </div>
    </section>

    <section class="border-b border-gold">
      {@render partButton('ingredients', 'Ingredients', ingredientCount)}
      <div id="edit-ingredients" class="space-y-5 pb-5 pt-1" hidden={openPart !== 'ingredients'}>
        {#each ingredientGroups as group, groupIndex (groupIndex)}
          <div>
            {#if showGroupNames}
              <div class="mb-3 flex items-end gap-1">
                <div class="min-w-0 flex-1">
                  <label for="edit-group-{groupIndex}" class="field-label">Heading</label>
                  <input
                    id="edit-group-{groupIndex}"
                    type="text"
                    bind:value={group.label}
                    placeholder="For the sauce"
                    class="field font-semibold"
                  />
                </div>
                {#if ingredientGroups.length > 1}
                  {@render removeButton('Remove this part of the ingredients', () =>
                    ingredientGroups.splice(groupIndex, 1),
                  )}
                {/if}
              </div>
            {/if}
            <ul>
              {#each group.items as item, itemIndex (itemIndex)}
                <li class="flex items-start gap-1 border-b border-gold py-2.5">
                  <div
                    class="grid min-w-0 flex-1 grid-cols-[96px_minmax(0,1fr)] gap-2 min-[680px]:grid-cols-[110px_minmax(0,1fr)_minmax(0,1fr)]"
                  >
                    <input
                      type="text"
                      bind:value={item.amount}
                      aria-label="Amount"
                      placeholder="1 cup"
                      class="field !px-2.5"
                    />
                    <input
                      type="text"
                      bind:value={item.name}
                      aria-label="Ingredient"
                      placeholder="yellow onion"
                      class="field"
                    />
                    <input
                      type="text"
                      bind:value={item.prep}
                      aria-label="How it's cut or prepared"
                      placeholder="cut or prep"
                      class="field col-start-2 min-[680px]:col-start-3"
                    />
                  </div>
                  {@render removeButton(`Remove ${item.name || 'this ingredient'}`, () =>
                    group.items.splice(itemIndex, 1),
                  )}
                </li>
              {/each}
            </ul>
            <button
              type="button"
              class="text-link mt-1.5"
              onclick={() => group.items.push(newItem())}
            >
              Add an ingredient
            </button>
          </div>
        {/each}
        <button
          type="button"
          class="btn-second"
          onclick={() => ingredientGroups.push({ label: '', items: [newItem()] })}
        >
          Add another part
        </button>
      </div>
    </section>

    <section class="border-b border-gold">
      {@render partButton('steps', 'Instructions', stepCount)}
      <div id="edit-steps" class="space-y-5 pb-5 pt-1" hidden={openPart !== 'steps'}>
        {#each stepPhases as phase, phaseIndex (phaseIndex)}
          <div>
            {#if showPhaseNames}
              <div class="mb-3 flex items-end gap-1">
                <div class="min-w-0 flex-1">
                  <label for="edit-phase-{phaseIndex}" class="field-label">Heading</label>
                  <input
                    id="edit-phase-{phaseIndex}"
                    type="text"
                    bind:value={phase.title}
                    placeholder="Make the sauce"
                    class="field font-semibold"
                  />
                </div>
                {#if stepPhases.length > 1}
                  {@render removeButton('Remove this part of the instructions', () =>
                    stepPhases.splice(phaseIndex, 1),
                  )}
                {/if}
              </div>
            {/if}
            <ol class="space-y-2.5">
              {#each phase.steps as step, stepIndex (stepIndex)}
                <li class="flex items-start gap-1">
                  <span
                    class="w-7 shrink-0 pt-[9px] font-serif text-[22px] font-semibold leading-[1.3] text-heading"
                    aria-hidden="true"
                  >
                    {firstNumbers[phaseIndex] + stepIndex}
                  </span>
                  <div class="min-w-0 flex-1 space-y-2">
                    {#if step.format}
                      {@render formatFields(step.format, firstNumbers[phaseIndex] + stepIndex)}
                    {:else}
                    <textarea
                      bind:value={step.text}
                      rows="3"
                      aria-label="Step {firstNumbers[phaseIndex] + stepIndex}"
                      class="field text-[18px] [field-sizing:content]"
                    ></textarea>
                    {/if}
                    {#if step.before.techniqueNote}
                      <input
                        type="text"
                        bind:value={step.tip}
                        aria-label="Tip for step {firstNumbers[phaseIndex] + stepIndex}"
                        placeholder="Tip"
                        class="field"
                      />
                    {/if}
                  </div>
                  {@render removeButton(`Remove step ${firstNumbers[phaseIndex] + stepIndex}`, () =>
                    phase.steps.splice(stepIndex, 1),
                  )}
                </li>
              {/each}
            </ol>
            <button
              type="button"
              class="text-link ml-8 mt-1.5"
              onclick={() => phase.steps.push(newStep())}
            >
              Add a step
            </button>
          </div>
        {/each}
        <button
          type="button"
          class="btn-second"
          onclick={() => stepPhases.push({ title: '', steps: [newStep()] })}
        >
          Add another part
        </button>
      </div>
    </section>
  </form>
</main>

<div class="foot pb-[calc(0.8rem+env(safe-area-inset-bottom))]">
  <button
    type="submit"
    form="edit-recipe"
    disabled={saving || uploadingPhoto}
    class="btn-main mx-auto flex w-full max-w-2xl"
  >
    {saving ? 'Saving…' : 'Save'}
  </button>
</div>
