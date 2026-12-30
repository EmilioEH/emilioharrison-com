/**
 * The food lists behind the diet and allergy labels. Everything here is lower case and singular,
 * without accents or hyphens, because ingredient names are reduced to that before matching.
 *
 * When a food often contains something, it is listed: a label too many costs a glance at the
 * recipe, a label too few can make someone ill.
 */
export interface DietaryFoodList {
  id: string
  label: string
  /** Foods that contain it. */
  foods: string
  /** Lookalikes that don't, removed before the foods are looked up. Regular expressions. */
  lookalikes?: readonly string[]
  /** "X free" means it isn't in there. */
  freeWords: string
  /** Vegan (or for meat, also vegetarian) versions don't contain it. */
  absentIn?: 'vegan' | 'vegetarian'
  /** Other names people and the AI use for it. */
  aliases?: string
}

const PLANT =
  '(?:almond|cashew|coconut|flax|hazelnut|hemp|macadamia|nut|oat|pea|pistachio|plant|plant based|rice|soy|soya|walnut)'

const NOT_FROM_PIG =
  '(?:turkey|chicken|beef|lamb|veal|duck|bison|salmon|tempeh|coconut|eggplant|mushroom|soy|tofu|halal|kosher)'
const NOT_RED_MEAT =
  '(?:beyond|impossible|turkey|chicken|duck|salmon|tuna|shrimp|crab|fish|tempeh|coconut|eggplant|mushroom|soy|tofu|bean|black bean|lentil|chickpea|garden)'
const SAUSAGE_STYLE =
  '(?: (?:and apple|apple|breast|italian|breakfast|smoked|hot|sweet|spicy|ground|maple|jalapeno|summer|link|andouille|style))*'
const CURED = '(?:bacon|sausage|ham|chorizo|pepperoni|salami|hot dog|kielbasa|bratwurst|brat|prosciutto|pastrami|jerky)'

const PORK_FOODS = `
  pork, bacon, ham, prosciutto, pancetta, guanciale, sausage, chorizo, salami, pepperoni, lard, lardon, carnitas,
  speck, soppressata, capicola, coppa, mortadella, nduja, andouille, kielbasa, bratwurst, brat, wurst, hot dog,
  frankfurter, spam, spare rib, sparerib, baby back rib, char siu, chicharron, crackling, tasso, fatback, jamon,
  banger, black pudding, gammon, linguica, longaniza, bologna, liverwurst`

