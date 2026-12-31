<script lang="ts">
  import type { Row } from '$lib/amount-check/amount-check.svelte'

  interface Props {
    row: Row
    disabled: boolean
    onpick: (isPicked: boolean) => void
    onphoto: () => void
  }

  let { row, disabled, onpick, onphoto }: Props = $props()

  const id = $props.id()
</script>

<!-- One amount that is wrong, picked unless somebody said "Leave it". -->
<li class="border-b border-gold py-3">
  <label class="flex cursor-pointer items-start gap-3">
    <input
      type="checkbox"
      class="mt-1 h-7 w-7 shrink-0 accent-[var(--bg-select)]"
      checked={row.isPicked}
      {disabled}
      aria-describedby={id}
      onchange={(event) => onpick(event.currentTarget.checked)}
    />
    <span class="min-w-0 flex-1 leading-snug">
      <span class="block break-words text-[16px] text-muted">{row.recipe.title}</span>
      <span class="block break-words text-[19px] font-bold text-heading">{row.food}</span>
      <span class="block break-words text-[19px]">{row.now} becomes <strong class="text-heading">{row.was}</strong></span>
    </span>
  </label>
  <div class="pl-10 leading-snug">
    <p {id} class="mt-1 break-words text-[16px]">
      {row.why}
      {#if row.choice === 'leave'}
        <strong class="mt-2 block rounded-xl border-[1.5px] border-warn-edge bg-warn px-3 py-2 font-normal">
          You said “Leave it” to this one, so it isn’t ticked.
        </strong>
      {/if}
    </p>
    {#if row.recipe.photos.length > 0}
      <button type="button" class="text-link" aria-label="See the photo of {row.recipe.title}" onclick={onphoto}>See its photo</button>
    {:else if row.recipe.sourceUrl}
      <a class="text-link" href={row.recipe.sourceUrl} target="_blank" rel="noopener noreferrer">Its web page</a>
    {/if}
  </div>
</li>
