/**
 * Real searches and what they should find in the made-up library. Add a line here whenever a search
 * lets someone down, then make it pass.
 */
export interface GoldenSearch {
  type: string
  /** Must be found. */
  finds?: string[]
  /** Must not be found. */
  not?: string[]
  /** Must be the first one in the list. */
  first?: string
  /** Nothing has every word: the closest recipes show, and the screen says so. */
  close?: true
  /** Nothing at all is honest here. */
  nothing?: true
}

export const GOLDEN: Record<string, GoldenSearch[]> = {
  'one and many': [
    { type: 'meatloaf', finds: ['Mini Meatloaves', 'Classic Meatloaf'], not: ['Smash Burgers'] },
    {
      type: 'Meatloaves',
      finds: ['Mini Meatloaves', 'Turkey Meatloaf with Mushrooms'],
      first: 'Mini Meatloaves',
    },
    { type: 'bay leaf', finds: ['Beef Stew'] },
    { type: 'potato', finds: ['Mashed Potatoes', 'Potato Salad', 'Oven Fries'] },
    { type: 'potatoes', finds: ['Potato Salad', 'Loaded Baked Potato Soup'] },
    { type: 'tomatoes', finds: ['Tomato Soup', 'Gazpacho'] },
    { type: 'berry', finds: ['Mixed Berry Crisp', 'Blueberry Muffins', 'Strawberry Shortcakes'] },
    { type: 'strawberry', finds: ['Strawberry Shortcakes'], not: ['Blueberry Muffins'] },
    { type: 'cookie', finds: ['Chocolate Chip Cookies', 'Peanut Butter Cookies'] },
    { type: 'peach', finds: ['Peach Cobbler'], first: 'Peach Cobbler' },
    { type: 'radishes', nothing: true },
    { type: 'sandwich', finds: ['Tuna Salad Sandwiches', 'Turkey Club Sandwiches'] },
    { type: 'olive', finds: ['Greek Salad', 'Beef Enchiladas'], not: ['Beef Tacos'] },
    { type: 'anchovy', finds: ['Caesar Salad'] },
  ],
  'word endings': [
    { type: 'roast chicken', first: 'Roast Chicken with Lemon' },
    { type: 'roasted chicken', first: 'Roast Chicken with Lemon' },
    { type: 'roast broccoli', first: 'Roasted Broccoli with Garlic' },
    { type: 'mash potatoes', first: 'Mashed Potatoes' },
    { type: 'fry chicken', first: 'Buttermilk Fried Chicken' },
    {
      type: 'fries',
      finds: ['Oven Fries', 'Loaded Sweet Potato Fries'],
      not: ['Fried Rice', 'Beef Stir Fry'],
    },
    { type: 'bake potato soup', first: 'Loaded Baked Potato Soup' },
    { type: 'baked', finds: ['Baked Ziti'], not: ['Fluffy Pancakes'] },
    { type: 'cheesy', finds: ['Mac and Cheese', 'Grilled Cheese'] },
    { type: 'creamy pasta', finds: ['Fettuccine Alfredo', 'Penne alla Vodka'] },
    {
      type: 'garlic',
      finds: ['Garlicky Chicken Pasta', 'Garlic Butter Shrimp'],
      first: 'Garlic Naan',
    },
  ],
  'not finding words inside other words': [
    {
      type: 'ham',
      finds: ['Honey Glazed Ham', 'Split Pea Soup with Ham'],
      first: 'Honey Glazed Ham',
      not: [
        "S'mores Bars",
        'Graham Cracker Pie Crust',
        'Smash Burgers',
        'Sloppy Joes',
        'New York Cheesecake',
      ],
    },
    {
      type: 'egg',
      finds: ['Deviled Eggs', 'Egg Salad', 'Fried Rice'],
      not: ['Baba Ganoush', 'Ratatouille', 'Beef Stroganoff'],
    },
    {
      type: 'corn',
      finds: ['Creamed Corn', 'Skillet Cornbread'],
      first: 'Creamed Corn',
      not: ['Corned Beef and Cabbage', 'Beef Stir Fry', 'Steak au Poivre'],
    },
    {
      type: 'butter',
      finds: ['Butter Chicken'],
      not: ['Butternut Squash Soup', 'Peanut Soba Noodles'],
    },
    {
      type: 'pea',
      finds: ['Split Pea Soup with Ham'],
      not: ['Peach Cobbler', 'Pad Thai', 'Arugula Salad with Pears'],
    },
    {
      type: 'rice',
      finds: ['Fried Rice', 'Rice Pudding'],
      not: ['Pho', 'Vegetable Stirfry', 'Peanut Soba Noodles'],
    },
    {
      type: 'bread',
      finds: ['Banana Bread', 'Skillet Cornbread'],
      not: ['Mini Meatloaves', 'Eggplant Parmesan'],
    },
    {
      type: 'pie',
      finds: ['Apple Pie', "Shepherd's Pie", 'Chicken Pot Pie'],
      not: ['Lemon Chicken Piccata'],
    },
    {
      type: 'greens',
      finds: ['Collard Greens with Bacon'],
      not: ['Teriyaki Chicken Bowls', 'Honey Mustard Salmon'],
    },
  ],
  'foods named after other foods': [
    {
      type: 'chicken',
      finds: ['Jerk Chicken', 'Butter Chicken'],
      not: [
        'Lentil Soup',
        'Collard Greens with Bacon',
        'Mushroom Risotto',
        'Pork Chops with Apples',
      ],
    },
    {
      type: 'chicken broth',
      finds: ['Mushroom Risotto', 'Ramen with Soft Eggs', 'Chicken Noodle Soup'],
      first: 'Chicken Broth from Scratch',
    },
    { type: 'chicken stock', finds: ['Mushroom Risotto', 'Mapo Tofu'] },
    {
      type: 'fish',
      finds: ['Fish Tacos with Slaw', 'Honey Mustard Salmon'],
      first: 'Fish Tacos with Slaw',
      not: ['Pad Thai', 'Pho'],
    },
    {
      type: 'pepper',
      finds: ['Stuffed Peppers', 'Sausage and Peppers'],
      not: ['Mini Meatloaves', 'Halibut with Herb Butter'],
    },
    {
      type: 'peppers',
      finds: ['Stuffed Peppers', 'Sheet Pan Chicken Fajitas'],
      not: ['Beef Stew', 'Cacio e Pepe'],
    },
    { type: 'black pepper', finds: ['Cacio e Pepe'] },
    {
      type: 'apple',
      finds: ['Apple Pie', 'Pork Chops with Apples'],
      not: ['Pulled Pork', 'Coleslaw'],
    },
  ],
  'accents, hyphens and joined words': [
    { type: 'jalapeno', finds: ['Jalapeño Poppers', 'Guacamole'], first: 'Jalapeño Poppers' },
    { type: 'creme brulee', first: 'Crème Brûlée' },
    { type: 'gruyere', finds: ['French Onion Soup', 'Spinach Quiche'] },
    { type: 'meat loaf', finds: ['Mini Meatloaves', 'Classic Meatloaf', 'Barbecue Meat Loaf'] },
    { type: 'meat loaves', finds: ['Mini Meatloaves', 'Classic Meatloaf'] },
    {
      type: 'stir fry',
      finds: ['Beef Stir Fry', 'Chicken Stir-Fry with Snow Peas', 'Vegetable Stirfry'],
    },
    {
      type: 'stir-fry',
      finds: ['Beef Stir Fry', 'Chicken Stir-Fry with Snow Peas', 'Vegetable Stirfry'],
    },
    {
      type: 'stirfry',
      finds: ['Beef Stir Fry', 'Chicken Stir-Fry with Snow Peas', 'Vegetable Stirfry'],
    },
    { type: 'corn bread', first: 'Skillet Cornbread' },
    { type: 'cheese burger', first: 'Bacon Cheeseburger Pasta' },
    { type: 'shepherds pie', first: "Shepherd's Pie" },
    { type: 'shepherd’s pie', first: "Shepherd's Pie" },
    { type: 'smores', first: "S'mores Bars" },
    { type: 'mac & cheese', first: 'Mac and Cheese' },
    { type: 'mac n cheese', first: 'Mac and Cheese' },
    { type: 'MAC AND CHEESE', first: 'Mac and Cheese' },
    { type: 'potpie', first: 'Chicken Pot Pie' },
    { type: 'pot pie', first: 'Chicken Pot Pie', not: ['Apple Pie'] },
    { type: 'seven layer dip', first: 'Seven-Layer Dip' },
  ],
  'other names for the same thing': [
    {
      type: 'garbanzo',
      finds: ['Coconut Chickpea Curry', 'Crispy Roasted Garbanzo Beans', 'Falafel', 'Hummus'],
      first: 'Crispy Roasted Garbanzo Beans',
    },
    {
      type: 'chickpeas',
      finds: ['Coconut Chickpea Curry', 'Crispy Roasted Garbanzo Beans', 'Falafel'],
      first: 'Coconut Chickpea Curry',
    },
    { type: 'scallion', finds: ['Beef Stir Fry', 'Fried Rice', 'Teriyaki Chicken Bowls'] },
    {
      type: 'green onions',
      finds: ['Beef Stir Fry', 'Bulgogi', 'Fried Rice'],
      not: ['Sloppy Joes', 'Green Bean Casserole'],
    },
    { type: 'prawns', finds: ['Prawn Curry', 'Garlic Butter Shrimp'], first: 'Prawn Curry' },
    { type: 'shrimp', finds: ['Shrimp Tacos', 'Prawn Curry', 'Pad Thai'] },
    {
      type: 'cilantro',
      finds: ['Beef Tacos', 'Red Lentil Dal'],
      not: ['Lamb Kofta with Tzatziki'],
    },
    { type: 'coriander', finds: ['Red Lentil Dal', 'Lamb Kofta with Tzatziki', 'Guacamole'] },
    {
      type: 'ground beef',
      finds: ['Beef Tacos', 'Sloppy Joes', 'Barbecue Meat Loaf'],
      not: ['Beef Stew'],
    },
    { type: 'hamburger meat', finds: ['Beef Tacos', 'Sloppy Joes'] },
    { type: 'hamburger', finds: ['Smash Burgers', 'Black Bean Burgers'], first: 'Smash Burgers' },
    { type: 'bbq', finds: ['BBQ Sauce', 'Barbecue Meat Loaf', 'Pulled Pork'], first: 'BBQ Sauce' },
    { type: 'barbeque', finds: ['BBQ Sauce', 'Barbecue Meat Loaf'] },
    {
      type: 'crock pot',
      finds: ['Slow Cooker Salsa Chicken', 'Crockpot White Chicken Chili', 'Pulled Pork'],
    },
    {
      type: 'slow cooker',
      finds: ['Crockpot White Chicken Chili'],
      first: 'Slow Cooker Salsa Chicken',
    },
    { type: 'powdered sugar', finds: ['Carrot Cake', 'Birthday Cupcakes'] },
    { type: 'yogurt', finds: ['Garlic Naan', 'Chicken Tikka Masala'] },
    { type: 'chile', finds: ['Beef Chili', 'Crockpot White Chicken Chili'] },
    { type: 'parm', finds: ['Chicken Parmesan', 'Eggplant Parmesan', 'Penne alla Vodka'] },
    { type: 'mayo', finds: ['Homemade Mayonnaise', 'Coleslaw'], first: 'Homemade Mayonnaise' },
    { type: 'aubergine', finds: ['Eggplant Parmesan', 'Baba Ganoush'], first: 'Eggplant Parmesan' },
    {
      type: 'veggie',
      finds: ['Veggie Pizza Bagels', 'Vegetable Stirfry'],
      first: 'Veggie Pizza Bagels',
    },
  ],
  'a kind of food finds what belongs to it': [
    {
      type: 'pasta',
      finds: [
        'Garlicky Chicken Pasta',
        'Baked Ziti',
        'Shrimp Scampi Linguine',
        'Lasagna',
        'Cacio e Pepe',
      ],
      first: 'Garlicky Chicken Pasta',
      not: ['Slow Cooker Salsa Chicken'],
    },
    {
      type: 'noodles',
      finds: ['Dan Dan Noodles', 'Ramen with Soft Eggs', 'Pad Thai'],
      first: 'Dan Dan Noodles',
    },
    { type: 'cheese', finds: ['Mac and Cheese', 'Grilled Cheese', 'Caprese Gnocchi'] },
    {
      type: 'mushroom',
      finds: ['Mushroom Risotto', 'Turkey Meatloaf with Mushrooms'],
      first: 'Mushroom Risotto',
    },
    { type: 'soup', finds: ['Tomato Soup', 'New England Clam Chowder'], first: 'Lentil Soup' },
    { type: 'spicy', finds: ['Jalapeño Poppers', 'Tofu Banh Mi'] },
    {
      type: 'bean',
      finds: ['Black Bean Burgers', 'Beef Chili'],
      not: ['Pad Thai', 'Crème Brûlée'],
    },
    { type: 'steak', finds: ['Steak au Poivre', 'Philly Cheesesteaks', 'Bulgogi'] },
  ],
  'from the first letters': [
    { type: 'meatl', finds: ['Mini Meatloaves', 'Classic Meatloaf'] },
    { type: 'chick', finds: ['Butter Chicken', 'Jerk Chicken'] },
    { type: 'chick peas', finds: ['Falafel', 'Hummus'], not: ['Butter Chicken'] },
    { type: 'lasa', finds: ['Lasagna', 'Spinach Lasagna Rolls'], first: 'Lasagna' },
    { type: 'broc', finds: ['Broccoli Cheddar Soup', 'Beef and Broccoli'] },
    { type: 'chicken par', finds: ['Chicken Parmesan'], first: 'Chicken Parmesan' },
    { type: 'eggp', finds: ['Eggplant Parmesan'], first: 'Eggplant Parmesan' },
    { type: 'jala', finds: ['Jalapeño Poppers'], first: 'Jalapeño Poppers' },
    { type: 'pan', finds: ['Sheet Pan Chicken Fajitas'] },
    { type: 'q', finds: ['Quick Pickled Onions'] },
  ],
  'small typos': [
    { type: 'meatlof', finds: ['Mini Meatloaves', 'Classic Meatloaf'] },
    { type: 'meatloves', finds: ['Mini Meatloaves', 'Classic Meatloaf'] },
    { type: 'brocoli', finds: ['Broccoli Cheddar Soup', 'Beef and Broccoli'] },
    { type: 'brocol', finds: ['Broccoli Cheddar Soup'] },
    { type: 'chiken parmesean', first: 'Chicken Parmesan' },
    { type: 'zuchini', finds: ['Zucchini Bread', 'Zucchini Fritters'] },
    { type: 'spagetti', finds: ['Spaghetti and Meatballs'], first: 'Spaghetti and Meatballs' },
    { type: 'ceasar salad', first: 'Caesar Salad' },
    { type: 'cinammon', finds: ['Cinnamon Rolls'], first: 'Cinnamon Rolls' },
    { type: 'jalepeno', first: 'Jalapeño Poppers' },
    { type: 'tumeric', finds: ['Red Lentil Dal'] },
    { type: 'lasanga', first: 'Lasagna' },
    { type: 'beaf stew', first: 'Beef Stew' },
    { type: 'enchilladas', finds: ['Beef Enchiladas', 'Black Bean Enchiladas'] },
    { type: 'guacomole', first: 'Guacamole' },
    { type: 'brussel sprouts', first: 'Brussels Sprouts with Balsamic' },
    { type: 'quesodilla', first: 'Cheese Quesadillas' },
  ],
  'several words': [
    { type: 'cilantro BEEF', finds: ['Beef Tacos'], not: ['Fish Tacos with Slaw'] },
    { type: 'easy chicken soup', first: 'Chicken Noodle Soup' },
    { type: 'soup chicken', first: 'Chicken Noodle Soup' },
    { type: 'chicken soup recipe', first: 'Chicken Noodle Soup' },
    {
      type: 'sheet pan chicken',
      first: 'Sheet Pan Chicken Fajitas',
      finds: ['Crispy Baked Chicken Wings'],
    },
    { type: 'cast iron', finds: ['Skillet Cornbread', 'Smash Burgers'] },
    {
      type: 'kid friendly pasta',
      finds: ['Garlicky Chicken Pasta', 'Fettuccine Alfredo'],
      not: ['Cacio e Pepe'],
    },
    { type: 'red onion', finds: ['Greek Salad', 'Guacamole'], first: 'Quick Pickled Onions' },
    { type: 'dutch oven', finds: ['Beef Stew', 'No-Knead Bread'] },
    {
      type: 'breakfast',
      finds: ['Fluffy Pancakes', 'Shakshuka'],
      first: 'Bacon and Egg Breakfast Tacos',
    },
  ],
  'never a dead end': [
    {
      type: 'salmon quinoa',
      close: true,
      finds: ['Honey Mustard Salmon', 'Salmon Burgers'],
      not: ['Beef Tacos'],
    },
    { type: 'lamb lasagna', close: true, finds: ['Lasagna', 'Lamb Kofta with Tzatziki'] },
    { type: 'eggplant meatloaf', close: true, finds: ['Classic Meatloaf', 'Eggplant Parmesan'] },
    { type: 'fish sticks', close: true, finds: ['Fish Tacos with Slaw'], not: ['Pho'] },
    { type: 'rhubarb', nothing: true },
    { type: 'venison', nothing: true },
    { type: 'beet', nothing: true },
    { type: 'xyzzy', nothing: true },
  ],
  'using up what we have': [
    {
      type: 'chicken, spinach, feta',
      finds: ['Turkey Meatball Soup', 'Shakshuka', 'Jerk Chicken'],
      first: 'Garlicky Chicken Pasta',
      not: ['Lentil Soup'],
    },
    {
      type: 'coconut milk, chickpeas, spinach',
      first: 'Coconut Chickpea Curry',
      finds: ['Prawn Curry', 'Hummus'],
    },
    { type: 'ground beef, green onions', finds: ['Beef Tacos', 'Fried Rice'] },
    {
      type: 'boneless skinless chicken thighs, limes',
      first: 'Sheet Pan Chicken Fajitas',
      finds: ['Butter Chicken', 'Pork Carnitas'],
    },
    { type: 'leftover ham, eggs', finds: ['Honey Glazed Ham', 'Deviled Eggs'] },
    { type: 'eggplant, zuchini', first: 'Ratatouille', finds: ['Zucchini Bread', 'Baba Ganoush'] },
  ],
}
