<script lang="ts">
  interface Props {
    open?: boolean
    images: string[]
    index?: number
    title: string
    /** Called with the address of a photo that couldn't be loaded. */
    onfail?: (url: string) => void
  }

  let { open = $bindable(false), images, index = $bindable(0), title, onfail }: Props = $props()

  const SWIPE_MIN_PX = 50
  const MAX_ZOOM = 4
  const DOUBLE_TAP_ZOOM = 2.25
  const DOUBLE_TAP_MS = 300

  let dialogEl: HTMLDialogElement | undefined = $state()
  let stageEl: HTMLDivElement | undefined = $state()
  let closeBtnEl: HTMLButtonElement | undefined = $state()

  let scale = $state(1)
  let offsetX = $state(0)
  let offsetY = $state(0)
  let isDragging = $state(false)

  let lastDragStart = { x: 0, y: 0 }
  let activePointerId: number | null = null
  let dragMoved = false
  let lastPinchDist: number | null = null
  let pinchStartScale = 1
  let swipeStart: { x: number; y: number } | null = null
  let swallowNextClick = false
  let lastTapAt = 0
  let lastTouchZoomToggle = 0

  const currentIndex = $derived(
    images.length > 0 ? Math.min(Math.max(index, 0), images.length - 1) : 0,
  )
  const currentSrc = $derived(images[currentIndex] ?? null)
  const hasMultiple = $derived(images.length > 1)

  function resetZoom() {
    scale = 1
    offsetX = 0
    offsetY = 0
    isDragging = false
    activePointerId = null
    dragMoved = false
    lastPinchDist = null
    pinchStartScale = 1
  }

  $effect(() => {
    const el = dialogEl
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      closeBtnEl?.focus()
    } else if (!open && el.open) {
      el.close()
    }
  })

  // Reset zoom and pan whenever the viewer opens/closes or the active photo changes.
  $effect(() => {
    void open
    void currentIndex
    resetZoom()
  })

  function showPrev() {
    if (!hasMultiple) return
    index = (currentIndex - 1 + images.length) % images.length
  }

  function showNext() {
    if (!hasMultiple) return
    index = (currentIndex + 1) % images.length
  }

  function handleClose() {
    if (dialogEl) {
      dialogEl.returnValue = ''
    }
    if (open) {
      open = false
    }
    resetZoom()
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      showPrev()
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      showNext()
    }
  }

  function toggleZoom() {
    if (scale > 1) {
      resetZoom()
    } else {
      scale = DOUBLE_TAP_ZOOM
      offsetX = 0
      offsetY = 0
    }
  }

  function handleStageClick(event: MouseEvent) {
    if (swallowNextClick) {
      swallowNextClick = false
      return
    }
    if (event.target === stageEl) {
      dialogEl?.close()
    }
  }

  function capturePointer(el: Element, pointerId: number) {
    try {
      el.setPointerCapture?.(pointerId)
    } catch {
      // Pointer may already be released after pointercancel; drag still degrades safely.
    }
  }

  function releasePointer(el: Element, pointerId: number) {
    try {
      el.releasePointerCapture?.(pointerId)
    } catch {
      // Already released or never captured.
    }
  }

  function handlePointerDown(event: PointerEvent) {
    if (scale <= 1 || event.pointerType === 'touch') return
    isDragging = true
    activePointerId = event.pointerId
    dragMoved = false
    lastDragStart = { x: event.clientX - offsetX, y: event.clientY - offsetY }
    capturePointer(event.currentTarget as Element, event.pointerId)
  }

  function handlePointerMove(event: PointerEvent) {
    if (!isDragging || activePointerId !== event.pointerId || scale <= 1) return
    event.preventDefault()
    dragMoved = true
    offsetX = event.clientX - lastDragStart.x
    offsetY = event.clientY - lastDragStart.y
  }

  function handlePointerUp(event: PointerEvent) {
    if (activePointerId !== event.pointerId) return
    if (dragMoved) {
      swallowNextClick = true
    }
    isDragging = false
    activePointerId = null
    dragMoved = false
    releasePointer(event.currentTarget as Element, event.pointerId)
  }

  function getTouchDistance(t1: Touch, t2: Touch): number {
    return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
  }

  function handleTouchStart(event: TouchEvent) {
    swallowNextClick = false
    if (event.touches.length === 2) {
      lastPinchDist = getTouchDistance(event.touches[0], event.touches[1])
      pinchStartScale = scale
      swipeStart = null
      isDragging = false
      return
    }
    if (event.touches.length === 1) {
      const touch = event.touches[0]
      if (scale > 1) {
        isDragging = true
        dragMoved = false
        lastDragStart = { x: touch.clientX - offsetX, y: touch.clientY - offsetY }
        swipeStart = null
      } else {
        swipeStart = { x: touch.clientX, y: touch.clientY }
      }
    }
  }

  function handleTouchMove(event: TouchEvent) {
    if (event.touches.length === 2 && lastPinchDist) {
      event.preventDefault()
      const dist = getTouchDistance(event.touches[0], event.touches[1])
      const next = Math.min(Math.max(pinchStartScale * (dist / lastPinchDist), 1), MAX_ZOOM)
      scale = next
      if (next <= 1) {
        offsetX = 0
        offsetY = 0
      }
      swallowNextClick = true
      return
    }
    if (event.touches.length === 1 && isDragging && scale > 1) {
      event.preventDefault()
      const touch = event.touches[0]
      dragMoved = true
      offsetX = touch.clientX - lastDragStart.x
      offsetY = touch.clientY - lastDragStart.y
    }
  }

  function handleTouchEnd(event: TouchEvent) {
    if (event.touches.length < 2) {
      lastPinchDist = null
      pinchStartScale = scale
    }

    const start = swipeStart
    swipeStart = null
    const end = event.changedTouches?.[0]

    if (dragMoved) {
      swallowNextClick = true
    }
    isDragging = false
    dragMoved = false

    if (start && end && scale <= 1) {
      const dx = end.clientX - start.x
      const dy = end.clientY - start.y
      if (hasMultiple && Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) {
        swallowNextClick = true
        if (dx > 0) showPrev()
        else showNext()
        lastTapAt = 0
      } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
        const now = Date.now()
        if (now - lastTapAt <= DOUBLE_TAP_MS) {
          lastTapAt = 0
          lastTouchZoomToggle = now
          swallowNextClick = true
          toggleZoom()
        } else {
          lastTapAt = now
        }
      }
    }

    if (scale <= 1) {
      scale = 1
      offsetX = 0
      offsetY = 0
    }
  }

  function handleDoubleClick(event: MouseEvent) {
    event.stopPropagation()
    if (Date.now() - lastTouchZoomToggle < 500) return
    toggleZoom()
  }
