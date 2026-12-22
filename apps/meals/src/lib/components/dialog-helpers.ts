export interface DialogRect {
  top: number
  left: number
  width: number
  height: number
  right?: number
  bottom?: number
}

export interface DialogClickCheck {
  hasNativeClosedBy: boolean
  closedBy?: 'any' | 'closerequest' | 'none'
  targetIsDialog: boolean
  clientX: number
  clientY: number
  rect: DialogRect
}

export function isPointerInsideRect(clientX: number, clientY: number, rect: DialogRect): boolean {
  const right = rect.right ?? rect.left + rect.width
  const bottom = rect.bottom ?? rect.top + rect.height
  return rect.top <= clientY && clientY <= bottom && rect.left <= clientX && clientX <= right
}

/**
 * Pure fallback decision helper for browsers lacking `<dialog closedby="any">` (e.g. Safari).
 * Returns true only when native `closedBy` is absent, `closedBy === 'any'`, the click target
 * is the `<dialog>` element itself, and pointer coordinates fall outside the dialog box.
 */
export function shouldLightDismissDialogClick(input: DialogClickCheck): boolean {
  if (input.hasNativeClosedBy) return false
  if ((input.closedBy ?? 'any') !== 'any') return false
  if (!input.targetIsDialog) return false
  return !isPointerInsideRect(input.clientX, input.clientY, input.rect)
}

export function supportsNativeClosedBy(): boolean {
  return typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype
}
