/**
 * Hand-written answers to the two recipes with an answer key, in the shape Gemini sends. Used by
 * tests only: they show the checks accept a right answer, and catch it when one thing is changed.
 */
type Line = [amount: string, quantity: number, unit: string, name: string, prep?: string]

const items = (lines: Line[]) =>
  lines.map(([amount, quantity, unit, name, prep]) => ({
    name,
    amount,
    quantity,
    ...(unit ? { unit } : {}),
    ...(prep ? { prep } : {}),
    aisle: 'Pantry',
  }))
const steps = (markups: string[]) =>
  markups.map((markup) => ({ leadIn: markup.replace(/[{}*]/g, '').split(' ').slice(0, 3).join(' '), markup }))

export const handPies = () => ({
  suggestedTitle: 'Chicken and Corn Hand Pies',
  activeMinutes: 45,
  totalMinutes: 110,
  servings: 12,
  equipment: ['large skillet'],
  tags: ['baking'],
  allergens: ['Dairy', 'Gluten', 'Eggs'],
  ingredientGroups: [
    {
      label: 'Filling',
      items: items([
        ['1¼ lb', 1.25, 'lb', 'boneless chicken thighs', 'cut into ½-inch pieces'],
        ['2 tbsp', 2, 'tbsp', 'olive oil'],
        ['1 small', 1, '', 'yellow onion', 'finely diced'],
        ['1½ cups', 1.5, 'cup', 'corn kernels'],
        ['¾ tsp', 0.75, 'tsp', 'smoked paprika'],
        ['1 tsp', 1, 'tsp', 'kosher salt'],
        ['2 tsp', 2, 'tsp', 'cornstarch'],
        ['⅓ cup', 0.333, 'cup', 'whole milk'],
      ]),
    },
    {
      label: 'Dough',
      items: items([
        ['3 cups', 3, 'cup', 'all-purpose flour'],
        ['1½ tsp', 1.5, 'tsp', 'fine salt'],
        ['1 cup', 1, 'cup', 'unsalted butter', 'cold, cubed'],
        ['½ cup', 0.5, 'cup', 'ice water'],
      ]),
    },
    {
      label: 'To finish',
      items: items([
        ['1 large', 1, '', 'egg', 'beaten'],
        ['1 tbsp', 1, 'tbsp', 'sesame seeds'],
      ]),
    },
  ],
  stepPhases: [
    {
      title: 'Make the dough',
      steps: steps([
        'Rub {{1 cup}} unsalted butter into {{3 cups}} all-purpose flour and {{1½ tsp}} fine salt until it looks like *coarse crumbs*.',
        'Stir in {{½ cup}} ice water. Press into a disk, wrap and chill for 1 hour.',
      ]),
    },
    {
      title: 'Cook the filling',
      steps: steps([
        'Heat {{2 tbsp}} olive oil in a large skillet over medium-high heat. Brown {{1¼ lb}} boneless chicken thighs for 6 minutes.',
        'Add the yellow onion, {{1½ cups}} corn kernels, {{¾ tsp}} smoked paprika and {{1 tsp}} kosher salt. Cook 5 minutes until the *onion is soft*.',
        'Whisk {{2 tsp}} cornstarch into {{⅓ cup}} whole milk. Pour into the skillet and simmer 2 minutes until *thick*.',
        'Let the filling cool completely.',
      ]),
    },
    {
      title: 'Shape and bake',
      steps: steps([
        'Heat the oven to 400°F. Roll out the dough and cut 12 circles.',
        'Spoon filling onto each circle. Fold and crimp the edges with a fork.',
        'Brush with the beaten egg and scatter over {{1 tbsp}} sesame seeds.',
        'Bake 25 minutes until *deep golden*. Rest 10 minutes before eating.',
      ]),
    },
  ],
})

export const braisedBeef = () => ({
  servings: 6,
  equipment: ['heavy pot'],
  tags: ['dinner'],
  allergens: ['Dairy', 'Red Meat'],
  ingredientGroups: [
    {
      label: 'Beef',
      items: items([
        ['3 lb', 3, 'lb', 'beef chuck', 'cut into 2-inch pieces'],
        ['2½ tsp', 2.5, 'tsp', 'kosher salt', 'divided'],
        ['1 tbsp', 1, 'tbsp', 'canola oil'],
        ['2', 2, '', 'yellow onions', 'sliced'],
        ['6 cloves', 6, 'clove', 'garlic', '4 smashed and 2 grated'],
        ['2 tbsp', 2, 'tbsp', 'tomato paste'],
        ['1 cup', 1, 'cup', 'dry red wine'],
        ['2 cups', 2, 'cup', 'beef stock'],
        ['3 sprigs', 3, 'sprig', 'thyme'],
        ['1', 1, '', 'bay leaf'],
      ]),
    },
    {
      label: 'Polenta',
      items: items([
        ['5 cups', 5, 'cup', 'water'],
        ['1¼ cups', 1.25, 'cup', 'coarse polenta'],
        ['3 tbsp', 3, 'tbsp', 'unsalted butter'],
        ['¾ cup', 0.75, 'cup', 'Parmesan', 'grated'],
      ]),
    },
    {
      label: 'Green sauce',
      items: items([
        ['1 cup', 1, 'cup', 'parsley leaves', 'chopped'],
        ['2 tbsp', 2, 'tbsp', 'capers', 'drained'],
        ['½ cup', 0.5, 'cup', 'olive oil'],
        ['1 tbsp', 1, 'tbsp', 'red wine vinegar'],
      ]),
    },
  ],
  stepPhases: [
    {
      title: 'Braise the beef',
      steps: steps([
        'Season the beef chuck with {{2 tsp}} kosher salt.',
        'Heat {{1 tbsp}} canola oil in a heavy pot over medium-high heat. Brown the beef in two batches, about 8 minutes each, then set it aside.',
        'Turn the heat down to medium. Cook the yellow onions in the same pot for 10 to 12 minutes until *soft and brown*.',
        'Add the 4 smashed garlic cloves and {{2 tbsp}} tomato paste and stir for 1 minute.',
        'Pour in {{1 cup}} dry red wine and let it bubble until *almost gone*.',
        'Return the beef with {{2 cups}} beef stock, the thyme and the bay leaf. Cover and move the pot to a low oven until *a fork slides in with no effort*.',
      ]),
    },
    {
      title: 'Cook the polenta',
      steps: [
        ...steps([
          'About 45 minutes before you want to eat, bring {{5 cups}} water to a boil. Pour in {{1¼ cups}} coarse polenta slowly, whisking all the time.',
          'Lower the heat and cook 35 minutes, stirring often.',
        ]),
        {
          leadIn: 'Take it off',
          markup: 'Take it off the heat and beat in {{3 tbsp}} unsalted butter and {{¾ cup}} Parmesan.',
          techniqueNote: 'If the polenta gets stiff while it waits, whisk in a splash of hot water.',
        },
      ],
    },
    {
      title: 'Make the green sauce and serve',
      steps: steps([
        'While the polenta cooks, stir together the parsley leaves, capers, olive oil, red wine vinegar, the 2 grated garlic cloves and the last {{½ tsp}} kosher salt.',
        'Take out the thyme and bay leaf.',
        'Spoon the beef over the polenta and finish with the green sauce.',
      ]),
    },
  ],
})
