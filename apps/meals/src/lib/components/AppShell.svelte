<script lang="ts">
  import type { Snippet } from 'svelte'
  import { base } from '$app/paths'
  import { page } from '$app/state'
  import { settingsPanel } from '$lib/settings-panel.svelte'
  import { tabsFor } from '$lib/tabs'
  import Icon from './Icon.svelte'
  import SettingsDrawer from './SettingsDrawer.svelte'

  let { children }: { children: Snippet } = $props()

  // A recipe, its Edit page, the AI tests and the amount check have their own bar and use the whole screen.
  const isRecipe = $derived(
    page.url.pathname.startsWith(`${base}/recipes/`) ||
      page.url.pathname === `${base}/ai-test` ||
      page.url.pathname === `${base}/format-test` ||
      page.url.pathname === `${base}/amounts`,
  )
  const tabs = $derived(tabsFor(page.url.pathname))
</script>

{#if isRecipe}
  <div class="min-h-dvh bg-canvas text-ink">
    {@render children()}
  </div>
{:else}
  <div class="with-tabs min-h-dvh bg-canvas text-ink">
    {@render children()}

    <nav
      aria-label="Primary"
      class="fixed inset-x-0 bottom-0 z-20 border-t border-gold bg-canvas pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul class="grid grid-cols-3">
        {#each tabs as tab (tab.href)}
          <li>
            <a
              href={tab.href}
              aria-current={tab.open ? 'page' : undefined}
              class="flex h-[67px] flex-col items-center justify-center gap-px px-2 pt-1.5 text-[15px] leading-5 transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge {tab.open
                ? 'font-bold text-heading'
                : 'font-semibold text-muted hover:text-heading'}"
            >
              <Icon name={tab.icon} />
              <span>{tab.label}</span>
              <span
                class="mt-0.5 h-1 w-[34px] rounded-full {tab.open ? 'bg-heading' : ''}"
                aria-hidden="true"
              ></span>
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <SettingsDrawer bind:open={settingsPanel.open} />
  </div>
{/if}
