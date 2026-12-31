<script lang="ts">
  import { PROTEIN_OPTIONS } from '@emilio/culinary'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { goto } from '$app/navigation'
  import { base } from '$app/paths'
  import { authStore } from '$lib/stores/auth.svelte'
  import {
    createManualRecipe,
    createRecipeFromText,
    createRecipeFromUrl,
    parseManualIngredientsText,
    parseManualStepsText,
  } from '$lib/recipes/recipe-mutations'
  import { readPhotos, shrinkPage, uploadPages } from '$lib/recipes/photo-files'
  import { MAX_RECIPE_PHOTOS, photoProblemText, unreadableWordsNote } from '$lib/recipes/photo-pages'
  import { PdfProblem, readPdf } from '$lib/recipes/read-pdf'
  import Dialog from './Dialog.svelte'
  import Icon from './Icon.svelte'
  import Segmented from './Segmented.svelte'

  interface Props {
    open?: boolean
  }

  type Way = 'link' | 'pdf' | 'photo' | 'paste' | 'type'

  /** Words read from a file, to look over before they are saved. */
  interface Draft {
    title: string
    text: string
    sourceLabel: string
    notes: string[]
  }

  interface PagePhoto {
    id: number
    file: File
    url: string
  }

  let { open = $bindable(false) }: Props = $props()

  const ways: Array<{ value: Way; label: string }> = [
    { value: 'link', label: 'Link' },
    { value: 'pdf', label: 'PDF' },
    { value: 'photo', label: 'Photo' },
    { value: 'paste', label: 'Paste' },
    { value: 'type', label: 'Type' },
  ]

  let way = $state<Way>('link')
  let moreOpen = $state(false)
  let submitting = $state(false)
  let errorMessage = $state<string | null>(null)

  let urlInput = $state('')

  let pdfDraft = $state<Draft | null>(null)
  let pdfFileName = $state('')
  let pdfReading = $state(false)

  let pagePhotos = $state<PagePhoto[]>([])
  let photoDraft = $state<Draft | null>(null)
  let photosOpening = $state(false)
  let photosReading = $state(false)
  let lastPhotoId = 0

  /** Goes up when a file is put aside, so a slow answer about it is ignored. */
  let pdfPick = 0
  let photoPick = 0

  let textTitle = $state('')
  let textSourceLabel = $state('')
  let pastedText = $state('')

  let manualTitle = $state('')
  let manualSourceLabel = $state('')
  let manualActiveMinutes = $state('')
  let manualTotalMinutes = $state('')
  let manualServings = $state('4')
  let manualEquipment = $state('')
  let manualTags = $state('')
  let manualProtein = $state('')
  let manualIngredientsText = $state('')
  let manualStepsText = $state('')

  const photosBusy = $derived(photosOpening || photosReading)

  const ready = $derived(
    {
      link: urlInput.trim(),
      pdf: !pdfReading && pdfDraft?.text.trim(),
      photo:
        !photosOpening &&
        !photosReading &&
        (photoDraft ? photoDraft.text.trim() : pagePhotos.length > 0),
      paste: pastedText.trim(),
      type: manualTitle.trim(),
    }[way],
  )

  function resetState() {
    errorMessage = null
    submitting = false
    moreOpen = false
    urlInput = ''
    forgetPdf()
    pagePhotos.forEach(({ url }) => URL.revokeObjectURL(url))
    pagePhotos = []
    forgetPhotoWords()
    textTitle = ''
    textSourceLabel = ''
    pastedText = ''
    manualTitle = ''
    manualSourceLabel = ''
    manualActiveMinutes = ''
    manualTotalMinutes = ''
    manualServings = '4'
    manualEquipment = ''
    manualTags = ''
    manualProtein = ''
    manualIngredientsText = ''
    manualStepsText = ''
  }

  function forgetPdf() {
    pdfPick++
    pdfReading = false
    pdfFileName = ''
    pdfDraft = null
  }

  /** The words belong to the photos as they were, so other photos have to be read again. */
  function forgetPhotoWords() {
    photoPick++
    photosReading = false
    photoDraft = null
  }

  async function choosePdf(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    forgetPdf()
    const pick = pdfPick
    errorMessage = null
    pdfReading = true
    try {
      const { title = '', text, picturePages } = await readPdf(file)
      if (pick !== pdfPick) return
      pdfFileName = file.name
      pdfDraft = {
        title,
        text,
        sourceLabel: '',
        notes: picturePages.map(
          (page) => `Page ${page} is a picture, so its words are missing. You can type them in below.`,
        ),
      }
    } catch (err) {
      if (pick !== pdfPick || way !== 'pdf') return
      errorMessage =
        err instanceof PdfProblem ? err.message : "This PDF can't be read. Please try another one."
    } finally {
      if (pick === pdfPick) pdfReading = false
      // The same file can be picked again after a problem.
      input.value = ''
    }
  }

  async function addPhotos(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const files = [...(input.files ?? [])]
    if (files.length === 0) return
    errorMessage = null
    forgetPhotoWords()
    photosOpening = true
    try {
      const room = MAX_RECIPE_PHOTOS - pagePhotos.length
      let unopened = 0
      for (const file of files.slice(0, room)) {
        const page = await shrinkPage(file)
        if (page) pagePhotos.push({ id: ++lastPhotoId, file: page, url: URL.createObjectURL(page) })
        else unopened++
      }
      if (unopened > 0) {
        errorMessage = `${unopened === 1 ? "One photo can't" : `${unopened} photos can't`} be opened here. Choose a JPG or PNG.`
      } else if (files.length > room) {
        errorMessage = `One recipe can have up to ${MAX_RECIPE_PHOTOS} photos, so only the first ones were added.`
      }
    } finally {
      photosOpening = false
      input.value = ''
    }
  }

  function removePhoto(photo: PagePhoto) {
    URL.revokeObjectURL(photo.url)
    pagePhotos = pagePhotos.filter(({ id }) => id !== photo.id)
    errorMessage = null
    forgetPhotoWords()
  }

  async function readPagePhotos() {
    const pick = photoPick
    errorMessage = null
    photosReading = true
    try {
      const { title = '', text, problems } = await readPhotos(pagePhotos.map(({ file }) => file))
      if (pick !== photoPick) return
      const words = unreadableWordsNote(text)
      photoDraft = {
        title,
        text,
        sourceLabel: '',
        notes: [
          ...problems.map(({ page, problem }) => photoProblemText(`Photo ${page}`, problem)),
          ...(words ? [words] : []),
        ],
      }
    } catch (err) {
      if (pick !== photoPick || way !== 'photo') return
      errorMessage =
        err instanceof Error ? err.message : "The photos couldn't be read. Please try again."
    } finally {
      if (pick === photoPick) photosReading = false
    }
  }

  $effect(() => {
    if (!open) {
      errorMessage = null
    }
  })

  function requireHouseholdContext(): { familyId: string; createdBy: string } {
    const familyId = authStore.familyId
    const createdBy = authStore.user?.uid
    if (!familyId || !createdBy) {
      throw new Error('Sign in with a linked household before adding recipes.')
    }
    return { familyId, createdBy }
  }

  function parseCsvList(raw: string): string[] {
    return raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  function parseOptionalNumber(raw: string): number | null {
    const trimmed = raw.trim()
    if (!trimmed) return null
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  }

  const withHttps = (address: string) =>
    /^[a-z]+:/i.test(address.trim()) ? address.trim() : `https://${address.trim()}`

  async function save(familyId: string, createdBy: string) {
    if (way === 'link') return createRecipeFromUrl({ url: withHttps(urlInput), familyId, createdBy })
    const draft = way === 'pdf' ? pdfDraft : way === 'photo' ? photoDraft : null
    if (draft) {
      return createRecipeFromText({
        title: draft.title,
        sourceText: draft.text,
        sourceLabel: draft.sourceLabel,
        ...(way === 'photo'
          ? { pagePhotos: await uploadPages(pagePhotos.map(({ file }) => file)) }
          : {}),
        familyId,
        createdBy,
      })
    }
    if (way === 'paste') {
      return createRecipeFromText({
        title: textTitle,
        sourceText: pastedText,
        sourceLabel: textSourceLabel,
        familyId,
        createdBy,
      })
    }
    return createManualRecipe({
      familyId,
      createdBy,
      title: manualTitle,
      sourceLabel: manualSourceLabel,
      protein: manualProtein || null,
      activeMinutes: parseOptionalNumber(manualActiveMinutes),
      totalMinutes: parseOptionalNumber(manualTotalMinutes),
      servings: parseOptionalNumber(manualServings),
      equipment: parseCsvList(manualEquipment),
      tags: parseCsvList(manualTags),
      ingredientGroups: parseManualIngredientsText(manualIngredientsText),
      stepPhases: parseManualStepsText(manualStepsText),
    })
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!ready || submitting) return
    if (way === 'photo' && !photoDraft) return readPagePhotos()
    errorMessage = null
    submitting = true
    try {
      const { familyId, createdBy } = requireHouseholdContext()
      const saved = await save(familyId, createdBy)
      open = false
      resetState()
      await goto(`${base}/recipes/${saved.id}`)
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not save the recipe. Please try again.'
    } finally {
      submitting = false
    }
  }
