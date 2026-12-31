import type { NormalizeRecipeInput } from '@emilio/culinary'

export interface KnownRecipe {
  key: string
  title: string
  why: string
  input: NormalizeRecipeInput
  /** One line per ingredient, the way a careful person would write it down. */
  ingredients: string[]
  /** Only the steps. Notes about storage, other batches and swaps are not part of the answer. */
  steps: string[]
  /** One word or phrase from each part of the method, in cooking order. */
  order: RegExp[]
}

/**
 * Made up for this test, so the right answer is known. Each one holds the traps that real recipes
 * have set: two columns mixed together, a second set of amounts, notes, and things left unsaid.
 */
const HAND_PIES: KnownRecipe = {
  key: 'k1',
  title: 'Chicken and Corn Hand Pies',
  why: 'Made up for this test: two columns run together, and notes that must stay out.',
  input: {
    title: 'Chicken and Corn Hand Pies',
    sourceText: `WEEKEND BAKING
Chicken and Corn Hand Pies
MAKES 12 pies     HANDS-ON 45 min     TOTAL 1 hr 50 min

Notes on our changes
Makes 12 pies instead of 8. We swapped the lard for cold butter, and the cream for whole milk.

Ingredients
FILLING                                        DOUGH
1¼ lb boneless chicken thighs, cut             3 cups all-purpose flour
  into ½-inch pieces                           1½ tsp fine salt
2 tbsp olive oil                               1 cup cold unsalted butter, cubed
1 small yellow onion, finely diced             ½ cup ice water
1½ cups corn kernels                           TO FINISH
¾ tsp smoked paprika                           1 large egg, beaten
1 tsp kosher salt                              1 tbsp sesame seeds (optional)
2 tsp cornstarch
⅓ cup whole milk

Instructions
1 Make the dough. Rub the cold butter into the flour and fine salt until it looks like coarse crumbs.
  Stir in the ice water, press into a disk, wrap and chill for 1 hour.
2 Cook the filling. Heat the olive oil in a large skillet over medium-high heat. Brown the chicken
  for 6 minutes. Add the onion, corn, smoked paprika and kosher salt and cook 5 minutes until the
  onion is soft.
3 Thicken it. Whisk the cornstarch into the milk, pour it into the skillet and simmer 2 minutes until
  thick. Let the filling cool completely.
4 Shape the pies. Heat the oven to 400°F. Roll the dough out and cut 12 circles. Spoon filling onto
  each one, fold and crimp the edges with a fork.
5 Bake. Brush with the beaten egg, scatter over the sesame seeds and bake 25 minutes until deep
  golden. Rest 10 minutes before eating.

MAKE-AHEAD                          FREEZING                          REHEATING
The filling keeps 2 days in         Freeze baked pies for up          Reheat from frozen at 325°F
the refrigerator.                   to 3 months.                      for 18 minutes.

DOUBLE BATCH OF DOUGH: 6 cups all-purpose flour, 1 tbsp fine salt, 2 cups cold unsalted butter, 1 cup ice water.`,
  },
  ingredients: [
    '1¼ lb boneless chicken thighs',
    '2 tbsp olive oil',
    '1 small yellow onion',
    '1½ cups corn kernels',
    '¾ tsp smoked paprika',
    '1 tsp kosher salt',
    '2 tsp cornstarch',
    '⅓ cup whole milk',
    '3 cups all-purpose flour',
    '1½ tsp fine salt',
    '1 cup unsalted butter',
    '½ cup ice water',
    '1 large egg',
    '1 tbsp sesame seeds',
  ],
  steps: [
    'Rub the cold butter into the flour and fine salt until it looks like coarse crumbs. Stir in the ice water, press into a disk, wrap and chill for 1 hour.',
    'Heat the olive oil in a large skillet over medium-high heat. Brown the chicken for 6 minutes. Add the onion, corn, smoked paprika and kosher salt and cook 5 minutes until the onion is soft.',
    'Whisk the cornstarch into the milk, pour it into the skillet and simmer 2 minutes until thick. Let the filling cool completely.',
    'Heat the oven to 400°F. Roll the dough out and cut 12 circles. Spoon filling onto each one, fold and crimp the edges with a fork.',
    'Brush with the beaten egg, scatter over the sesame seeds and bake 25 minutes until deep golden. Rest 10 minutes before eating.',
  ],
  order: [/crumbs/i, /chill/i, /brown/i, /paprika/i, /cornstarch/i, /cool/i, /crimp/i, /brush/i, /rest/i],
}

