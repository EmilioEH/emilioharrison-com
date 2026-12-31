/** Names shared by the recipe search and the weights. Singular or plural doesn't matter. */

/** Different names for the same thing. Typing any of them finds all of them. */
export const SAME_FOOD: readonly string[][] = [
  ['chickpea', 'chick pea', 'garbanzo', 'garbanzo bean'],
  ['green onion', 'scallion', 'spring onion'],
  ['shrimp', 'prawn'],
  ['cilantro', 'fresh coriander', 'coriander leaf'],
  ['ground beef', 'hamburger meat', 'minced beef', 'beef mince', 'ground chuck', 'ground sirloin'],
  ['burger', 'hamburger'],
  ['zucchini', 'courgette'],
  ['eggplant', 'aubergine'],
  ['bell pepper', 'sweet pepper', 'capsicum'],
  ['arugula', 'rocket'],
  ['romaine', 'cos lettuce'],
  ['rutabaga', 'swede'],
  ['beet', 'beetroot'],
  ['ketchup', 'catsup'],
  ['mayonnaise', 'mayo'],
  ['barbecue', 'barbeque', 'bbq', 'bar b q'],
  ['parmesan', 'parm', 'parmigiano'],
  ['macaroni', 'mac'],
  ['chili', 'chile', 'chilli'],
  ['yogurt', 'yoghurt'],
  ['donut', 'doughnut'],
  ['cheese', 'cheesy'],
  ['garlic', 'garlicky'],
  ['lemon', 'lemony'],
  ['butter', 'buttery'],
  ['cream', 'creamy'],
  ['chocolate', 'chocolatey'],
  ['veggie', 'vegetable'],
  ['powdered sugar', 'confectioners sugar', 'icing sugar'],
  ['baking soda', 'bicarbonate of soda'],
  ['cornstarch', 'corn starch', 'cornflour'],
  ['heavy cream', 'whipping cream', 'double cream'],
  ['chicken broth', 'chicken stock', 'chicken bouillon'],
  ['beef broth', 'beef stock', 'beef bouillon'],
  ['vegetable broth', 'vegetable stock', 'vegetable bouillon'],
  ['slow cooker', 'crock pot', 'crockpot'],
  ['instant pot', 'pressure cooker'],
  ['sheet pan', 'baking sheet', 'sheet tray'],
  ['skillet', 'frying pan'],
  ['hoagie', 'sub roll', 'hero roll'],
]

/**
 * Words the usual endings get wrong. "Fries" are not fried, "baking powder" is not baked, and corned
 * beef has no corn.
 */
export const SPECIAL_FORMS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    [
      ...[
        'fries',
        'greens',
        'baking',
        'roasting',
        'corned',
        'breaded',
        'pudding',
        'stuffing',
        'swiss',
      ],
      ...[
        'dressing',
        'dumpling',
        'filling',
        'frosting',
        'topping',
        'seasoning',
        'herring',
        'molasses',
      ],
    ].map((word) => [word, word]),
  ),
  knives: 'knif',
  pureed: 'pure',
}
