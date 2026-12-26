import { z } from 'zod';

export const createRestaurantSchema = z.object({
  name: z.string().trim().min(2, 'Restaurant name must be at least 2 characters').max(120),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(500),
  address: z.string().trim().min(3, 'Address is required').max(250),
  campusArea: z.string().trim().min(2, 'Campus area is required').max(100),
  cuisine: z.array(z.string().trim().min(1)).min(1, 'At least one cuisine is required'),
  contact: z.string().trim().max(120).optional(),
  operatingHours: z.string().trim().max(120).optional(),
  menuStatus: z.enum(['active', 'paused']).optional(),
});

export const updateRestaurantSchema = createRestaurantSchema.partial();

export const mealCategoryEnum = z.enum([
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snacks',
  'Beverages',
  'Add-ons',
]);

export const dietaryTypeEnum = z.enum([
  'Vegetarian',
  'Egg',
  'Non-vegetarian',
  'Vegan',
]);

export const createMealSchema = z.object({
  restaurantId: z.string().trim().min(1, 'Restaurant ID is required'),
  name: z.string().trim().min(2, 'Dish name is required').max(120),
  description: z.string().trim().max(500).default(''),
  price: z.number().finite().positive('Menu price must be greater than zero'),
  category: mealCategoryEnum,
  dietaryType: dietaryTypeEnum,
  image: z.string().trim().optional(),
  availability: z.boolean().optional(),
});

export const updateMealSchema = createMealSchema.partial();

export const recipeIngredientSchema = z.object({
  id: z.string().optional(),
  ingredientId: z.string().trim().min(1, 'Ingredient ID is required'),
  ingredientName: z.string().optional(),
  quantity: z.number().finite().positive('Ingredient quantity must be greater than zero'),
  unit: z.enum(['g', 'kg', 'ml', 'pieces']),
  gramsPerPiece: z.number().finite().positive('Grams per piece must be positive').optional(),
  notes: z.string().max(200).optional(),
});

export const createRecipeSchema = z.object({
  menuItemId: z.string().trim().min(1, 'Menu item ID is required'),
  servings: z.number().finite().positive('Servings must be greater than zero'),
  ingredients: z.array(recipeIngredientSchema).min(1, 'At least one ingredient is required'),
});

export const updateRecipeSchema = z.object({
  servings: z.number().finite().positive('Servings must be greater than zero'),
  ingredients: z.array(recipeIngredientSchema).min(1, 'At least one ingredient is required'),
});

export const approveRecipeSchema = z.object({
  ownerConfirmed: z.boolean(),
});

export const parseRecipeSchema = z.object({
  text: z.string().trim().min(1, 'Recipe text is required').max(2000),
});

export const createBoostSchema = z.object({
  name: z.string().trim().min(2, 'Boost name is required').max(100),
  description: z.string().trim().max(300).default(''),
  price: z.number().finite().positive('Boost price must be greater than zero'),
  ingredients: z.array(recipeIngredientSchema).min(1, 'At least one ingredient is required'),
  availability: z.boolean().optional(),
  ownerConfirmed: z.boolean().optional(),
});

export const updateBoostSchema = createBoostSchema.partial();

export const addCartItemSchema = z.object({
  itemId: z.string().trim().min(1, 'Meal ID is required'),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
  boostSelections: z
    .array(
      z.object({
        boostId: z.string().trim().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .optional(),
  replaceExistingCart: z.boolean().optional(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).optional(),
  boostSelections: z
    .array(
      z.object({
        boostId: z.string().trim().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .optional(),
});

export const switchModeSchema = z.object({
  mode: z.enum(['mock', 'swiggy']),
});