export const DIETARY_FOOD_LISTS: readonly DietaryFoodList[] = [
  {
    id: 'dairy',
    label: 'Dairy',
    foods: `
      milk, butter, cream, cheese, yogurt, yoghurt, buttermilk, ghee, whey, casein, caseinate, lactose, curd,
      creamer, half and half, halfandhalf, sour cream, creme, creme fraiche, crema, kefir, labneh, lebneh, skyr, quark,
      parmesan, parmigiano, reggiano, mozzarella, cheddar, feta, ricotta, mascarpone, gruyere, brie, camembert,
      gouda, edam, provolone, pecorino, romano, asiago, manchego, havarti, fontina, emmental, emmentaler,
      jarlsberg, swiss, burrata, stracciatella, halloumi, paneer, queso, cotija, oaxaca, monterey jack,
      pepper jack, colby, muenster, munster, gorgonzola, roquefort, stilton, limburger, taleggio, raclette,
      boursin, velveeta, neufchatel, cheesecake, custard, gelato, dulce de leche, alfredo, bechamel, mornay,
      hollandaise, ranch, tzatziki, white chocolate, milk chocolate, butterscotch, caramel, toffee, nutella, pesto, tiramisu, brioche, croissant,
      naan, shortbread, puff pastry`,
    lookalikes: [
      `${PLANT} (?:milk )?(?:milk|cream|yogurt|yoghurt|butter|cheese|creamer|ice cream|whipped cream|sour cream|cream cheese|condensed milk|half and half)`,
      '(?:peanut|sunflower|sunflower seed|seed|pecan|apple|cocoa|cacao|shea|pumpkin|cookie|sesame|tahini|pear|plum) butter',
      'cream of (?:tartar|coconut|wheat|rice)',
      'cream (?:soda|sherry|style)',
      'butter (?:lettuce|bean)',
      'butterhead',
      'bread and butter pickle',
      'swiss chard',
      'romano bean',
      '(?:bean|tofu) curd',
      'creme de (?:menthe|cassis|cacao|violette)',
    ],
    freeWords: 'dairy, milk, non dairy, nondairy',
    absentIn: 'vegan',
    aliases: 'milk, lactose, casein, cow milk, milk protein',
  },
  {
    id: 'gluten',
    label: 'Gluten',
    foods: `
      flour, wheat, barley, rye, spelt, kamut, farro, freekeh, bulgur, bulghur, semolina, durum, triticale, einkorn,
      seitan, couscous, malt, malted, beer, ale, lager, stout, wheat germ,
      pasta, noodle, spaghetti, spaghettini, linguine, linguini, fettuccine, fettuccini, fettucine, tagliatelle,
      pappardelle, penne, rigatoni, ziti, macaroni, mac and cheese, rotini, fusilli, farfalle, orzo, ditalini,
      orecchiette, cavatappi, cavatelli, conchiglie, jumbo shell, lasagna, lasagne, cannelloni, manicotti,
      ravioli, tortellini, tortelloni, agnolotti, gnocchi, bucatini, capellini, angel hair, vermicelli, gemelli,
      campanelle, tubetti, acini di pepe, pastina, casarecce, ramen, udon, somen, soba, lo mein, chow mein,
      wonton, gyoza, dumpling, potsticker, egg roll, wrapper,
      bread, cornbread, breadcrumb, breadstick, breading, breaded, panko, crouton, crumb, stuffing, tortilla, pita, naan,
      lavash, flatbread, focaccia, ciabatta, baguette, brioche, challah, sourdough, bagel, muffin, bun, roll,
      croissant, toast, crostini, bruschetta, biscuit, scone, cracker, graham, matzo, matzah, matza, pretzel,
      cookie, cookies, biscotti, shortbread, cake, cheesecake, pancake, waffle, crepe, pastry, phyllo, filo, pie crust,
      pie shell, crust, pizza, dough, ladyfinger, wafer, oreo, doughnut, donut, brownie, brownies, tempura, batter, roux,
      soy sauce, shoyu, teriyaki, hoisin, ponzu, oyster sauce, gravy, cream of mushroom, cream of chicken,
      cream of celery, imitation crab, surimi, fish stick, nugget`,
    lookalikes: [
      '(?:almond|amaranth|arrowroot|banana|bean|besan|buckwheat|cassava|chickpea|coconut|corn|fava bean|garbanzo|garbanzo bean|glutinous rice|gram|hazelnut|lentil|masa|millet|oat|potato|quinoa|rice|sorghum|soy|sweet rice|tapioca|teff|tigernut) flour',
      '(?:almond flour|cassava|corn|grain free) tortilla',
      'tortilla chip',
      '(?:bean thread|buckwheat|cellophane|cucumber|glass|kelp|konjac|mung bean|palm|rice|rice stick|shirataki|sweet potato|zucchini) (?:noodle|vermicelli)',
      'vermicelli rice noodle',
      '(?:black bean|chickpea|corn|lentil|quinoa|rice|brown rice|red lentil) (?:pasta|spaghetti|penne|macaroni|rotini|fusilli|linguine|elbow)',
      'spaghetti squash',
      'rice (?:paper wrapper|paper roll|paper|cake|cracker)',
      '(?:ginger|root) (?:beer|ale)',
      'bread and butter pickle',
      'lettuce wrapper',
    ],
    freeWords: 'gluten',
    aliases: 'wheat, celiac, coeliac',
  },
  {
    id: 'tree-nuts',
    label: 'Tree Nuts',
    foods: `
      nut, almond, walnut, pecan, cashew, pistachio, hazelnut, filbert, macadamia, pine nut, pignoli, brazil nut,
      chestnut, marcona, marzipan, praline, frangipane, amaretti, amaretto, nutella, gianduja, nougat, pesto,
      baklava, orgeat, romesco, dukkah, trail mix`,
    lookalikes: ['water chestnut', 'chestnut mushroom', '(?:corn|soy|tiger|grape) nut'],
    freeWords: 'nut, tree nut',
    aliases: 'nut, all nut',
  },
  {
    id: 'peanuts',
    label: 'Peanuts',
    foods: 'peanut, groundnut, nut, satay, trail mix, kung pao, pad thai',
    lookalikes: ['(?:pine|brazil|macadamia|tree|corn|soy|tiger|grape) nut'],
    freeWords: 'peanut, nut',
    aliases: 'nut, all nut, groundnut',
  },
  {
    id: 'shellfish',
    label: 'Shellfish',
    foods: `
      shellfish, seafood, shrimp, prawn, crab, crabmeat, lobster, langoustine, langostino, scampi, scallop, clam,
      mussel, oyster, crayfish, crawfish, calamari, squid, octopus, cuttlefish, conch, abalone, cockle, whelk,
      snail, escargot, krill, sea urchin, clamato, cioppino, bouillabaisse, xo sauce, belacan, surimi`,
    lookalikes: ['(?:king )?oyster mushroom', 'oyster cracker', 'crab apple'],
    freeWords: 'shellfish',
    absentIn: 'vegetarian',
    aliases: 'seafood, crustacean, crustacean shellfish, mollusc, mollusk',
  },
  {
    id: 'fish',
    label: 'Fish',
    foods: `
      fish, seafood, salmon, tuna, ahi, cod, halibut, trout, tilapia, mackerel, sardine, anchovy, anchovie, herring,
      kipper, swordfish, catfish, whitefish, monkfish, rockfish, bluefish, tilefish, branzino, bronzino,
      barramundi, sole, flounder, perch, pike, pollock, haddock, hake, grouper, snapper, mahi, wahoo, bass,
      turbot, eel, unagi, smelt, arctic char, sturgeon, caviar, roe, tobiko, masago, ikura, lox, gravlax,
      hamachi, yellowtail, sablefish, bonito, katsuobushi, dashi, surimi, imitation crab, worcestershire, caesar,
      nam pla, nuoc mam, bouillabaisse, cioppino`,
    freeWords: 'fish',
    absentIn: 'vegetarian',
    aliases: 'seafood, finfish',
  },
  {
    id: 'eggs',
    label: 'Eggs',
    foods: `
      egg, mayonnaise, mayo, aioli, meringue, hollandaise, bearnaise, custard, quiche, frittata, brioche, challah,
      eggnog, tartar sauce, caesar dressing, ranch, ladyfinger, sponge cake, pound cake, angel food cake, brownie, brownies,
      tiramisu, tamagoyaki, fresh pasta, lemon curd, lime curd`,
    lookalikes: ['(?:flax|flaxseed|chia) egg', 'egg replacer'],
    freeWords: 'egg',
    absentIn: 'vegan',
  },
  {
    id: 'soy',
    label: 'Soy',
    foods: `
      soy, soya, soybean, soy sauce, shoyu, tamari, tofu, tempeh, edamame, miso, natto, bean curd, liquid amino,
      hoisin, teriyaki, ponzu, gochujang, doenjang, kecap manis, black bean sauce, oyster sauce, tvp,
      textured vegetable protein, yuba, okara`,
    freeWords: 'soy, soya',
    aliases: 'soya, soybean',
  },
  {
    id: 'pork',
    label: 'Pork',
    foods: PORK_FOODS,
    lookalikes: [`${NOT_FROM_PIG}${SAUSAGE_STYLE} ${CURED}`, `${NOT_FROM_PIG} spare rib`],
    freeWords: 'pork',
    absentIn: 'vegetarian',
  },
  {
    id: 'red-meat',
    label: 'Red Meat',
    foods: `${PORK_FOODS},
      beef, steak, brisket, chuck, sirloin, ribeye, rib eye, short rib, tenderloin, filet mignon, flank, tri tip,
      hanger, oxtail, ground round, hamburger, burger, meatball, meatloaf, pastrami, bresaola, gyro, jerky, lamb, mutton,
      venison, bison, buffalo, elk, veal, goat, suet, tallow`,
    lookalikes: [
      `${NOT_RED_MEAT}${SAUSAGE_STYLE} (?:${CURED}|meatball|meatloaf|burger|tenderloin|gyro)`,
      '(?:cabbage|cauliflower|chicken|halibut|mushroom|portobello|salmon|swordfish|tofu|tuna|turkey) steak',
      '(?:burger|hamburger|hot dog|slider|sausage) (?:bun|roll|seasoning|pickle)',
      'steak (?:sauce|seasoning|rub|fry|fries)',
      'buffalo (?:sauce|wing|chicken|cauliflower|mozzarella|hot sauce)',
      'goat (?:cheese|milk|butter|gouda|yogurt)',
    ],
    freeWords: 'meat, red meat',
    absentIn: 'vegetarian',
  },
  {
    // Not offered as a button in Settings, but understood when someone types it.
    id: 'sesame',
    label: 'Sesame',
    foods: 'sesame, tahini, hummus, halva, halvah, gomasio, zaatar, za atar, dukkah, everything bagel, benne',
    freeWords: 'sesame',
  },
]
