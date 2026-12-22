<script lang="ts">
  import { goto } from '$app/navigation'
  import { base } from '$app/paths'
  import { parseIngredientLine } from '@emilio/culinary'
  import { authStore } from '$lib/stores/auth.svelte'
  import {
    createManualRecipe,
    createRecipeFromText,
    createRecipeFromUrl,
    type EditIngredientGroupInput,
    type EditStepPhaseInput,
  } from '$lib/recipes/recipe-mutations'
  import Dialog from './Dialog.svelte'

  interface Props {
    open?: boolean
  }

  type CaptureTab = 'url' | 'text' | 'manual'

  let { open = $bindable(false) }: Props = $props()

  let activeTab = $state<CaptureTab>('url')
  let submitting = $state(false)
  let errorMessage = $state<string | null>(null)

  // URL tab state
  let urlInput = $state('')

  // Paste Text tab state
  let textTitle = $state('')
  let textSourceLabel = $state('')
  let pastedText = $state('')

  // Manual tab state
  let manualTitle = $state('')
  let manualSourceLabel = $state('')
  let manualActiveMinutes = $state('')
  let manualTotalMinutes = $state('')
  let manualServings = $state('4')
  let manualEquipment = $state('')
  let manualTags = $state('')
  let manualIngredientsText = $state('')
  let manualStepsText = $state('')

  const tabs: Array<{ id: CaptureTab; label: string }> = [
    { id: 'url', label: 'URL' },
    { id: 'text', label: 'Paste Text' },
    { id: 'manual', label: 'Manual' },
  ]

  function resetState() {
    errorMessage = null
    submitting = false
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

  function parseManualIngredients(raw: string): EditIngredientGroupInput[] {
    const lines = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    if (lines.length === 0) return []

    const groups: EditIngredientGroupInput[] = [{ label: 'Ingredients', items: [] }]
    for (const line of lines) {
      const headerMatch = /^##\s*(.+)$/.exec(line)
      if (headerMatch) {
        groups.push({ label: headerMatch[1].trim() || 'Ingredients', items: [] })
        continue
      }
      const cleaned = line.replace(/^[-•*]\s*/, '').trim()
      if (!cleaned) continue
      const parsed = parseIngredientLine(cleaned)
      const amount =
        parsed.quantity !== undefined
          ? [parsed.quantity, parsed.unit && parsed.unit !== 'piece' ? parsed.unit : '']
              .filter(Boolean)
              .join(' ')
          : ''
      groups[groups.length - 1].items.push({
        name: parsed.name || cleaned,
        amount,
        prep: parsed.prep,
        note: parsed.note,
      })
    }

    return groups.filter((group) => group.items.length > 0)
  }

  function parseManualSteps(raw: string): EditStepPhaseInput[] {
    const lines = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    if (lines.length === 0) return []

    const phases: EditStepPhaseInput[] = [{ title: 'Method', steps: [] }]
    for (const line of lines) {
      const headerMatch = /^##\s*(.+)$/.exec(line)
      if (headerMatch) {
        phases.push({ title: headerMatch[1].trim() || 'Method', steps: [] })
        continue
      }
      const cleaned = line.replace(/^\d+[.)]\s*/, '').trim()
      if (!cleaned) continue
      const colonIdx = cleaned.indexOf(':')
      const hasShortLead = colonIdx > 0 && colonIdx <= 40
      const leadIn = hasShortLead ? cleaned.slice(0, colonIdx).trim() : ''
      const markup = hasShortLead ? cleaned.slice(colonIdx + 1).trim() : cleaned
      phases[phases.length - 1].steps.push({ leadIn, markup })
    }

    return phases.filter((phase) => phase.steps.length > 0)
  }

  async function handleUrlSubmit(event: SubmitEvent) {
    event.preventDefault()
    errorMessage = null
    submitting = true
    try {
      const { familyId, createdBy } = requireHouseholdContext()
      const saved = await createRecipeFromUrl({
        url: urlInput,
        familyId,
        createdBy,
      })
      open = false
      resetState()
      await goto(`${base}/recipes/${saved.id}`)
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not import recipe URL.'
    } finally {
      submitting = false
    }
  }

  async function handleTextSubmit(event: SubmitEvent) {
    event.preventDefault()
    errorMessage = null
    submitting = true
    try {
      const { familyId, createdBy } = requireHouseholdContext()
      const saved = await createRecipeFromText({
        title: textTitle,
        sourceText: pastedText,
        sourceLabel: textSourceLabel,
        familyId,
        createdBy,
      })
      open = false
      resetState()
      await goto(`${base}/recipes/${saved.id}`)
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not save pasted recipe.'
    } finally {
      submitting = false
    }
  }

  async function handleManualSubmit(event: SubmitEvent) {
    event.preventDefault()
    errorMessage = null
    submitting = true
    try {
      const { familyId, createdBy } = requireHouseholdContext()
      const saved = await createManualRecipe({
        familyId,
        createdBy,
        title: manualTitle,
        sourceLabel: manualSourceLabel,
        activeMinutes: parseOptionalNumber(manualActiveMinutes),
        totalMinutes: parseOptionalNumber(manualTotalMinutes),
        servings: parseOptionalNumber(manualServings),
        equipment: parseCsvList(manualEquipment),
        tags: parseCsvList(manualTags),
        ingredientGroups: parseManualIngredients(manualIngredientsText),
        stepPhases: parseManualSteps(manualStepsText),
      })
      open = false
      resetState()
      await goto(`${base}/recipes/${saved.id}`)
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Could not create recipe.'
    } finally {
      submitting = false
    }
  }
