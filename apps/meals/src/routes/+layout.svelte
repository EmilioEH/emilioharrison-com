<script lang="ts">
  import '../app.css'
  import { untrack } from 'svelte'
  import { afterNavigate } from '$app/navigation'
  import { base } from '$app/paths'
  import AppShell from '$lib/components/AppShell.svelte'
  import SignInView from '$lib/components/SignInView.svelte'
  import { rememberWayBack } from '$lib/recipes/way-back.svelte'
  import { configureFirebase, setRuntimeTestMode } from '$lib/firebase/client'
  import { authStore } from '$lib/stores/auth.svelte'
  import { groceryListStore } from '$lib/stores/grocery-list.svelte'
  import { householdStore } from '$lib/stores/household.svelte'
  import { recipeIndexStore } from '$lib/stores/recipe-index.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

  let { data, children } = $props()

  afterNavigate(({ from, to }) => rememberWayBack(from?.url, to?.url))

  // Apply persisted color-scheme preference and listen for system/storage updates.
  $effect(() => {
    return themeStore.init()
  })

  // Sync server session cookie with Firebase Auth custom token (or test-mode identity).
  // Read only primitive route-load values as reactive dependencies so authStore state
  // updates (`ready`, `error`, `user`) inside initFromSession never re-trigger this effect.
  $effect(() => {
    const testMode = data.testMode
    const fbConfig = data.firebaseConfig
    const uid = data.session?.uid ?? null
    const email = data.session?.email
    const name = data.session?.name

    untrack(() => {
      if (testMode) {
        setRuntimeTestMode(true)
      }
      configureFirebase(fbConfig)
      void authStore.initFromSession(uid ? { uid, email, name } : null)
    })
  })

  // Gate all Firestore onSnapshot listeners strictly behind authenticated authStore.ready.
  $effect(() => {
    const activeFamilyId =
      authStore.ready && authStore.user && authStore.familyId ? authStore.familyId : null

    untrack(() => {
      if (!activeFamilyId) {
        householdStore.reset()
        recipeIndexStore.reset()
        weeklyPlanStore.reset()
        groceryListStore.reset()
        return
      }

      householdStore.bind(activeFamilyId)
      recipeIndexStore.bind(activeFamilyId)
      weeklyPlanStore.bind(activeFamilyId)
      groceryListStore.bind(activeFamilyId, weeklyPlanStore.weekStartDate)
    })
  })

  // Keep grocery list subscription aligned when switching planned weeks.
  $effect(() => {
    const activeFamilyId =
      authStore.ready && authStore.user && authStore.familyId ? authStore.familyId : null
    const weekStart = weeklyPlanStore.weekStartDate
    if (!activeFamilyId) return
    untrack(() => {
      groceryListStore.setWeek(weekStart)
    })
  })
</script>

<svelte:head>
  <title>Our Table</title>
</svelte:head>

{#if !data.session && !authStore.user}
  <SignInView />
{:else if !authStore.ready}
  <main class="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
    <img
      src="{base}/icon-192.png"
      alt=""
      width="48"
      height="48"
      class="h-12 w-12 rounded-xl border border-gold object-cover opacity-90"
    />
    <p class="mt-4 font-serif text-lg text-heading">Opening your kitchen book…</p>
  </main>
{:else if !authStore.user}
  <SignInView />
{:else if !authStore.familyId}
  <main class="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
    <div class="w-full rounded-2xl border border-gold bg-elevated-card px-7 py-9">
      <h1 class="font-serif text-2xl font-semibold text-heading">No household linked</h1>
      <p class="mt-2 text-sm text-muted">
        This account is not yet attached to a household cookbook. Ask an organizer to invite you or sign out and switch accounts.
      </p>
      <button
        type="button"
        class="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full border border-copper-soft bg-canvas px-5 text-sm font-medium text-copper transition-colors hover:bg-surface"
        onclick={() => authStore.signOut()}
      >
        Sign out
      </button>
    </div>
  </main>
{:else}
  <AppShell>
    {@render children()}
  </AppShell>
{/if}
