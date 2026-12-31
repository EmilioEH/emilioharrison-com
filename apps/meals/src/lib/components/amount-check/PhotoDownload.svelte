<script lang="ts">
  import { onDestroy } from 'svelte'
  import type { Row } from '$lib/amount-check/amount-check.svelte'
  import { count } from '$lib/amount-check/list-text'
  import type { Fix } from '$lib/amount-check/types'
  import { keepScreenOn } from '$lib/keep-screen-on'

  interface Props {
    rows: Row[]
    fixes: Fix[]
    unread: Array<{ title: string; line: string }>
  }

  let { rows, fixes, unread }: Props = $props()

  let progress = $state<{ done: number; total: number } | null>(null)
  let ready = $state<{ files: Array<{ name: string; url: string; size: string }>; photos: number; missing: string[] } | null>(null)
  let hasFailed = $state(false)
  $effect(() => (progress ? keepScreenOn() : undefined))

  const recipes = $derived([...new Map(rows.map(({ recipe }) => [recipe.id, recipe])).values()])
  const photos = $derived(recipes.reduce((sum, recipe) => sum + recipe.photos.length, 0))
  const without = $derived(recipes.filter((recipe) => recipe.photos.length === 0).length)

  const letGo = () => ready?.files.forEach(({ url }) => URL.revokeObjectURL(url))
  onDestroy(letGo)

  async function download() {
    letGo()
    ready = null
    hasFailed = false
    progress = { done: 0, total: photos }
    try {
      const { makePhotoPack } = await import('$lib/amount-check/photo-pack')
      const pack = await makePhotoPack({ rows, fixes, unread }, (done, total) => (progress = { done, total }))
      const files = pack.files.map(({ name, blob }) => ({
        name,
        url: URL.createObjectURL(blob),
        size: `${Math.max(1, Math.round(blob.size / 1024 / 1024))} MB`,
      }))
      ready = { ...pack, files }
      // With more than one, the phone would ask before it saves the second by itself.
      if (files.length === 1) save(files[0])
    } catch (err) {
      console.error('Could not make the photo file:', err)
      hasFailed = true
    }
    progress = null
  }

  function save({ name, url }: { name: string; url: string }) {
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
</script>

<section aria-labelledby="download" class="mt-6 rounded-2xl border-[1.5px] border-edge bg-card p-4">
  <h2 id="download" class="text-[24px] font-semibold leading-tight">Send the photos to Claude</h2>
  <p class="mt-2 text-[17px] leading-snug">
    This saves the {count(photos, 'page photo')} of {count(recipes.length - without, 'recipe')} and a list of the
    {count(rows.length, 'amount')} as one file. Then send that file to Claude in your chat.
  </p>

  {#if progress}
    <p role="status" class="mt-3 text-[17px] font-semibold leading-snug text-heading">
      Getting the photos: {progress.done} of {progress.total}. Keep this page open.
    </p>
  {:else}
    <button type="button" class="{ready ? 'btn-second' : 'btn-main'} mt-3 w-full min-[680px]:w-auto" onclick={download}>
      {ready ? 'Get the photos again' : 'Download the photos'}
    </button>
  {/if}

  {#if ready}
    <div role="status" class="mt-3 text-[17px] leading-snug">
      {#if ready.files.length === 1}
        <p>
          <strong class="text-heading">{ready.files[0].name}</strong> is saved, with {count(ready.photos, 'photo')} in it
          ({ready.files[0].size}). It’s in Downloads on your phone.
        </p>
      {:else}
        <p>The photos don’t fit in one file. Save all {ready.files.length}, and send them all.</p>
      {/if}
      {#each ready.files as file (file.name)}
        <a class="text-link mr-5" href={file.url} download={file.name}>
          {ready.files.length === 1 ? 'Nothing saved? Save it again' : `Save ${file.name} (${file.size})`}
        </a>
      {/each}
      {#if ready.missing.length > 0}
        <p class="alert-box mt-2">
          Some photos could not be fetched: {ready.missing.join(', ')}. Press the button again, or send it without them.
        </p>
      {/if}
    </div>
  {:else if hasFailed}
    <p role="alert" class="alert-box mt-3">Your phone could not make the file. Close other apps and try again.</p>
  {/if}

  <p class="mt-2 text-[16px] leading-snug text-muted">
    It’s free and changes no recipe.
    {#if without > 0}
      {count(without, 'recipe has', 'recipes have')} no page photo. The list has {without === 1 ? 'its' : 'their'} web page, if there is one.
    {/if}
  </p>
</section>
