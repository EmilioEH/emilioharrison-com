/** What the check page and its server send each other. */

/** How sure the check is that a number is missing. */
export type Level = 'sure' | 'likely' | 'unclear'
/** What a person decided about one amount. `unsure` is only in answers from the first version of the page. */
export type Choice = 'fix' | 'leave' | 'unsure'

export interface Finding {
  /** Stays the same until the saved line changes, so an answer keeps belonging to it. */
  key: string
  recipeId: string
  food: string
  now: string
  /** What it says after the number is put back. */
  was: string
  level: Level
  /** Nothing proves it, but it is written the way a right amount would be. */
  fits: boolean
  reasons: string[]
  /** The reason that makes it clear that the number was lost. Without one it is only a hunch. */
  proof?: string
  /** Its web page could still settle it. */
  askWeb: boolean
}

export interface CheckedRecipe {
  id: string
  title: string
  /** The version of the recipe that was checked. A correction only goes onto this one. */
  version: string
  findings: Finding[]
  /** Amounts the clean-up could have changed, where everything says they are right. */
  right: number
  /** Could only have been 2⅔, 3¾ and the like, and nothing hints at it. Counted, not listed. */
  rare: number
  /** Lines with a sign the check can't read. Somebody has to look at them. */
  unread: string[]
  /** Added after the clean-up, so it never ran on this one. */
  isNewer: boolean
  sourceUrl?: string
  /** Photos of the page it was copied from. */
  photos: string[]
}

/** What the photos of the printed page say about one amount. */
export interface PhotoReading {
  /**
   * `was`: the number was lost. `now`: the saved amount is right. `other`: the page has a third
   * amount. `unsure`: the two readers differ, or can't make it out. `missing`: it isn't on the photos.
   */
  says: 'was' | 'now' | 'other' | 'unsure' | 'missing'
  /** The lines as they were read. */
  lines: string[]
  /** What the other reader made of it, when they differ. */
  second?: string[]
}

export interface ReadResult {
  readings: Record<string, PhotoReading>
  spentUsd: number
  /**
   * `busy`: being read already, so ask again soon. `failed`: worth another try. `limit`: the money for
   * reading is used up. `changed`: check again first.
   */
  status: 'read' | 'busy' | 'failed' | 'limit' | 'changed'
}

export interface FixedAmount {
  food: string
  now: string
  was: string
}

export interface Fix {
  id: string
  recipeId: string
  title: string
  fixedAt: string
  items: FixedAmount[]
  /** The formatted recipe lists these differently, so it still shows the old amount. */
  notInFormatted: string[]
}

export interface Overview {
  recipes: Array<{ id: string; title: string }>
  answers: Record<string, Choice>
  fixes: Fix[]
  readings: Record<string, PhotoReading>
  /** What reading photos has cost so far. */
  spentUsd: number
}

export type FixResult =
  | { status: 'fixed'; fix: Fix }
  /** Somebody saved the recipe after it was checked. Nothing was written. */
  | { status: 'changed' }

export const CHECK_AT_ONCE = 20
