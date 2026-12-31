const VERDICT_RATING = { disliked: 2, ok: 4, loved: 5 };
function isVerdict(value) {
  return value === "loved" || value === "ok" || value === "disliked";
}
function readReviews(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry) => Boolean(entry) && typeof entry === "object" && typeof entry.userId === "string"
  );
}
function verdictOf(review) {
  if (isVerdict(review.outcome)) return review.outcome;
  if (typeof review.rating !== "number") return null;
  return review.rating >= 5 ? "loved" : review.rating >= 3 ? "ok" : "disliked";
}
function newestFirst(a, b) {
  return Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt);
}
function latestReviewOf(reviews, userId) {
  return [...reviews].filter((review) => review.userId === userId).sort(newestFirst)[0] ?? null;
}
function memberVerdicts(value) {
  const latest = /* @__PURE__ */ new Map();
  for (const review of readReviews(value).sort(newestFirst)) {
    if (latest.has(review.userId)) continue;
    const verdict = verdictOf(review);
    if (verdict) latest.set(review.userId, { userId: review.userId, userName: review.userName, verdict });
  }
  return [...latest.values()];
}
function withVerdict(reviews, answer) {
  const mine = latestReviewOf(reviews, answer.userId);
  if (answer.verdict === null) {
    if (!mine || mine.comment || mine.photoUrl) return [...reviews];
    return reviews.filter((review) => review !== mine);
  }
  const saved = { outcome: answer.verdict, rating: VERDICT_RATING[answer.verdict] };
  if (mine) {
    return reviews.map(
      (review) => review === mine ? { ...review, ...saved, updatedAt: answer.now } : review
    );
  }
  return [
    ...reviews,
    {
      id: `${answer.userId}-${Date.parse(answer.now)}`,
      recipeId: answer.recipeId,
      userId: answer.userId,
      userName: answer.userName,
      ...saved,
      source: "detail",
      createdAt: answer.now
    }
  ];
}
export {
  isVerdict as i,
  memberVerdicts as m,
  readReviews as r,
  withVerdict as w
};