</script>

{#snippet button()}
  <button type="submit" form="add-recipe" class="btn-main w-full" disabled={submitting || !ready}>
    {#if way === 'link'}
      {submitting ? 'Getting the recipe…' : 'Get the recipe'}
    {:else if way === 'photo' && !photoDraft}
      {photosReading
        ? 'Reading…'
        : pagePhotos.length > 1
          ? `Read the ${pagePhotos.length} photos`
          : 'Read the photo'}
    {:else}
      {submitting ? 'Saving…' : 'Save the recipe'}
    {/if}
  </button>
{/snippet}

{#snippet filePicker(label: string, busy: boolean, input: HTMLInputAttributes)}
  <label
    class={[
      'btn-second w-full cursor-pointer text-center focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-edge',
      { 'opacity-60': busy },
    ]}
  >
    {label}
    <input type="file" class="sr-only" disabled={busy || submitting} {...input} />
  </label>
{/snippet}

{#snippet lookOver(draft: Draft, label: string)}
  {#if draft.notes.length > 0}
    <div class="alert-box space-y-1.5">
      {#each draft.notes as note (note)}
        <p>{note}</p>
      {/each}
    </div>
  {/if}
  <div>
    <label for="add-draft-name" class="field-label">Name</label>
    <input
      id="add-draft-name"
      type="text"
      maxlength="300"
      bind:value={draft.title}
      placeholder="The first line, if you leave this empty"
      class="field"
    />
  </div>
  <div>
    <label for="add-draft-text" class="field-label">{label}</label>
    <textarea id="add-draft-text" rows="11" bind:value={draft.text} class="field"></textarea>
    <p class="mt-2.5 text-[16px] leading-snug text-muted">
      {way === 'photo'
        ? 'Check the amounts against your photo. Small fractions like ¼ and ¾ are easy to misread.'
        : "Fix anything you like before you save. It's kept as the original, and the recipe is put in your format."}
    </p>
  </div>
  <div>
    <label for="add-draft-source" class="field-label">Where it's from</label>
    <input
      id="add-draft-source"
      type="text"
      maxlength="200"
      bind:value={draft.sourceLabel}
      placeholder="Grandma's cookbook"
      class="field"
    />
  </div>
{/snippet}

<Dialog bind:open title="Add a recipe" footer={button}>
  <form id="add-recipe" novalidate onsubmit={submit} class="space-y-5">
    <Segmented
      label="How to add it"
      options={ways}
      value={way}
      onchoose={(next) => {
        way = next
        errorMessage = null
      }}
    />

    {#if errorMessage}
      <p role="alert" class="alert-box">{errorMessage}</p>
    {/if}

    {#if way === 'link'}
      <div>
        <label for="add-link" class="field-label">Web address of the recipe</label>
        <input
          id="add-link"
          type="url"
          inputmode="url"
          autocomplete="off"
          bind:value={urlInput}
          placeholder="https://"
          class="field"
        />
        <p class="mt-2.5 text-[16px] leading-snug text-muted">
          It's saved right away, then put in your format. The original stays one tap away.
        </p>
      </div>
    {:else if way === 'pdf'}
      <div>
        {@render filePicker(
          pdfReading ? 'Reading the PDF…' : pdfDraft ? 'Choose another PDF' : 'Choose a PDF',
          pdfReading,
          { accept: 'application/pdf,.pdf', onchange: choosePdf },
        )}
        <p role="status" class="mt-2.5 break-words text-[16px] leading-snug text-muted">
          {#if pdfDraft}
            {pdfFileName}
          {:else if !pdfReading}
            Its words are kept as the original, and the recipe is put in your format.
          {/if}
        </p>
      </div>
      {#if pdfDraft}
        {@render lookOver(pdfDraft, 'What the PDF says')}
      {/if}
    {:else if way === 'photo'}
      <div>
        {#if pagePhotos.length > 0}
          <ol class="mb-4 grid grid-cols-3 gap-3 min-[480px]:grid-cols-4">
            {#each pagePhotos as photo, index (photo.id)}
              <li class="relative">
                <img
                  src={photo.url}
                  alt="Page {index + 1}"
                  class="aspect-[3/4] w-full rounded-xl border-[1.5px] border-edge bg-soft object-cover"
                />
                <span
                  aria-hidden="true"
                  class="absolute bottom-1.5 left-1.5 min-w-7 rounded-full bg-select px-2 text-center text-[16px] font-bold leading-7 text-on-select"
                >
                  {index + 1}
                </span>
                <button
                  type="button"
                  aria-label="Remove page {index + 1}"
                  disabled={photosReading || submitting}
                  class="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
                  onclick={() => removePhoto(photo)}
                >
                  <span
                    class="inline-flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-edge bg-card text-heading"
                  >
                    <Icon name="close" class="h-4 w-4" />
                  </span>
                </button>
              </li>
            {/each}
          </ol>
        {/if}
        {#if pagePhotos.length < MAX_RECIPE_PHOTOS}
          <div class="grid grid-cols-2 gap-3">
            {@render filePicker(pagePhotos.length > 0 ? 'Take another' : 'Take a photo', photosBusy, {
              accept: 'image/*',
              capture: 'environment',
              onchange: addPhotos,
            })}
            {@render filePicker(pagePhotos.length > 0 ? 'Choose more' : 'Choose photos', photosBusy, {
              accept: 'image/*',
              multiple: true,
              onchange: addPhotos,
            })}
          </div>
        {/if}
        <p role="status" class="mt-2.5 text-[16px] leading-snug text-muted">
          {#if photosReading}
            Reading the recipe. This can take half a minute.
          {:else if photosOpening}
            Opening…
          {:else if !photoDraft}
            {pagePhotos.length === 0
              ? 'Take one of each page. The photos are kept with the recipe.'
              : 'Does the recipe go on? Add its next page before you read it.'}
          {/if}
        </p>
      </div>
      {#if photoDraft}
        {@render lookOver(
          photoDraft,
          pagePhotos.length > 1 ? 'What the photos say' : 'What the photo says',
        )}
      {/if}
    {:else if way === 'paste'}
      <div>
        <label for="add-text" class="field-label">The whole recipe</label>
        <textarea
          id="add-text"
          rows="9"
          bind:value={pastedText}
          placeholder="Paste the ingredients and the steps"
          class="field"
        ></textarea>
        <p class="mt-2.5 text-[16px] leading-snug text-muted">
          Your words are kept as the original, and the recipe is put in your format.
        </p>
      </div>
      <div>
        <label for="add-text-name" class="field-label">Name</label>
        <input
          id="add-text-name"
          type="text"
          maxlength="300"
          bind:value={textTitle}
          placeholder="The first line, if you leave this empty"
          class="field"
        />
      </div>
      <div>
        <label for="add-text-source" class="field-label">Where it's from</label>
        <input
          id="add-text-source"
          type="text"
          maxlength="200"
          bind:value={textSourceLabel}
          placeholder="Grandma's card"
          class="field"
        />
      </div>
    {:else}
      <div>
        <label for="add-name" class="field-label">Name</label>
        <input id="add-name" type="text" maxlength="300" bind:value={manualTitle} class="field" />
      </div>
      <div>
        <label for="add-ingredients" class="field-label">Ingredients, one on each line</label>
        <textarea
          id="add-ingredients"
          rows="5"
          bind:value={manualIngredientsText}
          placeholder={'1 lb chicken thighs\n1 yellow onion, sliced'}
          class="field"
        ></textarea>
      </div>
      <div>
        <label for="add-steps" class="field-label">Steps, one on each line</label>
        <textarea
          id="add-steps"
          rows="5"
          bind:value={manualStepsText}
          placeholder={'Warm 2 tbsp olive oil in a skillet.\nBrown the chicken, about 5 minutes a side.'}
          class="field"
        ></textarea>
      </div>

      <div class="border-t border-gold">
        <button
          type="button"
          aria-expanded={moreOpen}
          class="flex min-h-[52px] w-full items-center justify-between text-left font-serif text-[21px] font-semibold text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"
          onclick={() => (moreOpen = !moreOpen)}
        >
          Times and other details
          <Icon name={moreOpen ? 'up' : 'down'} class="h-5 w-5" />
        </button>
        {#if moreOpen}
          <div class="space-y-4 pt-2">
            <div class="grid grid-cols-3 gap-2.5">
              <div>
                <label for="add-serves" class="field-label">Serves</label>
                <input
                  id="add-serves"
                  type="text"
                  inputmode="decimal"
                  autocomplete="off"
                  bind:value={manualServings}
                  class="field"
                />
              </div>
              <div>
                <label for="add-hands-on" class="field-label">Hands-on</label>
                <input
                  id="add-hands-on"
                  type="text"
                  inputmode="numeric"
                  autocomplete="off"
                  bind:value={manualActiveMinutes}
                  placeholder="min"
                  class="field"
                />
              </div>
              <div>
                <label for="add-total" class="field-label">Total</label>
                <input
                  id="add-total"
                  type="text"
                  inputmode="numeric"
                  autocomplete="off"
                  bind:value={manualTotalMinutes}
                  placeholder="min"
                  class="field"
                />
              </div>
            </div>
            <div>
              <label for="add-main" class="field-label">Main ingredient</label>
              <select id="add-main" bind:value={manualProtein} class="field">
                <option value="">Not chosen</option>
                {#each PROTEIN_OPTIONS as option (option)}
                  <option value={option}>{option}</option>
                {/each}
              </select>
            </div>
            <div>
              <label for="add-tags" class="field-label">Good for</label>
              <input
                id="add-tags"
                type="text"
                bind:value={manualTags}
                placeholder="Weeknight, Kid-Friendly"
                class="field"
              />
            </div>
            <div>
              <label for="add-pans" class="field-label">Pans and tools</label>
              <input
                id="add-pans"
                type="text"
                bind:value={manualEquipment}
                placeholder="Skillet, Mixing Bowl"
                class="field"
              />
            </div>
            <div>
              <label for="add-source" class="field-label">Where it's from</label>
              <input
                id="add-source"
                type="text"
                maxlength="200"
                bind:value={manualSourceLabel}
                class="field"
              />
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </form>
</Dialog>
