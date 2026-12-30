<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    left?: Snippet
    right?: Snippet
  }

  let { title, left, right }: Props = $props()
</script>

<!-- The green cover: a plain bar with one gold line, for screens with their own Back or Close. -->
<header
  class="sticky top-0 z-20 border-b-[3px] border-edge bg-bar pt-[env(safe-area-inset-top)] text-on-bar"
>
  <div class="mx-auto grid h-14 max-w-5xl grid-cols-[64px_minmax(0,1fr)_64px] items-center px-4 sm:px-6">
    <div class="topbar-side">{@render left?.()}</div>
    <p class="truncate px-1 text-center font-serif text-[21px] font-semibold tracking-[-0.01em]">
      {title}
    </p>
    <div class="topbar-side text-right">{@render right?.()}</div>
  </div>
</header>

<style lang="postcss">
  .topbar-side :global(a),
  .topbar-side :global(button) {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
    border-radius: 8px;
    font-size: 16px;
    font-weight: 700;
  }

  .topbar-side :global(:focus-visible) {
    outline: 3px solid var(--edge);
    outline-offset: 3px;
  }
</style>
