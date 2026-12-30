<script lang="ts">
  import { getMealsBackend } from '$lib/firebase/client'
  import { memberVerdicts, VERDICTS, type Verdict } from '$lib/recipes/family-verdict'
  import { authStore } from '$lib/stores/auth.svelte'

  interface Props {
    recipeId: string
    reviews: unknown
  }

  let { recipeId, reviews }: Props = $props()

  let saving = $state<{ verdict: Verdict | null } | null>(null)
  let error = $state<string | null>(null)

  const everyone = $derived(memberVerdicts(reviews))
  const mine = $derived(
    saving ? saving.verdict : (everyone.find((v) => v.userId === authStore.user?.uid)?.verdict ?? null),
  )
  const others = $derived(everyone.filter((v) => v.userId !== authStore.user?.uid))

  async function answer(choice: Verdict) {
    const familyId = authStore.familyId
    if (!familyId || saving) return
    error = null
    saving = { verdict: mine === choice ? null : choice }
    try {
      await getMealsBackend().saveVerdict(familyId, recipeId, saving.verdict)
    } catch (err) {
      error = err instanceof Error ? err.message : 'Could not save your answer. Please try again.'
    } finally {
      saving = null
    }
  }
</script>

<section aria-labelledby="verdict-heading">
  <h2 id="verdict-heading" class="font-sans text-[16px] font-bold tracking-normal">
    What did you think?
  </h2>
  <div class="mt-2 flex flex-wrap gap-2">
    {#each VERDICTS as option (option.id)}
      <button
        type="button"
        class="chip"
        aria-pressed={mine === option.id}
        onclick={() => answer(option.id)}
      >
        {option.label}
      </button>
    {/each}
  </div>
  {#if others.length > 0}
    <p class="mt-2 text-[16px] text-muted">
      {others
        .map((o) => `${o.userName}: ${VERDICTS.find((v) => v.id === o.verdict)?.label}`)
        .join(' · ')}
    </p>
  {/if}
  {#if error}
    <p role="alert" class="mt-2 text-[16px] font-semibold text-heading">{error}</p>
  {/if}
</section>
