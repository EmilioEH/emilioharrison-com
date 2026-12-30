<script lang="ts">
  import { base } from '$app/paths'
  import { authStore } from '$lib/stores/auth.svelte'
</script>

<div class="flex min-h-dvh flex-col bg-canvas text-ink min-[680px]:items-center min-[680px]:justify-center">
  <main
    class="w-full overflow-hidden min-[680px]:max-w-md min-[680px]:rounded-[22px] min-[680px]:border-[1.5px] min-[680px]:border-edge"
  >
    <img
      src="{base}/art-cover.webp"
      alt=""
      width="1000"
      height="1000"
      class="block max-h-[52dvh] w-full border-b-[3px] border-edge object-cover"
    />
    <div class="px-7 pb-10 pt-9 text-center">
      <h1 class="text-[46px] font-semibold leading-[1.1]">Our Table</h1>
      <p class="mt-2.5 text-[19px] leading-snug text-muted">Your family’s recipes and dinners</p>
      {#if authStore.error}
        <p role="alert" class="alert-box mt-5 text-left">{authStore.error}</p>
      {/if}
      <button
        type="button"
        class="btn-main mt-9 w-full"
        disabled={authStore.loading}
        onclick={() => authStore.signInWithGoogle()}
      >
        {authStore.loading ? 'Signing in…' : 'Sign in with Google'}
      </button>
    </div>
  </main>
</div>
