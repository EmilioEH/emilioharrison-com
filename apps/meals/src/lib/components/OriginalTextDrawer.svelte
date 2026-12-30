<script lang="ts">
  import Dialog from './Dialog.svelte'

  interface Props {
    open?: boolean
    title: string
    sourceLabel?: string | null
    sourceUrl?: string | null
    originalText: string
  }

  let {
    open = $bindable(false),
    title,
    sourceLabel = null,
    sourceUrl = null,
    originalText,
  }: Props = $props()

  let copied = $state(false)

  $effect(() => {
    if (!open) copied = false
  })

  async function copyOriginal() {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(originalText)
      copied = true
      setTimeout(() => {
        copied = false
      }, 2000)
    } catch {
      // Ignore clipboard permission errors
    }
  }
</script>

<Dialog
  bind:open
  title="Original recipe"
  subtitle={sourceLabel ? `${title} · ${sourceLabel}` : title}
  variant="drawer"
>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      {#if sourceUrl}
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-semibold text-heading underline decoration-edge underline-offset-4"
        >
          <span>{sourceLabel || 'Open original source'}</span>
          <svg
            class="h-3.5 w-3.5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" x2="21" y1="14" y2="3" />
          </svg>
        </a>
      {:else if sourceLabel}
        <p class="text-[16px] text-muted">Source: {sourceLabel}</p>
      {:else}
        <p class="text-[16px] text-muted">As it was before formatting</p>
      {/if}

      <button
        type="button"
        class="inline-flex min-h-[44px] items-center rounded-full border border-gold bg-elevated px-3.5 text-[16px] font-medium text-heading transition-colors hover:bg-surface"
        onclick={copyOriginal}
      >
        {copied ? 'Copied' : 'Copy text'}
      </button>
    </div>

    <pre
      class="whitespace-pre-wrap break-words rounded-2xl border border-gold bg-elevated-card p-4 font-sans text-[18px] leading-relaxed text-ink"
    >{originalText || 'No original text recorded for this recipe.'}</pre>
  </div>
</Dialog>
