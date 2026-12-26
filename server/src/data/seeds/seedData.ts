import type {
  BoostItem,
  Cart,
  Ingredient,
  MenuItem,
  Recipe,
  Restaurant,
} from '@nutrilens/shared';
import {
  calculateProteinPer100Rupees,
  calculateRecipeNutrition,
} from '../../nutrition/calculator.js';

export interface DatabaseState {
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  recipes: Recipe[];
  boostItems: BoostItem[];
  cart: Cart;
}

const SEED_TIMESTAMP = '2026-02-01T10:00:00.000Z';

export function buildInitialSeedState(ingredientMap: Map<string, Ingredient>): DatabaseState {
  const restaurants: Restaurant[] = [
    {
      id: 'rest-campus-kitchen',
      name: 'Campus Kitchen',
      description:
        'Fictional campus eatery serving affordable North Indian rice bowls, dal meals, and egg staples near North Gate.',
      address: 'Shop 4, North Gate Student Food Court (Sample Address)',
      campusArea: 'North Gate',
      cuisine: ['North Indian', 'Mess Bowls', 'Homestyle'],
      contact: 'campus-kitchen@example.invalid',
      operatingHours: '8:00 AM – 10:30 PM',
      menuStatus: 'active',
      isFictionalSample: true,
      dataSource: 'sample',
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
    {
      id: 'rest-green-bowl',
      name: 'Green Bowl Cafe',
      description:
        'Fictional student-friendly cafe focused on sprouts, khichdi, curd bowls, and light wholesome snacks.',
      address: 'Kiosk 2, Hostel Block B Plaza (Sample Address)',
      campusArea: 'Hostel Block B',
      cuisine: ['Healthy Bowls', 'Snacks', 'South & West Indian'],
      contact: 'green-bowl@example.invalid',
      operatingHours: '9:00 AM – 9:30 PM',
      menuStatus: 'active',
      isFictionalSample: true,
      dataSource: 'sample',
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
  ];

  const mealBlueprints: Array<{
    id: string;
    recipeId: string;
    restaurantId: string;
    name: string;
    description: string;
    price: number;
    category: MenuItem['category'];
    dietaryType: MenuItem['dietaryType'];
    image: string;
    servings: number;
    ingredients: Recipe['ingredients'];
  }> = [
    {
      id: 'meal-paneer-rice-bowl',
      recipeId: 'rec-paneer-rice-bowl',
      restaurantId: 'rest-campus-kitchen',
      name: 'Paneer Rice Bowl',
      description:
        'Pan-tossed cottage cheese cubes in light onion-tomato gravy served over steamed white rice.',
      price: 100,
      category: 'Lunch',
      dietaryType: 'Vegetarian',
      image: '/images/paneer-rice-bowl.jpg',
      servings: 1,
      ingredients: [
        { ingredientId: 'ing-paneer', quantity: 120, unit: 'g' },
        { ingredientId: 'ing-cooked-rice', quantity: 200, unit: 'g' },
        { ingredientId: 'ing-onion', quantity: 40, unit: 'g' },
        { ingredientId: 'ing-tomato', quantity: 40, unit: 'g' },
        { ingredientId: 'ing-oil', quantity: 5, unit: 'g' },
      ],
    },
    {
      id: 'meal-dal-rice',
      recipeId: 'rec-dal-rice',
      restaurantId: 'rest-campus-kitchen',
      name: 'Dal Rice Meal',
      description:
        'Homestyle cooked toor dal tempered with onion and oil, paired with a generous portion of steamed rice.',
      price: 80,
      category: 'Lunch',
      dietaryType: 'Vegan',
      image: '/images/dal-rice-meal.jpg',
      servings: 1,
      ingredients: [
        { ingredientId: 'ing-dal-cooked', quantity: 200, unit: 'g' },
        { ingredientId: 'ing-cooked-rice', quantity: 200, unit: 'g' },
        { ingredientId: 'ing-onion', quantity: 30, unit: 'g' },
        { ingredientId: 'ing-oil', quantity: 5, unit: 'g' },
      ],
    },
    {
      id: 'meal-egg-bhurji-roti',
      recipeId: 'rec-egg-bhurji-roti',
      restaurantId: 'rest-campus-kitchen',
      name: 'Egg Bhurji Roti',
      description:
        'Two-egg scrambled bhurji cooked with onion and tomato, served with three whole-wheat phulka rotis.',
      price: 60,
      category: 'Breakfast',
      dietaryType: 'Egg',
      image: '/images/egg-bhurji-roti.jpg',
      servings: 1,
      ingredients: [
        { ingredientId: 'ing-raw-egg', quantity: 2, unit: 'pieces', gramsPerPiece: 50 },
        { ingredientId: 'ing-roti-cooked', quantity: 3, unit: 'pieces', gramsPerPiece: 35 },
        { ingredientId: 'ing-onion', quantity: 40, unit: 'g' },
        { ingredientId: 'ing-tomato', quantity: 30, unit: 'g' },
        { ingredientId: 'ing-oil', quantity: 5, unit: 'g' },
      ],
    },
    {
      id: 'meal-sprouts-chaat',
      recipeId: 'rec-sprouts-chaat',
      restaurantId: 'rest-green-bowl',
      name: 'Sprouts Chaat',
      description:
        'Crunchy moong sprouts and boiled chickpeas tossed with fresh onion, tomato, and cucumber.',
      price: 50,
      category: 'Snacks',
      dietaryType: 'Vegan',
      image: '/images/sprouts-chaat.jpg',
      servings: 1,
      ingredients: [
        { ingredientId: 'ing-moong-sprouts', quantity: 150, unit: 'g' },
        { ingredientId: 'ing-chickpeas-boiled', quantity: 50, unit: 'g' },
        { ingredientId: 'ing-onion', quantity: 40, unit: 'g' },
        { ingredientId: 'ing-tomato', quantity: 40, unit: 'g' },
        { ingredientId: 'ing-cucumber', quantity: 30, unit: 'g' },
      ],
    },
    {
      id: 'meal-veg-khichdi',
      recipeId: 'rec-veg-khichdi',
      restaurantId: 'rest-green-bowl',
      name: 'Vegetable Khichdi',
      description:
        'Comforting rice and yellow moong dal khichdi simmered with boiled green peas and carrots.',
      price: 70,
      category: 'Dinner',
      dietaryType: 'Vegan',
      image: '/images/vegetable-khichdi.jpg',
      servings: 1,
      ingredients: [
        { ingredientId: 'ing-cooked-rice', quantity: 150, unit: 'g' },
        { ingredientId: 'ing-moong-dal-cooked', quantity: 120, unit: 'g' },
        { ingredientId: 'ing-green-peas', quantity: 50, unit: 'g' },
        { ingredientId: 'ing-carrot', quantity: 40, unit: 'g' },
        { ingredientId: 'ing-oil', quantity: 5, unit: 'g' },
      ],
    },
    {
      id: 'meal-curd-rice',
      recipeId: 'rec-curd-rice',
      restaurantId: 'rest-green-bowl',
      name: 'Curd Rice',
      description:
        'Cooling South Indian style curd rice with fresh dahi, diced cucumber, and light oil tempering.',
      price: 55,
      category: 'Lunch',
      dietaryType: 'Vegetarian',
      image: '/images/curd-rice.jpg',
      servings: 1,
      ingredients: [
        { ingredientId: 'ing-cooked-rice', quantity: 200, unit: 'g' },
        { ingredientId: 'ing-curd', quantity: 150, unit: 'g' },
        { ingredientId: 'ing-cucumber', quantity: 20, unit: 'g' },
        { ingredientId: 'ing-oil', quantity: 5, unit: 'g' },
      ],
    },
  ];

  const recipes: Recipe[] = [];
  const menuItems: MenuItem[] = [];

  for (const bp of mealBlueprints) {
    const calculated = calculateRecipeNutrition(bp.ingredients, bp.servings, ingredientMap);
    const restaurant = restaurants.find((r) => r.id === bp.restaurantId);

    const recipe: Recipe = {
      id: bp.recipeId,
      menuItemId: bp.id,
      ingredients: bp.ingredients,
      servings: bp.servings,
      calculatedNutrition: calculated,
      calculationVersion: calculated.calculationVersion,
      approvalStatus: 'PUBLISHED',
      approvalConfirmedByOwner: true,
      approvedAt: SEED_TIMESTAMP,
      publishedAt: SEED_TIMESTAMP,
      changeHistory: [
        {
          timestamp: SEED_TIMESTAMP,
          action: 'PUBLISHED',
          summary: 'Initial sample recipe published for demonstration.',
          newStatus: 'PUBLISHED',
        },
      ],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    };

    const proteinPer100 = calculateProteinPer100Rupees(
      calculated.perServingNutrition.protein,
      bp.price,
      true
    );

    const menuItem: MenuItem = {
      id: bp.id,
      restaurantId: bp.restaurantId,
      restaurantName: restaurant?.name,
      name: bp.name,
      description: bp.description,
      price: bp.price,
      category: bp.category,
      dietaryType: bp.dietaryType,
      image: bp.image,
      recipeId: recipe.id,
      nutrition: {
        perServing: calculated.perServingNutrition,
        proteinPer100Rupees: proteinPer100,
        isApproved: true,
        isComplete: calculated.isComplete,
        dataCoveragePercent: calculated.dataCoveragePercent,
        estimationLabel: "Estimated from the restaurant's recipe",
        dataSourceLabel: 'Sample Prototype Food Composition Data',
        approvedAt: SEED_TIMESTAMP,
      },
      approvalStatus: 'PUBLISHED',
      availability: true,
      publicationStatus: 'published',
      isSampleData: true,
      dataSource: 'sample',
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    };

    recipes.push(recipe);
    menuItems.push(menuItem);
  }

  const boostBlueprints: Array<{
    id: string;
    restaurantId: string;
    name: string;
    description: string;
    price: number;
    ingredients: BoostItem['ingredients'];
  }> = [
    {
      id: 'boost-ck-boiled-egg',
      restaurantId: 'rest-campus-kitchen',
      name: 'Boiled Egg (1 pc)',
      description: 'Single freshly boiled whole egg (50 g) to add quick protein.',
      price: 15,
      ingredients: [{ ingredientId: 'ing-boiled-egg', quantity: 1, unit: 'pieces', gramsPerPiece: 50 }],
    },
    {
      id: 'boost-ck-paneer',
      restaurantId: 'rest-campus-kitchen',
      name: 'Extra Paneer Portion (60g)',
      description: 'Lightly grilled cottage cheese cubes (60 g) for a substantial protein lift.',
      price: 35,
      ingredients: [{ ingredientId: 'ing-paneer', quantity: 60, unit: 'g' }],
    },
    {
      id: 'boost-ck-curd',
      restaurantId: 'rest-campus-kitchen',
      name: 'Plain Curd Cup (100g)',
      description: 'Chilled plain dahi cup (100 g).',
      price: 20,
      ingredients: [{ ingredientId: 'ing-curd', quantity: 100, unit: 'g' }],
    },
    {
      id: 'boost-gb-sprouts',
      restaurantId: 'rest-green-bowl',
      name: 'Moong Sprouts Booster (80g)',
      description: 'Steamed/fresh moong sprouts side cup (80 g) rich in plant protein and fibre.',
      price: 20,
      ingredients: [{ ingredientId: 'ing-moong-sprouts', quantity: 80, unit: 'g' }],
    },
    {
      id: 'boost-gb-curd',
      restaurantId: 'rest-green-bowl',
      name: 'Plain Curd Cup (100g)',
      description: 'Fresh plain curd cup (100 g).',
      price: 20,
      ingredients: [{ ingredientId: 'ing-curd', quantity: 100, unit: 'g' }],
    },
    {
      id: 'boost-gb-chickpeas',
      restaurantId: 'rest-green-bowl',
      name: 'Boiled Chickpeas Bowl (80g)',
      description: 'Seasoned boiled kabuli chana side bowl (80 g).',
      price: 25,
      ingredients: [{ ingredientId: 'ing-chickpeas-boiled', quantity: 80, unit: 'g' }],
    },
  ];

  const boostItems: BoostItem[] = boostBlueprints.map((b) => {
    const calc = calculateRecipeNutrition(b.ingredients, 1, ingredientMap);
    return {
      id: b.id,
      restaurantId: b.restaurantId,
      name: b.name,
      description: b.description,
      price: b.price,
      ingredients: b.ingredients,
      nutrition: {
        perServing: calc.perServingNutrition,
        isComplete: calc.isComplete,
        dataCoveragePercent: calc.dataCoveragePercent,
        sourceLabel: 'Sample Prototype Food Composition Data',
      },
      approvalStatus: 'APPROVED',
      availability: true,
      isSampleData: true,
      dataSource: 'sample',
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    };
  });

  const cart: Cart = {
    id: 'local-cart',
    restaurantId: null,
    restaurantName: null,
    items: [],
    subtotal: 0,
    boostSubtotal: 0,
    total: 0,
    nutritionSummary: null,
    dataSource: 'sample',
    updatedAt: SEED_TIMESTAMP,
  };

  return {
    restaurants,
    menuItems,
    recipes,
    boostItems,
    cart,
  };
}
