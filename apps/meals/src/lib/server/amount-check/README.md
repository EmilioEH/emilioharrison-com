# The check of amounts that lost a number

A temporary page, `/protected/meals/amounts`. A clean-up of the saved recipes on July 26, 2026
(`apps/recipes/scripts/normalize-ingredients.ts`) could take the first number out of a line:
"1 1/2 pounds" became "1/2 pounds", and "1 14-ounce can" became "14-ounce can". Both apps show the
same recipes, so both show those amounts.

- `clean-up.ts`: a frozen copy of the rule that did it, only to test what a line may have been.
- `find.ts`, `evidence.ts`: which lines are suspect, and what else in the recipe shows the right
  amount. No AI is used.
- `correct.ts`: puts the number back everywhere the recipe keeps it.
- `run.ts`: reads and saves. A correction only goes onto the version of the recipe that was checked,
  and is saved together with the old values in `amount_fixes`. Answers are in `amount_answers`.

When it is all done, delete this folder, `lib/amount-check`, `lib/components/amount-check`,
`routes/amounts`, `routes/api/amounts`, `tests/amounts`, `tests/e2e/amounts.spec.ts`, its line in
`AppShell.svelte`, and the two collections. Keep the parser fix in `packages/culinary`.
