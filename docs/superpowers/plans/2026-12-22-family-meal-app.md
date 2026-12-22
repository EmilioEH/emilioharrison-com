# Family Meal & Recipe Web App (`apps/meals`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fast, calm, responsive three-view Svelte 5 / SvelteKit web app (**Recipes**, **Plan**, **Shop**) inside `EmilioEH/emilioharrison-com` at `/protected/meals` in the **Heirloom Botanical Cookbook** visual direction, backed directly by household-scoped Firestore (`recipes-app-fc6f1`), a shared `@emilio/culinary` package, and Gemini background recipe normalization on `services/recipe-worker`.

**Architecture:** Extract pure culinary math (unit normalization, USDA weights, serving scaling, aisle classification, grocery consolidation, dietary/pantry matching, and `CookingLayout` inline-quantity step segments) into `packages/culinary`. Serve `apps/meals` via `@sveltejs/adapter-cloudflare` mounted at `/protected/meals` in `scripts/build-all.mjs`, authenticating with the existing `site_session` HMAC cookie + Firebase custom token exchange so the browser reads and writes household Firestore directly via 4 compact `onSnapshot` listeners (`families/{id}`, `meta/recipeIndex`, `weeklyPlans/{week}`, `groceryLists/{week}`), while `services/recipe-worker` handles background Gemini normalization asynchronously without touching verbatim `sourceText`.

**Tech Stack:** TypeScript, Svelte 5 (runes), SvelteKit, `@sveltejs/adapter-cloudflare`, Tailwind CSS, `@fontsource/newsreader` + `@fontsource/dm-sans`, Firebase Web SDK (`firebase`), `firebase-admin` (worker), `@google/genai` (`GEMINI_TEXT_MODEL`), Cheerio, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-family-meal-app-design.md`

## Global Constraints

- Lives in `EmilioEH/emilioharrison-com` workspaces: `packages/culinary` (`@emilio/culinary`), `apps/meals` (`@emilio/meals`), `services/recipe-worker` (`@emilio/recipe-worker`).
- Mounted at `paths.base = '/protected/meals'` behind `scripts/build-all.mjs` gateway `_worker.js`; `/protected/recipes` and `/` must remain completely unbroken.
- Online-only, personal household workspace strictly scoped to `familyId == userFamilyId`; never touch or expose the 21 recipes belonging to other users/families in `recipes-app-fc6f1`.
- Never mutate `sourceText`, `ingredients`, or `steps` during background AI normalization; write only to `cookingLayout` + status fields + `meta/recipeIndex`.
- No modal Cook Mode wizard, no swipe-card carousel, no calorie/macro tracking, no cookbook photo bulk OCR import in v1.
- **Visual Direction (Heirloom Botanical Cookbook):** Use the supplied icon (`/home/antigravity/upload/965e77f7-e905-41c2-bcf3-44dce5059b1c/photo-20261222-105718-yvhpgw.jpg`) for `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `manifest.webmanifest`, sign-in crest, and subtle brand mark. Light theme: `#FAF5E8` warm cream parchment ground, `#F3EBDA` elevated surface, `#2D1D14` espresso ink, `#123726` botanical forest headings, `#B84423` terracotta copper primary accent, `#C9A45A` antique gold hairlines, `#497447` herb sage status accent. Dark theme: `#0F241A` deep botanical forest ground, `#163124` elevated surface, `#F5EDD9` warm cream ink, `#DE6943` warm copper accent, `rgba(209, 172, 91, 0.26)` soft gold hairlines, `#78A674` soft sage accent. Wired via `<meta name="color-scheme">` + CSS `color-scheme: light dark` + `light-dark()` + tiny inline FOUC script.
- Editorial serif headings (`Newsreader`, fallback `Georgia, serif`) + humanist sans body (`DM Sans`, `17.5px`, `1.6` line-height, `tabular-nums` on quantities/times).
- Native `<dialog>` with `closedby="any"` + Safari backdrop fallback and CSS `overscroll-behavior: contain` on `dialog:modal` and `dialog::backdrop` (`overflow: hidden`) — never mutate `body` with `position: fixed` or `overflow: hidden`.
- Minimum 44x44px touch targets, `cursor-pointer` on clickable non-button elements, safe-area inset padding, no `user-scalable=no`.
- Security rules in `apps/recipes/firestore.rules` MUST be authored via `firestore-rules-author` and audited to score >= 4 by `firebase-rules-auditor` before deployment.

## Review Focus

1. **Inline step quantity scaling & malformed edit markup:** Scaling `{{1/2 tsp}}` by `0.5` yields `¼ tsp` and `{{1 lb}}` by `2` yields `2 lbs`, while unclosed `{{2 cups` in Edit View preserves plain text without throwing or dropping words — tested in Task 1 (`cooking-layout.test.ts`).
2. **Concurrent store check-off vs. home Plan edit & quantity increase:** Checking off `1 lb chicken` then adding a second meal needing `1 lb chicken` updates atomically via dot-path fields, preserves unrelated check-offs, bumps quantity to `2 lbs`, resets `isChecked: false`, and sets `addedDeltaText: "+1 lb"`, while marking a meal Cooked removes derived items whose need hits `0` without touching manual items — tested in Task 1 (`consolidate-grocery.test.ts`) and Task 7 (`grocery-sync.test.ts`).
3. **Cross-household isolation & legacy un-normalized recipes:** Recipes from other families (`familyId != userFamilyId` or missing `familyId`) are denied by `firestore.rules`; legacy recipes lacking `cookingLayout` and `sourceText` render immediately on Recipe Page, categorize into aisles in Shop on day 1, and snapshot original `ingredients[]`/`steps[]` into `sourceText` before first Edit save — verified in Task 3 (rules audit) and Task 6 (`recipe-view-model.test.ts`).
4. **Hostile/broken URL import & worker crash recovery:** SSRF targets (`localhost`, `169.254.169.254`, `10.0.0.1`) are rejected; blog image fetch failure degrades gracefully to no photo without failing import; crashed normalization jobs past deadline are reaped to `error` so Retry works — tested in Task 2 (`import-url.test.ts`) and Task 4 (`jobs.test.ts`, `reaper.test.ts`).
5. **Base-path safety under `/protected/meals` & iOS/Safari dialog + sticky layout:** All routes, `_app` static assets, icon/manifest paths, and API/upload URLs resolve under `/protected/meals` without colliding with `/protected/recipes`; `<dialog>` light-dismiss works without `closedBy` support and never breaks `position: sticky` on the wide-screen Gather column — verified in Task 2 (gateway build check) and Task 8 (Playwright E2E across mobile + desktop).

