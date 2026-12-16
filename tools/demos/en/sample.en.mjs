// sample data for the KooK demo: invented recipes, written by hand; photos are AI generated (gen_photos.py) and stored as data URLs
import fs from 'node:fs';
const photo = n => 'data:image/jpeg;base64,' + fs.readFileSync(new URL('./photos/jpg/' + n + '.jpg', import.meta.url)).toString('base64');
const ing = (qty, unit, name, prepNote = '', category = 'pantry') => ({ qty, unit, name, prepNote, category });
const st = (title, text, visualTip = null) => ({ title, text, visualTip });
const now = Date.UTC(2026, 11, 14, 9, 0, 0);
const mk = (i, { pic, own, ...recipe }) => ({ id: 'demo-' + i, savedAt: now - i * 86400000, title: recipe.title, thumbnail: photo(pic), resultPhoto: own ? photo(pic) : null, tags: recipe.tags, recipe, rawText: '', videoUrl: null });
export const library = [
  {
    pic: 'pasta', title: 'Garlic and olive oil pasta', intro: 'Five ingredients, fifteen minutes.', servings: 2, time: '15 min', tags: ['dinner', 'pasta', 'italian', 'quick'],
    ingredients: [ing('200', 'g', 'spaghetti'), ing('4', 'cloves', 'garlic', 'thinly sliced', 'produce'), ing('4', 'tbsp', 'olive oil'), ing('½', 'tsp', 'chili flakes'), ing('', 'handful', 'parsley', 'chopped', 'produce')],
    steps: [st('Cook the pasta', 'Cook the spaghetti in salted water for 9 minutes and save half a cup of the water.'), st('Brown the garlic', 'Warm the olive oil over low heat and brown the garlic with the chili.'), st('Toss', 'Add the pasta and a splash of the water, toss and scatter the parsley.')],
  },
  {
    pic: 'chicken', title: 'Roast chicken with potatoes', intro: 'One tray, and the oven does the work.', servings: 4, time: '1 hour', tags: ['dinner', 'chicken', 'easy'],
    ingredients: [ing('8', '', 'chicken drumsticks', '', 'protein'), ing('6', '', 'potatoes', 'halved', 'produce'), ing('3', 'tbsp', 'olive oil'), ing('1', 'tbsp', 'paprika'), ing('1', 'tsp', 'salt')],
    steps: [st('Season', 'Toss the chicken and potatoes with the oil, paprika and salt and spread on a tray.'), st('Roast', 'Roast for 50 minutes at 200°C, until the chicken is golden.')],
  },
  {
    pic: 'shakshuka', own: true, title: 'Shakshuka', intro: 'One pan, a thick tomato sauce and soft eggs in the middle.', servings: 2, time: '25 min', tags: ['breakfast', 'eggs', 'vegetarian', 'quick'],
    ingredients: [
      ing('2', 'tbsp', 'olive oil'),
      ing('1', '', 'onion', 'chopped', 'produce'),
      ing('1', '', 'red pepper', 'diced', 'produce'),
      ing('3', 'cloves', 'garlic', 'sliced', 'produce'),
      ing('1', 'tsp', 'sweet paprika'),
      ing('400', 'g', 'crushed tomatoes'),
      ing('4', '', 'eggs', '', 'protein'),
    ],
    steps: [
      st('Fry the onion and pepper', 'Heat the olive oil in a pan over medium heat. Add the onion and pepper and fry for 5 minutes, until soft.'),
      st('Cook the sauce', 'Add the garlic and paprika and stir. Pour in the tomatoes and cook for 10 minutes over low heat.'),
      st('Crack the eggs', 'Make wells in the sauce and crack the eggs into them. Cover and cook for 5 minutes.', 'The eggs are ready when the whites are set and the yolks still wobble.'),
      st('Serve', 'Serve hot, straight from the pan, with good bread.'),
    ],
  },
  {
    pic: 'salmon', title: 'Miso salmon bowl', intro: 'Sweet, salty salmon over rice.', servings: 2, time: '20 min', tags: ['dinner', 'fish', 'asian', 'quick'],
    ingredients: [ing('2', '', 'salmon fillets', '', 'protein'), ing('2', 'tbsp', 'white miso'), ing('1', 'tbsp', 'honey'), ing('1', 'cup', 'rice'), ing('1', '', 'cucumber', 'sliced', 'produce')],
    steps: [st('Glaze the salmon', 'Mix the miso and honey and brush it over the salmon.'), st('Roast', 'Roast for 12 minutes at 220°C while the rice cooks.'), st('Build the bowl', 'Serve the salmon over rice with the cucumber.')],
  },
  {
    pic: 'salad', title: 'Chopped Israeli salad', intro: 'Chopped small, lemon and olive oil.', servings: 2, time: '10 min', tags: ['salad', 'vegan', 'quick'],
    ingredients: [ing('2', '', 'tomatoes', '', 'produce'), ing('2', '', 'cucumbers', '', 'produce'), ing('½', '', 'red onion', '', 'produce'), ing('2', 'tbsp', 'olive oil'), ing('½', '', 'lemon', 'juiced', 'produce')],
    steps: [st('Chop', 'Chop the vegetables into small cubes.'), st('Dress', 'Add the olive oil, lemon and salt and mix.')],
  },
  {
    pic: 'cake', title: 'One bowl chocolate cake', intro: 'One bowl, no mixer.', servings: 8, time: '45 min', tags: ['dessert', 'baking', 'easy'],
    ingredients: [ing('2', '', 'eggs', '', 'protein'), ing('1', 'cup', 'sugar'), ing('½', 'cup', 'oil'), ing('1', 'cup', 'self-rising flour'), ing('½', 'cup', 'cocoa'), ing('1', 'cup', 'boiling water')],
    steps: [st('Stir', 'Stir everything in one bowl until the batter is smooth.'), st('Bake', 'Pour into a pan and bake for 35 minutes at 170°C.')],
  },
  {
    pic: 'mujadara', title: 'Mujadara', intro: 'Rice, lentils and a lot of fried onion.', servings: 4, time: '40 min', tags: ['dinner', 'rice', 'legumes', 'vegan'],
    ingredients: [ing('1', 'cup', 'rice'), ing('1', 'cup', 'brown lentils'), ing('3', '', 'onions', 'sliced', 'produce'), ing('4', 'tbsp', 'olive oil'), ing('1', 'tsp', 'cumin'), ing('1', 'tsp', 'salt')],
    steps: [st('Cook the lentils', 'Cook the lentils in water for 15 minutes and drain.'), st('Fry the onions', 'Fry the onions in the oil over medium heat for 20 minutes, until dark and sweet.'), st('Cook together', 'Add the rice, lentils, cumin, salt and 2 cups of water to the pot and cook for 18 minutes over low heat. Serve with the onions on top.')],
  },
  {
    pic: 'pancakes', title: 'Banana pancakes', intro: 'A few ingredients for a Saturday morning.', servings: 2, time: '15 min', tags: ['breakfast', 'eggs', 'quick', 'easy'],
    ingredients: [ing('2', '', 'ripe bananas', '', 'produce'), ing('2', '', 'eggs', '', 'protein'), ing('½', 'cup', 'flour'), ing('1', 'tbsp', 'butter', '', 'dairy')],
    steps: [st('Mash and mix', 'Mash the bananas and mix with the eggs and flour.'), st('Fry', 'Fry in a pan with a little butter, 2 minutes on each side.')],
  },
].map((r, i) => mk(i + 1, r));
