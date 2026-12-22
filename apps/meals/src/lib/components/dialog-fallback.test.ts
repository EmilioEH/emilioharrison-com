import { describe, expect, it } from 'vitest'
import { isPointerInsideRect, shouldLightDismissDialogClick } from './dialog-helpers'

const box = { top: 100, left: 200, width: 400, height: 300 }

describe('dialog light-dismiss fallback', () => {
  it('detects points inside and on the edges of the dialog content box', () => {
    expect(isPointerInsideRect(300, 200, box)).toBe(true)
    expect(isPointerInsideRect(200, 100, box)).toBe(true)
    expect(isPointerInsideRect(600, 400, box)).toBe(true)
    expect(isPointerInsideRect(199, 200, box)).toBe(false)
    expect(isPointerInsideRect(601, 200, box)).toBe(false)
    expect(isPointerInsideRect(300, 99, box)).toBe(false)
    expect(isPointerInsideRect(300, 401, box)).toBe(false)
  })

  it('closes when closedBy is missing and backdrop click lands outside dialog rect', () => {
    expect(
      shouldLightDismissDialogClick({
        hasNativeClosedBy: false,
        closedBy: 'any',
        targetIsDialog: true,
        clientX: 40,
        clientY: 200,
        rect: box,
      }),
    ).toBe(true)

    expect(
      shouldLightDismissDialogClick({
        hasNativeClosedBy: false,
        closedBy: 'any',
        targetIsDialog: true,
        clientX: 300,
        clientY: 500,
        rect: box,
      }),
    ).toBe(true)
  })

  it('does not close when click lands inside dialog content box or on child elements', () => {
    expect(
      shouldLightDismissDialogClick({
        hasNativeClosedBy: false,
        closedBy: 'any',
        targetIsDialog: true,
        clientX: 250,
        clientY: 150,
        rect: box,
      }),
    ).toBe(false)

    expect(
      shouldLightDismissDialogClick({
        hasNativeClosedBy: false,
        closedBy: 'any',
        targetIsDialog: false,
        clientX: 20,
        clientY: 20,
        rect: box,
      }),
    ).toBe(false)
  })

  it('does not manually close when native closedBy is supported or closedBy is not any', () => {
    expect(
      shouldLightDismissDialogClick({
        hasNativeClosedBy: true,
        closedBy: 'any',
        targetIsDialog: true,
        clientX: 10,
        clientY: 10,
        rect: box,
      }),
    ).toBe(false)

    expect(
      shouldLightDismissDialogClick({
        hasNativeClosedBy: false,
        closedBy: 'closerequest',
        targetIsDialog: true,
        clientX: 10,
        clientY: 10,
        rect: box,
      }),
    ).toBe(false)

    expect(
      shouldLightDismissDialogClick({
        hasNativeClosedBy: false,
        closedBy: 'none',
        targetIsDialog: true,
        clientX: 10,
        clientY: 10,
        rect: box,
      }),
    ).toBe(false)
  })
})
