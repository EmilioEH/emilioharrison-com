import { describe, expect, it } from 'vitest'
import { canCheckDiet, matchDietaryExclusions } from './dietary-exclusions'

/** Splits a readable list, so each food shows up by name when it fails. */
const foods = (text: string) => text.split(';').map((food) => food.trim()).filter(Boolean)

const flagged = (label: string, food: string) =>
  matchDietaryExclusions([food], [], [label]).length > 0

const CONTAINS: Record<string, string> = {
  Dairy: `gruyere; Gruyère cheese; brie; burrata; gouda; provolone; pecorino romano; crème fraîche; half-and-half;
    half and half; mascarpone; queso fresco; cotija; paneer; ghee; labneh; monterey jack; swiss cheese; whey powder;
    sweetened condensed milk; ice cream; white chocolate; pesto; ranch dressing; milk or almond milk;
    lactose-free milk; non-dairy creamer; goat cheese; yogurts; buttermilk; caramel sauce; alfredo sauce`,
  Gluten: `linguine; fettuccine; orzo; elbow macaroni; ramen; udon; lasagna sheets; semolina; bulgur; brioche buns;
    ciabatta; graham crackers; pie crust; puff pastry; pizza dough; egg noodles; flour tortillas; all-purpose flour;
    soy sauce; panko; hoisin sauce; corn or flour tortillas; gnocchi; wonton wrappers; sourdough; phyllo dough;
    cornbread; beer; couscous; jumbo pasta shells; all-purpose flour (gluten-free if needed); chicken, breaded;
    imitation crab; cream of mushroom soup; crackers; cookies; rigatoni; angel hair; naan`,
  'Tree Nuts': `mixed nuts; chopped nuts; walnuts; nutella; pesto; almond milk; almond flour; cashew butter; marzipan;
    pine nuts; pecans; chicken (with cashews)`,
  Peanuts: `peanuts; peanut butter; satay sauce; mixed nuts; roasted peanuts, chopped`,
  Shellfish: `shrimp; prawns; langoustine; oyster sauce; crabmeat; lump crab meat; scallops; clams; mussels; calamari;
    octopus; seafood mix; crawfish tails`,
  Fish: `anchovies; anchovy paste; swordfish; catfish; branzino; caesar dressing; fish sauce; dashi; smoked salmon; lox;
    flounder; herring; cod fillets; worcestershire sauce; seafood stock; ahi tuna; mahi mahi`,
  Eggs: `eggs; egg yolks; egg noodles; mayonnaise; brioche; hollandaise; meringue; challah; aioli; egg wash; mayo`,
  Soy: `tofu; tamari; edamame; miso paste; soy sauce; teriyaki sauce; tempeh; hoisin; ponzu; soybeans; gochujang;
    liquid aminos; gluten-free soy sauce`,
  Pork: `bacon; bratwurst; kielbasa; andouille sausage; italian sausage; ham hock; prosciutto; speck; lardons; chorizo;
    hot dogs; mortadella; pulled pork; baby back ribs; chicken and andouille sausage`,
  'Red Meat': `ground beef; steak; ribeye; lamb chops; short ribs; pastrami; bison; veal; hamburger patties; oxtail;
    flank steak; meatballs; corned beef; pork tenderloin; brisket; venison; goat; italian sausage`,
}

