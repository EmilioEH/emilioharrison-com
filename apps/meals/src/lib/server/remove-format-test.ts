import type { FirebaseRestService } from './firebase-rest'

/**
 * The format test of Dec 31, 2026 kept copies of five recipes and its results. The page is gone, so
 * they go too, the first time a recipe is formatted after this went live. Delete this file, its use
 * in the normalize route and `deleteDocument` once that has happened.
 */
const ITEMS = ['r1', 'r2', 'r3', 'r4', 'r5', 'made-up']
const IDS = [
  'format-test',
  ...ITEMS.map((item) => `format-item-${item}`),
  ...ITEMS.flatMap((item) => ['lite', 'lite-thinking', 'strong'].map((way) => `format-result-${item}-${way}`)),
]

export async function removeFormatTest(db: Pick<FirebaseRestService, 'getDocument' | 'deleteDocument'>): Promise<void> {
  // The first document goes last, so a clean-up that was cut off starts again next time.
  const [first, ...rest] = IDS
  if (!(await db.getDocument('model_tests', first))) return
  await Promise.all(rest.map((id) => db.deleteDocument('model_tests', id)))
  await db.deleteDocument('model_tests', first)
}
