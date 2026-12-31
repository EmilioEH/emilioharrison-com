# The cooking format test

A temporary page, `/protected/meals/format-test`. One button runs the new cooking format
(`packages/culinary/src/cooking-format*.ts`) with several AIs, checks the answers with code, and makes
one file to send to Claude.

- Round one compared three ways of using Gemini. `gemini-helium` did best.
- Round two, the one in this code, gives the same recipes and the same questions to Claude Haiku 5.5
  and Claude Sonnet 5.6, and adds the family's pork tamales for all of them. The Gemini answers from
  round one are used again.
- It needs two secrets on the server: `GEMINI_API_KEY` and `ANTHROPIC_API_KEY`.
- It runs once. `LIMIT_USD` in `models.ts` holds for both companies together: the most a question can
  cost is set aside before it is asked.
- It only reads recipes. Everything it saves is in the Firestore collection `model_tests`, in
  documents that start with `format-`. The browser can't read that collection.
- Nothing else in the app uses it, and nothing in the app uses the new format yet.

When the test is over, delete `routes/format-test`, `routes/api/format-test`, `lib/format-test`,
`lib/server/format-test`, `tests/e2e/format-test.spec.ts`, its line in `AppShell.svelte`, the package
`@anthropic-ai/sdk` if Claude is not used, and the `format-` documents.