const DOES_NOT_CONTAIN: Record<string, string> = {
  Dairy: `coconut milk; almond milk; oat milk; unsweetened soy milk; coconut cream; cream of tartar; cream of coconut;
    peanut butter; almond butter; cocoa butter; apple butter; butternut squash; butter lettuce; butter beans;
    vegan butter; dairy-free cheese; plant-based milk; swiss chard; eggs; bread and butter pickles;
    almond milk yogurt; chocolate chips`,
  Gluten: `corn tortillas; tortilla chips; rice noodles; almond flour; coconut flour; gluten-free flour;
    gluten-free all-purpose flour; gluten-free soy sauce; tamari; rice vermicelli; spaghetti squash; buckwheat;
    cauliflower; rice cakes; ginger beer; cornstarch; masa harina; rice paper wrappers; polenta; chickpea pasta;
    sweetbreads; quinoa; GF pizza dough; bread and butter pickles`,
  'Tree Nuts': `water chestnuts; coconut; nutmeg; butternut squash; doughnuts; peanuts; nut-free granola`,
  Peanuts: `almonds; pine nuts; peanut-free granola; butternut squash`,
  Shellfish: `oyster mushrooms; oyster crackers; fish sauce; salmon; crab apples`,
  Fish: `shrimp; oyster sauce; vegan fish sauce; chicken`,
  Eggs: `eggplant; flax egg; vegan mayo; egg-free noodles; chicken`,
  Soy: `coconut aminos; soy-free mayonnaise; green beans`,
  Pork: `hamburger buns; turkey bacon; turkey sausage; chicken apple sausage; chicken and apple sausage;
    beef hot dogs; graham crackers; vegan sausage; ground beef`,
  'Red Meat': `turkey bacon; cauliflower steaks; tuna steaks; goat cheese; hamburger buns; buffalo sauce;
    turkey meatballs; chicken thighs; black bean burgers; plant-based ground beef; steak seasoning;
    chicken tenderloins;
    chicken breast tenderloins; Impossible burgers`,
}

describe('diet and allergy labels', () => {
  for (const [label, list] of Object.entries(CONTAINS)) {
    it.each(foods(list))(`warns about ${label} in "%s"`, (food) => {
      expect(flagged(label, food)).toBe(true)
    })
  }
  for (const [label, list] of Object.entries(DOES_NOT_CONTAIN)) {
    it.each(foods(list))(`does not warn about ${label} in "%s"`, (food) => {
      expect(flagged(label, food)).toBe(false)
    })
  }

  it('understands other names for the same allergy, typed by hand or given by the AI', () => {
    expect(matchDietaryExclusions(['linguine'], [], ['wheat'])).toEqual(['wheat'])
    expect(matchDietaryExclusions(['cheddar'], [], ['lactose'])).toEqual(['lactose'])
    expect(matchDietaryExclusions(['cashews'], [], ['nuts'])).toEqual(['nuts'])
    expect(matchDietaryExclusions(['peanut oil'], [], ['Nuts'])).toEqual(['Nuts'])
    expect(matchDietaryExclusions(['shrimp'], [], ['seafood'])).toEqual(['seafood'])
    expect(matchDietaryExclusions(['tahini'], [], ['sesame'])).toEqual(['sesame'])
    expect(matchDietaryExclusions(['linguine'], [], ['gluten-free'])).toEqual(['gluten-free'])
    expect(matchDietaryExclusions(['mystery sauce'], [], ['Gluten'], ['Wheat'])).toEqual(['Gluten'])
    expect(matchDietaryExclusions(['mystery sauce'], [], ['Dairy'], ['Milk'])).toEqual(['Dairy'])
    expect(matchDietaryExclusions(['mystery sauce'], [], ['Eggs'], ['egg'])).toEqual(['Eggs'])
  })

  it('flags only the food someone typed when it is not a whole group', () => {
    expect(matchDietaryExclusions(['walnuts'], [], ['almond'])).toEqual([])
    expect(matchDietaryExclusions(['bacon'], [], ['beef'])).toEqual([])
    expect(matchDietaryExclusions(['jalapeño peppers'], [], ['Jalapeno'])).toEqual(['Jalapeno'])
  })

  it('does not read "free from" notes as a warning', () => {
    expect(matchDietaryExclusions(['rice'], ['No Dairy'], ['Dairy'])).toEqual([])
    expect(matchDietaryExclusions(['rice'], [], ['Gluten'], ['Gluten-free'])).toEqual([])
  })

  it('knows when there is nothing to check', () => {
    expect(canCheckDiet([])).toBe(false)
    expect(canCheckDiet([' '])).toBe(false)
    expect(canCheckDiet(['rice'])).toBe(true)
  })

  it('lets a gluten-free tag quiet other tags, but never an ingredient', () => {
    expect(matchDietaryExclusions(['rice noodles'], ['Pasta', 'Gluten-Free'], ['Gluten'])).toEqual([])
    expect(matchDietaryExclusions(['linguine'], ['Gluten-Free'], ['Gluten'])).toEqual(['Gluten'])
  })
})