const BRAISED_BEEF: KnownRecipe = {
  key: 'k2',
  title: 'Braised Beef with Polenta and Green Sauce',
  why: 'Made up for this test: long, three parts, and the recipe leaves out the oven heat.',
  input: {
    title: 'Braised Beef with Polenta and Green Sauce',
    sourceText: `Braised Beef with Polenta and Green Sauce
Serves 6

A slow Sunday dinner. My aunt always made it with short ribs, and it is just as good with lamb.

For the beef
3 lb beef chuck, cut into 2-inch pieces
2½ tsp kosher salt, divided
1 tbsp canola oil
2 yellow onions, sliced
6 cloves garlic, 4 smashed and 2 grated
2 tbsp tomato paste
1 cup dry red wine
2 cups beef stock
3 sprigs thyme
1 bay leaf

For the polenta
5 cups water
1¼ cups coarse polenta
3 tbsp unsalted butter
¾ cup grated Parmesan

For the green sauce
1 cup parsley leaves, chopped
2 tbsp capers, drained
½ cup olive oil
1 tbsp red wine vinegar

Method
Season the beef with 2 teaspoons of the salt. Heat the canola oil in a heavy pot over medium-high heat and brown the beef in two batches, about 8 minutes each. Set it aside.
Turn the heat down to medium. Cook the onions in the same pot for 10 to 12 minutes until soft and brown. Add the smashed garlic and the tomato paste and stir for 1 minute.
Pour in the wine and let it bubble until almost gone. Return the beef with the stock, thyme and bay leaf. Cover and move the pot to a low oven until a fork slides in with no effort.
About 45 minutes before you want to eat, bring the water to a boil. Pour in the polenta slowly, whisking all the time. Lower the heat and cook 35 minutes, stirring often. Take it off the heat and beat in the butter and Parmesan.
While the polenta cooks, stir together the parsley, capers, olive oil, vinegar, the grated garlic and the last ½ teaspoon of salt.
Take out the thyme and bay leaf. Spoon the beef over the polenta and finish with the green sauce.

Tip: If the polenta gets stiff while it waits, whisk in a splash of hot water.
Leftovers keep 4 days in the refrigerator.`,
    servings: 6,
  },
  ingredients: [
    '3 lb beef chuck',
    '2½ tsp kosher salt',
    '1 tbsp canola oil',
    '2 yellow onions',
    '6 cloves garlic',
    '2 tbsp tomato paste',
    '1 cup dry red wine',
    '2 cups beef stock',
    '3 sprigs thyme',
    '1 bay leaf',
    '5 cups water',
    '1¼ cups coarse polenta',
    '3 tbsp unsalted butter',
    '¾ cup Parmesan',
    '1 cup parsley leaves',
    '2 tbsp capers',
    '½ cup olive oil',
    '1 tbsp red wine vinegar',
  ],
  steps: [
    'Season the beef with 2 teaspoons of the salt. Heat the canola oil in a heavy pot over medium-high heat and brown the beef in two batches, about 8 minutes each. Set it aside.',
    'Turn the heat down to medium. Cook the onions in the same pot for 10 to 12 minutes until soft and brown. Add the smashed garlic and the tomato paste and stir for 1 minute.',
    'Pour in the wine and let it bubble until almost gone. Return the beef with the stock, thyme and bay leaf. Cover and move the pot to a low oven until a fork slides in with no effort.',
    'About 45 minutes before you want to eat, bring the water to a boil. Pour in the polenta slowly, whisking all the time. Lower the heat and cook 35 minutes, stirring often. Take it off the heat and beat in the butter and Parmesan.',
    'While the polenta cooks, stir together the parsley, capers, olive oil, vinegar, the grated garlic and the last ½ teaspoon of salt.',
    'Take out the thyme and bay leaf. Spoon the beef over the polenta and finish with the green sauce.',
    'If the polenta gets stiff while it waits, whisk in a splash of hot water.',
  ],
  // The green sauce is made while the polenta cooks, so either may come first.
  order: [/batches/i, /tomato paste/i, /wine/i, /oven/i, /polenta/i, /spoon/i],
}

export const KNOWN_RECIPES: readonly KnownRecipe[] = [HAND_PIES, BRAISED_BEEF]
