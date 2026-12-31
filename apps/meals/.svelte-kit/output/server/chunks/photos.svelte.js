import { a as sanitizeImageUrl } from "./recipe-view-model.js";
const SvelteSet = globalThis.Set;
const PHOTO_RETRY_MS = 10 * 6e4;
function createPhotoStore(nowFn = Date.now) {
  const failed = new SvelteSet();
  let lastFailedAt = 0;
  return {
    /** The first address that is safe to use and hasn't failed, or null for "no photo". */
    pick(...candidates) {
      for (const candidate of candidates) {
        const url = sanitizeImageUrl(candidate);
        if (url && !failed.has(url)) return url;
      }
      return null;
    },
    /** The photos that can still be shown, in the same order. */
    working(urls) {
      return urls.filter((url) => !failed.has(url));
    },
    markFailed(url) {
      if (!url) return;
      lastFailedAt = nowFn();
      failed.add(url);
    },
    retryAll() {
      failed.clear();
    },
    retryIfRested() {
      if (failed.size > 0 && nowFn() - lastFailedAt >= PHOTO_RETRY_MS) failed.clear();
    }
  };
}
const photos = createPhotoStore();
if (typeof window !== "undefined") {
  window.addEventListener("online", () => photos.retryAll());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") photos.retryIfRested();
  });
}
export {
  SvelteSet as S,
  photos as p
};
