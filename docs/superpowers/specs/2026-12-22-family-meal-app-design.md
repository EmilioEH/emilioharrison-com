# Design Document: Family Meal & Recipe Web App (`apps/meals`)

**Date:** 2026-12-22
**Status:** Approved
**Target Repo:** `EmilioEH/emilioharrison-com`
**Working Path:** `apps/meals` (served at `/protected/meals` alongside existing `apps/recipes` at `/protected/recipes`)
**Firebase Project:** `recipes-app-fc6f1` (Firestore Standard `(default)` in `nam5`)

## 1. Intent & Why

Managing weeknight family meals is fragmented across food blogs, meal notes, grocery lists, and cluttered cooking screens. Meanwhile, the current Chefboard app (`apps/recipes`) feels slow, buggy, and unpredictable because:
1. Nearly every read and write routes through Cloudflare API proxies and multi-query waterfalls because Firestore rules block direct browser access for everything except grocery lists, relying on 30-second polling for household updates.
2. Client state is split across four competing layers, creating races where taps feel ignored or loading states overwrite recent edits.
3. Heavy client overhead (React + Astro + animation wrappers) and retired ~74 KB `versions` arrays stored inside older recipe documents slow down mobile loads.

**Vision:** Build a calm, fast, online-only, responsive three-view web app—**Recipes**, **Plan**, and **Shop**—as a clean-slate **Svelte 5 / SvelteKit** app inside `EmilioEH/emilioharrison-com`, running side-by-side at `/protected/meals` on existing Cloudflare, Firebase (`recipes-app-fc6f1`), Gemini, and VM worker (`services/recipe-worker`) infrastructure. Every recipe renders as an arm's-length editorial cooking page with no modal "Cook Mode", styled in an **Heirloom Botanical Cookbook** aesthetic anchored by the app's illustrated botanical cookbook & copper-fork icon.

## 2. Live Database Findings (`recipes-app-fc6f1`, verified 2026-12-22)

- **Household isolation:** Lieffort Harrison (`families/585313de-5046-43b4-9849-4ae51c305ed9`, 3 members) owns **473 recipes**, and all 473 already have `familyId` stamped. The remaining **21 recipes** in `recipes` belong to other friends/families (`families/5a03d755-ae8d-4a3b-a2ed-c6feb1568c2b` and 5 standalone approved users). Therefore **no bulk migration on `recipes` is required**, and all queries/rules must strictly filter to `familyId == userFamilyId`.
- **Images & notes:** Zero recipes contain inline base64 images (all photos live in Firebase Storage and are served via `/protected/recipes/api/uploads/...`). Zero `recipeData` documents contain legacy `notes` (`reviews` exist on 32 docs and stay untouched).
- **Stored categories:** 491 of 494 recipes already carry `structuredIngredients[].category`.
- **Payload bottleneck:** Older recipe documents retain a retired `versions` field (~74 KB per doc). Library loading bypasses `versions` completely via a compact household index document `families/{familyId}/meta/recipeIndex` (~150 KB total).

## 3. Visual Direction & Brand Identity ("Heirloom Botanical Cookbook")

Anchored by the supplied app icon (`/home/antigravity/upload/965e77f7-e905-41c2-bcf3-44dce5059b1c/photo-20261222-105718-yvhpgw.jpg` — deep botanical forest border with herbs, garlic, and cherry tomatoes framing an open warm cream cookbook divided by a copper-terracotta fork bookmark):