---

## File Map

- `package.json` (modify) — add `packages/*` to `workspaces`
- `scripts/build-all.mjs` (modify) — build `@emilio/meals`, merge `/protected/meals` static assets + `_worker.js/meals`, route `/protected/meals` in gateway
- `packages/culinary/` (create) — shared pure TypeScript culinary domain package:
  - `package.json`, `tsconfig.json`, `vitest.config.ts`
  - `src/index.ts`, `src/types.ts`, `src/units.ts`, `src/ingredient-names.ts`, `src/ingredient-parse.ts`, `src/ingredient-weights.ts`, `src/weight-table.generated.ts`, `src/servings-scale.ts`
  - `src/aisles.ts`, `src/pantry-staples.ts`, `src/dietary-exclusions.ts`, `src/cooking-layout.ts`, `src/consolidate-grocery.ts`, `src/normalize-recipe-core.ts`, `src/url-safety.ts`
- `apps/recipes/firestore.rules` (modify via `firestore-rules-author`) — additive household-scoped rules
- `services/recipe-worker/` (modify) — add recipe normalization queue listener, transactional claim, job runner, and reaper coverage:
  - `package.json`, `src/types.ts`, `src/firestore-store.ts`, `src/jobs.ts`, `src/reaper.ts`, `src/index.ts`
