# The cooking format test

A temporary page, `/protected/meals/format-test`. One button runs the new cooking format
(`packages/culinary/src/cooking-format*.ts`) on a few of the family's recipes with the AI the app
uses and with a stronger one, checks the answers with code, and makes one file to send to Claude.

- It runs once and stops at `LIMIT_USD` in `models.ts`.
- It only reads recipes. Everything it saves is in the Firestore collection `model_tests`, in
  documents that start with `format-`. The browser can't read that collection.
- Nothing else in the app uses it, and nothing in the app uses the new format yet.

When the test is over, delete `routes/format-test`, `routes/api/format-test`, `lib/format-test`,
`lib/server/format-test`, `tests/e2e/format-test.spec.ts`, its line in `AppShell.svelte`, and the
`format-` documents.
