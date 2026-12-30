/**
 * What the family thought of a recipe. Chefboard stores these as `reviews` on the family's own
 * notes for the recipe, and both apps read and write the same list.
 */

export type Verdict = 'loved' | 'ok' | 'disliked'

export const VERDICTS: ReadonlyArray<{ id: Verdict; label: string }> = [
  { id: 'loved', label: 'Loved it' },
  { id: 'ok', label: 'Okay' },
  { id: 'disliked', label: 'Didn’t like it' },
]

/** Chefboard still reads the old 1-5 number in places, so each answer is saved with one. */
export const VERDICT_RATING: Record<Verdict, number> = { disliked: 2, ok: 4, loved: 5 }

export interface StoredReview {
  id: string
  recipeId?: string
  userId: string
  userName: string
  outcome?: unknown
  rating?: unknown
  comment?: string
  photoUrl?: string
  createdAt: string
  updatedAt?: string
  [other: string]: unknown
}

export interface MemberVerdict {
  userId: string
  userName: string
  verdict: Verdict
}

export function isVerdict(value: unknown): value is Verdict {
  return value === 'loved' || value === 'ok' || value === 'disliked'
}

export function readReviews(value: unknown): StoredReview[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (entry): entry is StoredReview =>
      Boolean(entry) && typeof entry === 'object' && typeof (entry as StoredReview).userId === 'string',
  )
}

function verdictOf(review: StoredReview): Verdict | null {
  if (isVerdict(review.outcome)) return review.outcome
  if (typeof review.rating !== 'number') return null
  return review.rating >= 5 ? 'loved' : review.rating >= 3 ? 'ok' : 'disliked'
}

function newestFirst(a: StoredReview, b: StoredReview): number {
  return Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt)
}

export function latestReviewOf(reviews: readonly StoredReview[], userId: string): StoredReview | null {
  return [...reviews].filter((review) => review.userId === userId).sort(newestFirst)[0] ?? null
}

/** Each person's latest answer. */
export function memberVerdicts(value: unknown): MemberVerdict[] {
  const latest = new Map<string, MemberVerdict>()
  for (const review of readReviews(value).sort(newestFirst)) {
    if (latest.has(review.userId)) continue
    const verdict = verdictOf(review)
    if (verdict) latest.set(review.userId, { userId: review.userId, userName: review.userName, verdict })
  }
  return [...latest.values()]
}

/**
 * The list after one person answers. Changing an answer keeps the comment and photo they added in
 * Chefboard. Taking an answer back (`null`) removes it only when there is nothing else on it.
 */
export function withVerdict(
  reviews: readonly StoredReview[],
  answer: {
    recipeId: string
    userId: string
    userName: string
    verdict: Verdict | null
    now: string
  },
): StoredReview[] {
  const mine = latestReviewOf(reviews, answer.userId)
  if (answer.verdict === null) {
    if (!mine || mine.comment || mine.photoUrl) return [...reviews]
    return reviews.filter((review) => review !== mine)
  }

  const saved = { outcome: answer.verdict, rating: VERDICT_RATING[answer.verdict] }
  if (mine) {
    return reviews.map((review) =>
      review === mine ? { ...review, ...saved, updatedAt: answer.now } : review,
    )
  }
  return [
    ...reviews,
    {
      id: `${answer.userId}-${Date.parse(answer.now)}`,
      recipeId: answer.recipeId,
      userId: answer.userId,
      userName: answer.userName,
      ...saved,
      source: 'detail',
      createdAt: answer.now,
    },
  ]
}
