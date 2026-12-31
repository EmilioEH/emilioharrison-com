<script lang="ts">
  import type { CookingLayout } from '@emilio/culinary'
  import type { SlotView } from '$lib/model-test/types'
  import { buildCookingPhases } from '$lib/recipes/cooking-steps'
  import { formatMinutesLabel, toRenderableRecipe } from '$lib/recipes/recipe-view-model'

  interface Props {
    version: SlotView
    title: string
    original: string
  }

  let { version, title, original }: Props = $props()

  // The same code that draws a recipe in the app, so the test shows what she would really see.
  const shown = $derived.by(() => {
    if (!version.layout) return null
    const recipe = {
      id: 'ai-test',
      title,
      sourceText: original,
      cookingLayout: version.layout as CookingLayout,
    }
    const view = toRenderableRecipe(recipe)
    return { view, phases: buildCookingPhases(view, recipe) }
  })

  const facts = $derived(
    shown
      ? [
          shown.view.activeMinutes && `Hands-on ${formatMinutesLabel(shown.view.activeMinutes)}`,
          shown.view.totalMinutes && `Total ${formatMinutesLabel(shown.view.totalMinutes)}`,
          shown.view.baseServings && `Serves ${shown.view.baseServings}`,
        ].filter(Boolean)
      : [],
  )

  const aisles = $derived.by(() => {
    const groups = new Map<string, NonNullable<SlotView['rows']>>()
    for (const row of version.rows ?? []) groups.set(row.aisle, [...(groups.get(row.aisle) ?? []), row])
    return [...groups]
  })
</script>

{#if version.status === 'failed'}
  <div class="alert-box my-5">
    This AI gave no usable answer here. In the app you would see an error and could try again.
  </div>
{:else if shown}
  {#if facts.length > 0}
    <p class="border-b border-gold py-2.5 text-[16px] text-muted">{facts.join(' · ')}</p>
  {/if}
  <div class="min-[680px]:grid min-[680px]:grid-cols-[minmax(250px,38%)_minmax(0,1fr)] min-[680px]:gap-8">
    <section aria-label="Ingredients">
      <h2 class="section-title">Ingredients</h2>
      {#each shown.view.ingredientGroups as group, index (index)}
        {#if shown.view.ingredientGroups.length > 1}<h3 class="part-heading">{group.label}</h3>{/if}
        <ul>
          {#each group.items as item (item.id)}
            <li class="grid grid-cols-[84px_minmax(0,1fr)] gap-3 border-b border-gold py-2.5 text-[18px] leading-[1.35]">
              <span class="text-right">{item.amountText}</span>
              <span class="min-w-0 break-words">
                <strong class="text-heading">{item.name}</strong>{#if item.prep}<span class="aside">, {item.prep}</span>{/if}{#if item.note}<span class="aside">{' '}({item.note})</span>{/if}{#if item.isOptional}<span class="aside">{' '}(optional)</span>{/if}
              </span>
            </li>
          {/each}
        </ul>
      {/each}
      {#if shown.view.equipment.length > 0}
        <p class="py-3 text-[16px] leading-snug text-muted">
          <span class="font-bold text-heading">Pans and tools:</span>
          {shown.view.equipment.join(', ')}
        </p>
      {/if}
    </section>

    <section aria-label="Instructions">
      <h2 class="section-title">Instructions</h2>
      {#each shown.phases as phase, index (index)}
        {#if phase.title}<h3 class="part-heading">{phase.title}</h3>{/if}
        <ol start={phase.steps[0]?.number}>
          {#each phase.steps as step (step.id)}
            <li class="grid grid-cols-[26px_minmax(0,1fr)] gap-3 border-b border-gold py-3.5">
              <span
                class="text-right font-serif text-[23px] font-semibold leading-[1.25] text-heading"
                aria-hidden="true">{step.number}</span
              >
              <div class="min-w-0 break-words">
                <p class="text-[19px] leading-[1.48]">
                  {#if step.opening}<strong class="text-heading">{step.opening}</strong>{/if}{#each step.segments as segment, i (i)}{#if segment.type === 'amount'}<b class="font-bold">{segment.value}</b>{:else}{segment.value}{/if}{/each}
                </p>
                {#if step.tip}<p class="aside mt-1.5 leading-snug">{step.tip}</p>{/if}
                {#if step.ingredients.length > 0}
                  <p class="mt-2.5 flex flex-wrap gap-x-[5px] gap-y-1.5">
                    {#each step.ingredients as item (item.id)}
                      <span class="rounded-[17px] border border-gold bg-soft px-[11px] py-1 text-[16px] leading-[1.4]"
                        >{item.amount} <strong class="text-heading">{item.name}</strong></span
                      >
                    {/each}
                  </p>
                {/if}
              </div>
            </li>
          {/each}
        </ol>
      {/each}
    </section>
  </div>
{:else if version.rows}
  {#each aisles as [aisle, rows] (aisle)}
    <h2 class="part-heading">{aisle}</h2>
    <ul>
      {#each rows as row, index (index)}
        <li class="flex justify-between gap-4 border-b border-gold py-2.5 text-[18px] leading-[1.35]">
          <strong class="min-w-0 break-words text-heading">{row.name}</strong>
          <span class="shrink-0">{row.amount}</span>
        </li>
      {/each}
    </ul>
  {/each}
{:else}
  <p role="status" class="py-10 text-center text-[18px] text-muted">This version is still being made…</p>
{/if}

<style lang="postcss">
  .section-title {
    @apply border-b-[1.5px] border-edge pb-2 pt-[18px] text-[26px] font-semibold leading-[1.2];
  }

  .part-heading {
    @apply border-b border-gold pb-1.5 pt-4 font-sans text-[16px] font-bold leading-snug tracking-normal;
  }

  .aside {
    @apply text-[16px] text-muted;
  }
</style>
