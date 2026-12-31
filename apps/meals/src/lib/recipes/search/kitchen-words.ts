/**
 * What the search knows about food words. All of it is plain lists, so a word that lets someone down
 * can be added in one line. Singular or plural doesn't matter. Then add the search that failed to
 * golden-searches.ts.
 */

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

/** A kind of food, and foods that belong to it. Typing "pasta" also finds spaghetti, lower down. */
export const KINDS: Readonly<Record<string, string[]>> = {
  pasta: [
    ...['spaghetti', 'penne', 'linguine', 'fettuccine', 'rigatoni', 'ziti', 'rotini', 'macaroni'],
    ...['lasagna', 'pappardelle', 'tagliatelle', 'bucatini', 'orzo', 'ditalini', 'farfalle'],
    ...['orecchiette', 'cavatappi', 'tortellini', 'ravioli', 'gnocchi', 'angel hair', 'manicotti'],
  ],
  noodle: ['ramen', 'udon', 'soba', 'lo mein', 'vermicelli', 'pad thai', 'pho'],
  fish: [
    ...['salmon', 'cod', 'tilapia', 'halibut', 'tuna', 'trout', 'mahi mahi', 'snapper', 'catfish'],
    ...['swordfish', 'haddock', 'sea bass', 'anchovy', 'sardine'],
  ],
  seafood: [
    'shrimp',
    'crab',
    'scallop',
    'lobster',
    'clam',
    'mussel',
    'oyster',
    'squid',
    'calamari',
    'fish',
  ],
  cheese: [
    ...['cheddar', 'mozzarella', 'parmesan', 'feta', 'ricotta', 'gruyere', 'provolone'],
    ...[
      'monterey jack',
      'pepper jack',
      'pecorino',
      'gouda',
      'brie',
      'mascarpone',
      'cotija',
      'burrata',
    ],
  ],
  mushroom: ['cremini', 'portobello', 'shiitake', 'oyster mushroom'],
  greens: ['kale', 'collard', 'chard', 'mustard greens'],
  lettuce: ['romaine', 'iceberg'],
  soup: ['chowder', 'bisque', 'minestrone', 'gazpacho', 'ramen', 'pho'],
  steak: ['sirloin', 'ribeye', 'filet mignon', 'flank', 'flat iron'],
  sausage: ['chorizo', 'bratwurst', 'kielbasa', 'andouille'],
  veggie: ['vegetarian', 'vegan'],
  vegetarian: ['vegan'],
  coriander: ['cilantro'],
  spicy: ['jalapeno', 'sriracha', 'hot sauce', 'chipotle', 'cayenne', 'gochujang', 'chili flakes'],
  chocolate: ['cocoa', 'brownie'],
}

/** Words written as one that hold other foods. "Eggplant" isn't here: it has no egg in it. */
export const WORDS_INSIDE: Readonly<Record<string, string[]>> = {
  meatloaf: ['meat', 'loaf'],
  meatball: ['meat', 'ball'],
  cheeseburger: ['cheese', 'burger'],
  hamburger: ['burger'],
  cheesesteak: ['cheese', 'steak'],
  cheesecake: ['cheese', 'cake'],
  cupcake: ['cake'],
  shortcake: ['cake'],
  cornbread: ['corn', 'bread'],
  flatbread: ['bread'],
  gingerbread: ['ginger', 'bread'],
  shortbread: ['bread'],
  popcorn: ['corn'],
  potpie: ['pie'],
  stirfry: ['fry'],
  strawberry: ['berry'],
  blueberry: ['berry'],
  raspberry: ['berry'],
  blackberry: ['berry'],
  cranberry: ['berry'],
  watermelon: ['melon'],
  walnut: ['nut'],
  peanut: ['nut'],
  hazelnut: ['nut'],
  swordfish: ['fish'],
  catfish: ['fish'],
  oatmeal: ['oat'],
  applesauce: ['apple', 'sauce'],
}

/**
 * Ingredients named after a food they aren't. Only the words with a star can be found alone: chicken
 * broth is found by "broth" and by "chicken broth", but not by "chicken". Recipe names are never
 * cut down like this.
 */