- **App Icon & Brand Mark:** Ship the supplied icon in `apps/meals/static/` (generated into `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, and `manifest.webmanifest`) and display it cleanly as the sign-in crest and subtle top-bar brand mark.
- **Color Palette (derived directly from the icon, wired via `light-dark()`):**
  - **Light Theme (Warm Open Cookbook Page):**
    - Page surface: Warm Cream Parchment `#FAF5E8` (elevated/subtle panel `#F3EBDA`, recessed callout `#EFE4CE`)
    - Primary ink: Deep Espresso Umber `#2D1D14` (secondary ink `#634B3C`, muted prep/meta `#7C6555`)
    - Structural accent / headers: Deep Botanical Forest `#123726`
    - Primary interactive accent: Terracotta / Burnt Copper `#B84423` (hover `#9B3619`)
    - Hairlines & quiet rules: Antique Brass / Muted Gold `#C9A45A` (subtle divider `rgba(176, 138, 66, 0.28)`)
    - Positive / status accent: Fresh Herb Sage `#497447` (for In Plan / Cooked / In Cart subtle accents)
  - **Dark Theme (Botanical Cover Night Kitchen):**
    - Page surface: Deep Botanical Forest `#0F241A` (elevated surface `#163124`, callout `#1D3C2D`)
    - Primary ink: Warm Cream Parchment `#F5EDD9` (secondary ink `#C9C0AA`, muted `#9BA699`)
    - Primary interactive accent: Warm Copper `#DE6943`
    - Hairlines & quiet rules: Soft Antique Gold `rgba(209, 172, 91, 0.26)`
    - Positive / status accent: Soft Sage `#78A674`
- **Typography:**
  - **Display & Headings (Recipe titles, Phase headers, Section titles):** Editorial serif (`Newsreader` / `Lora` fallback `Georgia, serif`) for warmth and classic cookbook hierarchy.
  - **Body & Controls:** Clean humanist sans-serif (`DM Sans` / `Plus Jakarta Sans`, fallback system sans) at `17.5px` (`1.6` line-height) for arm's-length kitchen readability, with `font-variant-numeric: tabular-nums` on every quantity and time.
- **Restraint Principle:** Let the illustrated icon carry the richness; keep every working screen uncluttered—generous parchment/forest whitespace, thin antique-gold hairlines separating the open-book Gather and Execute columns, zero heavy drop shadows or busy borders.

## 4. Goals, Non-Goals, and Anti-Goals

### Goals (v1)
- **Fast, predictable personal household workspace:** Instant taps and live cross-device sync via direct Firestore listeners locked strictly to the household (`familyId`).
- **Faithful capture + non-destructive background normalization:** Capture via URL, pasted text, or manual entry. Preserve verbatim original text permanently as a read-only reference ("Original text" drawer) and asynchronously rewrite into the editorial cooking layout via Gemini on `services/recipe-worker`.
- **Editorial cooking page (Assess -> Gather -> Execute):** Calm editorial header photo, sticky ingredients rail on wide screens (`>= 900px`) mirroring an open cookbook spread, sticky `Ingredients ↑` jump-pill on narrow mobile screens, inline serving scaler (`½x`, `1x`, `2x`, custom) that dynamically scales **both Gather ingredients and inline quantities inside steps**, tap-to-dim lines/steps, pinned in-place family notes, and full editing of normalized fields.
- **Flexible weekly lineup (Plan):** Queue of meals for the active week (with week switching), optional day pinning (`Mon`–`Sun`), serving multipliers, cooked status toggle, and quick recipe picker showing active time, equipment, and dietary flags.
- **Deterministic, unit-normalized grocery list (Shop):** Auto-derived from uncooked planned meals, normalized across **volume**, **weight**, and **each/count** units, merged with source recipe attribution, 30-second "Already have these?" pantry sweep, household-ordered store aisles, manual staples, and real-time shared check-offs.
- **Zero-disruption coexistence:** Runs at `/protected/meals` alongside `/protected/recipes` on the same Firebase project until cutover.

### Explicit Non-Goals (v1)
- No separate "Cook Mode" wizard, swipe-card carousel, or full-screen modal takeover.
- No offline-first PWA / local conflict sync (online-only).
- No social network, public recipe feed, community comments, or public multi-household signup/onboarding flows (personal household tool, still scoped by `familyId`).
- No calorie, macro, or nutrition tracking.
- No cookbook photo / bulk OCR import in v1 (deferred to v2; existing Chefboard photo import stays untouched on `/protected/recipes`).
- No multi-store tagging, cost estimation, or pantry inventory tracking (v2).

### Anti-Goals
- **Never mutate verbatim source text:** Background AI normalization writes strictly to a derived `cookingLayout` object and never overwrites `sourceText` or legacy original fields.
- **Never lose shopper work:** Plan changes must never erase manual items, pantry-sweep choices, or valid check-offs.
- **Never block cooking on AI:** Recipes are readable immediately after saving—and all 473 existing recipes are readable on day 1—even if normalization hasn't run or fails.
- **Never proxy routine reads/writes through Cloudflare APIs** when direct household-scoped Firestore gives instant updates and live sync.

## 5. Constraints

- **Monorepo & Hosting:** Workspace `apps/meals` (`@emilio/meals`) inside `EmilioEH/emilioharrison-com`, built with `@sveltejs/adapter-cloudflare` and `paths.base = '/protected/meals'`. `scripts/build-all.mjs` merges `@emilio/website`, `@emilio/recipes`, and `@emilio/meals` behind the single Cloudflare Pages gateway `_worker.js`.
- **Existing Cloud Infrastructure:** Cloudflare Pages/Workers, Firebase project `recipes-app-fc6f1` (Standard Firestore in `nam5`, Auth, Storage), centralized `GEMINI_TEXT_MODEL`, and the self-hosted Node VM worker `services/recipe-worker`.
- **Multi-Household Database Safety:** Never alter the 21 recipes owned by other users/families. Strictly scope queries, rules, and index builds to `familyId == userFamilyId`.
- **iOS / WebKit & Modern Web Hygiene:** Minimum 44x44px touch targets, `cursor-pointer` on clickable non-button elements, safe-area inset handling, no `user-scalable=no`. Use native `<dialog>` with `closedby="any"` + Safari backdrop fallback and CSS `overscroll-behavior: contain` (never `body { position: fixed }` which breaks sticky rails). Use `<meta name="color-scheme">` + CSS `color-scheme: light dark` + `light-dark()` with a tiny inline FOUC script and a 3-state (`System` / `Light` / `Dark`) settings control.

## 6. Approaches Considered

1. **Remodel `apps/recipes` (Astro + React) in place:** Preserves existing UI features immediately, but inherits proxy-bound data access, competing client state stores, and heavy React/Framer bundles.
2. **Clean-slate Lean React + Vite side-by-side:** Resets the data layer and UI, but carries a heavier runtime and higher risk of React effect/hook sync drift returning.
3. **Clean-slate Svelte 5 / SvelteKit + TypeScript side-by-side *(Chosen)*:** Compiles to minimal direct DOM updates with fine-grained runes reactivity, eliminates React lifecycle/sync bloat, stays 100% TypeScript to share culinary logic with `services/recipe-worker`, and rolls out safely at `/protected/meals` beside Chefboard.

## 7. Architecture & Technical Decisions

### 7.1 Shared Culinary Package (`packages/culinary`)
Extract proven pure TypeScript logic from `apps/recipes/src/lib/` into workspace package `@emilio/culinary` (consumed by `apps/meals` and `services/recipe-worker`):
- **Units & Parsing:** `units.ts` (`volume`, `weight`, `count/each`, `imprecise`, within-family conversion, fraction glyphs), `ingredient-parse.ts`, `ingredient-names.ts` (`ingredientKey`).
- **USDA Weight Table & Scaling:** `ingredient-weights.ts`, `weight-table.generated.ts`, `servings-scale.ts`.
- **Aisle Classifier (`aisles.ts`):** Stored-category normalization plus conservative keyword fallback (`Produce`, `Meat & Seafood`, `Dairy & Eggs`, `Bakery`, `Pantry`, `Frozen`, `Household`, `Other`).
- **Deterministic Grocery Consolidator (`consolidate-grocery.ts`):** Consolidates uncooked planned meals scaled by `servingsMultiplier` across **volume**, **weight**, and **each/count**. Converts within each family (`tsp`/`tbsp`/`cup` or `ml`/`l`; `oz`/`lb` or `g`/`kg`; counts). Bridges volume + weight via `ingredient-weights.ts` when a verified density entry exists; otherwise formats a clean combined string (`1 cup + 200 g`) rather than guessing. Implements non-destructive merge semantics (`mergeGroceryItemsByKey`):
  - If a checked-off derived item's required quantity *increases*, resets `isChecked: false` and sets `addedDeltaText` (e.g., `+1 lb`).
  - If a derived item's required quantity drops to `0` (meal removed or marked Cooked), removes it cleanly.
  - Manual items (`isManual: true`) live under `manual:<id>` keys so they never collide with or get overwritten by recipe-derived rows.
- **Dietary & Pantry Matchers (`dietary-exclusions.ts`, `pantry-staples.ts`):** Curated allergen/dietary categories (Dairy, Gluten, Tree Nuts, Peanuts, Shellfish, Fish, Eggs, Soy, Pork, Red Meat) + custom literal ingredient keywords; default household pantry staples list evaluated live against `families/{familyId}.pantryStaples`.
- **Editorial Cooking Layout Contract (`cooking-layout.ts` + `normalize-recipe-core.ts`):** `CookingLayout` types, structured Gemini JSON schema, deterministic inline step markup parser/serializer (`{{2 lbs}}` amounts and `*deep golden brown*` sensory cues <-> typed `StepSegment[]`), dynamic segment scaler (`scaleStepSegments`), and pure Gemini normalization core.

### 7.2 Authentication & Personal Household Access
- Reuses `emilioharrison.com`'s existing `site_session` HMAC-SHA256 cookie (`path: '/'`) and `ALLOWED_EMAILS` / approved `users/{uid}` check.
- `apps/meals/src/hooks.server.ts` verifies `site_session` using `SESSION_SECRET` (fallback `FIREBASE_SERVICE_ACCOUNT.private_key`).
- Unauthenticated users see a minimal Google Sign-In screen featuring the botanical cookbook icon (`POST /protected/meals/api/auth/login`).
- Client activates Firebase Auth directly (or via `GET /protected/meals/api/auth/firebase-token` custom token exchange) for direct household Firestore access.

### 7.3 Data Model, Fast Index & Security Rules

Opening `/protected/meals` subscribes directly to **4 compact Firestore documents** (~160 KB total):
1. `families/{familyId}` — `{ name, members[], createdBy, createdAt, dietaryExclusions[], aisleOrder[], pantryStaples[] }`.
2. `families/{familyId}/meta/recipeIndex` — `{ lastSyncedAt, recipes: Record<string, RecipeIndexEntry> }` storing only library/search/filter fields (`id`, `title`, `thumbUrl`, `imageUrl`, `activeMinutes`, `totalMinutes`, `equipment[]`, `tags[]`, `ingredientNames[]`, `allergens[]`, `hasCookingLayout`, `normalizationStatus`, `updatedAt`). Populated on first visit via `POST /protected/meals/api/sync-index` (using Firestore REST `mask.fieldPaths` so retired 74 KB `versions` arrays are never read over the wire) and kept current atomically via dot-path updates on create/edit/normalization.
3. `families/{familyId}/weeklyPlans/{weekStartDate}` — `{ weekStartDate, updatedAt, meals: PlannedMeal[] }` (`weekStartDate` = Monday `YYYY-MM-DD`).
4. `families/{familyId}/groceryLists/{weekStartDate}` — `{ weekStartDate, updatedAt, itemsByKey: Record<string, GroceryItem> }`. Store check-offs write `itemsByKey.{key}.isChecked` via dot-path `updateDoc` so concurrent shopping and home plan edits never clobber one another.

Full `recipes/{recipeId}` documents load/subscribe only for the open Recipe Page and the ~3–7 recipes in the active week's Plan.
- Additive fields on `recipes/{recipeId}`: `sourceLabel?`, `sourceText?` (immutable), `normalizationStatus?`, `normalizationError?`, `normalizedAt?`, `normalizationClaimedAt?`, `cookingLayout?`.
- Coexistence write-back: when `apps/meals` creates or edits a recipe, it preserves `sourceText` (snapshotting legacy `ingredients[]`/`steps[]` on first edit if `sourceText` was empty) and keeps top-level `title`, `familyId`, `createdBy`, `servings`, `prepTime`, `cookTime`, `equipment`, `tags`, `ingredients[]`, `steps[]` cleanly populated so old Chefboard never renders empty recipes.
- Pinned Family Notes: stored in `families/{familyId}/recipeData/{recipeId}.pinnedNote` (editable in place; preserves `reviews[]`).
- Photos: `/protected/meals/api/uploads` (POST raster-sniffed upload + ~420px JPEG `thumbUrl` generation) and `/protected/meals/api/uploads/[key]` (GET authenticated proxy); existing `/protected/recipes/api/uploads/...` URLs also render directly on the same origin.
- Security Rules: additive updates to `apps/recipes/firestore.rules` (keeping `grocery_lists/{listId}` intact), authored by `firestore-rules-author` and audited to >= 4 by `firebase-rules-auditor`. Strictly requires `request.auth != null` and membership in `families/{familyId}.members` with immutable `familyId` ownership and field/size bounds.

### 7.4 Capture & Background Normalization Pipeline
1. **URL Import (`POST /protected/meals/api/import-url`):** SSRF-guarded (`assertSafeExternalUrl`) fetch extracting `schema.org/Recipe` JSON-LD first + Cheerio readable text fallback + best photo (re-hosted to Firebase Storage; non-blocking fallback if image fetch fails). Saves `recipes/{id}` immediately with verbatim `sourceText` and `normalizationStatus: 'pending'`, updates `meta/recipeIndex`, navigates directly to Recipe Page.
2. **Pasted Text Import:** Saves `recipes/{id}` immediately with verbatim `sourceText` and `normalizationStatus: 'pending'`, updates `meta/recipeIndex`, opens Recipe Page.
3. **Manual Entry:** Saves `recipes/{id}` directly with `cookingLayout` populated and `normalizationStatus: 'idle'`.
4. **VM Background Worker (`services/recipe-worker`):** Adds a third Firestore listener on `recipes` where `normalizationStatus == 'pending'` (concurrency-limited via `createLimiter`, transactionally claimed, crash-recovered by `reaper.ts` via `normalizationClaimedAt`). Calls `normalizeRecipeCore` (Gemini `GEMINI_TEXT_MODEL` structured output + `@emilio/culinary` unit & aisle normalization). Writes ONLY `cookingLayout`, `normalizationStatus: 'complete'`, `normalizedAt`, updates `families/{familyId}/meta/recipeIndex`, and backfills blank top-level `title`/`equipment`/`prepTime`/`cookTime`—never mutating `sourceText`, `ingredients`, or `steps`. On failure sets `normalizationStatus: 'error'` and `normalizationError`.

### 7.5 Core UX: Three Views + Household Settings
- **Shell:** Mobile bottom tab bar / wide-screen slim top bar (with subtle botanical icon mark) for **Recipes**, **Plan**, **Shop**, plus **Household Settings** drawer (members, dietary exclusions, aisle ordering, editable pantry staples, 3-state Light/Dark/System toggle, sign out).
- **Recipes:** Instant client search + Active Time (`<= 20m`, `<= 35m`, `<= 60m`), Key Equipment, Household Tags, Dietary Exclusions filters, subtle thumbnails, instant `+ Plan` toggle, `+ Add Recipe` (URL / Paste text / Manual). Recipe Page follows **Assess -> Gather -> Execute** with editorial header photo, quiet "Original text" drawer, inline scaler (`½x`, `1x`, `2x`, custom) scaling both Gather rows (+ optional USDA gram equivalents) and inline step `amount` segments, tap-to-dim lines/steps, pinned family note editable in place, sticky left Gather rail (`>= 900px`) separated by an antique-gold hairline / sticky `Ingredients ↑` jump-pill on mobile, normalization status pill / "Format for cooking" button for legacy recipes, and clean Edit View (`{{2 lbs}}` / `*sensory cue*` inline syntax + photo upload/remove).
- **Plan:** Monday-anchored week selector, flexible dinner queue with optional day pins (`Mon`–`Sun`), serving multiplier (`½x`, `1x`, `2x`, `3x`), Cooked toggle, remove, tap-through to Recipe Page at that meal's multiplier, Quick Add Meal picker with active time, equipment, and dietary indicators.
- **Shop:** Auto-derived deterministically from uncooked planned meals, 30-second Pantry Sweep banner & rapid tap sheet ("Already have" vs "Need to buy") + collapsible "In pantry" footer, household-ordered aisles, quiet source attribution, instant dot-path check-offs moving items to a muted "In cart" section, "+added" indicator when a checked item's quantity grows, and quick-add manual staples.

## 8. What's Left to the Builder

- Exact Svelte 5 component tree, file layout, and runes store internals inside `apps/meals/src/`.
- Exact Cheerio HTML cleaning heuristics for unstructured blogs in `import-url`.
- Unit test (Vitest) and E2E test (Playwright) fixtures and mocks.
