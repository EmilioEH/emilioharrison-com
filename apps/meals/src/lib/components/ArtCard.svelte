<script lang="ts">
  import type { Snippet } from 'svelte'
  import { base } from '$app/paths'

  interface Props {
    title: string
    text: string
    children?: Snippet
  }

  let { title, text, children }: Props = $props()
</script>

<!-- The painted border from the app's icon. It shows only where there is nothing else to look at. -->
<section
  class="mx-auto max-w-lg overflow-hidden rounded-[20px] border-[1.5px] border-edge bg-card text-center"
>
  <img
    src="{base}/art-herbs.webp"
    alt=""
    width="1100"
    height="243"
    class="h-[136px] w-full object-cover min-[680px]:h-[150px]"
  />
  <div class="px-5 pb-[22px] pt-5">
    <h2 class="text-[29px] font-semibold leading-tight">{title}</h2>
    <p class="mx-auto mt-2 max-w-sm text-balance text-[18px] leading-snug text-muted">{text}</p>
    {#if children}
      <div class="mt-5 grid gap-2.5">{@render children()}</div>
    {/if}
  </div>
</section>
