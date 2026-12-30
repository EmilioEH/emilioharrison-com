<script lang="ts">
  import { classifyAisle } from '@emilio/culinary'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import Dialog from './Dialog.svelte'

  let { open = $bindable(false) }: { open?: boolean } = $props()

  let name = $state('')
  let amount = $state('')
  let chosenAisle = $state<string | null>(null)
  let saving = $state(false)
  let error = $state<string | null>(null)
  let added = $state('')
  let nameField = $state<HTMLInputElement | undefined>(undefined)

  const aisles = $derived.by(() => {
    const seen = new Map<string, string>()
    for (const aisle of [...householdStore.aisleOrder, 'Other']) {
      const label = aisle.trim()
      if (label && !seen.has(label.toLowerCase())) seen.set(label.toLowerCase(), label)
    }
    return [...seen.values()]
  })
  const guess = $derived.by(() => {
    const wanted = name.trim() ? classifyAisle(name).toLowerCase() : 'other'
    return aisles.find((aisle) => aisle.toLowerCase() === wanted) ?? aisles[aisles.length - 1]
  })

  $effect(() => {
    if (open) nameField?.focus()
    else {
      added = ''
      error = null
    }
  })

  async function add(event: SubmitEvent) {
    event.preventDefault()
    const item = name.trim()
    if (!item) return
    saving = true
    error = null
    try {
      await groceryListStore.addManualItem(item, amount.trim(), chosenAisle ?? guess)
      added = item
      name = ''
      amount = ''
      chosenAisle = null
      nameField?.focus()
    } catch (err) {
      error = err instanceof Error ? err.message : 'Could not add it. Please try again.'
    } finally {
      saving = false
    }
  }
</script>

<Dialog bind:open variant="sheet" title="Add an item">
  <form class="space-y-4" onsubmit={add}>
    {#if error}
      <p role="alert" class="alert-box">{error}</p>
    {/if}
    <div class="grid grid-cols-[minmax(0,1fr)_104px] gap-2.5">
      <div>
        <label for="item-name" class="field-label">What do you need?</label>
        <input
          id="item-name"
          bind:this={nameField}
          bind:value={name}
          type="text"
          autocomplete="off"
          enterkeyhint="done"
          maxlength="120"
          placeholder="Paper towels"
          class="field"
        />
      </div>
      <div>
        <label for="item-amount" class="field-label">How much?</label>
        <input
          id="item-amount"
          bind:value={amount}
          type="text"
          autocomplete="off"
          maxlength="60"
          placeholder="2"
          class="field"
        />
      </div>
    </div>
    <div>
      <label for="item-aisle" class="field-label">Aisle</label>
      <select
        id="item-aisle"
        class="field"
        value={chosenAisle ?? guess}
        onchange={(event) => (chosenAisle = event.currentTarget.value)}
      >
        {#each aisles as aisle (aisle)}
          <option value={aisle}>{aisle}</option>
        {/each}
      </select>
    </div>
    <p role="status" class="min-h-[1.5em] text-[16px] text-muted">
      {added ? `${added} is on the list. Add another, or tap Done.` : ''}
    </p>
    <div class="grid grid-cols-[130px_minmax(0,1fr)] gap-2.5">
      <button type="button" class="btn-second !min-h-[54px]" onclick={() => (open = false)}>
        {added ? 'Done' : 'Cancel'}
      </button>
      <button type="submit" class="btn-main" disabled={saving || !name.trim()}>
        {saving ? 'Adding…' : 'Add to the list'}
      </button>
    </div>
  </form>
</Dialog>
