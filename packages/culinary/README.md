# Culinary

The kitchen rules Our Table shares between its pages, its server and the recipe worker: amounts, food names, weights, the shopping list and the cooking format. No page code lives here.

## Food weights

`src/food-weights.ts` is one list, with one entry per food: what a cup weighs, what a piece weighs if people count it, where the figure comes from, and the food's other names. `src/ingredient-weights.ts` finds a food in it and writes the weight shown beside an amount. The recipe page, the steps and the shopping list all use it.

To add a food:

1. Take the figure from USDA or the maker's label, and name that source. With no sound figure, leave the food out: a blank is better than a guess.
2. Add other names to the entry only when they weigh the same. Plurals are handled already.
3. Give a food its own entry when it weighs differently, like garlic powder and fresh garlic, or dry and cooked rice.
4. Add a line to `src/ingredient-weights.test.ts`.

Names are matched whole. There is no typo or part-name matching here, because a loose match would print a wrong weight.

Kosher salt means Diamond Crystal, the brand the family buys, unless a recipe names Morton.

## The cooking format

`src/cooking-format-core.ts` asks the AI twice: first to sort the ingredients, then to order the steps. Code does the rest, so the same rules hold for every recipe:

1. `cooking-format-notes.ts` takes notes on making ahead, storing and reheating out before the AI reads the steps. The AI names any that are left by number, and is believed only where no cooking gets lost. Notes are saved word for word. `cooking-format-notes.fixtures.ts` lists the wordings it is tested on.
2. `cooking-format.ts` checks each answer against the recipe. A wrong one goes back once.
3. `cooking-format-finish.ts` puts the recipe's own words where the second answer is still wrong, and works out the total time. It does that before any step is split, so splitting never makes a recipe longer.
4. `cooking-format-split.ts` takes a step apart when it still holds three jobs or more.

Raise `FORMAT_VERSION` in `cooking-format-layout.ts` when a change is worth another run. The page then offers "Update the format" on older ones, but never by itself.
