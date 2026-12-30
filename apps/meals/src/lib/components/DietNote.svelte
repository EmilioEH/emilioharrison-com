<script lang="ts">
  import { householdStore } from '$lib/stores/household.svelte'

  let { class: className = '' }: { class?: string } = $props()
</script>

<!-- Shown wherever diet labels appear, so a recipe without a label never reads as "safe". -->
{#if householdStore.dietaryExclusions.length > 0}
  <p class="text-[15px] leading-snug text-muted {className}">
    Diet labels can miss foods. If anyone has an allergy, always check the ingredients.
  </p>
{/if}
