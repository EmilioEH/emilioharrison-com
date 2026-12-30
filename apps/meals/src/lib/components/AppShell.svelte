<script lang="ts">
  import type { Snippet } from 'svelte'
  import { base } from '$app/paths'
  import { page } from '$app/state'
  import SettingsDrawer from './SettingsDrawer.svelte'

  interface Props {
    children: Snippet
  }

  let { children }: Props = $props()
  let settingsOpen = $state(false)

  const navItems = [
    { id: 'recipes', label: 'Recipes', href: `${base}/` },
    { id: 'plan', label: 'Plan', href: `${base}/plan` },
    { id: 'shop', label: 'Shop', href: `${base}/shop` },
  ] as const

  function isActive(id: (typeof navItems)[number]['id'], pathname: string): boolean {
    if (id === 'plan') return pathname === `${base}/plan` || pathname.startsWith(`${base}/plan/`)
    if (id === 'shop') return pathname === `${base}/shop` || pathname.startsWith(`${base}/shop/`)
    return (
      pathname === base ||
      pathname === `${base}/` ||
      pathname.startsWith(`${base}/recipes`)
    )
  }

  // The recipe page has its own bar (Back, Edit) and uses the whole screen for cooking.
  const isRecipePage = $derived(
    new RegExp(`^${base}/recipes/[^/]+/?$`).test(page.url.pathname),
  )

  const derivedNavItems = $derived(
    navItems.map((item) => ({
      ...item,
      active: isActive(item.id, page.url.pathname),
    })),
  )
</script>

{#if isRecipePage}
  <div class="min-h-dvh bg-canvas text-ink">
    {@render children()}
  </div>
{:else}
  <div class="flex min-h-dvh flex-col bg-canvas text-ink">
    <header
      class="sticky top-0 z-20 border-b-[3px] border-edge bg-bar pt-[env(safe-area-inset-top)] text-on-bar"
    >
      <div class="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <a
          href="{base}/"
          class="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg text-on-bar transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-edge"
        >
          <img
            src="{base}/icon-192.png"
            alt=""
            width="28"
            height="28"
            class="h-7 w-7 rounded-lg border border-gold object-cover"
          />
          <span class="font-serif text-[24px] font-semibold tracking-tight">Our Table</span>
        </a>

        <nav class="hidden items-center gap-1 md:flex" aria-label="Primary">
          {#each derivedNavItems as item (item.id)}
            <a
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              class="relative inline-flex min-h-[44px] items-center px-4 text-[16px] font-semibold text-on-bar transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-edge {item.active
                ? ''
                : 'opacity-80 hover:opacity-100'}"
            >
              {item.label}
              {#if item.active}
                <span
                  class="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-on-bar"
                  aria-hidden="true"
                ></span>
              {/if}
            </a>
          {/each}
        </nav>

        <button
          type="button"
          aria-label="Household Settings"
          aria-expanded={settingsOpen}
          class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-2.5 text-on-bar transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-edge"
          onclick={() => (settingsOpen = true)}
        >
          <svg
            class="h-6 w-6 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span class="hidden text-[16px] font-semibold sm:inline">Settings</span>
        </button>
      </div>
    </header>

    <main
      class="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 md:py-8 md:pb-12"
    >
      {@render children()}
    </main>

    <nav
      aria-label="Primary"
      class="fixed inset-x-0 bottom-0 z-20 border-t border-gold bg-canvas pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul class="grid grid-cols-3">
        {#each derivedNavItems as item (item.id)}
          <li>
            <a
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              class="flex min-h-[64px] flex-col items-center justify-center gap-0.5 px-2 pt-1 text-[15px] leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-edge {item.active
                ? 'font-bold text-heading'
                : 'font-semibold text-muted hover:text-heading'}"
            >
              {#if item.id === 'recipes'}
                <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                </svg>
              {:else if item.id === 'plan'}
                <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                  <line x1="16" x2="16" y1="2" y2="6" />
                  <line x1="8" x2="8" y1="2" y2="6" />
                  <line x1="3" x2="21" y1="10" y2="10" />
                </svg>
              {:else}
                <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m6 2 3 6" />
                  <path d="m18 2-3 6" />
                  <path d="M2 10h20l-2 9a2 2 0 0 1-2 1.5H6a2 2 0 0 1-2-1.5Z" />
                </svg>
              {/if}
              <span>{item.label}</span>
              <span
                class="h-1 w-[34px] rounded-full {item.active ? 'bg-heading' : ''}"
                aria-hidden="true"
              ></span>
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <SettingsDrawer bind:open={settingsOpen} />
  </div>
{/if}
