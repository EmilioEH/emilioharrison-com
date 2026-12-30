<script lang="ts">
  import { DEFAULT_PANTRY_STAPLES, DIETARY_CATEGORIES } from '@emilio/culinary'
  import { authStore } from '$lib/stores/auth.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { themeStore, type ThemePreference } from '$lib/stores/theme.svelte'
  import Dialog from './Dialog.svelte'

  interface Props {
    open?: boolean
  }

  let { open = $bindable(false) }: Props = $props()

  let householdNameDraft = $state('')
  let customExclusionDraft = $state('')
  let stapleDraft = $state('')
  let feedbackMessage = $state<string | null>(null)
  let feedbackTone = $state<'sage' | 'copper'>('sage')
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

  const themeOptions = $derived<
    Array<{ value: ThemePreference; label: string; hint?: string; active: boolean }>
  >([
    {
      value: 'system',
      label: 'System',
      hint: `Currently ${themeStore.systemTheme}`,
      active: themeStore.preference === 'system',
    },
    { value: 'light', label: 'Light', active: themeStore.preference === 'light' },
    { value: 'dark', label: 'Dark', active: themeStore.preference === 'dark' },
  ])

  const dietaryOptions = $derived(
    DIETARY_CATEGORIES.map((category) => ({
      ...category,
      active: isCuratedActive(category.id, category.label),
    })),
  )

  const lastSyncedLabel = $derived.by(() => {
    const raw = recipeIndexStore.lastSyncedAt
    if (!raw) return 'Not yet synced'
    const parsed = new Date(raw)
    if (Number.isNaN(parsed.getTime())) return raw
    return parsed.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  })

  function showFeedback(message: string, tone: 'sage' | 'copper' = 'sage') {
    feedbackMessage = message
    feedbackTone = tone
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
      showFeedback('Household name saved.')
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not save name.', 'copper')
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
      showFeedback(active ? `Removed ${label} exclusion.` : `Added ${label} exclusion.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not update exclusions.', 'copper')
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
      showFeedback(`Added "${trimmed}" to exclusions.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not add exclusion.', 'copper')
    }
  }

  async function removeExclusion(target: string) {
    const next = householdStore.dietaryExclusions.filter(
      (entry) => entry.toLowerCase() !== target.toLowerCase(),
    )
    try {
      await householdStore.updateSettings({ dietaryExclusions: next })
      showFeedback(`Removed "${target}".`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not remove exclusion.', 'copper')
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
      showFeedback(err instanceof Error ? err.message : 'Could not reorder aisles.', 'copper')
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
      showFeedback(`Added "${trimmed}" to pantry staples.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not add staple.', 'copper')
    }
  }

  async function removeStaple(staple: string) {
    const next = householdStore.pantryStaples.filter((s) => s !== staple)
    try {
      await householdStore.updateSettings({ pantryStaples: next })
      showFeedback(`Removed "${staple}" from pantry staples.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not remove staple.', 'copper')
    }
  }

  async function resetStaples() {
    try {
      await householdStore.updateSettings({ pantryStaples: [...DEFAULT_PANTRY_STAPLES] })
      showFeedback('Pantry staples reset to defaults.')
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Could not reset staples.', 'copper')
    }
  }

  async function handleSyncIndex() {
    try {
      const result = await recipeIndexStore.syncNow()
      showFeedback(`Indexed ${result.count} recipe${result.count === 1 ? '' : 's'}.`)
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : 'Sync failed.', 'copper')
    }
  }

  async function handleSignOut() {
    open = false
    await authStore.signOut()
  }
</script>

<Dialog
  bind:open
  title="Household Settings"
  subtitle={householdStore.family?.name ?? 'Your kitchen'}
  variant="drawer"
>
  <div class="space-y-6 text-sm">
    {#if feedbackMessage}
      <p
        role="status"
        class="rounded-lg border px-3 py-2 text-xs font-medium {feedbackTone === 'copper'
          ? 'border-copper-soft bg-elevated text-copper'
          : 'border-sage-soft bg-elevated text-sage'}"
      >
        {feedbackMessage}
      </p>
    {/if}

    <!-- Household & Members -->
    <section aria-labelledby="settings-household-heading" class="space-y-3">
      <h2
        id="settings-household-heading"
        class="font-serif text-lg font-semibold text-heading"
      >
        Household
      </h2>

      <form class="flex gap-2" onsubmit={saveHouseholdName}>
        <label class="sr-only" for="household-name-input">Household name</label>
        <input
          id="household-name-input"
          type="text"
          bind:value={householdNameDraft}
          maxlength="120"
          class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
          placeholder="Household name"
        />
        <button
          type="submit"
          disabled={saving || !householdNameDraft.trim() || householdNameDraft.trim() === householdStore.family?.name}
          class="min-h-[44px] shrink-0 rounded-lg border border-gold bg-surface px-4 text-sm font-medium text-heading transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save
        </button>
      </form>

      {#if householdStore.members.length > 0}
        <div class="space-y-1.5">
          <p class="text-xs font-medium uppercase tracking-[0.14em] text-muted">Members</p>
          <ul class="divide-y divide-gold rounded-xl border border-gold bg-elevated-soft">
            {#each householdStore.members as member (member.id)}
              <li class="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div class="min-w-0">
                  <p class="truncate font-medium text-heading">{member.displayName}</p>
                  {#if member.email}
                    <p class="truncate text-xs text-muted">{member.email}</p>
                  {/if}
                </div>
                {#if member.id === authStore.user?.uid}
                  <span class="shrink-0 rounded-full border border-gold bg-canvas px-2 py-0.5 text-[11px] font-medium text-sage">
                    You
                  </span>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </section>

    <!-- Appearance -->
    <section aria-labelledby="settings-theme-heading" class="space-y-3 border-t border-gold pt-5">
      <h2 id="settings-theme-heading" class="font-serif text-lg font-semibold text-heading">
        Appearance
      </h2>
      <div
        class="grid grid-cols-3 gap-2"
        role="group"
        aria-label="Color theme preference"
      >
        {#each themeOptions as option (option.value)}
          <button
            type="button"
            aria-pressed={option.active}
            class="flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {option.active
              ? 'border-copper bg-copper-tint font-semibold text-heading'
              : 'border-gold bg-elevated-soft text-muted hover:text-heading'}"
            onclick={() => themeStore.setPreference(option.value)}
          >
            <span class="text-sm">{option.label}</span>
            {#if option.hint}
              <span class="text-[11px] font-normal text-muted">{option.hint}</span>
            {/if}
          </button>
        {/each}
      </div>
    </section>

    <!-- Dietary Exclusions -->
    <section aria-labelledby="settings-exclusions-heading" class="space-y-3 border-t border-gold pt-5">
      <div>
        <h2
          id="settings-exclusions-heading"
          class="font-serif text-lg font-semibold text-heading"
        >
          Dietary Exclusions
        </h2>
        <p class="mt-0.5 text-xs text-muted">
          Recipes that list these foods get a label. Labels can miss foods, so if anyone has an allergy,
          always check the ingredients.
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        {#each dietaryOptions as category (category.id)}
          <button
            type="button"
            aria-pressed={category.active}
            class="min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper {category.active
              ? 'border-copper bg-copper text-[#faf5e8]'
              : 'border-gold bg-elevated-soft text-ink hover:bg-surface'}"
            onclick={() => toggleCuratedExclusion(category.id, category.label)}
          >
            {category.label}
          </button>
        {/each}
      </div>

      <form class="flex gap-2" onsubmit={addCustomExclusion}>
        <label class="sr-only" for="custom-exclusion-input">Add custom dietary exclusion</label>
        <input
          id="custom-exclusion-input"
          type="text"
          bind:value={customExclusionDraft}
          class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
          placeholder="Custom ingredient (e.g. cilantro)"
        />
        <button
          type="submit"
          disabled={!customExclusionDraft.trim()}
          class="min-h-[44px] shrink-0 rounded-lg border border-gold bg-surface px-4 text-sm font-medium text-heading transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {#if customExclusions.length > 0}
        <div class="flex flex-wrap gap-2">
          {#each customExclusions as exclusion (exclusion)}
            <span
              class="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-copper-soft bg-elevated pl-3.5 pr-0.5 text-xs font-medium text-heading"
            >
              <span>{exclusion}</span>
              <button
                type="button"
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                aria-label="Remove {exclusion}"
                onclick={() => removeExclusion(exclusion)}
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </span>
          {/each}
        </div>
      {/if}
    </section>

    <!-- Store Aisles -->
    <section aria-labelledby="settings-aisles-heading" class="space-y-3 border-t border-gold pt-5">
      <div>
        <h2 id="settings-aisles-heading" class="font-serif text-lg font-semibold text-heading">
          Store Aisles
        </h2>
        <p class="mt-0.5 text-xs text-muted">Order matches how you walk through the market.</p>
      </div>

      <ol class="divide-y divide-gold rounded-xl border border-gold bg-elevated-subtle">
        {#each householdStore.aisleOrder as aisle, idx (aisle)}
          <li class="flex items-center justify-between gap-2 px-3 py-1.5">
            <div class="flex min-w-0 items-center gap-2.5">
              <span class="w-5 text-xs tabular-nums text-muted">{idx + 1}.</span>
              <span class="truncate font-medium text-heading">{aisle}</span>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-heading disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="Move {aisle} up"
                onclick={() => moveAisle(idx, -1)}
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m18 15-6-6-6 6" />
                </svg>
              </button>
              <button
                type="button"
                disabled={idx === householdStore.aisleOrder.length - 1}
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-heading disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="Move {aisle} down"
                onclick={() => moveAisle(idx, 1)}
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
            </div>
          </li>
        {/each}
      </ol>
    </section>

    <!-- Pantry Staples -->
    <section aria-labelledby="settings-staples-heading" class="space-y-3 border-t border-gold pt-5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h2 id="settings-staples-heading" class="font-serif text-lg font-semibold text-heading">
            Pantry Staples
          </h2>
          <p class="mt-0.5 text-xs text-muted">
            Grouped into Check Pantry before you head to the store.
          </p>
        </div>
        <button
          type="button"
          class="inline-flex min-h-[44px] shrink-0 items-center px-2 text-xs font-medium text-sage underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
          onclick={resetStaples}
        >
          Reset defaults
        </button>
      </div>

      <form class="flex gap-2" onsubmit={addStaple}>
        <label class="sr-only" for="pantry-staple-input">Add pantry staple</label>
        <input
          id="pantry-staple-input"
          type="text"
          bind:value={stapleDraft}
          class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-gold bg-elevated px-3 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper"
          placeholder="Add staple (e.g. fish sauce)"
        />
        <button
          type="submit"
          disabled={!stapleDraft.trim()}
          class="min-h-[44px] shrink-0 rounded-lg border border-gold bg-surface px-4 text-sm font-medium text-heading transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {#if householdStore.pantryStaples.length > 0}
        <div class="flex flex-wrap gap-1.5">
          {#each householdStore.pantryStaples as staple (staple)}
            <span
              class="inline-flex min-h-[44px] items-center gap-0.5 rounded-full border border-gold bg-elevated pl-3.5 pr-0.5 text-xs text-ink"
            >
              <span>{staple}</span>
              <button
                type="button"
                class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-copper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                aria-label="Remove {staple}"
                onclick={() => removeStaple(staple)}
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </span>
          {/each}
        </div>
      {:else}
        <p class="text-xs italic text-muted">No pantry staples configured.</p>
      {/if}
    </section>

    <!-- Library Index -->
    <section aria-labelledby="settings-index-heading" class="space-y-3 border-t border-gold pt-5">
      <div>
        <h2 id="settings-index-heading" class="font-serif text-lg font-semibold text-heading">
          Library Index
        </h2>
        <p class="mt-0.5 text-xs text-muted">
          {recipeIndexStore.entries.length} recipe{recipeIndexStore.entries.length === 1 ? '' : 's'} · Last synced {lastSyncedLabel}
        </p>
      </div>

      <button
        type="button"
        disabled={recipeIndexStore.syncing}
        class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-gold bg-elevated px-4 text-sm font-medium text-heading transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
        onclick={handleSyncIndex}
      >
        <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
          <path d="M16 16h5v5" />
        </svg>
        <span>{recipeIndexStore.syncing ? 'Syncing…' : 'Sync Library Index'}</span>
      </button>
    </section>

    <!-- Account -->
    <section aria-labelledby="settings-account-heading" class="space-y-3 border-t border-gold pt-5">
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h2 id="settings-account-heading" class="font-serif text-lg font-semibold text-heading">
            Account
          </h2>
          {#if authStore.user}
            <p class="truncate text-xs text-muted">
              {authStore.user.name}{authStore.user.email ? ` · ${authStore.user.email}` : ''}
            </p>
          {/if}
        </div>
        <button
          type="button"
          class="min-h-[44px] shrink-0 rounded-lg border border-copper-soft bg-canvas px-4 text-sm font-medium text-copper transition-colors hover:bg-elevated"
          onclick={handleSignOut}
        >
          Sign out
        </button>
      </div>
    </section>
  </div>
</Dialog>
