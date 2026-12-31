# The blind AI test

A temporary page, `/protected/meals/ai-test`, that compares three Gemini models on the family's own
recipes. Nothing in the app depends on it.

- It can be started once and stops at $1 (`LIMIT_USD` in `models.ts`).
- The pass mark is in `pass-mark.ts`. It was written before any model had been run, so don't change
  it to fit a result.
- Everything it saves is in the Firestore collection `model_tests`. It never writes to a recipe.

When the test is over, delete `routes/ai-test`, `routes/api/ai-test`, `lib/model-test`,
`lib/server/model-test`, `lib/components/ai-test`, `tests/ai-test`, `tests/e2e/ai-test.spec.ts`, its
line in `AppShell.svelte`, and the `model_tests` collection.
