import { useCallback, useRef } from 'react'
import { confirm } from '../dialogStore'

/**
 * Asks before a sheet with unsaved work is closed.
 *
 * The Add/Edit and import-review sheets close on a stray tap above them or on the grab handle, and
 * that used to throw away a typed recipe or a running import without a word. The editor inside
 * reports through `setDirty` whether closing would lose something; `guardClose` asks only then.
 */
export function useDiscardGuard() {
  const dirtyRef = useRef(false)

  const setDirty = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty
  }, [])

  const guardClose = useCallback(async (close: () => void) => {
    if (dirtyRef.current) {
      const discard = await confirm(
        'Your changes to this recipe haven’t been saved. Close it anyway?',
        'Discard changes?',
      )
      if (!discard) return
    }
    dirtyRef.current = false
    close()
  }, [])

  return { setDirty, guardClose }
}