</script>

<dialog
  bind:this={dialogEl}
  class="meals-lightbox"
  closedby="any"
  aria-label="{title} photo viewer"
  onclose={handleClose}
  onkeydown={handleKeydown}
>
  <div
    bind:this={stageEl}
    role="presentation"
    class="relative flex h-full w-full items-center justify-center overflow-hidden p-4 pt-[max(4.5rem,calc(env(safe-area-inset-top)+3.75rem))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    onclick={handleStageClick}
  >
    <!-- Floating top controls -->
    <div
      class="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <div class="flex items-center gap-2">
        {#if hasMultiple}
          <span
            class="pointer-events-auto rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold tabular-nums text-[#faf5e8] backdrop-blur-sm"
          >
            {currentIndex + 1} / {images.length}
          </span>
        {/if}
        {#if scale > 1}
          <button
            type="button"
            class="pointer-events-auto inline-flex min-h-[44px] items-center rounded-full bg-black/55 px-3.5 text-xs font-semibold text-[#faf5e8] backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#faf5e8]"
            onclick={(event) => {
              event.stopPropagation()
              resetZoom()
            }}
          >
            Reset zoom
          </button>
        {/if}
      </div>

      <button
        bind:this={closeBtnEl}
        type="button"
        aria-label="Close photo"
        class="pointer-events-auto inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-black/55 text-[#faf5e8] backdrop-blur-sm transition-colors hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#faf5e8]"
        onclick={(event) => {
          event.stopPropagation()
          dialogEl?.close()
        }}
      >
        <svg
          class="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
    </div>

    {#if hasMultiple}
      <button
        type="button"
        aria-label="Previous photo"
        class="absolute left-3 top-1/2 z-20 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-[#faf5e8] backdrop-blur-sm transition-colors hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#faf5e8]"
        onclick={(event) => {
          event.stopPropagation()
          showPrev()
        }}
      >
        <svg
          class="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>

      <button
        type="button"
        aria-label="Next photo"
        class="absolute right-3 top-1/2 z-20 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-[#faf5e8] backdrop-blur-sm transition-colors hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#faf5e8]"
        onclick={(event) => {
          event.stopPropagation()
          showNext()
        }}
      >
        <svg
          class="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    {/if}

    {#if currentSrc}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        role="presentation"
        class="flex max-h-full max-w-full touch-none items-center justify-center"
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onpointercancel={handlePointerUp}
        ontouchstart={handleTouchStart}
        ontouchmove={handleTouchMove}
        ontouchend={handleTouchEnd}
        ontouchcancel={handleTouchEnd}
        ondblclick={handleDoubleClick}
        onclick={(event) => event.stopPropagation()}
      >
        <img
          src={currentSrc}
          alt={hasMultiple ? `${title} — photo ${currentIndex + 1} of ${images.length}` : title}
          draggable="false"
          onerror={() => currentSrc && onfail?.(currentSrc)}
          class="max-h-[100dvh] max-w-[100dvw] select-none object-contain shadow-2xl"
          style="transform: translate({offsetX}px, {offsetY}px) scale({scale}); cursor: {scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in'}; transition: {isDragging ? 'none' : 'transform 140ms ease-out'};"
        />
      </div>
    {/if}
  </div>
</dialog>

<style>
  .meals-lightbox {
    box-sizing: border-box;
    inset: 0;
    margin: 0;
    padding: 0;
    border: 0;
    width: 100vw;
    height: 100dvh;
    max-width: none;
    max-height: none;
    background: transparent;
    overflow: hidden;
  }

  .meals-lightbox[open] {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    overscroll-behavior: contain;
  }

  .meals-lightbox::backdrop {
    overflow: hidden;
    overscroll-behavior: contain;
    background-color: rgba(10, 22, 16, 0.94);
    backdrop-filter: blur(4px);
  }
</style>
