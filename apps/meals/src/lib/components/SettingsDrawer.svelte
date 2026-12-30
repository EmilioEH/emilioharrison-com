<script lang="ts">
  import { DEFAULT_PANTRY_STAPLES, DIETARY_CATEGORIES } from '@emilio/culinary'
  import { authStore } from '$lib/stores/auth.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { themeStore, type ThemePreference } from '$lib/stores/theme.svelte'
  import Dialog from './Dialog.svelte'
  import Icon from './Icon.svelte'
  import Segmented from './Segmented.svelte'

  interface Props {
    open?: boolean
  }

  let { open = $bindable(false) }: Props = $props()

  let householdNameDraft = $state('')
  let customExclusionDraft = $state('')
  let stapleDraft = $state('')
  let feedbackMessage = $state<string | null>(null)
  let saving = $state(false)

  $effect(() => {
    if (open && householdStore.family?.name) {
      householdNameDraft = householdStore.family.name
    }
    if (!open) {
      feedbackMessage = null
    }
  })

  const curatedLabelsLower = new Set(DIETARY_CATEGORIES.map((c) => c.label.toLowerCase()))
  const customExclusions = $derived(
    householdStore.dietaryExclusions.filter((ex) => {
      const lower = ex.toLowerCase()
      return !curatedLabelsLower.has(lower) && !DIETARY_CATEGORIES.some((c) => c.id === lower)
    }),
  )

  const themeOptions: Array<{ value: ThemePreference; label: string }> = [
    { value: 'system', label: 'Same as phone' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ]

  const dietaryOptions = $derived(
    DIETARY_CATEGORIES.map((category) => ({
      ...category,
      active: isCuratedActive(category.id, category.label),
    })),
  )

  const lastSyncedLabel = $derived.by(() => {
    const raw = recipeIndexStore.lastSyncedAt
    if (!raw) return 'not yet'
    const parsed = new Date(raw)
    if (Number.isNaN(parsed.getTime())) return raw
    return parsed.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  })

  function showFeedback(message: string) {
    feedbackMessage = message
  }

  function isCuratedActive(id: string, label: string): boolean {
    return householdStore.dietaryExclusions.some((entry) => {
      const lower = entry.toLowerCase()
      return lower === id.toLowerCase() || lower === label.toLowerCase()
    })
  }

  async function saveHouseholdName(event: SubmitEvent) {
    event.preventDefault()
    const trimmed = householdNameDraft.trim()
    if (!trimmed || trimmed === householdStore.family?.name) return
    saving = true
    try {
      await householdStore.updateSettings({ name: trimmed })
      showFeedback('Family name saved.')
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not save name.')
    } finally {
      saving = false
    }
  }

  async function toggleCuratedExclusion(id: string, label: string) {
    const active = isCuratedActive(id, label)
    const next = active
      ? householdStore.dietaryExclusions.filter((entry) => {
          const lower = entry.toLowerCase()
          return lower !== id.toLowerCase() && lower !== label.toLowerCase()
        })
      : [...householdStore.dietaryExclusions, label]

    try {
      await householdStore.updateSettings({ dietaryExclusions: next })
      showFeedback(active ? `${label} is off the list of foods you avoid.` : `Recipes with ${label.toLowerCase()} get a label now.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not save that. Please try again.')
    }
  }

  async function addCustomExclusion(event: SubmitEvent) {
    event.preventDefault()
    const trimmed = customExclusionDraft.trim()
    if (!trimmed) return
    const exists = householdStore.dietaryExclusions.some(
      (entry) => entry.toLowerCase() === trimmed.toLowerCase(),
    )
    if (exists) {
      customExclusionDraft = ''
      return
    }
    try {
      await householdStore.updateSettings({
        dietaryExclusions: [...householdStore.dietaryExclusions, trimmed],
      })
      customExclusionDraft = ''
      showFeedback(`Recipes with ${trimmed} get a label now.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not add it. Please try again.')
    }
  }

  async function removeExclusion(target: string) {
    const next = householdStore.dietaryExclusions.filter(
      (entry) => entry.toLowerCase() !== target.toLowerCase(),
    )
    try {
      await householdStore.updateSettings({ dietaryExclusions: next })
      showFeedback(`${target} is off the list.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not remove it. Please try again.')
    }
  }

  async function moveAisle(index: number, direction: -1 | 1) {
    const targetIndex = index + direction
    const current = householdStore.aisleOrder
    if (targetIndex < 0 || targetIndex >= current.length) return
    const next = [...current]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    try {
      await householdStore.updateSettings({ aisleOrder: next })
      showFeedback(`Moved ${moved} ${direction === -1 ? 'up' : 'down'}.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not reorder aisles.')
    }
  }

  async function addStaple(event: SubmitEvent) {
    event.preventDefault()
    const trimmed = stapleDraft.trim().toLowerCase()
    if (!trimmed) return
    const exists = householdStore.pantryStaples.some((s) => s.toLowerCase() === trimmed)
    if (exists) {
      stapleDraft = ''
      return
    }
    try {
      await householdStore.updateSettings({
        pantryStaples: [...householdStore.pantryStaples, trimmed],
      })
      stapleDraft = ''
      showFeedback(`Added ${trimmed}.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not add it. Please try again.')
    }
  }

  async function removeStaple(staple: string) {
    const next = householdStore.pantryStaples.filter((s) => s !== staple)
    try {
      await householdStore.updateSettings({ pantryStaples: next })
      showFeedback(`Removed ${staple}.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not remove it. Please try again.')
    }
  }

  async function resetStaples() {
    try {
      await householdStore.updateSettings({ pantryStaples: [...DEFAULT_PANTRY_STAPLES] })
      showFeedback('The pantry list is back to how it started.')
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not reset the list. Please try again.')
    }
  }

  async function handleSyncIndex() {
    try {
      const result = await recipeIndexStore.syncNow()
      showFeedback(`Found ${result.count} recipe${result.count === 1 ? '' : 's'}.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not check. Please try again.')
    }
  }

  async function handleSignOut() {
    open = false
    await authStore.signOut()
  }
</script>

{#snippet addField(
  id: string,
  label: string,
  placeholder: string,
  value: string,
  oninput: (value: string) => void,
  onsubmit: (event: SubmitEvent) => void,
)}
  <form class="flex gap-2" {onsubmit}>
    <label class="sr-only" for={id}>{label}</label>
    <input
      {id}
      type="text"
      autocomplete="off"
      {placeholder}
      {value}
      oninput={(event) => oninput(event.currentTarget.value)}
      class="field flex-1"
    />
    <button type="submit" class="btn-second shrink-0" disabled={!value.trim()}>Add</button>
  </form>
{/snippet}

{#snippet word(text: string, onremove: () => void)}
  <span
    class="inline-flex min-h-[44px] items-center rounded-full border border-gold bg-soft pl-3.5 text-[16px] text-ink"
  >
    {text}
    <button
      type="button"
      aria-label="Remove {text}"
      class="inline-flex h-11 w-10 items-center justify-center rounded-full text-muted hover:text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
      onclick={onremove}
    >
      <Icon name="close" class="h-4 w-4" />
    </button>
  </span>
{/snippet}

<Dialog bind:open title="Settings" subtitle={householdStore.family?.name} variant="drawer">
  <div class="space-y-7 pb-4 text-[17px]">
    <p role="status" class={feedbackMessage ? 'alert-box' : 'sr-only'}>{feedbackMessage ?? ''}</p>

    <section aria-labelledby="settings-theme">
      <h2 id="settings-theme" class="mb-2.5 text-[22px] font-semibold leading-tight">Colors</h2>
      <Segmented
        label="Colors"
        options={themeOptions}
        value={themeStore.preference}
        onchoose={(value) => themeStore.setPreference(value)}
      />
    </section>

    <section aria-labelledby="settings-avoid" class="space-y-3">
      <div>
        <h2 id="settings-avoid" class="text-[22px] font-semibold leading-tight">Foods we avoid</h2>
        <p class="mt-1 text-[16px] leading-snug text-muted">
          Recipes that list these foods get a label. Labels can miss foods, so if anyone has an
          allergy, always check the ingredients.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        {#each dietaryOptions as category (category.id)}
          <button
            type="button"
            class="chip"
            aria-pressed={category.active}
            onclick={() => toggleCuratedExclusion(category.id, category.label)}
          >
            {category.label}
          </button>
        {/each}
      </div>
      {@render addField(
        'settings-avoid-food',
        'Add a food to avoid',
        'Another food, like cilantro',
        customExclusionDraft,
        (value) => (customExclusionDraft = value),
        addCustomExclusion,
      )}
      {#if customExclusions.length > 0}
        <div class="flex flex-wrap gap-2">
          {#each customExclusions as food (food)}
            {@render word(food, () => removeExclusion(food))}
          {/each}
        </div>
      {/if}
    </section>

    <section aria-labelledby="settings-aisles">
      <h2 id="settings-aisles" class="text-[22px] font-semibold leading-tight">Store aisles</h2>
      <p class="mt-1 text-[16px] leading-snug text-muted">In the order you walk through the store.</p>
      <ol class="mt-2 border-t border-gold">
        {#each householdStore.aisleOrder as aisle, index (aisle)}
          <li class="flex items-center gap-1 border-b border-gold py-0.5">
            <span class="w-7 text-muted">{index + 1}</span>
            <span class="min-w-0 flex-1 break-words font-semibold text-heading">{aisle}</span>
            <button
              type="button"
              disabled={index === 0}
              aria-label="Move {aisle} up"
              class="inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge disabled:opacity-30"
              onclick={() => moveAisle(index, -1)}
            >
              <Icon name="up" class="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled={index === householdStore.aisleOrder.length - 1}
              aria-label="Move {aisle} down"
              class="inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge disabled:opacity-30"
              onclick={() => moveAisle(index, 1)}
            >
              <Icon name="down" class="h-5 w-5" />
            </button>
          </li>
        {/each}
      </ol>
    </section>

    <section aria-labelledby="settings-pantry" class="space-y-3">
      <div>
        <h2 id="settings-pantry" class="text-[22px] font-semibold leading-tight">In our pantry</h2>
        <p class="mt-1 text-[16px] leading-snug text-muted">
          Shop asks about these before you go, so you don't buy them twice.
        </p>
      </div>
      {@render addField(
        'settings-pantry-food',
        'Add a pantry food',
        'Fish sauce',
        stapleDraft,
        (value) => (stapleDraft = value),
        addStaple,
      )}
      <div class="flex flex-wrap gap-2">
        {#each householdStore.pantryStaples as staple (staple)}
          {@render word(staple, () => removeStaple(staple))}
        {:else}
          <p class="text-muted">Nothing on this list yet.</p>
        {/each}
      </div>
      <button type="button" class="text-link" onclick={resetStaples}>Start over with the usual list</button>
    </section>

    <section aria-labelledby="settings-family" class="space-y-3">
      <h2 id="settings-family" class="text-[22px] font-semibold leading-tight">Family</h2>
      <form class="flex gap-2" onsubmit={saveHouseholdName}>
        <label class="sr-only" for="settings-family-name">Family name</label>
        <input
          id="settings-family-name"
          type="text"
          bind:value={householdNameDraft}
          maxlength="120"
          class="field flex-1"
        />
        <button
          type="submit"
          class="btn-second shrink-0"
          disabled={saving ||
            !householdNameDraft.trim() ||
            householdNameDraft.trim() === householdStore.family?.name}
        >
          Save
        </button>
      </form>
      <ul class="border-t border-gold">
        {#each householdStore.members as member (member.id)}
          <li class="border-b border-gold py-2.5">
            <p class="font-semibold leading-snug text-heading">
              {member.displayName}{member.id === authStore.user?.uid ? ' (you)' : ''}
            </p>
            {#if member.email}
              <p class="break-words text-[16px] leading-snug text-muted">{member.email}</p>
            {/if}
          </li>
        {/each}
      </ul>
    </section>

    <section aria-labelledby="settings-recipes">
      <h2 id="settings-recipes" class="text-[22px] font-semibold leading-tight">Recipe list</h2>
      <p class="mt-1 text-[16px] leading-snug text-muted">
        {recipeIndexStore.entries.length}
        {recipeIndexStore.entries.length === 1 ? 'recipe' : 'recipes'}. Last checked: {lastSyncedLabel}.
        If one is missing, check again.
      </p>
      <button
        type="button"
        class="btn-second mt-3 w-full"
        disabled={recipeIndexStore.syncing}
        onclick={handleSyncIndex}
      >
        {recipeIndexStore.syncing ? 'Checking…' : 'Check for missing recipes'}
      </button>
    </section>

    <button type="button" class="btn-second w-full" onclick={handleSignOut}>Sign out</button>
  </div>
</Dialog>
