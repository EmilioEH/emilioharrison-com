<script lang="ts">
  import type { Snippet } from 'svelte'
  import { page } from '$app/state'
  import { settingsPanel } from '$lib/settings-panel.svelte'
  import { tabsFor } from '$lib/tabs'
  import Icon from './Icon.svelte'

  interface Props {
    title: string
    /** The one thing to do from the bar, such as "Add recipe". */
    action?: Snippet
  }

  let { title, action }: Props = $props()
  const tabs = $derived(tabsFor(page.url.pathname))
</script>

<!-- The green cover on Recipes, Plan and Shop. Wide screens get the tabs here too. -->
<header
  class="sticky top-0 z-20 border-b-[3px] border-edge bg-bar pt-[env(safe-area-inset-top)] text-on-bar"
>
  <div class="mx-auto flex h-[60px] max-w-5xl items-center gap-2 pl-4 pr-1.5 sm:pl-6 sm:pr-3.5">
    <h1 class="mr-auto text-[32px] font-semibold leading-none !text-on-bar">{title}</h1>

    <nav class="hidden items-center gap-1 md:flex" aria-label="Primary">
      {#each tabs as tab (tab.href)}
        <a
          href={tab.href}
          aria-current={tab.open ? 'page' : undefined}
          class="bar-button relative px-3.5 {tab.open ? '' : 'opacity-85 hover:opacity-100'}"
        >
          {tab.label}
          {#if tab.open}
            <span class="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-on-bar" aria-hidden="true"
            ></span>
          {/if}
        </a>
      {/each}
    </nav>

    {@render action?.()}

    <button
      type="button"
      aria-label="Settings"
      aria-expanded={settingsPanel.open}
      class="bar-button w-11 justify-center"
      onclick={() => (settingsPanel.open = true)}
    >
      <Icon name="settings" />
    </button>
  </div>
</header>
