<script lang="ts">
  import Icon from './Icon.svelte'

  interface Props {
    value: string
    /** The last few searches, newest first. */
    recent: readonly string[]
    onsearch: (search: string) => void
    /** She pressed Search, or picked an earlier one. */
    onkeep: () => void
    onforget: () => void
  }

  let { value, recent, onsearch, onkeep, onforget }: Props = $props()

  let input: HTMLInputElement
  let open = $state(false)
  const showRecent = $derived(open && value === '' && recent.length > 0)

  /** Phones drop the keyboard, and the list with it, before a tap lands on something else. */
  const holdKeyboard = (event: MouseEvent) => event.preventDefault()

  function repeat(search: string) {
    onsearch(search)
    onkeep()
    // Puts the phone's keyboard away, so the recipes show
    input.blur()
  }
</script>

<div
  class="relative min-w-0 flex-1"
  onfocusout={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) open = false
  }}
>
  <label for="recipe-search" class="sr-only">Search recipes by name or ingredient</label>
  <input
    bind:this={input}
    id="recipe-search"
    type="search"
    enterkeyhint="search"
    autocomplete="off"
    placeholder="Search recipes"
    {value}
    oninput={(event) => {
      open = true
      onsearch(event.currentTarget.value)
    }}
    onfocus={() => (open = true)}
    onclick={() => (open = true)}
    onkeydown={(event) => {
      if (event.key === 'Enter') {
        onkeep()
        input.blur()
      } else if (event.key === 'Escape' && showRecent) {
        event.preventDefault()
        open = false
      }
    }}
    class="field pr-11 [&::-webkit-search-cancel-button]:hidden"
  />
  {#if value}
    <button
      type="button"
      aria-label="Clear the search"
      class="absolute right-0.5 top-0.5 inline-flex h-11 w-11 items-center justify-center rounded-xl text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge"
      onclick={() => onsearch('')}
    >
      <Icon name="close" class="h-5 w-5" />
    </button>
  {/if}

  {#if showRecent}
    <div
      role="group"
      aria-label="Recent searches"
      class="absolute inset-x-0 top-[calc(100%+6px)] z-20 rounded-[14px] border-[1.5px] border-edge bg-card px-3.5 shadow-lg"
    >
      <div class="flex items-center justify-between gap-3">
        <h2 class="part-title">Recent searches</h2>
        <button type="button" class="text-link" onmousedown={holdKeyboard} onclick={onforget}
          >Clear</button
        >
      </div>
      <ul>
        {#each recent as search (search)}
          <li class="border-t border-gold">
            <button
              type="button"
              class="block min-h-[48px] w-full truncate text-left text-[17px] text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge"
              onmousedown={holdKeyboard}
              onclick={() => repeat(search)}
            >
              {search}
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>
