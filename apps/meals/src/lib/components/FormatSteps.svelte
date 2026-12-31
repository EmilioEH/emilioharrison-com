<script lang="ts">
  import type { FormatPhaseView, TextPart } from '$lib/recipes/format-steps'

  interface Props {
    phases: FormatPhaseView[]
    isDone: (id: string) => boolean
    ontoggle: (id: string) => void
  }

  let { phases, isDone, ontoggle }: Props = $props()
</script>

{#snippet words(parts: TextPart[])}{#each parts as part, i (i)}{#if part.isTime}<b class="time">{part.text}</b>{:else}{part.text}{/if}{/each}{/snippet}

{#each phases as phase, phaseIndex (`${phaseIndex}-${phase.title}`)}
  <!-- A band on the side: work to do while something else is on the stove or in the oven. -->
  <div class={phase.during ? 'during' : ''}>
    <h3 class="phase">
      {phase.title}{#if phase.during}{' '}<span class="time shrink-0">{phase.during}</span>{/if}
    </h3>
    <ol start={phase.steps[0]?.number}>
      {#each phase.steps as step (step.id)}
        <li>
          <button type="button" aria-pressed={isDone(step.id)} class="step" onclick={() => ontoggle(step.id)}>
            <span class="number" aria-label="Step {step.number}">{step.number}</span>
            <span class="min-w-0 break-words">
              {#if step.when}<span class="block pb-0.5 text-[16px] font-semibold leading-snug text-sage">{step.when}</span>{/if}
              <span class="flex items-baseline justify-between gap-3 text-[20px] leading-[1.3]">
                <strong class="min-w-0">{step.action}</strong>
                {#if step.time}<b class="time max-w-[45%] shrink-0 text-right">{step.time}</b>{/if}
              </span>
              {#if step.uses.length > 0}
                <span class="uses">
                  {#each step.uses as use, i (i)}
                    <span class="font-bold text-heading">{use.amount}</span>
                    <span class="text-[15px] text-muted">{use.weight.replace(/ g$/, '\u00a0g')}</span>
                    <span class="min-w-0">
                      <strong>{use.name}</strong>{#if use.prep}<strong class="font-semibold">: {use.prep}</strong>{/if}
                    </span>
                  {/each}
                </span>
              {/if}
              {#if step.detail.length > 0}
                <span class="detail">{@render words(step.detail)}</span>
              {/if}
              {#if step.ownWords.length > 0}
                <span class="detail own">
                  <span class="block text-[15px] font-semibold text-muted">In the recipe’s own words</span>
                  {@render words(step.ownWords)}
                </span>
              {/if}
            </span>
          </button>
        </li>
      {/each}
    </ol>
  </div>
{/each}

<style lang="postcss">
  .phase {
    @apply flex items-baseline justify-between gap-3 border-b border-gold pb-1.5 pt-4 font-sans text-[17px] font-bold leading-snug tracking-normal text-heading;
  }

  .during {
    @apply -mx-4 mt-3.5 border-l-4 border-copper bg-soft pl-3 pr-4 sm:-mx-6 sm:pl-5 sm:pr-6;
    @apply min-[680px]:mx-0 min-[680px]:pr-4;
  }

  .during .phase {
    @apply border-edge pt-3;
  }

  .during li:last-child .step {
    @apply border-b-0;
  }

  .step {
    @apply grid min-h-[44px] w-full cursor-pointer grid-cols-[28px_minmax(0,1fr)] items-start gap-2.5 border-b border-gold py-3.5 text-left;
  }

  .step:focus-visible {
    outline: 3px solid var(--edge);
    outline-offset: -3px;
  }

  .step strong,
  .number {
    @apply font-bold text-heading;
  }

  .number {
    @apply text-right font-serif text-[23px] font-semibold leading-[1.15];
  }

  .time {
    @apply font-bold text-copper;
  }

  .uses {
    @apply grid items-baseline gap-x-2.5 gap-y-1.5 pb-0.5 pt-1.5 text-[18px] leading-[1.35];
    grid-template-columns: minmax(0, max-content) max-content minmax(0, 1fr);
  }

  .detail {
    @apply block pt-1 text-[17px] leading-[1.42];
  }

  .own {
    @apply mt-1.5 border-l-2 border-edge pl-2.5 pt-0;
  }

  .step[aria-pressed='true'] :global(*) {
    @apply font-normal text-muted line-through;
  }

  /* The lines under a crossed-off step only add noise. */
  .step[aria-pressed='true'] .uses,
  .step[aria-pressed='true'] .detail {
    display: none;
  }
</style>
