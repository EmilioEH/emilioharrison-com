import { expect, it, vi } from 'vitest'
import { removeFormatTest } from './remove-format-test'

it('removes only the format test, and its first document last', async () => {
  const deleted: string[] = []
  const db = { getDocument: vi.fn(async () => ({}) as never), deleteDocument: async (collection: string, id: string) => void deleted.push(`${collection}/${id}`) }
  await removeFormatTest(db)
  expect(deleted).toHaveLength(25)
  expect(deleted.every((path) => path.startsWith('model_tests/format-'))).toBe(true)
  expect(deleted.at(-1)).toBe('model_tests/format-test')
})

it('does nothing when it is already gone', async () => {
  const deleteDocument = vi.fn()
  await removeFormatTest({ getDocument: vi.fn(async () => null), deleteDocument })
  expect(deleteDocument).not.toHaveBeenCalled()
})
