<script lang="ts">
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import {
    isPointerInsideRect,
    shouldLightDismissDialogClick,
    supportsNativeClosedBy,
  } from './dialog-helpers'

  interface Props {
    open?: boolean
    title: string
    subtitle?: string
    /** A full screen with its own green bar, a sheet from the bottom, or a panel from the side. */
    variant?: 'screen' | 'sheet' | 'drawer'
    closedBy?: 'any' | 'closerequest' | 'none'
    onclose?: () => void
    children: Snippet
    /** On a screen: what sits at the right of the bar, such as "Clear". */
    right?: Snippet
    /** Stays at the bottom while the rest scrolls. */
    footer?: Snippet
  }

  let {
    open = $bindable(false),
    title,
    subtitle,
    variant = 'screen',
    closedBy = 'any',
    onclose,
    children,
    right,
    footer,
  }: Props = $props()

  const titleId = $props.id()
  let dialogEl: HTMLDialogElement | undefined = $state()
  let lastPointerDownInside: boolean | null = null

  $effect(() => {
    const el = dialogEl
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      // The browser would start on the first button and draw a ring around it.
      el.focus()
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
  tabindex="-1"
  class="meals-dialog meals-dialog--{variant}"
  closedby={closedBy}
  aria-labelledby={titleId}
  onclose={handleClose}
  onpointerdown={handlePointerDown}
  onclick={handleClick}
>
  <div class={['meals-dialog__panel bg-canvas text-ink', { 'has-footer': footer }]}>
    {#if variant === 'screen'}
      <header
        class="grid grid-cols-[72px_minmax(0,1fr)_72px] items-center border-b-[3px] border-edge bg-bar px-4 pt-[env(safe-area-inset-top)] text-on-bar"
      >
        <button type="button" class="bar-button justify-self-start" onclick={() => dialogEl?.close()}>
          Close
        </button>
        <h1
          id={titleId}
          class="h-14 truncate px-1 text-center text-[21px] font-semibold leading-[3.5rem] !text-on-bar"
        >
          {title}
        </h1>
        <div class="justify-self-end">{@render right?.()}</div>
      </header>
    {:else if variant === 'sheet'}
      <header class="px-4 pb-1 pt-5 sm:px-5">
        <h1 id={titleId} class="break-words text-[25px] font-semibold leading-[1.18]">{title}</h1>
        {#if subtitle}
          <p class="mt-1 text-[16px] leading-snug text-muted">{subtitle}</p>
        {/if}
      </header>
    {:else}
      <header
        class="flex min-w-0 items-start justify-between gap-3 border-b border-gold px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))] sm:px-5"
      >
        <div class="min-w-0 flex-1">
          <h1 id={titleId} class="break-words text-[24px] font-semibold leading-snug">{title}</h1>
          {#if subtitle}
            <p class="mt-0.5 break-words text-[16px] leading-snug text-muted">{subtitle}</p>
          {/if}
        </div>
        <button
          type="button"
          class="-mr-2 -mt-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-heading transition-colors hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"
          aria-label="Close"
          onclick={() => dialogEl?.close()}
        >
          <Icon name="close" />
        </button>
      </header>
    {/if}

    <div
      class="min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain px-4 pt-4 sm:px-5 {footer
        ? 'pb-5'
        : 'pb-[calc(1.25rem+env(safe-area-inset-bottom))]'}"
    >
      {@render children()}
    </div>

    {#if footer}
      <footer
        class="border-t border-gold bg-canvas px-4 pb-[calc(0.8rem+env(safe-area-inset-bottom))] pt-3 sm:px-5"
      >
        {@render footer()}
      </footer>
    {/if}
  </div>
</dialog>

<style>
  .meals-dialog {
    box-sizing: border-box;
    padding: 0;
    border: 0;
    background-color: var(--bg-canvas);
    color: var(--ink-body);
    overflow: hidden;
    outline: none;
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

  .meals-dialog__panel.has-footer {
    grid-template-rows: auto minmax(0, 1fr) auto;
  }

  .meals-dialog::backdrop {
    background-color: rgba(6, 18, 12, 0.66);
  }

  .meals-dialog--screen {
    margin: 0;
    width: 100%;
    max-width: 100%;
    height: 100dvh;
    max-height: 100dvh;
  }

  /* Held by its bottom edge only: Safari stretches a dialog that is held at the top too. */
  .meals-dialog--sheet {
    inset: auto 0 0;
    margin: 0;
    width: 100%;
    max-width: 100%;
    height: auto;
    max-height: calc(100dvh - 3rem);
    border-top: 3px solid var(--edge);
    border-radius: 22px 22px 0 0;
  }

  .meals-dialog--sheet > .meals-dialog__panel {
    max-height: calc(100dvh - 3rem - 3px);
  }

  /* An unfolded phone or a tablet has room to show both as a card in the middle. */
  @media (min-width: 680px) {
    .meals-dialog--screen,
    .meals-dialog--sheet {
      margin: auto;
      width: 35rem;
      border: 1.5px solid var(--edge);
      border-radius: 22px;
    }

    .meals-dialog--sheet {
      inset: 50% auto auto 50%;
      margin: 0;
      translate: -50% -50%;
    }

    .meals-dialog--screen {
      height: min(50rem, calc(100dvh - 3rem));
    }
  }

  .meals-dialog--drawer {
    margin: 0 0 0 auto;
    width: min(27rem, 100%);
    max-width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    border-left: 1.5px solid var(--edge);
  }

  @media (max-width: 27rem) {
    .meals-dialog--drawer {
      border-left: 0;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .meals-dialog {
      transition:
        transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
        opacity 180ms ease,
        overlay 220ms allow-discrete,
        display 220ms allow-discrete;
      opacity: 0;
    }

    .meals-dialog--drawer {
      transform: translateX(100%);
    }

    .meals-dialog--sheet {
      transform: translateY(40%);
    }

    .meals-dialog--screen {
      transform: translateY(12px);
    }

    .meals-dialog[open] {
      transform: none;
      opacity: 1;
    }

    @starting-style {
      .meals-dialog[open] {
        opacity: 0;
      }

      .meals-dialog--drawer[open] {
        transform: translateX(100%);
      }

      .meals-dialog--sheet[open] {
        transform: translateY(40%);
      }

      .meals-dialog--screen[open] {
        transform: translateY(12px);
      }
    }
  }
</style>
