<script lang="ts">
  import { savePinnedNote } from '$lib/recipes/recipe-mutations'
  import { authStore } from '$lib/stores/auth.svelte'

  interface Props {
    recipeId: string
    note: string
  }

  let { recipeId, note }: Props = $props()

  let editing = $state(false)
  let draft = $state('')
  let saving = $state(false)
  let error = $state<string | null>(null)
  let field = $state<HTMLTextAreaElement | undefined>(undefined)

  $effect(() => {
    if (editing) field?.focus()
  })

  function edit() {
    draft = note
    error = null
    editing = true
  }

  async function save() {
    const familyId = authStore.familyId
    if (!familyId) return
    if (draft.trim() === note.trim()) {
      editing = false
      return
    }
    saving = true
    error = null
    try {
      await savePinnedNote({ familyId, recipeId, pinnedNote: draft })
      editing = false
    } catch (err) {
      error = err instanceof Error ? err.message : 'Could not save the note. Please try again.'
    } finally {
      saving = false
    }
  }
</script>

{#if editing}
  <form
    class="space-y-2"
    onsubmit={(event) => {
      event.preventDefault()
      void save()
    }}
  >
    <label for="family-note" class="block text-[16px] font-bold text-heading">Family note</label>
    <textarea
      id="family-note"
      bind:this={field}
      bind:value={draft}
      rows="3"
      maxlength="2000"
      placeholder="Something to remember next time"
      class="w-full rounded-[14px] border-[1.5px] border-edge bg-card px-[13px] py-[11px] text-[18px] leading-[1.42] text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
    ></textarea>
    {#if error}
      <p role="alert" class="text-[16px] font-semibold text-heading">{error}</p>
    {/if}
    <div class="flex gap-2">
      <button type="submit" class="btn-second flex-1" disabled={saving}>
        {saving ? 'Saving…' : 'Save note'}
      </button>
      <button type="button" class="text-link px-3" onclick={() => (editing = false)}>Cancel</button>
    </div>
  </form>
{:else if note}
  <section aria-label="Family note" class="border-l-[3px] border-edge pl-3.5">
    <div class="flex items-center justify-between gap-3">
      <h2 class="font-sans text-[16px] font-bold tracking-normal">Family note</h2>
      <button type="button" class="text-link" aria-label="Change the family note" onclick={edit}>
        Change
      </button>
    </div>
    <p class="whitespace-pre-wrap break-words text-[18px] leading-[1.45]">{note}</p>
  </section>
{:else}
  <button type="button" class="text-link" onclick={edit}>Add a family note</button>
{/if}