export const NAMED_AFTER: readonly string[] = [
  ...['chicken', 'beef', 'turkey', 'vegetable', 'fish', 'veal', 'pork', 'mushroom'].flatMap(
    (food) => ['broth', 'stock', 'bouillon', 'base'].map((kind) => `${food} *${kind}`),
  ),
  ...[
    'fish *sauce',
    'oyster *sauce',
    'steak *sauce',
    'pasta *sauce',
    'pizza *sauce',
    'taco *sauce',
  ],
  ...['enchilada *sauce', 'chili *sauce', 'taco *seasoning', 'steak *seasoning', 'chili *powder'],
  ...[
    'chili *oil',
    'chili *flakes',
    'chili *crisp',
    'onion *powder',
    'lemon pepper',
    'black pepper',
  ],
  ...['white pepper', 'ground pepper', 'cracked pepper', '*cayenne pepper', 'red pepper *flakes'],
  ...[
    'crushed red pepper',
    'pepper *jack',
    'olive *oil',
    'corn *oil',
    'peanut *oil',
    'corn *syrup',
  ],
  ...[
    'corn *starch',
    'potato *starch',
    'corn *tortillas',
    'egg *noodles',
    'rice *noodles',
    'egg *wash',
  ],
  ...['rice *paper', 'rice *vinegar', 'rice wine *vinegar', 'rice *wine', 'apple cider *vinegar'],
  ...['apple *cider', 'red wine *vinegar', 'white wine *vinegar', 'cider *vinegar', 'ginger *ale'],
  ...['bread *crumbs', 'bread *flour', 'cake *flour', 'pie *crust', 'pie *dough', 'pizza *dough'],
  ...['hamburger *buns', 'burger *buns', 'hot dog *buns', 'hamburger *meat', 'rolled *oats'],
  ...['cream *cheese', 'cream of tartar', 'cream of *mushroom soup', 'cream of chicken soup'],
  ...[
    'cream of *celery soup',
    'butter *lettuce',
    'butter *beans',
    '*peanut butter',
    '*almond butter',
  ],
  ...['*coconut milk', '*coconut cream', '*coconut oil', '*almond milk', '*oat milk', '*soy milk'],
  ...[
    'cherry *tomatoes',
    'grape *tomatoes',
    'plum *tomatoes',
    'chick *peas',
    '*vanilla bean',
    'bean *sprouts',
    '*chocolate chips',
    'clam *juice',
  ],
]

/** With only these around it, "pepper" is the seasoning, not the vegetable. */
export const SEASONING_WORDS: readonly string[] = [
  ...['salt', 'kosher', 'sea', 'table', 'flaky', 'fine', 'coarse', 'coarsely', 'finely', 'freshly'],
  ...['fresh', 'ground', 'cracked', 'black', 'white', 'and', 'or', 'to', 'taste', 'pinch', 'of'],
  ...['tsp', 'teaspoon', 'tbsp', 'tablespoon', '1', '2', '3', '4'],
]

/** Words that say nothing about the food. */
export const SMALL_WORDS: readonly string[] = [
  ...[
    'a',
    'an',
    'and',
    'the',
    'with',
    'of',
    'in',
    'on',
    'or',
    'for',
    'from',
    'to',
    'n',
    'my',
    'our',
  ],
]

/** Words people type around a food. They are left out unless they are all there is. */
export const ASKING_WORDS: readonly string[] = [
  'recipe',
  'recipes',
  'easy',
  'best',
  'idea',
  'ideas',
  'some',
]

/** After one of these, a recipe name lists what comes with the dish. */
export const SIDE_WORDS: readonly string[] = [
  'with',
  'in',
  'on',
  'over',
  'from',
  'for',
  'alla',
  'au',
]

/** Pans whose last word says little: "pot pie" isn't about a stock pot. */
export const PLAIN_PAN_WORDS: readonly string[] = [
  'pan',
  'pot',
  'dish',
  'oven',
  'bowl',
  'maker',
  'tin',
]

/** Real foods that look like a typo of another one. They are never read as something else. */
export const REAL_FOODS: readonly string[] = [
  ...[
    'beet',
    'leek',
    'lamb',
    'clam',
    'crab',
    'cod',
    'carp',
    'duck',
    'goose',
    'veal',
    'venison',
    'bison',
  ],
  ...[
    'bass',
    'sole',
    'squid',
    'octopus',
    'mint',
    'lime',
    'mango',
    'peach',
    'pear',
    'plum',
    'prune',
  ],
  ...['date', 'fig', 'grape', 'melon', 'papaya', 'guava', 'rhubarb', 'radish', 'raisin', 'turnip'],
  ...['parsnip', 'fennel', 'okra', 'kale', 'chard', 'endive', 'cress', 'quinoa', 'farro', 'barley'],
  ...[
    'bulgur',
    'millet',
    'rye',
    'grits',
    'polenta',
    'couscous',
    'tofu',
    'tempeh',
    'seitan',
    'natto',
  ],
  ...[
    'brie',
    'gouda',
    'cashew',
    'pecan',
    'almond',
    'tart',
    'torte',
    'tarte',
    'crepe',
    'scone',
    'cake',
  ],
  ...[
    'kefir',
    'ghee',
    'lard',
    'suet',
    'sage',
    'cumin',
    'clove',
    'mace',
    'caper',
    'curd',
    'roux',
    'rabbit',
  ],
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
