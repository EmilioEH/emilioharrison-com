<script lang="ts" generics="T extends string">
  interface Props {
    label: string
    options: ReadonlyArray<{ value: T; label: string }>
    /** Null when none of them is chosen. */
    value: T | null
    onchoose: (value: T) => void
  }

  let { label, options, value, onchoose }: Props = $props()
</script>

<div
  role="group"
  aria-label={label}
  class="grid auto-cols-fr grid-flow-col overflow-hidden rounded-[14px] border-[1.5px] border-heading"
>
  {#each options as option (option.value)}
    <button
      type="button"
      aria-pressed={value === option.value}
      class="min-h-[45px] px-1.5 text-[16px] font-bold leading-tight transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-4px] focus-visible:outline-edge {value ===
      option.value
        ? 'bg-select text-on-select'
        : 'text-heading hover:bg-soft'}"
      onclick={() => onchoose(option.value)}
    >
      {option.label}
    </button>
  {/each}
</div>
