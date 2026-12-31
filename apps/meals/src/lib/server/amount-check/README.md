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
- `photos.ts`, `read-photos.ts`, `readings.ts`: the photos of the printed pages, and the button that has
  Google's AI read them. Two models read on their own, are never told an amount, and have to agree. All
  presses together stop at $1 (`LIMIT_USD`). What was read and spent is in `amount_readings`.
- `lib/amount-check/photo-pack.ts`: the button that saves the page photos and a list as one zip, for
  somebody to compare elsewhere. All of it happens in the browser.

The groups on the page: "These lost a number" has proof, "These probably did" has a hint, "Can't tell"
has nothing, or hints both ways, "Probably right" is only supported by its wording, and "Look at these
yourself" can't be put right from here. Chefboard keeps its own copy of the parser, so there a typed
"1-1/2" still counts as 1.

When it is all done, delete this folder, `lib/amount-check`, `lib/components/amount-check`,
`routes/amounts`, `routes/api/amounts`, `tests/amounts`, `tests/e2e/amounts.spec.ts`, its line in
`AppShell.svelte`, and the three collections. Keep the parser fix in `packages/culinary`.