</script>

<Dialog
  bind:open
  title="Add a Recipe"
  subtitle="Import from the web, paste raw notes, or write one by hand"
  variant="modal"
>
  <div class="space-y-5">
    <div
      role="tablist"
      aria-label="Capture method"
      class="grid grid-cols-3 gap-1.5 rounded-xl border border-gold bg-elevated-soft p-1"
    >
      {#each tabs as tab (tab.id)}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          class="min-h-[44px] rounded-lg px-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {activeTab === tab.id
            ? 'bg-canvas font-semibold text-heading shadow-sm'
            : 'text-muted hover:text-heading'}"
          onclick={() => {
            activeTab = tab.id
            errorMessage = null
          }}
        >
          {tab.label}
        </button>
      {/each}
    </div>

    {#if errorMessage}
      <p
        role="alert"
        class="rounded-xl border border-copper-soft bg-copper-tint px-3.5 py-2.5 text-sm font-medium text-copper"
      >
        {errorMessage}
      </p>
    {/if}

    {#if activeTab === 'url'}
      <form class="space-y-4" onsubmit={handleUrlSubmit}>
        <div class="space-y-1.5">
          <label for="capture-url-input" class="block text-sm font-medium text-heading">
            Recipe URL
          </label>
          <input
            id="capture-url-input"
            type="url"
            required
            bind:value={urlInput}
            placeholder="https://cooking.nytimes.com/recipes/…"
            class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-3.5 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
          />
          <p class="text-xs text-muted">
            Saves the original recipe and photo immediately, then formats phases and inline amounts
            in the background.
          </p>
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            class="min-h-[44px] rounded-full border border-gold bg-canvas px-4 text-sm font-medium text-muted transition-colors hover:bg-elevated hover:text-heading"
            onclick={() => (open = false)}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !urlInput.trim()}
            class="min-h-[44px] rounded-full bg-copper px-5 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Importing…' : 'Import Recipe'}
          </button>
        </div>
      </form>
    {:else if activeTab === 'text'}
      <form class="space-y-4" onsubmit={handleTextSubmit}>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1">
            <label for="capture-text-title" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
              Title (optional)
            </label>
            <input
              id="capture-text-title"
              type="text"
              maxlength="300"
              bind:value={textTitle}
              placeholder="Defaults to first line"
              class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
          </div>
          <div class="space-y-1">
            <label for="capture-text-source" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
              Source (optional)
            </label>
            <input
              id="capture-text-source"
              type="text"
              maxlength="200"
              bind:value={textSourceLabel}
              placeholder="e.g. Grandma’s card"
              class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
          </div>
        </div>

        <div class="space-y-1.5">
          <label for="capture-text-body" class="block text-sm font-medium text-heading">
            Recipe text
          </label>
          <textarea
            id="capture-text-body"
            rows="8"
            required
            bind:value={pastedText}
            placeholder="Paste ingredients and instructions verbatim…"
            class="w-full rounded-xl border border-gold bg-elevated p-3.5 text-sm leading-relaxed text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
          ></textarea>
          <p class="text-xs text-muted">
            Your verbatim text is preserved forever in “Original text” while the kitchen layout
            formats automatically.
          </p>
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            class="min-h-[44px] rounded-full border border-gold bg-canvas px-4 text-sm font-medium text-muted transition-colors hover:bg-elevated hover:text-heading"
            onclick={() => (open = false)}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !pastedText.trim()}
            class="min-h-[44px] rounded-full bg-copper px-5 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save & Format'}
          </button>
        </div>
      </form>
    {:else}
      <form class="space-y-4" onsubmit={handleManualSubmit}>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1 sm:col-span-2">
            <label for="manual-title" class="block text-sm font-medium text-heading">Title</label>
            <input
              id="manual-title"
              type="text"
              required
              maxlength="300"
              bind:value={manualTitle}
              placeholder="e.g. Cast-Iron Skillet Chicken"
              class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-3.5 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
          </div>

          <div class="space-y-1">
            <label for="manual-source" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
              Source label
            </label>
            <input
              id="manual-source"
              type="text"
              maxlength="200"
              bind:value={manualSourceLabel}
              placeholder="Family Kitchen"
              class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div class="space-y-1">
              <label for="manual-active" class="block text-xs font-medium uppercase tracking-[0.1em] text-muted">
                Active (m)
              </label>
              <input
                id="manual-active"
                type="number"
                min="0"
                max="10080"
                bind:value={manualActiveMinutes}
                placeholder="20"
                class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-2.5 text-sm tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
              />
            </div>
            <div class="space-y-1">
              <label for="manual-total" class="block text-xs font-medium uppercase tracking-[0.1em] text-muted">
                Total (m)
              </label>
              <input
                id="manual-total"
                type="number"
                min="0"
                max="10080"
                bind:value={manualTotalMinutes}
                placeholder="40"
                class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-2.5 text-sm tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
              />
            </div>
            <div class="space-y-1">
              <label for="manual-servings" class="block text-xs font-medium uppercase tracking-[0.1em] text-muted">
                Serves
              </label>
              <input
                id="manual-servings"
                type="number"
                min="1"
                max="500"
                step="0.5"
                bind:value={manualServings}
                placeholder="4"
                class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-2.5 text-sm tabular-nums text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label for="manual-equipment" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
              Equipment (comma-separated)
            </label>
            <input
              id="manual-equipment"
              type="text"
              bind:value={manualEquipment}
              placeholder="Skillet, Mixing Bowl"
              class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
          </div>

          <div class="space-y-1">
            <label for="manual-tags" class="block text-xs font-medium uppercase tracking-[0.12em] text-muted">
              Tags (comma-separated)
            </label>
            <input
              id="manual-tags"
              type="text"
              bind:value={manualTags}
              placeholder="Weeknight, Kid-Friendly"
              class="min-h-[44px] w-full rounded-xl border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
            />
          </div>
        </div>

        <div class="space-y-1.5">
          <label for="manual-ingredients" class="block text-sm font-medium text-heading">
            Ingredients <span class="font-normal text-xs text-muted">(one per line; optional <code>## Group</code> headers)</span>
          </label>
          <textarea
            id="manual-ingredients"
            rows="4"
            bind:value={manualIngredientsText}
            placeholder={"1 lb boneless chicken thighs\n1 cup all-purpose flour\n1 yellow onion, thinly sliced"}
            class="w-full rounded-xl border border-gold bg-elevated p-3 text-sm leading-relaxed text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
          ></textarea>
        </div>

        <div class="space-y-1.5">
          <label for="manual-steps" class="block text-sm font-medium text-heading">
            Steps <span class="font-normal text-xs text-muted">(one per line; use <code>{"{{2 tbsp}}"}</code> for scaled amounts, <code>*cue*</code> for sensory cues)</span>
          </label>
          <textarea
            id="manual-steps"
            rows="4"
            bind:value={manualStepsText}
            placeholder={"Sear chicken: Warm {{2 tbsp}} olive oil and sear until *golden brown*."}
            class="w-full rounded-xl border border-gold bg-elevated p-3 text-sm leading-relaxed text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
          ></textarea>
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            class="min-h-[44px] rounded-full border border-gold bg-canvas px-4 text-sm font-medium text-muted transition-colors hover:bg-elevated hover:text-heading"
            onclick={() => (open = false)}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !manualTitle.trim()}
            class="min-h-[44px] rounded-full bg-copper px-5 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create Recipe'}
          </button>
        </div>
      </form>
    {/if}
  </div>
</Dialog>
