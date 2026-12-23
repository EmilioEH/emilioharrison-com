<script lang="ts">
  import { base } from '$app/paths'
  import { authStore } from '$lib/stores/auth.svelte'
</script>

<main class="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 py-12">
  <div class="w-full rounded-2xl border border-gold bg-elevated-card px-7 py-10 text-center shadow-sm">
    <div class="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-gold bg-canvas shadow-sm">
      <img
        src="{base}/icon-192.png"
        alt="Our Table botanical cookbook emblem"
        width="64"
        height="64"
        class="h-full w-full object-cover"
      />
    </div>

    <p class="mt-5 font-sans text-xs font-medium uppercase tracking-[0.2em] text-sage">
      Household Cookbook
    </p>
    <h1 class="mt-2 font-serif text-3xl font-semibold tracking-tight text-heading">
      Our Table
    </h1>
    <p class="mt-3 text-sm leading-relaxed text-muted">
      Weekly menus, heirloom recipes, and shared market lists for the kitchen.
    </p>

    {#if authStore.error}
      <p
        role="alert"
        class="mt-5 rounded-lg border border-copper-soft bg-canvas px-3.5 py-2.5 text-left text-sm text-copper"
      >
        {authStore.error}
      </p>
    {/if}

    <button
      type="button"
      class="mt-7 inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-full bg-copper px-5 py-2.5 font-sans text-sm font-semibold text-[#faf5e8] transition-opacity hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-not-allowed disabled:opacity-60"
      disabled={authStore.loading}
      onclick={() => authStore.signInWithGoogle()}
    >
      <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.44-1.69 4.22-5.27 4.22-3.17 0-5.76-2.62-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4 14.69 3.1 12.17 3.1 7.21 3.1 3.2 7.12 3.2 12.08s4.01 8.98 8.97 8.98c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.19Z"
        />
      </svg>
      <span>{authStore.loading ? 'Signing in…' : 'Sign in with Google'}</span>
    </button>
  </div>
</main>