- `apps/meals/` (create) — Svelte 5 / SvelteKit Cloudflare app:
  - `package.json`, `svelte.config.js`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.js`, `postcss.config.js`, `playwright.config.ts`
  - `static/{favicon.png,apple-touch-icon.png,icon-192.png,icon-512.png,manifest.webmanifest}`
  - `src/{app.html,app.css,app.d.ts,hooks.server.ts}`
  - `src/lib/server/{session.ts,env.ts,firebase-rest.ts,image-sniff.ts,url-importer.ts,sync-index.ts}`
  - `src/routes/api/auth/{login,logout,firebase-token}/+server.ts`
  - `src/routes/api/uploads/{+server.ts,[key]/+server.ts}`
  - `src/routes/api/{import-url,sync-index}/+server.ts`
  - `src/lib/firebase/client.ts`
  - `src/lib/stores/{auth.svelte.ts,household.svelte.ts,recipe-index.svelte.ts,weekly-plan.svelte.ts,grocery-list.svelte.ts,theme.svelte.ts}`
  - `src/lib/recipes/{recipe-view-model.ts,recipe-mutations.ts,grocery-sync.ts}`
  - `src/lib/components/{Dialog.svelte,AppShell.svelte,SettingsDrawer.svelte,SignInView.svelte,CaptureDialog.svelte,RecipeCard.svelte,RecipePage.svelte,OriginalTextDrawer.svelte,RecipeEditForm.svelte,AddMealDrawer.svelte,PantrySweepDialog.svelte}`
  - `src/routes/{+layout.server.ts,+layout.svelte,+page.svelte,recipes/[id]/+page.svelte,recipes/[id]/edit/+page.svelte,plan/+page.svelte,shop/+page.svelte}`
  - `tests/{e2e/*.spec.ts}`

---

### Task 1: Shared Culinary Core (`packages/culinary`)

**Files:**
- Modify: `package.json` (add `"packages/*"` to `"workspaces"`)
- Create: `packages/culinary/package.json`, `packages/culinary/tsconfig.json`, `packages/culinary/vitest.config.ts`
- Create: `packages/culinary/src/{index,types,units,ingredient-names,ingredient-parse,ingredient-weights,weight-table.generated,servings-scale,aisles,pantry-staples,dietary-exclusions,cooking-layout,consolidate-grocery,normalize-recipe-core,url-safety}.ts`
- Test: `packages/culinary/src/{aisles,pantry-staples,dietary-exclusions,cooking-layout,consolidate-grocery,normalize-recipe-core}.test.ts`

**Interfaces:**
- Consumes: Ported pure modules from `apps/recipes/src/lib/{units,ingredient-names,ingredient-parse,ingredient-weights,weight-table.generated,servings-scale}.ts`, `apps/recipes/src/lib/services/{url-safety,ai-model-config}.ts`, and keyword categorizer from `apps/recipes/src/lib/grocery-utils.ts`.
- Produces (exported from `@emilio/culinary`):
  - Types (`src/types.ts`): `UnitFamily`, `IngredientItem`, `StepSegment`, `CookingStep`, `StepPhase`, `IngredientGroupLayout`, `CookingLayout`, `NormalizationStatus`, `RecipeDoc`, `RecipeIndexEntry`, `RecipeIndexDoc`, `DayKey`, `PlannedMeal`, `WeeklyPlanDoc`, `GrocerySourceBreakdown`, `GroceryItem`, `GroceryListDoc`, `HouseholdDoc`
  - `DEFAULT_AISLE_ORDER: readonly string[]`, `classifyAisle(name: string, storedCategory?: string): string`
  - `DEFAULT_PANTRY_STAPLES: readonly string[]`, `isPantryStapleItem(name: string, householdStaples: readonly string[]): boolean`
  - `DIETARY_CATEGORIES: readonly DietaryCategory[]`, `matchDietaryExclusions(ingredientNames: readonly string[], tags: readonly string[], exclusions: readonly string[], allergens?: readonly string[]): string[]`
  - `parseStepMarkup(markup: string): StepSegment[]`, `formatStepMarkup(segments: readonly StepSegment[]): string`, `scaleStepSegments(segments: readonly StepSegment[], factor: number): StepSegment[]`, `COOKING_LAYOUT_SCHEMA`
  - `consolidateGroceryList(meals: ReadonlyArray<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }>, opts: { householdStaples: readonly string[] }): GroceryItem[]`
  - `mergeGroceryItemsByKey(previous: Record<string, GroceryItem> | undefined, derived: readonly GroceryItem[]): { nextItemsByKey: Record<string, GroceryItem>; changedKeys: string[]; removedKeys: string[] }`
  - `normalizeRecipeCore(gemini: GoogleGenAI, input: { title?: string; sourceText?: string; ingredients?: Array<{ name: string; amount?: string; original?: string }>; steps?: string[]; servings?: number }, opts: { timeoutMs: number; externalSignal?: AbortSignal }): Promise<{ cookingLayout: CookingLayout; suggestedTitle?: string }>`
  - `assertSafeExternalUrl(rawUrl: string): void`, `GEMINI_TEXT_MODEL`

- [ ] **Step 1: Scaffold `packages/culinary` workspace and port existing pure modules**
  - Add `"packages/*"` to root `package.json` `workspaces`.
  - Create `packages/culinary/package.json` (`"name": "@emilio/culinary"`, `"type": "module"`, `"exports": { ".": "./src/index.ts" }`, deps: `@google/genai`, devDeps: `typescript`, `vitest`).
  - Copy & clean `units.ts`, `ingredient-names.ts`, `ingredient-parse.ts`, `ingredient-weights.ts`, `weight-table.generated.ts`, `servings-scale.ts`, `url-safety.ts` into `packages/culinary/src/` with zero Astro/React imports. Define all canonical shared types in `src/types.ts`.

- [ ] **Step 2: Write failing tests for `cooking-layout.ts` (including Review Focus #1)**
  - Create `packages/culinary/src/cooking-layout.test.ts` testing:
    - `parseStepMarkup('Sear {{2 lbs}} chicken until *golden brown*.')` produces `[text, amount(2,'lb','weight'), text, cue('golden brown'), text]`.
    - `formatStepMarkup(parseStepMarkup(...))` round-trips cleanly.
    - `scaleStepSegments` scales `{{1/2 tsp}}` by `0.5` -> `¼ tsp` (`0.25`, `tsp`) and `{{1 lb}}` by `2` -> `2 lbs`, promoting `48 tsp` -> `1 cup` via `bestDisplayUnit`.
    - Malformed markup `'Add {{2 cups stock and simmer'` does not throw and preserves all prose as text segments.

- [ ] **Step 3: Run test to verify failure, then implement `src/cooking-layout.ts`**
  - Run: `npm test -w @emilio/culinary -- cooking-layout.test.ts` -> Expected: FAIL (module missing).
  - Implement `parseStepMarkup`, `formatStepMarkup`, `scaleStepSegments`, and `COOKING_LAYOUT_SCHEMA` (Gemini structured response schema matching `CookingLayout`).
  - Re-run test -> Expected: PASS.

- [ ] **Step 4: Write failing tests for `aisles.ts`, `pantry-staples.ts`, and `dietary-exclusions.ts`**
  - `aisles.test.ts`: maps stored categories (`Meat` -> `Meat & Seafood`, `Dairy` -> `Dairy & Eggs`, `Spices` -> `Pantry`) and classifies legacy names (`chicken broth` -> `Pantry`, `yellow onion` -> `Produce`, `paper towels` -> `Household`, unknown -> `Other`).
  - `pantry-staples.test.ts`: matches normalized keys (`extra virgin olive oil`, `kosher salt`, `yellow onions`) against `householdStaples`; removing `'onion'` from `householdStaples` returns `false` immediately.
  - `dietary-exclusions.test.ts`: category `'Dairy'` matches `['unsalted butter', 'parmesan cheese']`; `'Gluten'` matches `['soy sauce', 'all-purpose flour']`; custom keyword `'cilantro'` matches `['fresh cilantro, chopped']`; non-matching ingredients return `[]`.

- [ ] **Step 5: Verify fail, implement `aisles.ts`, `pantry-staples.ts`, `dietary-exclusions.ts`, verify pass**
  - Run: `npm test -w @emilio/culinary -- aisles.test.ts pantry-staples.test.ts dietary-exclusions.test.ts` -> FAIL then PASS.

- [ ] **Step 6: Write failing tests for `consolidate-grocery.ts` (including Review Focus #2)**
  - `consolidate-grocery.test.ts`:
    - Skips meals with `isCooked: true`.
    - Merges same-family volume (`2 tbsp butter` + `1/4 cup butter` -> promoted US display unit), same-family weight (`8 oz chicken` + `1 lb chicken` -> `1½ lbs`), and count/each (`1 onion` + `0.5 onion` -> `1½ onions`).
    - Bridges volume + weight when USDA density exists (`1 cup all-purpose flour` + `125 g all-purpose flour` -> `250 g`), and falls back to readable combined string (`1 cup + 200 g`) when no density entry exists.
    - Scales each meal by `servingsMultiplier`, works on BOTH `cookingLayout` recipes AND legacy recipes lacking `cookingLayout` (using `ingredients[]` + `structuredIngredients[].category` + `classifyAisle`).
    - Retains `sourceRecipeIds` and `sourceBreakdown`.
    - `mergeGroceryItemsByKey`: preserves `isChecked`, `isPantrySkipped`, `pantrySweepReviewed`, and `manual:*` items; when an already-checked item (`1 lb chicken`) increases to `2 lbs`, sets `isChecked: false` and `addedDeltaText: '+1 lb'`; when a derived item drops to `0`, omits it from `nextItemsByKey` and lists it in `removedKeys`.

- [ ] **Step 7: Verify fail, implement `consolidate-grocery.ts`, verify pass**
  - Run: `npm test -w @emilio/culinary -- consolidate-grocery.test.ts` -> FAIL then PASS.

- [ ] **Step 8: Write failing test & implement `normalize-recipe-core.ts` + barrel `index.ts`**
  - `normalize-recipe-core.test.ts`: mocks `GoogleGenAI.models.generateContent`, verifies returned `cookingLayout` runs every ingredient and inline `amount` segment through `normalizeUnit` + `classifyAisle`, handles `externalSignal` / timeout cleanly, and rejects empty stepPhases/ingredientGroups.
  - Export everything cleanly from `packages/culinary/src/index.ts`.
  - Run: `npm test -w @emilio/culinary` and `npx tsc --noEmit -p packages/culinary/tsconfig.json` -> Expected: all PASS, 0 TS errors.

- [ ] **Step 9: Commit Task 1**
  - `git add package.json packages/culinary && git commit -m "feat(culinary): add shared unit, grocery, dietary, and cooking-layout package"`

---

### Task 2: SvelteKit App Shell, Botanical Theme & Icon Assets, Auth, Uploads, URL Import, Index Sync & Gateway Wiring

**Files:**
- Create: `apps/meals/{package.json,svelte.config.js,vite.config.ts,tsconfig.json,tailwind.config.js,postcss.config.js,wrangler.toml}`
- Create: `apps/meals/static/{favicon.png,apple-touch-icon.png,icon-192.png,icon-512.png,manifest.webmanifest}` (generated from `/home/antigravity/upload/965e77f7-e905-41c2-bcf3-44dce5059b1c/photo-20261222-105718-yvhpgw.jpg`)
- Create: `apps/meals/src/{app.html,app.css,app.d.ts,hooks.server.ts}`
- Create: `apps/meals/src/lib/server/{env.ts,session.ts,firebase-rest.ts,image-sniff.ts,url-importer.ts,sync-index.ts}`
- Create: `apps/meals/src/routes/api/auth/{login,logout,firebase-token}/+server.ts`
- Create: `apps/meals/src/routes/api/uploads/{+server.ts,[key]/+server.ts}`
- Create: `apps/meals/src/routes/api/{import-url,sync-index}/+server.ts`
- Modify: `scripts/build-all.mjs` (build `@emilio/meals` and mount `/protected/meals` in `_worker.js`)
- Test: `apps/meals/src/lib/server/{session,url-importer,sync-index}.test.ts`

**Interfaces:**
- Consumes: `@emilio/culinary` (`assertSafeExternalUrl`, `parseIngredientLine`, `classifyAisle`, `RecipeIndexEntry`, `RecipeDoc`).
- Produces:
  - `App.Locals.session: SessionPayload | null` populated by `hooks.server.ts` from `site_session` cookie (matching `apps/recipes/src/lib/session.ts` HMAC format exactly; supports `PUBLIC_TEST_MODE=true` cookie for Playwright E2E).
  - `POST /protected/meals/api/auth/login` (`{ idToken }` -> verifies Firebase ID token + `ALLOWED_EMAILS` / approved `users/{uid}` -> sets `site_session` cookie `path: '/'`, returns `{ user }`)
  - `POST /protected/meals/api/auth/logout` (clears session cookies)
  - `GET /protected/meals/api/auth/firebase-token` (returns `{ token, uid, familyId }`)
  - `POST /protected/meals/api/uploads` (multipart image -> raster sniff <= 10 MB -> uploads full image + optional client-supplied `thumb` ~420px JPEG to Firebase Storage -> `{ key, url: '/protected/meals/api/uploads/<key>', thumbUrl? }`)
  - `GET /protected/meals/api/uploads/[key]` (serves raster image with `nosniff` and `Cache-Control: public, max-age=31536000`)
  - `POST /protected/meals/api/import-url` (`{ url }` -> SSRF check -> extracts JSON-LD `schema.org/Recipe` + Cheerio clean `sourceText` + re-hosts best image to Storage non-blockingly -> `{ title, sourceUrl, sourceLabel, sourceText, prepTime, cookTime, servings, ingredients, steps, imageUrl, thumbUrl }`)
  - `POST /protected/meals/api/sync-index` (reads household recipes from Firestore using `mask.fieldPaths` excluding `versions` -> writes `families/{familyId}/meta/recipeIndex` -> `{ count, lastSyncedAt }`)

- [ ] **Step 1: Scaffold `apps/meals`, generate icon assets, and configure Heirloom Botanical Cookbook theme**
  - Configure `svelte.config.js` with `adapter()` from `@sveltejs/adapter-cloudflare` and `paths: { base: '/protected/meals' }`. Install `@fontsource/newsreader` and `@fontsource/dm-sans`.
  - Generate `favicon.png` (64x64), `apple-touch-icon.png` (180x180), `icon-192.png`, and `icon-512.png` in `apps/meals/static/` from `/home/antigravity/upload/965e77f7-e905-41c2-bcf3-44dce5059b1c/photo-20261222-105718-yvhpgw.jpg` (using `sharp` or Python Pillow), plus `static/manifest.webmanifest` (`start_url: '/protected/meals/'`, `theme_color: '#123726'`, `background_color: '#FAF5E8'`).
  - In `src/app.html`, link `%sveltekit.assets%/favicon.png`, `%sveltekit.assets%/apple-touch-icon.png`, `%sveltekit.assets%/manifest.webmanifest`, include `<meta name="color-scheme" content="light dark">` followed immediately by the tiny non-module FOUC script setting it from `localStorage.getItem('color-scheme') ?? 'light dark'` wrapped in `try/catch`, and `viewport-fit=cover` (NO `user-scalable=no`).
  - In `src/app.css`, define Heirloom Botanical Cookbook tokens via `light-dark()` (parchment `#FAF5E8` / deep forest `#0F241A`, elevated `#F3EBDA` / `#163124`, espresso ink `#2D1D14` / cream `#F5EDD9`, forest headings `#123726` / `#F5EDD9`, copper accent `#B84423` / `#DE6943`, antique gold hairlines `rgba(176,138,66,0.28)` / `rgba(209,172,91,0.26)`, herb sage `#497447` / `#78A674`), editorial serif headings (`Newsreader`) + `DM Sans` (`17.5px`, `1.6` line-height, `tabular-nums`), `:root:has(> head > meta[name="color-scheme"][content="dark"|"light"])` overrides, and native `dialog:modal` / `dialog::backdrop` scroll containment rules.

- [ ] **Step 2: Write failing unit tests for `session.ts`, `url-importer.ts`, and `sync-index.ts` (including Review Focus #4)**
  - `session.test.ts`: verifies token creation & HMAC verification matches `apps/recipes`'s `base64url(json).hmacSha256Hex` format, rejects expired/tampered tokens.
  - `url-importer.test.ts`:
    - Rejects SSRF URLs (`http://localhost:8788`, `http://169.254.169.254/latest/meta-data`, `http://10.0.0.5`).
    - Parses valid `schema.org/Recipe` JSON-LD (`@graph` array and direct object, `HowToSection`/`HowToStep`, ISO 8601 `PT20M` durations) AND builds clean verbatim `sourceText`.
    - Falls back cleanly to Cheerio readable text extraction when JSON-LD is absent.
    - When image re-host fetch fails (403/timeout), still succeeds with `imageUrl: undefined`.
  - `sync-index.test.ts`: confirms Firestore REST request passes `mask.fieldPaths` omitting `versions`, only queries `familyId == userFamilyId`, and builds compact `RecipeIndexEntry` entries.

- [ ] **Step 3: Verify fail, implement `src/lib/server/*`, `hooks.server.ts`, and API routes, verify pass**
  - Port minimal `FirebaseRestService` (with `mask.fieldPaths` query support + `createCustomToken` + Storage upload/download) and `image-sniff.ts` into `apps/meals/src/lib/server/`.
  - Implement all auth, upload, import-url, and sync-index API routes.
  - Run: `npm test -w @emilio/meals` and `npm run check -w @emilio/meals` -> Expected: PASS.

- [ ] **Step 4: Wire `/protected/meals` into `scripts/build-all.mjs` and verify unified build (Review Focus #5)**
  - Update `scripts/build-all.mjs` to build `@emilio/meals`, copy its `.svelte-kit/cloudflare` static assets (excluding `_worker.js`) into `dist/` (preserving `/protected/meals/_app/...` and `/protected/meals/*.png` paths), copy its `_worker.js` into `dist/_worker.js/meals`, and route `url.pathname.startsWith('/protected/meals')` to `meals.fetch(request, env, ctx)` before website fallback.
  - Inspect `apps/meals/.svelte-kit/cloudflare/` output structure and align `scripts/build-all.mjs` copy paths so `/protected/meals/_app/*` and `/protected/meals/favicon.png` exist in `dist/`.
  - Run root `npm run build` -> Expected: exits 0, `dist/_worker.js/index.js` routes `/protected/meals`, `/protected/recipes`, and `/`.

- [ ] **Step 5: Commit Task 2**
  - `git add apps/meals scripts/build-all.mjs && git commit -m "feat(meals): scaffold SvelteKit app, botanical theme/icons, auth, uploads, URL importer, and gateway"`

---

### Task 3: Household-Scoped Firestore Security Rules

**Files:**
- Modify: `apps/recipes/firestore.rules` (delegated to `firestore-rules-author`, audited by `firebase-rules-auditor`)

**Interfaces:**
- Consumes: Firestore schema in `docs/superpowers/specs/2026-12-22-family-meal-app-design.md` §7.3.
- Produces: Audited `firestore.rules` scoring >= 4 on `firebase-score-rules` rubric, allowing direct client reads/writes strictly for authenticated household members while keeping Chefboard's `grocery_lists/{listId}` intact and isolating other families' 21 recipes.

- [ ] **Step 1: Delegate rules authoring to `firestore-rules-author`**
  - Invoke `firestore-rules-author` subagent with `apps/recipes/firestore.rules`, the spec §7.3, and explicit requirements:
    - Preserve existing `grocery_lists/{listId}` (and `product_matches`) rules for Chefboard.
    - Add helper `isHouseholdMember(familyId)` checking `request.auth != null && exists(/databases/$(database)/documents/families/$(familyId)) && request.auth.uid in get(/databases/$(database)/documents/families/$(familyId)).data.members`.
    - `users/{uid}`: authenticated user can read own doc; can read another user doc only if both share the same non-null `familyId`. No client writes to `role`, `status`, or `familyId`.
    - `families/{familyId}`: `isHouseholdMember(familyId)` can read; can update only settings fields (`name`, `dietaryExclusions`, `aisleOrder`, `pantryStaples`, `lastUpdated`) with type/size limits, keeping `members` and `createdBy` immutable from client.
    - `families/{familyId}/meta/{docId}`, `recipeData/{recipeId}`, `weeklyPlans/{weekId}`, `groceryLists/{weekId}`: `isHouseholdMember(familyId)` read/write with document/list size bounds and field type validation.
    - `recipes/{recipeId}`: read/delete if `resource.data.familyId is string && isHouseholdMember(resource.data.familyId)`; create if `request.resource.data.familyId is string && isHouseholdMember(request.resource.data.familyId) && request.resource.data.createdBy == request.auth.uid`; update if existing `familyId` matches member AND `request.resource.data.familyId == resource.data.familyId` AND (`sourceText` immutable once set unless initially absent).

- [ ] **Step 2: Independent security audit via `firebase-rules-auditor` (Review Focus #3)**
  - Invoke `firebase-rules-auditor` passing `apps/recipes/firestore.rules`, `apps/meals/src`, and `docs/superpowers/specs/2026-12-22-family-meal-app-design.md`.
  - Revise via `firestore-rules-author` until auditor score is >= 4 with no high/critical findings (specifically confirming cross-household recipes and `familyId == null` recipes are denied).
  - Note: Do NOT deploy rules to live Firebase until user explicitly asks to deploy (keep them ready in the branch).

- [ ] **Step 3: Commit Task 3**
  - `git add apps/recipes/firestore.rules && git commit -m "security(firestore): add household-scoped rules for apps/meals"`

---

### Task 4: Background Recipe Normalization in `services/recipe-worker`

**Files:**
- Modify: `services/recipe-worker/package.json` (depend on `@emilio/culinary`)
- Modify: `services/recipe-worker/src/{types.ts,firestore-store.ts,jobs.ts,reaper.ts,index.ts}`
- Test: `services/recipe-worker/src/{jobs.test.ts,reaper.test.ts}`

**Interfaces:**
- Consumes: `@emilio/culinary` (`normalizeRecipeCore`, `CookingLayout`, `RecipeIndexEntry`).
- Produces:
  - `WorkerStore` additions: `claimRecipeNormalization(recipeId: string)`, `completeRecipeNormalization(recipeId: string, result: { familyId?: string; cookingLayout: CookingLayout; suggestedTitle?: string; indexEntry?: Partial<RecipeIndexEntry> })`, `failRecipeNormalization(recipeId: string, message: string)`, `reapStuckNormalizations(deadlineMs: number, now: number)`.
  - `runNormalizationForDoc(deps, recipeId): Promise<JobOutcome>` in `services/recipe-worker/src/jobs.ts`.
  - Firestore listener in `services/recipe-worker/src/index.ts` watching `recipes` where `normalizationStatus == 'pending'`, routed through a concurrency limiter (default `3`).

- [ ] **Step 1: Write failing tests in `services/recipe-worker/src/jobs.test.ts` and `reaper.test.ts` (including Review Focus #4)**
  - `jobs.test.ts`:
    - Claims pending recipe doc, calls `normalizeRecipe`, persists ONLY `cookingLayout` + status + index update, returns `'done'`.
    - Skips already-claimed doc (`claimRecipeNormalization` returns `null`) -> returns `'skipped'`.
    - On Gemini error/timeout, calls `failRecipeNormalization` and `logAiError('normalize', ...)` -> returns `'failed'`.
  - `reaper.test.ts`: `sweepStuckJobs` calls `reapStuckNormalizations` independently alongside grocery & imports and logs rescued count without throwing if one sweep errors.

- [ ] **Step 2: Verify fail, implement worker store/job/reaper/listener, verify pass**
  - Run: `npm test -w @emilio/recipe-worker` -> Expected: FAIL.
  - Implement transactional `claimRecipeNormalization` (`normalizationStatus == 'pending'` -> `'processing'` + `normalizationClaimedAt`), `completeRecipeNormalization` (writes ONLY `cookingLayout`, `normalizationStatus: 'complete'`, `normalizedAt`, deletes `normalizationClaimedAt`, backfills empty top-level `title`/`equipment`/`prepTime`/`cookTime`, and atomically updates `families/{familyId}/meta/recipeIndex` via dot-path if the index doc exists — NEVER writes `sourceText`, `ingredients`, or `steps`), `failRecipeNormalization`, and `reapStuckNormalizations`.
  - Wire listener in `src/index.ts` with clean `unsubNormalizations()` on SIGTERM/SIGINT.
  - Run: `npm test -w @emilio/recipe-worker && npm run check:ts -w @emilio/recipe-worker` -> Expected: all PASS.

- [ ] **Step 3: Commit Task 4**
  - `git add services/recipe-worker && git commit -m "feat(worker): add non-destructive background recipe normalization queue"`

---

### Task 5: Direct Firestore Stores, App Shell & Household Settings Drawer

**Files:**
- Create: `apps/meals/src/lib/firebase/client.ts`
- Create: `apps/meals/src/lib/stores/{auth.svelte.ts,household.svelte.ts,recipe-index.svelte.ts,weekly-plan.svelte.ts,grocery-list.svelte.ts,theme.svelte.ts}`
- Create: `apps/meals/src/lib/components/{Dialog.svelte,AppShell.svelte,SettingsDrawer.svelte,SignInView.svelte}`
- Create: `apps/meals/src/routes/{+layout.server.ts,+layout.svelte}`
- Test: `apps/meals/src/lib/stores/theme.test.ts`, `apps/meals/src/lib/components/dialog-fallback.test.ts`

**Interfaces:**
- Consumes: API endpoints from Task 2, `@emilio/culinary` types (`HouseholdDoc`, `RecipeIndexDoc`, `WeeklyPlanDoc`, `GroceryListDoc`, `DEFAULT_AISLE_ORDER`, `DEFAULT_PANTRY_STAPLES`, `DIETARY_CATEGORIES`).
- Produces:
  - Singleton reactive Svelte 5 stores (`.svelte.ts`) using direct Firestore `onSnapshot` listeners (with an in-memory mock adapter when `PUBLIC_TEST_MODE=true` so Playwright E2E runs deterministically without touching production Firebase!):
    - `authStore`: `{ user, familyId, ready, signInWithGoogle(), signOut() }`
    - `householdStore`: `{ family, members, dietaryExclusions, aisleOrder, pantryStaples, updateSettings(patch) }`
    - `recipeIndexStore`: `{ entries: RecipeIndexEntry[], loading, syncNow(), upsertEntry(entry), removeEntry(id) }` (triggers `POST /protected/meals/api/sync-index` once if `meta/recipeIndex` does not exist yet!)
    - `weeklyPlanStore`: `{ weekStartDate, plan, setWeek(isoMonday), addMeal(recipeId), removeMeal(recipeId), setDay(recipeId, day), setMultiplier(recipeId, multiplier), toggleCooked(recipeId) }`
    - `groceryListStore`: `{ list, items, loading, setChecked(key, checked), setPantrySkipped(key, skipped), addManualItem(name, amountText, aisle), removeManualItem(key), syncDerivedFromPlan(meals, recipesById, staples) }`
  - `Dialog.svelte`: native `<dialog closedby="any">` wrapper with Safari backdrop click fallback (`!('closedBy' in HTMLDialogElement.prototype)`), `showModal()`, Escape handling, visible Close button, and accessible `aria-labelledby`.

- [ ] **Step 1: Write failing tests for `theme.svelte.ts` and `Dialog` light-dismiss fallback**
  - `theme.test.ts`: verifies tri-state (`system` / `light` / `dark`), sets `<meta name="color-scheme">` to `'light dark'` / `'light'` / `'dark'`, removes `localStorage` entry on `'system'`, survives `localStorage` SecurityError.
  - `dialog-fallback.test.ts`: verifies backdrop click outside bounding rect closes `<dialog>` when `'closedBy' in HTMLDialogElement.prototype` is false, while clicks inside content box do not close it.

- [ ] **Step 2: Verify fail, implement Firebase client, direct `onSnapshot` stores (with test-mode harness), `Dialog.svelte`, `AppShell.svelte`, `SettingsDrawer.svelte`, `SignInView.svelte`, and root layout**
  - `AppShell.svelte`: 3-destination navigation (**Recipes**, **Plan**, **Shop**) — sticky bottom tab bar on narrow screens (`min-h-[44px]` per tab + safe-area-bottom), slim editorial top bar with small rounded botanical icon mark on `md:`+ screens, quiet Settings button opening `SettingsDrawer.svelte`.
  - `SignInView.svelte`: calm centered sign-in view featuring the botanical cookbook icon (`icon-192.png`), warm editorial serif title, and single Google Sign-In button.
  - `SettingsDrawer.svelte`: displays household name & members, curated + custom **Dietary Exclusions** manager, up/down reorderable **Store Aisles**, editable **Pantry Staples** chips (seeded from `DEFAULT_PANTRY_STAPLES` with add/remove), 3-state **Theme** selector (`System` / `Light` / `Dark`), "Sync Library Index" button, and Sign Out.
  - Run: `npm test -w @emilio/meals && npm run check -w @emilio/meals` -> Expected: PASS.

- [ ] **Step 3: Commit Task 5**
  - `git add apps/meals/src && git commit -m "feat(meals): add direct Firestore stores, editorial app shell, and household settings"`

---

### Task 6: Recipes Library, Capture Flow, Editorial Cooking Page & Edit View

**Files:**
- Create: `apps/meals/src/lib/recipes/{recipe-view-model.ts,recipe-mutations.ts}`
- Create: `apps/meals/src/lib/components/{CaptureDialog.svelte,RecipeCard.svelte,RecipePage.svelte,OriginalTextDrawer.svelte,RecipeEditForm.svelte}`
- Create: `apps/meals/src/routes/{+page.svelte,recipes/[id]/+page.svelte,recipes/[id]/edit/+page.svelte}`
- Test: `apps/meals/src/lib/recipes/{recipe-view-model,recipe-mutations}.test.ts`

**Interfaces:**
- Consumes: `recipeIndexStore`, `weeklyPlanStore`, `householdStore`, `@emilio/culinary` (`scaleIngredient`, `scaleStepSegments`, `gramsForIngredient`, `parseStepMarkup`, `formatStepMarkup`, `matchDietaryExclusions`, `classifyAisle`, `normalizeUnit`).
- Produces:
  - `toRenderableRecipe(doc: RecipeDoc, multiplier: number)` in `recipe-view-model.ts`: unifies `cookingLayout` recipes AND un-normalized legacy recipes into one clean view model (scaled Gather groups with optional USDA gram equivalents, scaled Execute phases with typed segments, `isNormalized` flag, `originalTextDisplay` falling back to legacy `ingredients[]` + `steps[]` when `sourceText` is absent).
  - `createRecipeFromUrl`, `createRecipeFromText`, `createManualRecipe`, `saveRecipeEdits`, `triggerNormalization`, `savePinnedNote` in `recipe-mutations.ts` (handles coexistence top-level mirroring, snapshots legacy `ingredients[]`/`steps[]` into `sourceText` before first edit, updates `meta/recipeIndex` atomically).

- [ ] **Step 1: Write failing tests for `recipe-view-model.ts` and `recipe-mutations.ts` (including Review Focus #3)**
  - `recipe-view-model.test.ts`:
    - Normalized recipe scaled to `2x` doubles Gather quantities AND inline step `amount` segments, adds USDA gram hint on `1 cup all-purpose flour` -> `(250g)` at `2x`.
    - Legacy recipe (no `cookingLayout`, no `sourceText`) renders immediately from `ingredients[]`/`steps[]` (honoring `ingredientGroups`/`stepGroups` when present), sets `isNormalized: false`, and builds readable `originalTextDisplay`.
  - `recipe-mutations.test.ts`:
    - `saveRecipeEdits` on a legacy recipe with no `sourceText` snapshots original `ingredients[]`/`steps[]` into `sourceText` ONCE before saving edits, mirrors edited fields to top-level `ingredients[]`/`steps[]` for Chefboard compatibility, and updates `meta/recipeIndex`.
    - `saveRecipeEdits` on an already-captured recipe never overwrites existing `sourceText`.

- [ ] **Step 2: Verify fail, implement `recipe-view-model.ts` and `recipe-mutations.ts`, verify pass**
  - Run: `npm test -w @emilio/meals -- recipe-view-model.test.ts recipe-mutations.test.ts` -> FAIL then PASS.

- [ ] **Step 3: Build Library page (`+page.svelte`), `CaptureDialog.svelte`, and `RecipeCard.svelte`**
  - Instant search (title + ingredient names), filter pills for Active Time (`<= 20m`, `<= 35m`, `<= 60m`), Key Equipment (top equipment from library), Household Tags, and Dietary Exclusions (default flags matches subtly; toggle to hide excluded recipes).
  - Calm editorial card/row with subtle thumbnail (`thumbUrl ?? images[0]`), editorial serif title, active time, key equipment, dietary badge if flagged, and instant `+ Plan` / `In Plan` toggle button (`44px` hit target, copper/sage accent).
  - `CaptureDialog.svelte` (built on `Dialog.svelte`): 3 tabs — **URL** (calls `/protected/meals/api/import-url`, saves & navigates immediately), **Paste Text** (saves verbatim `sourceText` with `normalizationStatus: 'pending'` & navigates immediately), **Manual** (opens clean creation form).

- [ ] **Step 4: Build Editorial Cooking Page (`RecipePage.svelte`, `OriginalTextDrawer.svelte`, `recipes/[id]/+page.svelte`) and `RecipeEditForm.svelte` (`recipes/[id]/edit/+page.svelte`)**
  - Live `onSnapshot` subscription to `recipes/{id}` + `families/{familyId}/recipeData/{id}` (auto-updates the instant VM worker finishes normalization!).
  - **Assess:** Calm editorial header photo (when present, rounded, restrained height), editorial serif Title, subtle source link + quiet **"Original text"** button opening `OriginalTextDrawer.svelte`, Scannable Spec Bar (Active Time vs Total Time, Yield + inline scaler `½x` / `1x` / `2x` / custom defaulting to URL query `?scale=` when opened from Plan, Key Equipment chips), **Pinned Family Notes** warm 1–2 line parchment/forest callout with antique-gold left rule editable in place (`onblur`/Save writes `recipeData.pinnedNote`), subtle status pill when `pending`/`processing`/`error` (with Retry) or quiet "Format for cooking" button on legacy recipes.
  - **Gather:** Grouped by phase in order of use; `tabular-nums` scaled quantity (+ quiet gram hint where known) + **bold ingredient** + *muted prep note*; tap row to gently dim/strike (local ephemeral Set, `cursor-pointer`, 44px min height).
  - **Execute:** Named editorial serif phase headings, atomic steps with **bold lead-in**, dynamically scaled inline copper-tinted `tabular-nums` amounts, *italicized sensory cues*, quiet indented technique note underneath; tap step to gently dim as a place-holder without hiding surrounding steps.
  - **Responsive layout:** `>= 900px` two-column CSS Grid (`minmax(280px, 35%) 1fr`) separated by a hairline antique-gold rule (mirroring an open cookbook spread), with `position: sticky` left Gather rail (`max-h-[calc(100dvh-5rem)] overflow-y-auto`); `< 900px` stacked with an `IntersectionObserver`-driven compact sticky `Ingredients ↑` jump-pill once Gather scrolls out of view.
  - **Edit View:** Clean editor for title, source label, photo upload/replace/remove (generating ~420px canvas thumbnail + uploading via `/protected/meals/api/uploads`), times, base servings, equipment, tags, grouped ingredients, and phased steps using `formatStepMarkup`/`parseStepMarkup` (`{{2 lbs}}` / `*sensory cue*` with inline helper hint).
  - Run: `npm run check -w @emilio/meals && npm test -w @emilio/meals` -> Expected: PASS.

- [ ] **Step 5: Commit Task 6**
  - `git add apps/meals/src && git commit -m "feat(meals): build recipe library, capture flow, editorial cooking page, and edit view"`

---

### Task 7: Plan (Weekly Lineup) & Shop (Smart Grocery List + Pantry Sweep)

**Files:**
- Create: `apps/meals/src/lib/recipes/grocery-sync.ts`
- Create: `apps/meals/src/lib/components/{AddMealDrawer.svelte,PantrySweepDialog.svelte}`
- Create: `apps/meals/src/routes/plan/+page.svelte`
- Create: `apps/meals/src/routes/shop/+page.svelte`
- Test: `apps/meals/src/lib/recipes/grocery-sync.test.ts`

**Interfaces:**
- Consumes: `weeklyPlanStore`, `groceryListStore`, `householdStore`, `recipeIndexStore`, `@emilio/culinary` (`consolidateGroceryList`, `mergeGroceryItemsByKey`).
- Produces:
  - `buildGroceryPatch(previousItemsByKey, meals, recipesById, householdStaples)` in `grocery-sync.ts` generating atomic Firestore dot-path updates (`itemsByKey.<key>`, `deleteField()`) so only changed/removed keys are written, never replacing sibling keys ticked concurrently at the store.

- [ ] **Step 1: Write failing tests for `grocery-sync.ts` (including Review Focus #2)**
  - `grocery-sync.test.ts`:
    - Produces targeted dot-path updates only for keys whose amount/sources/status changed and `DELETE` markers for removed derived keys, leaving untouched `itemsByKey.<other>` keys out of the update payload (preventing clobbering concurrent store ticks).
    - Preserves `manual:*` items and `isPantrySkipped` choices across plan edits; resets `isChecked` and sets `addedDeltaText` when a checked item's needed quantity grows.

- [ ] **Step 2: Verify fail, implement `grocery-sync.ts`, verify pass**
  - Run: `npm test -w @emilio/meals -- grocery-sync.test.ts` -> FAIL then PASS.

- [ ] **Step 3: Build Plan view (`routes/plan/+page.svelte` + `AddMealDrawer.svelte`)**
  - Monday-anchored week selector (This Week / Next Week / prev & next arrows, clean date range label).
  - Flexible "This Week's Lineup" queue: uncooked meals on top (pinned-day meals gently badged with `Mon`–`Sun`, unpinned meals cleanly queued), cooked meals in a muted "Cooked this week" section below.
  - Per-meal controls: optional day pin picker (`Unpinned`, `Mon`–`Sun`), serving multiplier (`½x`, `1x`, `2x`, `3x`), **Cooked** toggle, remove button, and tap title to open `/protected/meals/recipes/{id}?scale={multiplier}`.
  - `AddMealDrawer.svelte`: fast search + filters over `recipeIndexStore` showing active time, equipment chips, and dietary exclusion warnings; single tap adds/removes from active week.
  - Any Plan mutation (add/remove/scale/toggle cooked) triggers `syncDerivedFromPlan` in the background against the active week's fetched recipes (3–7 docs) so Shop is always fresh.

- [ ] **Step 4: Build Shop view (`routes/shop/+page.svelte` + `PantrySweepDialog.svelte`)**
  - Active week header matching Plan's selected week (auto-subscribes to the ~3–7 planned recipes so edits or newly completed normalizations also refresh the list seamlessly).
  - **30-Second Pantry Sweep:** Whenever derived items have `isPantryStaple && !pantrySweepReviewed && !isChecked`, show compact top banner ("Quick pantry sweep · N staples") opening `PantrySweepDialog.svelte` with instant one-tap "Already have" vs "Buy" actions (marking `pantrySweepReviewed: true` + `isPantrySkipped`). Skipped items remain toggleable in a collapsible "In pantry (N)" footer.
  - **Aisle Grouping & Live Sync:** Active items grouped strictly by `householdStore.aisleOrder`, showing `tabular-nums` quantity + ingredient name + quiet source breakdown (`Chicken Thighs · Stir Fry`) + optional `+added` badge when quantity increased on a previously checked item. Tapping an item calls `updateDoc` on `itemsByKey.<key>.isChecked` immediately and moves it to a muted collapsible "In cart (N)" section.
  - **Quick-Add Manual Staples:** Inline bar to add ad-hoc items (`milk`, `paper towels`, `coffee`) with optional amount and auto-guessed/selectable aisle; swipe or tap delete button on manual items.
  - Run: `npm run check -w @emilio/meals && npm test -w @emilio/meals` -> Expected: PASS.

- [ ] **Step 5: Commit Task 7**
  - `git add apps/meals/src && git commit -m "feat(meals): build flexible weekly plan and unit-normalized shop with pantry sweep"`

---

### Task 8: End-to-End Verification & Quality Gate

**Files:**
- Create: `apps/meals/playwright.config.ts`
- Create: `apps/meals/tests/e2e/{recipes-cook-flow.spec.ts,plan-and-shop-loop.spec.ts,settings-and-theme.spec.ts}`

**Interfaces:**
- Consumes: Built `apps/meals` in `PUBLIC_TEST_MODE=true` (and unified gateway build `dist/` via `npm run build`).
- Produces: Passing Vitest suites across all 3 workspaces (`@emilio/culinary`, `@emilio/recipe-worker`, `@emilio/meals`), passing Playwright E2E suite on desktop (`1280x800`) and mobile (`390x844`, WebKit/Chromium), and verified unified Cloudflare Pages build.

- [ ] **Step 1: Write Playwright E2E specs covering core loop and Review Focus #5**
  - `recipes-cook-flow.spec.ts`:
    - Opens `/protected/meals` as test household member; verifies library search, Active Time / Equipment / Dietary Exclusion filters.
    - Opens a normalized recipe: verifies wide-screen sticky Gather rail (`position: sticky`), taps `2x` and confirms BOTH Gather quantities AND inline step quantities double, taps an ingredient & step to dim, opens "Original text" drawer and dismisses via backdrop click + Escape (including testing fallback when `HTMLDialogElement.prototype.closedBy` is undefined!), edits Pinned Family Note in place, opens Edit View and saves an edit while verifying `Original text` remains unchanged.
    - Opens a legacy un-normalized recipe: verifies immediate readability + "Format for cooking" trigger.
    - Narrow mobile viewport (`390x844`): scrolls into steps and confirms sticky `Ingredients ↑` jump-pill appears and scrolls back to Gather.
  - `plan-and-shop-loop.spec.ts`:
    - Adds two meals from Library to Plan, pins one to `Tue`, sets the other to `2x`, switches to Shop.
    - Verifies unit-normalized merged totals across volume/weight/each + source recipe attribution + aisle grouping.
    - Runs 30-second Pantry Sweep to skip a staple and move it to "In pantry".
    - Checks off an item into "In cart", adds a manual staple (`paper towels`), returns to Plan to mark one meal **Cooked** -> confirms Shop cleanly subtracts un-shared ingredients while keeping manual staple and remaining check-offs intact.
  - `settings-and-theme.spec.ts`:
    - Opens Household Settings drawer, toggles Light / Dark / System and verifies `<meta name="color-scheme">` updates, reorders an aisle and verifies Shop updates order, adds a custom dietary exclusion (`cilantro`) and verifies Library flags matching recipe.

- [ ] **Step 2: Run full verification suite across workspaces**
  - `npm test -w @emilio/culinary` -> Expected: PASS
  - `npm test -w @emilio/recipe-worker && npm run check:ts -w @emilio/recipe-worker` -> Expected: PASS
  - `npm test -w @emilio/meals && npm run check -w @emilio/meals` -> Expected: PASS
  - `npm run test:e2e -w @emilio/meals` -> Expected: all specs PASS
  - Root `npm run build` -> Expected: exits 0, `dist/_worker.js/index.js` cleanly mounts `/protected/meals`, `/protected/recipes`, and `/`, with zero breakage to `@emilio/recipes` or `@emilio/website`.

- [ ] **Step 3: Commit Task 8**
  - `git add apps/meals/playwright.config.ts apps/meals/tests && git commit -m "test(meals): add Playwright E2E suite for Recipes, Plan, Shop, and mobile/Safari flows"`
