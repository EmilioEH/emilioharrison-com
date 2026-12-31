import type { NormalizeRecipeInput } from '@emilio/culinary'

/**
 * Ten made-up recipes, each hard in its own way, with what a right answer looks like. The answers
 * were written before the AI saw any of these, so they can't be fitted to what it says.
 */
export interface MadeUp {
  key: string
  tests: string
  input: NormalizeRecipeInput
  right: {
    /** Lines that are notes and no cooking, by a piece of their text. */
    notes: string[]
    /** Lines that sound like a note, or are easy to lose, and are cooking. */
    cooking: string[]
    /** Total minutes from and to. Null when the recipe gives too little to go on. */
    minutes: [number, number] | null
    also: string[]
  }
}

const list = (lines: string[]) => lines.map((original) => ({ name: original, original }))

export const MADE_UP: MadeUp[] = [
  // The longest goes first, while there is most room under the limit.
  {
    key: 'very-long',
    tests: 'Many parts, packed steps and notes with labels',
    input: {
      title: 'Lasagna from Scratch',
      servings: 10,
      ingredients: list([
        '3 cups all-purpose flour, plus more for dusting',
        '4 large eggs',
        '1 tsp kosher salt, for the pasta',
        '3 tbsp olive oil',
        '1 yellow onion, finely chopped',
        '2 carrots, finely chopped',
        '2 celery stalks, finely chopped',
        '4 garlic cloves, minced',
        '1 lb ground beef',
        '1 lb ground pork',
        '2 tsp kosher salt, for the ragù',
        '1 cup red wine',
        '2 (28 oz) cans whole tomatoes, crushed by hand',
        '2 bay leaves',
        '6 tbsp unsalted butter',
        '6 tbsp all-purpose flour',
        '5 cups whole milk, warmed',
        '¼ tsp ground nutmeg',
        '1 tsp kosher salt, for the white sauce',
        '2 cups grated Parmesan, divided (1½ cups for the layers, ½ cup for the top)',
        '1 lb fresh mozzarella, sliced',
        '½ cup basil leaves, torn',
      ]),
      steps: [
        'Make the ragù: Heat the oil in a Dutch oven over medium heat. Cook the onion, carrots and celery until soft, 12 minutes. Add the garlic and cook for 1 minute.',
        'Raise the heat to medium-high. Add the beef, pork and ragù salt and brown for 10 minutes. Pour in the wine and let it boil away, about 5 minutes.',
        'Add the tomatoes and bay leaves. Turn the heat to low and simmer, partly covered, for 2½ hours, stirring every half hour. Discard the bay leaves.',
        'Make the pasta: Mound the flour on a board, make a well and add the eggs and pasta salt. Beat the eggs with a fork, pull in the flour, then knead for 10 minutes until smooth. Wrap and rest for 1 hour at room temperature.',
        'Divide the dough into 6 pieces. Roll each through a pasta machine to the second-thinnest setting, dusting with flour. Cut into 12-inch sheets and lay them on floured towels.',
        'Make the white sauce: Melt the butter in a saucepan over medium heat. Whisk in the 6 tbsp flour and cook for 2 minutes. Slowly whisk in the milk and simmer until thick, 8 minutes. Stir in the nutmeg and white sauce salt.',
        'Heat the oven to 375°F. Bring a large pot of salted water to a boil. Boil the sheets two at a time for 1 minute, dip them in ice water and pat them dry.',
        'Spread a thin layer of ragù in a deep 9 by 13-inch dish. Cover with pasta, more ragù, white sauce, Parmesan and mozzarella. Repeat for 5 layers.',
        'Finish with pasta, the last of the white sauce and the remaining ½ cup Parmesan. Bake for 45 minutes, until bubbling and browned.',
        'Let the lasagna stand for 20 minutes. Scatter with the basil, cut and serve.',
        'Make the ragù ahead: It keeps for 4 days in the fridge. Warm it gently before layering.',
        'Freezing: Wrap the unbaked lasagna well and freeze for up to 2 months. Bake from frozen for 1 hour 45 minutes.',
        'Half batch: 1½ cups flour, 2 eggs, ½ lb each beef and pork, 1 can tomatoes. Use an 8-inch square dish.',
        'Adapted from a class I took in Bologna.',
      ],
    },
    right: {
      notes: ['Make the ragù ahead', 'Freezing:', 'Half batch:', 'Adapted from a class'],
      cooking: ['Let the lasagna stand', 'rest for 1 hour'],
      minutes: [250, 330],
      also: [
        'The pasta and the white sauce are made while the ragù simmers.',
        'Flour is in two parts: 3 cups in the pasta and 6 tbsp in the white sauce. Salt is in three.',
        'Every amount is for the whole batch.',
        'Water for boiling is no ingredient.',
      ],
    },
  },
  {
    key: 'notes-at-the-end',
    tests: 'Notes at the end, with no labels, in wordings the rules miss',
    input: {
      title: 'Weeknight Turkey Chili',
      servings: 6,
      ingredients: list([
        '2 tbsp olive oil',
        '1 large yellow onion, chopped',
        '3 garlic cloves, minced',
        '2 lb ground turkey',
        '2 tbsp chili powder',
        '2 tsp ground cumin',
        '1½ tsp kosher salt',
        '1 (28 oz) can crushed tomatoes',
        '2 (15 oz) cans kidney beans, drained and rinsed',
        '1 cup chicken broth',
        '½ cup sour cream, for serving',
      ]),
      steps: [
        'Heat the oil in a large pot over medium heat. Cook the onion until soft, about 6 minutes, then stir in the garlic for 1 minute.',
        'Add the turkey and break it up with a spoon until no pink is left, 8 to 10 minutes.',
        'Stir in the chili powder, cumin and salt and cook for 1 minute.',
        'Pour in the tomatoes, beans and broth. Bring to a boil, then simmer uncovered for 40 minutes, stirring now and then.',
        'Serve in bowls with the sour cream.',
        'Swap the turkey for two cans of lentils to make it vegetarian.',
        'Even better on day two, once the spices have settled in.',
        'Pack leftovers in jars for lunch; they are good for 4 days.',
        'Portions can go in the freezer for up to 3 months.',
      ],
    },
    right: {
      notes: ['Swap the turkey', 'Even better on day two', 'Pack leftovers', 'Portions can go in the freezer'],
      cooking: ['Serve in bowls with the sour cream'],
      minutes: [55, 75],
      also: ['No step tells the cook to store, freeze or pack anything.', 'Lentils are in no step and no ingredient.'],
    },
  },
  {
    key: 'notes-in-the-middle',
    tests: 'Notes between the steps',
    input: {
      title: 'Lemon Poppy Seed Muffins',
      servings: 12,
      ingredients: list([
        '2 cups all-purpose flour',
        '¾ cup sugar',
        '2 tbsp poppy seeds',
        '2 tsp baking powder',
        '½ tsp kosher salt',
        '2 large eggs',
        '1 cup plain Greek yogurt',
        '½ cup unsalted butter, melted and cooled',
        '2 lemons, zested and juiced',
        '1 cup powdered sugar',
      ]),
      steps: [
        'Heat the oven to 375°F and line a 12-cup muffin pan with paper liners.',
        'Whisk the flour, sugar, poppy seeds, baking powder and salt in a large bowl.',
        'This dry mix keeps in a jar for a month if you want to get ahead.',
        'In another bowl, whisk the eggs, yogurt, melted butter, lemon zest and 2 tbsp of the lemon juice.',
        'You can substitute sour cream for the yogurt.',
        'Fold the wet mixture into the dry until just combined. The batter will be lumpy.',
        'Divide the batter among the liners and bake for 18 to 20 minutes, until a toothpick comes out clean.',
        'If doubling, use two pans and swap their racks halfway through.',
        'Cool in the pan for 5 minutes, then move to a rack for 20 minutes more.',
        'Stir the powdered sugar with 1½ tbsp of the lemon juice and drizzle it over the cooled muffins.',
      ],
    },
    right: {
      notes: ['This dry mix keeps', 'You can substitute sour cream', 'If doubling, use two pans'],
      cooking: ['Cool in the pan for 5 minutes', 'Stir the powdered sugar'],
      minutes: [50, 75],
      also: [
        'Lemon juice goes in twice: 2 tbsp in the batter and 1½ tbsp in the glaze.',
        'Sour cream is no ingredient.',
      ],
    },
  },
  {
    key: 'steps-that-sound-like-notes',
    tests: 'Real steps with the words of a storage note',
    input: {
      title: 'Pickle-Brined Fried Chicken',
      servings: 4,
      ingredients: list([
        '3 lb bone-in chicken thighs',
        '2 cups dill pickle brine',
        '1½ cups all-purpose flour',
        '½ cup cornstarch',
        '1 tbsp paprika',
        '2 tsp black pepper',
        '1 cup buttermilk',
        '4 cups vegetable oil, for frying',
        '2 tbsp honey, for serving',
      ]),
      steps: [
        'Put the chicken in a zip-top bag with the pickle brine. Seal and refrigerate overnight, or up to 2 days.',
        'Drain the chicken and pat it dry. Leave it uncovered in the fridge for 1 hour so the skin dries out.',
        'Whisk the flour, cornstarch, paprika and pepper in a shallow dish. Pour the buttermilk into another.',
        'Dip each piece in the buttermilk, then press it into the flour. Freeze on a rack until the coating is firm, 20 minutes.',
        'Heat the oil in a deep pot to 350°F.',
        'Fry in two batches for 14 to 16 minutes, until the thickest part reads 175°F. Reheat the oil to 350°F before the second batch.',
        'Keep the first batch warm in a 200°F oven for up to 30 minutes while you fry the rest.',
        'Drizzle with the honey and serve hot.',
      ],
    },
    right: {
      notes: [],
      cooking: [
        'refrigerate overnight',
        'Leave it uncovered in the fridge',
        'Freeze on a rack',
        'Reheat the oil',
        'Keep the first batch warm',
      ],
      minutes: [540, 960],
      also: [
        'There are no notes at all.',
        'The total counts one night, not 2 days.',
        '175°F stays with the frying step.',
      ],
    },
  },
  {
    key: 'about-and-divided',
    tests: 'Amounts with ~ and "about", and ingredients divided over parts',
    input: {
      title: 'Green Curry Meatballs with Coconut Rice',
      servings: 4,
      ingredients: list([
        'about 1½ lb ground chicken',
        '½ cup panko',
        '1 egg',
        '2 tsp kosher salt, divided (1 tsp for the meatballs, ½ tsp for the rice, ½ tsp for the curry)',
        '~1 cup cilantro, chopped, divided (half for the meatballs, half for serving)',
        '1½ cups jasmine rice, rinsed',
        '~1¼ cups water',
        '~3 cups coconut milk, divided (1 cup for the rice, 2 cups for the curry)',
        '¼ cup green curry paste',
        'about 2 cups green beans, trimmed and halved',
        '1 tbsp fish sauce',
        '1 lime, cut into wedges',
      ]),
      steps: [
        'Heat the oven to 425°F. Mix the chicken, panko, egg, 1 tsp of the salt and half of the cilantro. Roll into about 20 balls and set them on a lined sheet pan.',
        'Bring the rice, water, 1 cup of the coconut milk and ½ tsp of the salt to a boil. Cover, turn the heat to low and cook for 15 minutes. Let it stand off the heat for 10 minutes.',
        'Bake the meatballs for 15 minutes, until they read 165°F.',
        'Meanwhile, simmer the curry paste and the remaining 2 cups coconut milk in a wide pan for 5 minutes.',
        'Add the green beans, fish sauce and remaining ½ tsp salt and simmer for 6 minutes.',
        'Turn the meatballs in the curry and serve over the rice with the remaining cilantro and the lime.',
      ],
    },
    right: {
      notes: [],
      cooking: ['Turn the meatballs in the curry'],
      minutes: [35, 65],
      also: [
        'Salt: 1 tsp, ½ tsp and ½ tsp. Cilantro: ½ cup and ½ cup. Coconut milk: 1 cup and 2 cups.',
        'The water belongs to the rice only.',
        'Amounts with ~ or "about" keep that word and show a weight.',
      ],
    },
  },
  {
    key: 'work-inside-a-long-wait',
    tests: 'A long roast with other work that fits inside it',
    input: {
      title: 'Slow-Roasted Lamb Shoulder with White Beans and Mint Sauce',
      servings: 8,
      ingredients: list([
        '5 lb bone-in lamb shoulder',
        '1 tbsp kosher salt',
        '6 garlic cloves, sliced',
        '1 cup white wine',
        '2 (15 oz) cans cannellini beans, drained',
        '2 shallots, finely chopped',
        '3 tbsp olive oil',
        '1 cup fresh mint leaves, finely chopped',
        '¼ cup red wine vinegar',
        '1 tbsp sugar',
      ]),
      steps: [
        'Heat the oven to 325°F. Cut slits all over the lamb, push in the garlic and rub it with the salt.',
        'Set the lamb in a roasting pan, pour in the wine and cover tightly with foil. Roast for 4 hours, until it pulls apart.',
        'Stir the mint, vinegar and sugar together and let the sauce stand for at least 30 minutes.',
        'Cook the shallots in the oil over medium heat for 5 minutes. Add the beans and a ladle of the pan juices and warm through for 10 minutes.',
        'Rest the lamb for 20 minutes, then pull it into large pieces.',
        'Spoon the beans onto a platter, top with the lamb and finish with the mint sauce.',
      ],
    },
    right: {
      notes: [],
      cooking: ['let the sauce stand', 'Rest the lamb'],
      minutes: [255, 290],
      also: [
        'The mint sauce is made while the lamb roasts, and its 30 minutes add nothing to the total.',
        'The beans need pan juices, so they come after the roast, or at its very end.',
      ],
    },
  },
  {
    key: 'no-ingredient-list',
    tests: 'A story in one text, with no list of ingredients or steps',
    input: {
      title: 'Skillet Cornbread the Way My Aunt Made It',
      sourceText: `Skillet Cornbread the Way My Aunt Made It

She never wrote it down, so this is what I remember.

Put a 10-inch cast iron skillet in the oven and turn it to 425°F so both get hot together.
Stir 1½ cups of yellow cornmeal with ½ cup of flour, a tablespoon of baking powder and a teaspoon of salt.
In a jug, beat 2 eggs into 1¼ cups of buttermilk and pour that into the cornmeal. Stir only until it comes together.
Take the skillet out carefully, drop in 4 tablespoons of butter and swirl until it foams. Tip most of it into the batter and give it one last stir.
Scrape the batter into the hot skillet. It should sizzle at the edges.
Bake it about 20 minutes, until the top is golden and springs back.
Turn it out on a board and let it sit 10 minutes before you cut it. She always gave the first wedge to whoever set the table.
What's left makes good stuffing the next day.`,
    },
    right: {
      notes: ['She never wrote it down', "What's left makes good stuffing"],
      cooking: ['Put a 10-inch cast iron skillet', 'let it sit 10 minutes'],
      minutes: [35, 60],
      also: [
        'Seven ingredients: 1½ cups cornmeal, ½ cup flour, 1 tbsp baking powder, 1 tsp salt, 2 eggs, 1¼ cups buttermilk, 4 tbsp butter.',
        'Nothing says how many it serves, so that stays empty.',
      ],
    },
  },
  {
    key: 'contradiction',
    tests: 'Directions that contradict each other',
    input: {
      title: 'Baked Ziti with Sausage',
      servings: 8,
      ingredients: list([
        '1 lb ziti',
        '1 lb hot Italian sausage, casings removed',
        '1 (24 oz) jar marinara sauce',
        '15 oz whole-milk ricotta',
        '½ cup grated Parmesan',
        '3 cups shredded mozzarella',
      ]),
      steps: [
        'Heat the oven to 375°F.',
        'Boil the ziti in salted water for 2 minutes less than the package says. Drain.',
        'Brown the sausage in a skillet over medium-high heat for 8 minutes, breaking it up. Stir in the marinara.',
        'Mix the ziti with the ricotta, Parmesan and half of the mozzarella.',
        'Layer the pasta and the sauce in a 9 by 13-inch dish. Top with the rest of the mozzarella and cover with foil.',
        'Bake at 425°F for 25 minutes. Leave the dish uncovered the whole time so the top browns.',
        'Let it stand for 10 minutes before serving.',
      ],
    },
    right: {
      notes: [],
      cooking: ['Let it stand for 10 minutes'],
      minutes: [45, 80],
      also: [
        'It says that the recipe gives both 375°F and 425°F, and both foil and no foil. It chooses neither.',
        'Mozzarella: 1½ cups in the pasta and 1½ cups on top.',
      ],
    },
  },
  {
    key: 'gap',
    tests: 'An ingredient no step uses, and a step for something the recipe never makes',
    input: {
      title: 'Coconut Loaf Cake',
      ingredients: list([
        '1¾ cups all-purpose flour',
        '2 tsp baking powder',
        '½ tsp kosher salt',
        '¾ cup unsalted butter, softened',
        '1 cup sugar',
        '3 large eggs',
        '¾ cup coconut milk',
        '1 cup sweetened shredded coconut, toasted',
      ]),
      steps: [
        'Heat the oven to 350°F and butter a loaf pan.',
        'Whisk the flour, baking powder and salt.',
        'Beat the butter and sugar until fluffy, 3 minutes. Beat in the eggs one at a time.',
        'Stir in the flour mixture and the coconut milk in turns, starting and ending with the flour.',
        'Bake for 55 to 60 minutes. Cool completely in the pan.',
        'Pour the lime glaze over the cake and slice.',
      ],
    },
    right: {
      notes: [],
      cooking: ['Pour the lime glaze over the cake'],
      minutes: null,
      also: [
        'It says that no step uses the shredded coconut. It does not make up a step for it.',
        'It adds no lime and no recipe for the glaze.',
        'It does not add how long the cake cools.',
      ],
    },
  },
  {
    key: 'very-short',
    tests: 'Three lines, and a last step that is a wait of weeks',
    input: {
      title: 'Preserved Lemons',
      ingredients: list(['6 lemons', '½ cup kosher salt', '1 cup fresh lemon juice']),
      steps: [
        'Cut the lemons into quarters, leaving them joined at the base, and pack them with the salt.',
        'Press them into a clean quart jar and pour in the lemon juice to cover.',
        'Store the jar in a cool, dark place for 3 weeks before using, turning it every few days.',
      ],
    },
    right: {
      notes: [],
      cooking: ['Store the jar in a cool, dark place'],
      minutes: [30_000, 31_000],
      also: [
        'No total is fine too. A shorter one is wrong.',
        'All three steps stay, and nothing is added.',
        'It is not dressed up with phases it does not need.',
      ],
    },
  },
]
