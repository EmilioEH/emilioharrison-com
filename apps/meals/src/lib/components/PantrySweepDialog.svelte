<script lang="ts">
  import type { GroceryItem } from '@emilio/culinary'
  import Dialog from '$lib/components/Dialog.svelte'
  import { formatGrocerySources } from '$lib/recipes/grocery-sync'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'

  interface Props {
    open?: boolean
    items: readonly GroceryItem[]
  }

  let { open = $bindable(false), items }: Props = $props()

  let busyKey = $state<string | null>(null)
  let batchBusy = $state(false)
  let actionError = $state<string | null>(null)

  async function markItem(key: string, alreadyHave: boolean) {
    actionError = null
    busyKey = key
    try {
      await groceryListStore.setPantrySkipped(key, alreadyHave)
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update pantry staple.'
    } finally {
      busyKey = null
    }
  }

  async function markAll(alreadyHave: boolean) {
    if (items.length === 0) return
    actionError = null
    batchBusy = true
    try {
      await groceryListStore.setPantrySweepBatch(
        items.map((item) => ({ key: item.key, skipped: alreadyHave })),
      )
      open = false
    } catch (err) {
      actionError = err instanceof Error ? err.message : 'Could not update pantry staples.'
    } finally {
      batchBusy = false
    }
  }
  const displayItems = $derived(
    items.map((item) => ({
      item,
      sources: formatGrocerySources(item),
    })),
  )
</script>

<Dialog
  bind:open
  variant="modal"
  title="Quick Pantry Sweep"
  subtitle="Tap what you already have on hand"
>
  <div class="space-y-4">
    {#if actionError}
      <p
        role="alert"
        class="rounded-xl border border-copper-soft bg-copper-tint px-3.5 py-2.5 text-sm font-medium text-copper"
      >
        {actionError}
      </p>
    {/if}

    {#if displayItems.length === 0}
      <div class="rounded-2xl border border-sage-soft bg-sage-tint px-5 py-7 text-center">
        <p class="font-serif text-xl font-semibold text-heading">All staples checked</p>
        <p class="mt-1.5 text-sm text-muted">
          Items you already have are tucked into the "In pantry" section at the bottom of your list.
        </p>
        <button
          type="button"
          class="mt-5 min-h-[44px] rounded-full bg-copper px-6 text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
          onclick={() => (open = false)}
        >
          Back to List
        </button>
      </div>
    {:else}
      <p class="text-sm text-muted">
        {displayItems.length} {displayItems.length === 1 ? 'pantry staple' : 'pantry staples'} needed for this week's recipes.
      </p>

      <ul class="space-y-2.5">
        {#each displayItems as { item, sources } (item.key)}
          <li
            class="rounded-2xl border border-gold bg-elevated-card p-3.5"
          >
            <div class="space-y-3">
              <div class="min-w-0">
                <p class="text-sm leading-snug text-ink">
                  {#if item.amountText}
                    <span class="mr-1.5 font-medium tabular-nums text-muted">
                      {item.amountText}
                    </span>
                  {/if}
                  <strong class="font-semibold text-heading">{item.displayName}</strong>
                </p>
                {#if sources}
                  <p class="mt-0.5 truncate text-xs text-muted">{sources}</p>
                {/if}
              </div>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={batchBusy || busyKey === item.key}
                  class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sage-soft bg-sage-tint px-3 text-xs font-semibold text-sage transition-colors hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                  onclick={() => markItem(item.key, true)}
                >
                  <svg
                    class="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  <span>Already have</span>
                </button>

                <button
                  type="button"
                  disabled={batchBusy || busyKey === item.key}
                  class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-copper-soft bg-canvas px-3 text-xs font-semibold text-copper transition-colors hover:bg-copper-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
                  onclick={() => markItem(item.key, false)}
                >
                  <svg
                    class="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span>Need to buy</span>
                </button>
              </div>
            </div>
          </li>
        {/each}
      </ul>

      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-gold pt-4">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={batchBusy}
            class="min-h-[44px] rounded-full border border-sage-soft bg-canvas px-4 text-xs font-semibold text-sage transition-colors hover:bg-sage-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
            onclick={() => markAll(true)}
          >
            Have all ({items.length})
          </button>
          <button
            type="button"
            disabled={batchBusy}
            class="min-h-[44px] rounded-full border border-gold bg-canvas px-4 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:opacity-50"
            onclick={() => markAll(false)}
          >
            Buy all
          </button>
        </div>

        <button
          type="button"
          class="min-h-[44px] rounded-full bg-copper px-5 text-xs font-semibold text-[#faf5e8] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
          onclick={() => (open = false)}
        >
          Done
        </button>
      </div>
    {/if}
  </div>
</Dialog>
