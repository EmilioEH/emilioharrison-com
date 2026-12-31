import type { RecipeIndexEntry } from '@emilio/culinary'

/**
 * Made-up recipes for the search tests, written to look like a real family library. One to a line:
 * title | main ingredient | ingredients | tags | pans. "+" stands for the salt, black pepper and
 * olive oil that most dinners have, because a search has to cope with those.
 */
const LINES = `
Mini Meatloaves | Beef | +, ground beef, bread crumbs, eggs, ketchup, yellow onion | Kid-Friendly, Weeknight | Muffin Tin
Classic Meatloaf | Beef | +, ground beef, bread crumbs, eggs, whole milk, ketchup, brown sugar | Comfort Food | Loaf Pan
Turkey Meatloaf with Mushrooms | Other | +, ground turkey, cremini mushrooms, eggs, panko, worcestershire sauce | Leftovers | Sheet Pan
Barbecue Meat Loaf | Beef | +, ground chuck, barbecue sauce, oats, eggs | Comfort Food | Loaf Pan
Meatloaf Sandwiches | Beef | sliced meatloaf, sandwich bread, mayonnaise, pickles | Leftovers |
Spaghetti and Meatballs | Beef | +, spaghetti, ground beef, ground pork, eggs, parmesan cheese, crushed tomatoes | Kid-Friendly | Stock Pot, Skillet
Swedish Meatballs | Beef | +, ground beef, beef broth, heavy cream, eggs, allspice, egg noodles | Comfort Food | Skillet
Turkey Meatball Soup | Other | +, ground turkey, chicken broth, carrots, celery, spinach, orzo | Freezes Well | Dutch Oven
Roast Chicken with Lemon | Chicken | +, whole chicken, lemon, garlic, thyme, butter | Comfort Food | Roasting Pan
Roasted Broccoli with Garlic | Vegetarian | +, broccoli florets, garlic, red pepper flakes, lemon | Side Dish | Sheet Pan
Pot Roast with Carrots | Beef | +, chuck roast, carrots, yellow onion, beef broth, tomato paste, potatoes | Comfort Food, Freezes Well | Dutch Oven
Sheet Pan Chicken Fajitas | Chicken | +, chicken thighs, bell peppers, red onion, flour tortillas, cumin, lime | Weeknight, Kid-Friendly | Sheet Pan
Chicken Noodle Soup | Chicken | +, chicken thighs, chicken broth, egg noodles, carrots, celery, dill | Comfort Food, Freezes Well | Stock Pot
Chicken Pot Pie | Chicken | +, chicken breasts, frozen peas, carrots, pie crust, butter, whole milk, chicken stock | Comfort Food | Pie Dish
Butter Chicken | Chicken | +, chicken thighs, butter, garam masala, tomato sauce, heavy cream, basmati rice | Weeknight | Skillet
Chicken Tikka Masala | Chicken | +, chicken breasts, plain yogurt, garam masala, crushed tomatoes, heavy cream | Weeknight | Skillet
Chicken Parmesan | Chicken | +, chicken breasts, bread crumbs, eggs, marinara sauce, mozzarella, parmesan cheese | Kid-Friendly | Skillet
Lemon Chicken Piccata | Chicken | +, chicken cutlets, lemon, capers, butter, chicken broth, parsley | Weeknight | Skillet
Chicken Caesar Wraps | Chicken | cooked chicken, romaine lettuce, caesar dressing, parmesan cheese, flour tortillas | Quick, Lunch |
Crispy Baked Chicken Wings | Chicken | +, chicken wings, baking powder, hot sauce, butter | Game Day | Sheet Pan
Slow Cooker Salsa Chicken | Chicken | +, chicken breasts, salsa, black beans, corn, cream cheese | Weeknight, Freezes Well | Slow Cooker
Crockpot White Chicken Chili | Chicken | +, chicken breasts, white beans, green chiles, chicken broth, sour cream, cumin | Freezes Well | Slow Cooker
Garlicky Chicken Pasta | Chicken | +, chicken thighs, penne, garlic, parmesan cheese, spinach | Weeknight, Kid-Friendly | Skillet, Stock Pot
Teriyaki Chicken Bowls | Chicken | chicken thighs, soy sauce, honey, ginger, jasmine rice, green onions, broccoli | Weeknight | Skillet
Chicken and Rice Casserole | Chicken | +, chicken thighs, long grain rice, cream of mushroom soup, chicken broth | Comfort Food | Baking Dish
Chicken Stir-Fry with Snow Peas | Chicken | chicken breasts, snow peas, soy sauce, cornstarch, fresh ginger, garlic, sesame oil | Weeknight | Wok
Beef Stir Fry | Beef | flank steak, broccoli, soy sauce, brown sugar, cornstarch, scallions, sesame oil | Weeknight | Wok
Vegetable Stirfry | Vegetarian | bell peppers, carrots, snap peas, soy sauce, tofu, rice vinegar | Weeknight | Wok
Fried Rice | Vegetarian | cooked rice, eggs, frozen peas, carrots, soy sauce, green onions, sesame oil | Leftovers, Kid-Friendly | Wok
Buttermilk Fried Chicken | Chicken | +, chicken drumsticks, buttermilk, all-purpose flour, paprika, peanut oil | Comfort Food | Dutch Oven
Oven Fries | Vegetarian | +, russet potatoes, paprika | Side Dish, Kid-Friendly | Sheet Pan
Loaded Sweet Potato Fries | Vegetarian | +, sweet potatoes, cheddar cheese, sour cream, chives | Side Dish | Sheet Pan
Beef Tacos | Beef | +, ground beef, corn tortillas, cilantro, white onion, lime, cumin | Weeknight, Kid-Friendly | Skillet
Fish Tacos with Slaw | Fish | +, cod fillets, corn tortillas, cabbage, lime crema, cilantro | Weeknight | Skillet
Shrimp Tacos | Seafood | +, shrimp, corn tortillas, avocado, cabbage, lime, chipotle mayo | Weeknight | Skillet
Taco Salad | Beef | ground beef, romaine lettuce, cheddar cheese, tortilla chips, salsa, sour cream | Quick |
Beef Enchiladas | Beef | +, ground beef, enchilada sauce, corn tortillas, monterey jack cheese, olives | Freezes Well | Baking Dish
Black Bean Enchiladas | Vegetarian | black beans, enchilada sauce, flour tortillas, pepper jack cheese, sweet potatoes | Freezes Well | Baking Dish
Cheese Quesadillas | Vegetarian | flour tortillas, cheddar cheese, butter | Kid-Friendly, Quick | Skillet
Beef Chili | Beef | +, ground beef, kidney beans, crushed tomatoes, chili powder, yellow onion, jalapeño | Freezes Well, Game Day | Dutch Oven
Turkey Chili with Pumpkin | Other | +, ground turkey, pumpkin puree, black beans, chili powder, chicken broth | Freezes Well | Dutch Oven
Smash Burgers | Beef | ground beef, hamburger buns, american cheese, pickles, iceberg lettuce | Kid-Friendly, Quick | Cast Iron Skillet
Bacon Cheeseburger Pasta | Beef | +, ground beef, bacon, elbow macaroni, cheddar cheese, beef broth | Kid-Friendly | Skillet
Black Bean Burgers | Vegetarian | black beans, eggs, bread crumbs, cumin, brioche buns | Freezes Well | Skillet
Sloppy Joes | Beef | hamburger meat, ketchup, brown sugar, green bell pepper, hamburger buns | Kid-Friendly | Skillet
Shepherd's Pie | Other | +, ground lamb, frozen peas, carrots, potatoes, beef broth, butter | Comfort Food | Baking Dish
Lamb Kofta with Tzatziki | Other | +, ground lamb, cumin, ground coriander, greek yogurt, cucumber, mint | Grill | Grill Pan
Steak with Chimichurri | Beef | +, skirt steak, parsley, oregano, garlic, red wine vinegar | Grill | Grill Pan
Steak au Poivre | Beef | filet mignon, black peppercorns, cognac, heavy cream, butter | Date Night | Skillet
Philly Cheesesteaks | Beef | ribeye steak, provolone cheese, hoagie rolls, yellow onion | Game Day | Skillet
Braised Short Ribs | Beef | +, beef short ribs, red wine, beef stock, carrots, thyme | Date Night | Dutch Oven
Slow Beef Ragu | Beef | +, chuck roast, pappardelle, crushed tomatoes, red wine, tomato paste | Comfort Food | Dutch Oven
Beef Stroganoff | Beef | +, sirloin steak, mushrooms, sour cream, egg noodles, beef broth | Comfort Food | Skillet
Beef Stew | Beef | +, stew meat, potatoes, carrots, beef broth, tomato paste, bay leaves | Freezes Well | Dutch Oven
Beef and Broccoli | Beef | flank steak, broccoli florets, oyster sauce, soy sauce, cornstarch, white rice | Weeknight | Wok
Corned Beef and Cabbage | Beef | corned beef brisket, green cabbage, carrots, red potatoes | Holiday | Stock Pot
Smoked Brisket | Beef | beef brisket, kosher salt, coarse black pepper, garlic powder | Grill | Smoker
Honey Glazed Ham | Pork | bone-in ham, honey, brown sugar, dijon mustard, whole cloves | Holiday | Roasting Pan
Ham and Cheese Sliders | Pork | deli ham, swiss cheese, hawaiian rolls, butter, poppy seeds | Kid-Friendly, Game Day | Baking Dish
Split Pea Soup with Ham | Pork | split peas, ham hock, carrots, celery, chicken broth | Freezes Well | Dutch Oven
Graham Cracker Pie Crust | Vegetarian | graham crackers, butter, sugar | Dessert | Pie Dish
S'mores Bars | Vegetarian | graham crackers, marshmallows, chocolate chips, butter, eggs | Dessert, Kid-Friendly | Baking Dish
Pulled Pork | Pork | +, pork shoulder, barbecue sauce, apple cider vinegar, brown sugar | Freezes Well, Game Day | Slow Cooker
Pork Chops with Apples | Pork | +, bone-in pork chops, apples, yellow onion, chicken broth, thyme | Weeknight | Skillet
Pork Carnitas | Pork | +, pork shoulder, orange juice, lime, cumin, corn tortillas | Freezes Well | Dutch Oven
Sausage and Peppers | Pork | italian sausage, bell peppers, yellow onion, garlic, hoagie rolls | Weeknight | Sheet Pan
Sausage Gnocchi Skillet | Pork | italian sausage, potato gnocchi, cherry tomatoes, spinach, chicken broth | Weeknight | Skillet
Bacon and Egg Breakfast Tacos | Pork | bacon, eggs, flour tortillas, cheddar cheese, salsa | Breakfast | Skillet
Pork Dumplings | Pork | ground pork, dumpling wrappers, napa cabbage, scallions, ginger, soy sauce | Freezes Well | Steamer
Pork Fried Dumplings with Chili Oil | Pork | frozen dumplings, chili oil, black vinegar, green onions | Quick | Skillet
Honey Garlic Pork Tenderloin | Pork | +, pork tenderloin, honey, garlic, soy sauce | Weeknight | Skillet
Honey Mustard Salmon | Fish | +, salmon fillets, honey, dijon mustard, garlic, green beans | Weeknight | Sheet Pan
Salmon Burgers | Fish | salmon fillets, panko, eggs, mayonnaise, brioche buns, dill | Weeknight | Skillet
Miso Glazed Cod | Fish | cod fillets, white miso, mirin, sake, sugar | Date Night | Sheet Pan
Tuna Noodle Casserole | Fish | canned tuna, egg noodles, cream of mushroom soup, frozen peas, cheddar cheese | Comfort Food | Baking Dish
Tuna Salad Sandwiches | Fish | canned tuna, mayonnaise, celery, sandwich bread | Lunch, Quick |
Baked Tilapia with Tomatoes | Fish | +, tilapia fillets, cherry tomatoes, capers, lemon | Weeknight | Baking Dish
Halibut with Herb Butter | Fish | +, halibut fillets, butter, parsley, chives, lemon | Date Night | Skillet
Garlic Butter Shrimp | Seafood | +, large shrimp, butter, garlic, parsley, lemon | Weeknight, Quick | Skillet
Shrimp Scampi Linguine | Seafood | +, shrimp, linguine, garlic, white wine, butter, parsley | Weeknight | Skillet
Prawn Curry | Seafood | tiger prawns, coconut milk, curry paste, fish sauce, lime, jasmine rice | Weeknight | Skillet
Crab Cakes | Seafood | lump crab meat, mayonnaise, panko, old bay seasoning, eggs | Date Night | Skillet
New England Clam Chowder | Seafood | chopped clams, clam juice, bacon, potatoes, half and half, celery | Comfort Food | Dutch Oven
Seared Scallops with Corn | Seafood | sea scallops, corn, butter, chives | Date Night | Skillet
Lobster Rolls | Seafood | lobster meat, mayonnaise, celery, brioche buns | Lunch |
Mussels in White Wine | Seafood | mussels, white wine, shallots, garlic, butter, baguette | Date Night | Dutch Oven
Lasagna | Beef | +, lasagna noodles, ground beef, ricotta, mozzarella, marinara sauce, eggs | Freezes Well | Baking Dish
Spinach Lasagna Rolls | Vegetarian | lasagna noodles, ricotta, spinach, mozzarella, marinara sauce | Freezes Well | Baking Dish
Penne alla Vodka | Vegetarian | penne, vodka, tomato paste, heavy cream, parmigiano-reggiano | Weeknight | Skillet
Fettuccine Alfredo | Vegetarian | fettuccine, heavy cream, butter, parmesan cheese | Weeknight, Kid-Friendly | Skillet
Cacio e Pepe | Vegetarian | spaghetti, pecorino romano, black pepper | Quick | Skillet
Pesto Pasta Salad | Vegetarian | rotini, basil pesto, cherry tomatoes, mozzarella pearls | Lunch | Stock Pot
Mac and Cheese | Vegetarian | elbow macaroni, cheddar cheese, whole milk, butter, all-purpose flour | Kid-Friendly, Comfort Food | Stock Pot
Baked Ziti | Beef | +, ziti, ground beef, ricotta, mozzarella, marinara sauce | Freezes Well | Baking Dish
Mushroom Risotto | Vegetarian | arborio rice, cremini mushrooms, chicken broth, white wine, parmesan cheese, shallots | Date Night | Dutch Oven
Caprese Gnocchi | Vegetarian | potato gnocchi, cherry tomatoes, fresh mozzarella, basil | Quick | Skillet
Pad Thai | Seafood | rice noodles, shrimp, eggs, fish sauce, tamarind paste, peanuts, bean sprouts | Weeknight | Wok
Dan Dan Noodles | Pork | chinese egg noodles, ground pork, chili oil, sesame paste, soy sauce, peanuts | Weeknight | Wok
Ramen with Soft Eggs | Pork | ramen noodles, pork belly, chicken stock, eggs, green onions, miso | Comfort Food | Stock Pot
Peanut Soba Noodles | Vegan | soba noodles, peanut butter, soy sauce, rice vinegar, cucumber | Quick | Stock Pot
Pho | Beef | beef bones, rice noodles, star anise, cinnamon stick, fish sauce, basil, bean sprouts | Comfort Food | Stock Pot
Coconut Chickpea Curry | Vegan | chickpeas, coconut milk, curry powder, spinach, ginger, jasmine rice | Weeknight, Leftovers | Skillet
Crispy Roasted Garbanzo Beans | Vegan | garbanzo beans, olive oil, smoked paprika | Snack | Sheet Pan
Falafel | Vegan | dried chick peas, parsley, cilantro, cumin, ground coriander, tahini | Freezes Well | Skillet
Hummus | Vegan | canned chickpeas, tahini, lemon juice, garlic | Snack | Food Processor
Red Lentil Dal | Vegan | red lentils, turmeric, cumin seeds, ginger, coconut milk, fresh coriander | Freezes Well | Stock Pot
Lentil Soup | Vegan | +, brown lentils, carrots, celery, crushed tomatoes, vegetable broth | Freezes Well | Dutch Oven
Minestrone | Vegetarian | +, white beans, zucchini, carrots, ditalini, crushed tomatoes, vegetable broth, parmesan rind | Freezes Well | Stock Pot
Tomato Soup | Vegetarian | +, canned tomatoes, vegetable broth, heavy cream, basil | Kid-Friendly, Comfort Food | Stock Pot
Grilled Cheese | Vegetarian | sandwich bread, american cheese, butter | Kid-Friendly, Quick | Skillet
Broccoli Cheddar Soup | Vegetarian | broccoli, sharp cheddar, whole milk, vegetable broth, carrots, nutmeg | Comfort Food | Dutch Oven
Butternut Squash Soup | Vegetarian | butternut squash, vegetable broth, apple, sage, coconut milk | Freezes Well | Stock Pot
Loaded Baked Potato Soup | Pork | russet potatoes, bacon, cheddar cheese, whole milk, chives, chicken broth | Comfort Food | Stock Pot
Gazpacho | Vegan | tomatoes, cucumber, red bell pepper, sherry vinegar, garlic | Lunch | Blender
French Onion Soup | Vegetarian | yellow onions, beef broth, gruyère, baguette, thyme | Comfort Food | Dutch Oven
Eggplant Parmesan | Vegetarian | eggplant, marinara sauce, mozzarella, parmesan cheese, bread crumbs | Comfort Food | Baking Dish
Baba Ganoush | Vegan | eggplants, tahini, lemon juice, garlic | Snack | Grill Pan
Ratatouille | Vegan | +, eggplant, zucchini, bell peppers, tomatoes, basil | Side Dish | Dutch Oven
Zucchini Fritters | Vegetarian | zucchini, eggs, all-purpose flour, feta cheese, dill | Side Dish | Skillet
Zucchini Bread | Vegetarian | zucchini, all-purpose flour, eggs, sugar, cinnamon, walnuts, baking soda | Baking, Freezes Well | Loaf Pan
Stuffed Peppers | Beef | +, bell peppers, ground beef, white rice, tomato sauce, mozzarella | Freezes Well | Baking Dish
Stuffing with Sausage | Pork | sourdough bread, breakfast sausage, celery, sage, chicken broth, eggs | Holiday | Baking Dish
Jalapeño Poppers | Pork | jalapeños, cream cheese, cheddar cheese, bacon | Game Day | Sheet Pan
Deviled Eggs | Vegetarian | eggs, mayonnaise, yellow mustard, paprika | Holiday, Snack | Saucepan
Egg Salad | Vegetarian | hard-boiled eggs, mayonnaise, dijon mustard, chives | Lunch, Quick | Saucepan
Spinach Quiche | Vegetarian | eggs, heavy cream, spinach, gruyère, pie crust, nutmeg | Breakfast | Pie Dish
Huevos Rancheros | Vegetarian | eggs, corn tortillas, black beans, salsa, avocado | Breakfast | Skillet
Shakshuka | Vegetarian | eggs, crushed tomatoes, red bell pepper, cumin, feta cheese | Breakfast | Skillet
Fluffy Pancakes | Vegetarian | all-purpose flour, buttermilk, eggs, butter, baking powder | Breakfast, Kid-Friendly | Griddle
Blueberry Muffins | Vegetarian | blueberries, all-purpose flour, sugar, eggs, butter, baking powder | Breakfast, Baking | Muffin Tin
French Toast Casserole | Vegetarian | brioche, eggs, whole milk, cinnamon, maple syrup | Breakfast, Holiday | Baking Dish
Overnight Oats | Vegetarian | rolled oats, almond milk, chia seeds, maple syrup, berries | Breakfast | Mason Jar
Cinnamon Rolls | Vegetarian | bread flour, instant yeast, butter, brown sugar, cinnamon, cream cheese | Baking, Holiday | Baking Dish
Dinner Rolls | Vegetarian | bread flour, instant yeast, whole milk, butter, honey | Baking, Holiday | Baking Dish
Skillet Cornbread | Vegetarian | cornmeal, buttermilk, eggs, butter, baking powder | Side Dish | Cast Iron Skillet
Garlic Naan | Vegetarian | all-purpose flour, plain yoghurt, instant yeast, garlic, butter | Side Dish | Cast Iron Skillet
No-Knead Bread | Vegan | bread flour, instant yeast, kosher salt | Baking | Dutch Oven
Banana Bread | Vegetarian | ripe bananas, all-purpose flour, sugar, eggs, butter, baking soda | Baking, Kid-Friendly | Loaf Pan
Focaccia | Vegan | bread flour, instant yeast, olive oil, rosemary, flaky salt | Baking | Sheet Pan
Pizza Dough | Vegan | bread flour, instant yeast, olive oil, sugar | Baking | Stand Mixer
Sheet Pan Pizza | Vegetarian | pizza dough, pizza sauce, mozzarella, basil | Kid-Friendly | Sheet Pan
Caesar Salad | Fish | romaine lettuce, anchovies, parmesan cheese, egg yolks, croutons, lemon | Side Dish | Mixing Bowl
Greek Salad | Vegetarian | cucumber, tomatoes, kalamata olives, feta cheese, red onion | Side Dish, Lunch | Mixing Bowl
Kale Salad with Cranberries | Vegan | lacinato kale, dried cranberries, sliced almonds, lemon juice | Side Dish | Mixing Bowl
Arugula Salad with Pears | Vegetarian | arugula, pears, blue cheese, candied pecans | Side Dish | Mixing Bowl
Potato Salad | Vegetarian | red potatoes, mayonnaise, celery, dill pickles, yellow mustard | Side Dish, Game Day | Stock Pot
Coleslaw | Vegetarian | green cabbage, carrots, mayonnaise, apple cider vinegar, sugar | Side Dish | Mixing Bowl
Mashed Potatoes | Vegetarian | yukon gold potatoes, butter, whole milk, garlic | Side Dish, Holiday | Stock Pot
Scalloped Potatoes | Vegetarian | russet potatoes, heavy cream, gruyère, thyme | Side Dish, Holiday | Baking Dish
Green Bean Casserole | Vegetarian | green beans, cream of mushroom soup, fried onions, whole milk | Side Dish, Holiday | Baking Dish
Creamed Corn | Vegetarian | corn, heavy cream, butter, parmesan cheese | Side Dish | Skillet
Collard Greens with Bacon | Pork | collard greens, bacon, chicken broth, apple cider vinegar | Side Dish | Dutch Oven
Brussels Sprouts with Balsamic | Vegan | brussels sprouts, balsamic vinegar, olive oil, maple syrup | Side Dish | Sheet Pan
Honey Glazed Carrots | Vegetarian | carrots, honey, butter, parsley | Side Dish | Skillet
Guacamole | Vegan | avocados, lime, cilantro, red onion, jalapeño | Snack, Game Day | Mixing Bowl
Spinach Artichoke Dip | Vegetarian | spinach, artichoke hearts, cream cheese, sour cream, parmesan cheese | Game Day | Baking Dish
Seven-Layer Dip | Vegetarian | refried beans, guacamole, sour cream, salsa, black olives, cheddar cheese | Game Day | Baking Dish
Crème Brûlée | Vegetarian | heavy cream, egg yolks, vanilla bean, sugar | Dessert, Date Night | Ramekins
Apple Pie | Vegetarian | granny smith apples, pie crust, cinnamon, sugar, butter | Dessert, Holiday | Pie Dish
Peach Cobbler | Vegetarian | peaches, all-purpose flour, sugar, butter, baking powder | Dessert | Baking Dish
Strawberry Shortcakes | Vegetarian | strawberries, heavy cream, all-purpose flour, butter, baking powder | Dessert | Sheet Pan
Mixed Berry Crisp | Vegetarian | frozen mixed berries, rolled oats, brown sugar, butter | Dessert | Baking Dish
New York Cheesecake | Vegetarian | cream cheese, eggs, sugar, graham crackers, sour cream | Dessert | Springform Pan
Chocolate Chip Cookies | Vegetarian | chocolate chips, all-purpose flour, brown sugar, butter, eggs, baking soda | Dessert, Kid-Friendly | Sheet Pan
Peanut Butter Cookies | Vegetarian | peanut butter, sugar, eggs, baking soda | Dessert, Kid-Friendly | Sheet Pan
Fudgy Brownies | Vegetarian | dark chocolate, butter, eggs, sugar, cocoa powder | Dessert, Kid-Friendly | Baking Dish
Carrot Cake | Vegetarian | carrots, all-purpose flour, eggs, walnuts, cream cheese, powdered sugar | Dessert | Cake Pan
Birthday Cupcakes | Vegetarian | cake flour, butter, eggs, sugar, sprinkles, confectioners' sugar | Dessert, Kid-Friendly | Muffin Tin
Vanilla Ice Cream | Vegetarian | heavy cream, whole milk, egg yolks, vanilla bean | Dessert | Ice Cream Maker
Rice Pudding | Vegetarian | arborio rice, whole milk, cinnamon, raisins | Dessert | Saucepan
Homemade Mayonnaise | Vegetarian | egg yolks, canola oil, lemon juice, dijon mustard | Sauce | Mixing Bowl
Quick Pickled Onions | Vegan | red onions, white vinegar, sugar, kosher salt | Sauce | Mason Jar
Chimichurri | Vegan | parsley, oregano, garlic, red wine vinegar, olive oil | Sauce | Food Processor
BBQ Sauce | Vegetarian | ketchup, brown sugar, apple cider vinegar, molasses, worcestershire sauce | Sauce | Saucepan
Chicken Broth from Scratch | Chicken | chicken bones, carrots, celery, peppercorns | Freezes Well | Stock Pot
Hash Brown Casserole | Vegetarian | frozen hash browns, cheddar cheese, sour cream, cream of chicken soup | Breakfast, Holiday | Baking Dish
Tofu Banh Mi | Vegan | extra-firm tofu, baguette, pickled carrots, cucumber, cilantro, sriracha | Lunch | Skillet
Mapo Tofu | Pork | silken tofu, ground pork, doubanjiang, sichuan peppercorns, chicken stock | Weeknight | Wok
Kimchi Pancakes | Vegetarian | kimchi, all-purpose flour, green onions, eggs | Snack | Skillet
Bulgogi | Beef | ribeye steak, soy sauce, asian pear, sesame oil, garlic, scallions | Weeknight | Grill Pan
Gyros with Chicken | Chicken | chicken thighs, greek yogurt, oregano, pita bread, cucumber, red onion | Weeknight | Grill Pan
Jerk Chicken | Chicken | chicken drumsticks, scotch bonnet pepper, allspice, thyme, scallions, lime | Grill | Grill Pan
Turkey Club Sandwiches | Other | deli turkey, bacon, sandwich bread, romaine lettuce, tomatoes, mayonnaise | Lunch, Quick |
Thanksgiving Turkey | Other | whole turkey, butter, sage, thyme, yellow onion | Holiday | Roasting Pan
Turkey Gravy | Other | turkey drippings, all-purpose flour, butter, turkey stock | Holiday, Sauce | Saucepan
Duck Confit | Other | duck legs, duck fat, thyme, garlic | Date Night | Dutch Oven
Veggie Pizza Bagels | Vegetarian | bagels, pizza sauce, mozzarella, bell peppers, mushrooms | Kid-Friendly, Quick | Sheet Pan
Avocado Toast | Vegan | sourdough bread, avocado, lemon juice, chili flakes | Breakfast, Quick | Toaster
`

const list = (part = '') =>
  part
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

export const MADE_UP_LIBRARY: RecipeIndexEntry[] = LINES.trim()
  .split('\n')
  .map((line, index) => {
    const [title, protein, foods, tags, equipment] = line.split('|').map((part) => part.trim())
    return {
      id: `made-up-${index}`,
      title,
      protein,
      activeMinutes: 10 + (index % 5) * 10,
      totalMinutes: 30 + (index % 7) * 15,
      equipment: list(equipment),
      tags: list(tags),
      ingredientNames: list(foods).flatMap((food) =>
        food === '+' ? ['kosher salt', 'freshly ground black pepper', 'olive oil'] : [food],
      ),
      allergens: [],
      hasCookingLayout: true,
      normalizationStatus: 'complete',
      updatedAt: '2026-12-01T00:00:00.000Z',
    }
  })
