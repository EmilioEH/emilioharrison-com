<script lang="ts">
  import type { Snippet } from 'svelte'
  import {
    isPointerInsideRect,
    shouldLightDismissDialogClick,
    supportsNativeClosedBy,
  } from './dialog-helpers'

  interface Props {
    open?: boolean
    title: string
    subtitle?: string
    variant?: 'modal' | 'drawer'
    closedBy?: 'any' | 'closerequest' | 'none'
    onclose?: () => void
    children: Snippet
  }

  let {
    open = $bindable(false),
    title,
    subtitle,
    variant = 'modal',
    closedBy = 'any',
    onclose,
    children,
  }: Props = $props()

  const titleId = $props.id()
  let dialogEl: HTMLDialogElement | undefined = $state()
  let lastPointerDownInside: boolean | null = null

  $effect(() => {
    const el = dialogEl
    if (!el) return
    if (open && !el.open) {
      el.showModal()
    } else if (!open && el.open) {
      el.close()
    }
  })

  function handleClose() {
    if (dialogEl) {
      dialogEl.returnValue = ''
    }
    if (open) {
      open = false
    }
    onclose?.()
  }

  function handlePointerDown(event: PointerEvent) {
    if (!dialogEl || supportsNativeClosedBy()) return
    const rect = dialogEl.getBoundingClientRect()
    lastPointerDownInside = isPointerInsideRect(event.clientX, event.clientY, rect)
  }

  function handleClick(event: MouseEvent) {
    if (!dialogEl) return
    const startedInside = lastPointerDownInside
    lastPointerDownInside = null
    if (startedInside === true) return

    const shouldClose = shouldLightDismissDialogClick({
      hasNativeClosedBy: supportsNativeClosedBy(),
      closedBy,
      targetIsDialog: event.target === dialogEl,
      clientX: event.clientX,
      clientY: event.clientY,
      rect: dialogEl.getBoundingClientRect(),
    })

    if (shouldClose) {
      dialogEl.close()
    }
  }
</script>

<dialog
  bind:this={dialogEl}
  class="meals-dialog {variant === 'drawer' ? 'meals-dialog--drawer' : 'meals-dialog--modal'}"
  closedby={closedBy}
  aria-labelledby={titleId}
  onclose={handleClose}
  onpointerdown={handlePointerDown}
  onclick={handleClick}
>
  <div class="meals-dialog__panel bg-canvas text-ink">
    <header
      class="flex min-w-0 shrink-0 items-start justify-between gap-3 border-b border-gold px-4 py-4 sm:gap-4 sm:px-5"
    >
      <div class="min-w-0 flex-1">
        <h1 id={titleId} class="font-serif text-xl font-semibold leading-snug text-heading break-words">
          {title}
        </h1>
        {#if subtitle}
          <p class="mt-0.5 text-sm leading-snug text-muted break-words">{subtitle}</p>
        {/if}
      </div>
      <button
        type="button"
        class="-mr-2 -mt-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-heading focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        aria-label="Close"
        onclick={() => dialogEl?.close()}
      >
        <svg
          class="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
    </header>

    <div
      class="min-h-0 min-w-0 overflow-y-auto overflow-x-hidden px-4 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-5"
    >
      {@render children()}
    </div>
  </div>
</dialog>

<style>
  .meals-dialog {
    box-sizing: border-box;
    padding: 0;
    border: 1px solid var(--border-gold);
    background-color: var(--bg-canvas);
    color: var(--ink-body);
    box-shadow: 0 24px 60px -12px rgba(15, 36, 26, 0.28);
  }

  .meals-dialog[open] {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }

  .meals-dialog__panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    min-width: 0;
    min-height: 0;
    width: 100%;
    overflow: clip;
  }

  .meals-dialog::backdrop {
    background-color: rgba(15, 36, 26, 0.48);
    backdrop-filter: blur(2px);
  }

  .meals-dialog--modal {
    margin: auto;
    width: min(32rem, calc(100% - 1.5rem));
    max-width: calc(100% - 1.5rem);
    height: fit-content;
    max-height: calc(100dvh - 2rem);
    border-radius: 1rem;
    overflow: hidden;
  }

  .meals-dialog--modal > .meals-dialog__panel {
    max-height: calc(100dvh - 2rem - 2px);
  }

  .meals-dialog--drawer {
    margin: 0 0 0 auto;
    width: min(27rem, 100%);
    max-width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    border-top: 0;
    border-right: 0;
    border-bottom: 0;
    border-radius: 0;
    overflow: hidden;
  }

  .meals-dialog--drawer > .meals-dialog__panel {
    height: 100%;
    max-height: 100dvh;
  }

  @media (prefers-reduced-motion: no-preference) {
    .meals-dialog--drawer {
      transition:
        transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
        opacity 180ms ease,
        overlay 240ms allow-discrete,
        display 240ms allow-discrete;
      transform: translateX(100%);
      opacity: 0;
    }

    .meals-dialog--drawer[open] {
      transform: translateX(0);
      opacity: 1;
    }

    @starting-style {
      .meals-dialog--drawer[open] {
        transform: translateX(100%);
        opacity: 0;
      }
    }

    .meals-dialog--modal {
      transition:
        transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
        opacity 160ms ease,
        overlay 180ms allow-discrete,
        display 180ms allow-discrete;
      transform: translateY(8px) scale(0.985);
      opacity: 0;
    }

    .meals-dialog--modal[open] {
      transform: translateY(0) scale(1);
      opacity: 1;
    }

    @starting-style {
      .meals-dialog--modal[open] {
        transform: translateY(8px) scale(0.985);
        opacity: 0;
      }
    }
  }
</style>
