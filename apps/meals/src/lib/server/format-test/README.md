# The cooking format test

A temporary page, `/protected/meals/format-test`. One button runs the live cooking format on the
family's tamales and on ten made-up recipes that are hard in different ways, and makes one file to
send to Claude. Unlike the test of the morning of Dec 31, 2026, it uses the app's own settings.

- `made-up.ts` holds the recipes, each with what a right answer looks like. That was written before
  the first run.
- The file has the AI's raw answers, what the checks sent back, the layout the app would save, and
  the time and cost of each run.
- It runs once and stops at `LIMIT_USD` in `cost.ts`. A recipe can only start while the most it can
  cost still fits, so if answers cost far more than expected, the last recipes don't run.
- It only reads the family's recipes. What it saves is in the Firestore collection `model_tests`, in
  documents that start with `live-format-`. The browser can't read that collection.

When the test is over, delete `routes/format-test`, `routes/api/format-test`, `lib/format-test`,
`lib/server/format-test`, `tests/e2e/format-test.spec.ts`, its line in `AppShell.svelte`, and the
`live-format-` documents. `lib/server/remove-format-test.ts` shows a way to do the last part.
