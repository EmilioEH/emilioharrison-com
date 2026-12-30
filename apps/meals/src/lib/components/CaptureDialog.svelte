<script lang="ts">
  import { PROTEIN_OPTIONS } from '@emilio/culinary'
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
  import Dialog from './Dialog.svelte'
  import Icon from './Icon.svelte'
  import Segmented from './Segmented.svelte'

  interface Props {
    open?: boolean
  }

  type Way = 'link' | 'paste' | 'type'

  let { open = $bindable(false) }: Props = $props()

  const ways: Array<{ value: Way; label: string }> = [
    { value: 'link', label: 'From a link' },
    { value: 'paste', label: 'Paste it' },
    { value: 'type', label: 'Type it' },
  ]

  let way = $state<Way>('link')
  let moreOpen = $state(false)
  let submitting = $state(false)
  let errorMessage = $state<string | null>(null)

  let urlInput = $state('')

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

  const ready = $derived(
    way === 'link' ? urlInput.trim() : way === 'paste' ? pastedText.trim() : manualTitle.trim(),
  )

  function resetState() {
    errorMessage = null
    submitting = false
    moreOpen = false
    urlInput = ''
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

  function save(familyId: string, createdBy: string) {
    if (way === 'link') return createRecipeFromUrl({ url: withHttps(urlInput), familyId, createdBy })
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
    {:else}
      {submitting ? 'Saving…' : 'Save the recipe'}
    {/if}
  </button>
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
