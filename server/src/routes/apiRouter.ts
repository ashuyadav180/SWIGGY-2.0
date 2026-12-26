import type { BoostItem, MenuItem, Restaurant } from '@nutrilens/shared';
import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from '../config/env.js';
import type { AppContainer } from '../container.js';
import {
  calculateProteinPer100Rupees,
  calculateRecipeNutrition,
  validateDietaryClassification,
} from '../nutrition/calculator.js';
import { parseNaturalLanguageRecipe } from '../nutrition/recipeParser.js';
import type { MealQueryFilters } from '../services/foodService.interface.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import {
  addCartItemSchema,
  approveRecipeSchema,
  createBoostSchema,
  createMealSchema,
  createRecipeSchema,
  createRestaurantSchema,
  parseRecipeSchema,
  switchModeSchema,
  updateBoostSchema,
  updateCartItemSchema,
  updateMealSchema,
  updateRecipeSchema,
  updateRestaurantSchema,
} from '../validators/schemas.js';

function param(req: Request, key: string): string {
  const val = req.params[key];
  return Array.isArray(val) ? val[0] || '' : val || '';
}

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

function ok<T>(
  res: Response,
  data: T,
  container: AppContainer,
  statusCode = 200
): void {
  res.status(statusCode).json({
    success: true,
    data,
    meta: {
      mode: container.activityService.getMode(),
      dataSource: container.activityService.getMode() === 'swiggy' ? 'swiggy_live' : 'sample',
      timestamp: new Date().toISOString(),
    },
  });
}

export function createApiRouter(container: AppContainer): express.Router {
  const router = express.Router();

  // Health
  router.get('/health', (_req, res) => {
    ok(res, { status: 'ok', service: 'nutrilens-server' }, container);
  });

  // Integration & Demo Management
  router.get(
    '/integration/activity',
    asyncHandler(async (_req, res) => {
      ok(
        res,
        {
          mode: container.activityService.getMode(),
          swiggyStatus: container.swiggyFoodService.getStatus(),
          activities: container.activityService.list(),
        },
        container
      );
    })
  );

  router.post(
    '/integration/mode',
    asyncHandler(async (req, res) => {
      const parsed = switchModeSchema.parse(req.body);
      container.activityService.setMode(parsed.mode);
      ok(
        res,
        {
          mode: container.activityService.getMode(),
          swiggyStatus: container.swiggyFoodService.getStatus(),
        },
        container
      );
    })
  );

  router.post(
    '/demo/reset',
    asyncHandler(async (_req, res) => {
      await container.store.resetToSeed();
      container.activityService.setMode('mock');
      container.activityService.record(
        'mock',
        'RESET_DEMO',
        'info',
        'Restored initial sample restaurants, meals, boost add-ons, and empty cart.'
      );
      ok(res, { reset: true }, container);
    })
  );

  // Restaurants
  router.get(
    '/restaurants',
    asyncHandler(async (_req, res) => {
      const restaurants = await container.restaurantRepo.findAll();
      ok(res, restaurants, container);
    })
  );

  router.get(
    '/restaurants/:id',
    asyncHandler(async (req, res) => {
      const restaurant = await container.restaurantRepo.findById(param(req, 'id'));
      if (!restaurant) throw new NotFoundError(`Restaurant "${param(req, 'id')}" not found.`);
      ok(res, restaurant, container);
    })
  );

  router.post(
    '/restaurants',
    asyncHandler(async (req, res) => {
      const input = createRestaurantSchema.parse(req.body);
      const now = new Date().toISOString();
      const restaurant: Restaurant = {
        id: `rest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: input.name,
        description: input.description,
        address: input.address,
        campusArea: input.campusArea,
        cuisine: input.cuisine,
        contact: input.contact,
        operatingHours: input.operatingHours,
        menuStatus: input.menuStatus ?? 'active',
        isFictionalSample: false,
        dataSource: 'owner_submitted',
        createdAt: now,
        updatedAt: now,
      };
      const created = await container.restaurantRepo.create(restaurant);
      ok(res, created, container, 201);
    })
  );

  router.put(
    '/restaurants/:id',
    asyncHandler(async (req, res) => {
      const patch = updateRestaurantSchema.parse(req.body);
      const updated = await container.restaurantRepo.update(param(req, 'id'), patch);
      ok(res, updated, container);
    })
  );

  router.delete(
    '/restaurants/:id',
    asyncHandler(async (req, res) => {
      await container.restaurantRepo.delete(param(req, 'id'));
      ok(res, { deleted: true, id: param(req, 'id') }, container);
    })
  );

  // Ingredients
  router.get(
    '/ingredients',
    asyncHandler(async (_req, res) => {
      ok(res, container.ingredientRepo.getAll(), container);
    })
  );

  router.get(
    '/ingredients/search',
    asyncHandler(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      ok(res, container.ingredientRepo.search(q), container);
    })
  );

  router.get(
    '/ingredients/:id',
    asyncHandler(async (req, res) => {
      const ing = container.ingredientRepo.getById(param(req, 'id'));
      if (!ing) throw new NotFoundError(`Ingredient "${param(req, 'id')}" not found.`);
      ok(res, ing, container);
    })
  );

  // Meals (uses active FoodService or owner query)
  router.get(
    '/meals',
    asyncHandler(async (req, res) => {
      const filters: MealQueryFilters = {
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        restaurantId:
          typeof req.query.restaurantId === 'string' ? req.query.restaurantId : undefined,
        minPrice:
          typeof req.query.minPrice === 'string' && req.query.minPrice !== ''
            ? Number(req.query.minPrice)
            : undefined,
        maxPrice:
          typeof req.query.maxPrice === 'string' && req.query.maxPrice !== ''
            ? Number(req.query.maxPrice)
            : undefined,
        dietaryType:
          typeof req.query.dietaryType === 'string'
            ? (req.query.dietaryType as MealQueryFilters['dietaryType'])
            : undefined,
        category:
          typeof req.query.category === 'string'
            ? (req.query.category as MealQueryFilters['category'])
            : undefined,
        nutritionOnly: req.query.nutritionOnly === 'true',
        includeUnpublished: req.query.includeUnpublished === 'true',
        sortBy:
          typeof req.query.sortBy === 'string'
            ? (req.query.sortBy as MealQueryFilters['sortBy'])
            : undefined,
      };

      // Owner portal passes includeUnpublished=true to manage local owner dishes
      const service = filters.includeUnpublished
        ? container.mockFoodService
        : container.getActiveFoodService();
      const meals = await service.listMeals(filters);
      ok(res, meals, container);
    })
  );

  router.get(
    '/meals/:id',
    asyncHandler(async (req, res) => {
      const meal = await container.mockFoodService.getMeal(param(req, 'id'));
      ok(res, meal, container);
    })
  );

  router.post(
    '/meals',
    asyncHandler(async (req, res) => {
      const input = createMealSchema.parse(req.body);
      const restaurant = await container.restaurantRepo.findById(input.restaurantId);
      if (!restaurant) {
        throw new NotFoundError(`Restaurant "${input.restaurantId}" not found.`);
      }
      const now = new Date().toISOString();
      const meal: MenuItem = {
        id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        name: input.name,
        description: input.description,
        price: input.price,
        category: input.category,
        dietaryType: input.dietaryType,
        image: input.image || '/images/paneer-rice-bowl.jpg',
        recipeId: null,
        nutrition: null,
        approvalStatus: 'DRAFT',
        availability: input.availability ?? true,
        publicationStatus: 'draft',
        isSampleData: false,
        dataSource: 'owner_submitted',
        createdAt: now,
        updatedAt: now,
      };
      const created = await container.mealRepo.create(meal);
      ok(res, created, container, 201);
    })
  );

  router.put(
    '/meals/:id',
    asyncHandler(async (req, res) => {
      const patch = updateMealSchema.parse(req.body);
      const existing = await container.mealRepo.findById(param(req, 'id'));
      if (!existing) throw new NotFoundError(`Meal "${param(req, 'id')}" not found.`);

      if (patch.dietaryType && existing.recipeId) {
        const recipe = await container.recipeRepo.findById(existing.recipeId);
        if (recipe) {
          const dietCheck = validateDietaryClassification(
            patch.dietaryType,
            recipe.ingredients,
            container.ingredientRepo.getMap()
          );
          if (!dietCheck.valid) {
            throw new ValidationError(dietCheck.reason || 'Dietary classification mismatch.');
          }
        }
      }

      let updatedNutrition = existing.nutrition;
      if (patch.price !== undefined && existing.nutrition?.isApproved) {
        updatedNutrition = {
          ...existing.nutrition,
          proteinPer100Rupees: calculateProteinPer100Rupees(
            existing.nutrition.perServing.protein,
            patch.price,
            true
          ),
        };
      }

      const updated = await container.mealRepo.update(param(req, 'id'), {
        ...patch,
        nutrition: updatedNutrition,
      });
      ok(res, updated, container);
    })
  );

  router.delete(
    '/meals/:id',
    asyncHandler(async (req, res) => {
      await container.mealRepo.delete(param(req, 'id'));
      ok(res, { deleted: true, id: param(req, 'id') }, container);
    })
  );

  // Recipes & Approval Workflow
  router.post(
    '/recipes/parse',
    asyncHandler(async (req, res) => {
      const { text } = parseRecipeSchema.parse(req.body);
      const parsed = parseNaturalLanguageRecipe(text, container.ingredientRepo.getAll());
      ok(res, parsed, container);
    })
  );

  router.post(
    '/recipes',
    asyncHandler(async (req, res) => {
      const input = createRecipeSchema.parse(req.body);
      const recipe = await container.recipeService.createRecipe(input);
      ok(res, recipe, container, 201);
    })
  );

  router.get(
    '/recipes/by-meal/:mealId',
    asyncHandler(async (req, res) => {
      const recipe = await container.recipeService.getRecipeByMealId(param(req, 'mealId'));
      if (!recipe) {
        throw new NotFoundError(`No recipe found for meal "${param(req, 'mealId')}".`);
      }
      ok(res, recipe, container);
    })
  );

  router.get(
    '/recipes/:id',
    asyncHandler(async (req, res) => {
      const recipe = await container.recipeService.getRecipe(param(req, 'id'));
      ok(res, recipe, container);
    })
  );

  router.put(
    '/recipes/:id',
    asyncHandler(async (req, res) => {
      const patch = updateRecipeSchema.parse(req.body);
      const updated = await container.recipeService.updateRecipe(param(req, 'id'), patch);
      ok(res, updated, container);
    })
  );

  router.post(
    '/recipes/:id/calculate',
    asyncHandler(async (req, res) => {
      const calculated = await container.recipeService.calculateRecipe(param(req, 'id'));
      ok(res, calculated, container);
    })
  );

  router.post(
    '/recipes/:id/submit',
    asyncHandler(async (req, res) => {
      const submitted = await container.recipeService.submitForReview(param(req, 'id'));
      ok(res, submitted, container);
    })
  );

  router.post(
    '/recipes/:id/approve',
    asyncHandler(async (req, res) => {
      const body = approveRecipeSchema.parse(req.body);
      const approved = await container.recipeService.approveRecipe(
        param(req, 'id'),
        body.ownerConfirmed
      );
      ok(res, approved, container);
    })
  );

  router.post(
    '/recipes/:id/publish',
    asyncHandler(async (req, res) => {
      const published = await container.recipeService.publishRecipe(param(req, 'id'));
      ok(res, published, container);
    })
  );

  router.post(
    '/recipes/:id/unpublish',
    asyncHandler(async (req, res) => {
      const unpublished = await container.recipeService.unpublishRecipe(param(req, 'id'));
      ok(res, unpublished, container);
    })
  );

  // Boost Add-ons
  router.get(
    '/boost',
    asyncHandler(async (_req, res) => {
      const all = await container.boostRepo.findAll();
      ok(res, all, container);
    })
  );

  router.get(
    '/restaurants/:id/boost',
    asyncHandler(async (req, res) => {
      const includeUnapproved = req.query.includeUnapproved === 'true';
      const items = includeUnapproved
        ? await container.boostRepo.findByRestaurantId(param(req, 'id'))
        : await container.mockFoodService.listBoostItems(param(req, 'id'));
      ok(res, items, container);
    })
  );

  router.post(
    '/restaurants/:id/boost',
    asyncHandler(async (req, res) => {
      const restaurant = await container.restaurantRepo.findById(param(req, 'id'));
      if (!restaurant) {
        throw new NotFoundError(`Restaurant "${param(req, 'id')}" not found.`);
      }
      const input = createBoostSchema.parse(req.body);
      const calc = calculateRecipeNutrition(
        input.ingredients,
        1,
        container.ingredientRepo.getMap()
      );
      const now = new Date().toISOString();
      const canApprove = Boolean(input.ownerConfirmed && calc.isComplete);
      const boost: BoostItem = {
        id: `boost-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        restaurantId: restaurant.id,
        name: input.name,
        description: input.description,
        price: input.price,
        ingredients: input.ingredients,
        nutrition: {
          perServing: calc.perServingNutrition,
          isComplete: calc.isComplete,
          dataCoveragePercent: calc.dataCoveragePercent,
          sourceLabel: 'Owner Recipe & Food Composition Data',
        },
        approvalStatus: canApprove ? 'APPROVED' : 'DRAFT',
        availability: input.availability ?? true,
        isSampleData: false,
        dataSource: 'owner_submitted',
        createdAt: now,
        updatedAt: now,
      };
      const created = await container.boostRepo.create(boost);
      ok(res, created, container, 201);
    })
  );

  router.put(
    '/boost/:id',
    asyncHandler(async (req, res) => {
      const existing = await container.boostRepo.findById(param(req, 'id'));
      if (!existing) throw new NotFoundError(`Boost item "${param(req, 'id')}" not found.`);
      const patch = updateBoostSchema.parse(req.body);
      const nextIngredients = patch.ingredients ?? existing.ingredients;
      const calc = calculateRecipeNutrition(
        nextIngredients,
        1,
        container.ingredientRepo.getMap()
      );
      const nextStatus =
        patch.ingredients !== undefined
          ? patch.ownerConfirmed && calc.isComplete
            ? 'APPROVED'
            : 'DRAFT'
          : patch.ownerConfirmed && calc.isComplete
            ? 'APPROVED'
            : existing.approvalStatus;

      const updated = await container.boostRepo.update(param(req, 'id'), {
        ...patch,
        ingredients: nextIngredients,
        nutrition: {
          perServing: calc.perServingNutrition,
          isComplete: calc.isComplete,
          dataCoveragePercent: calc.dataCoveragePercent,
          sourceLabel: 'Owner Recipe & Food Composition Data',
        },
        approvalStatus: nextStatus,
      });
      ok(res, updated, container);
    })
  );

  router.delete(
    '/boost/:id',
    asyncHandler(async (req, res) => {
      await container.boostRepo.delete(param(req, 'id'));
      ok(res, { deleted: true, id: param(req, 'id') }, container);
    })
  );

  // Cart (Local / MockFoodService)
  router.get(
    '/cart',
    asyncHandler(async (_req, res) => {
      const cart = await container.mockFoodService.getCart();
      ok(res, cart, container);
    })
  );

  router.post(
    '/cart/items',
    asyncHandler(async (req, res) => {
      const input = addCartItemSchema.parse(req.body);
      const cart = await container.mockFoodService.addToCart(input);
      ok(res, cart, container, 201);
    })
  );

  router.put(
    '/cart/items/:id',
    asyncHandler(async (req, res) => {
      const patch = updateCartItemSchema.parse(req.body);
      const cart = await container.mockFoodService.updateCartItem(param(req, 'id'), patch);
      ok(res, cart, container);
    })
  );

  router.delete(
    '/cart/items/:id',
    asyncHandler(async (req, res) => {
      const cart = await container.mockFoodService.removeCartItem(param(req, 'id'));
      ok(res, cart, container);
    })
  );

  router.delete(
    '/cart',
    asyncHandler(async (_req, res) => {
      const cart = await container.mockFoodService.clearCart();
      ok(res, cart, container);
    })
  );

  // Swiggy Food MCP Integration
  router.get(
    '/swiggy/status',
    asyncHandler(async (_req, res) => {
      ok(res, container.swiggyFoodService.getStatus(), container);
    })
  );

  router.get(
    '/swiggy/auth/start',
    asyncHandler(async (_req, res) => {
      const { authorizationUrl, state } =
        await container.swiggyAuthManager.createAuthorizationUrl();
      container.activityService.record(
        'swiggy',
        'OAUTH_START',
        'info',
        'Generated PKCE OAuth 2.1 authorization URL for Swiggy.'
      );
      ok(res, { authorizationUrl, state }, container);
    })
  );

  router.get(
    '/swiggy/auth/callback',
    asyncHandler(async (req, res) => {
      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const error = typeof req.query.error === 'string' ? req.query.error : '';

      if (error) {
        container.activityService.record(
          'swiggy',
          'OAUTH_CALLBACK',
          'error',
          `Swiggy authorization returned error: ${error}`
        );
        res.redirect(`${config.clientUrl}/meals?swiggy_auth=error&reason=${encodeURIComponent(error)}`);
        return;
      }

      await container.swiggyAuthManager.handleCallback(code, state);
      container.activityService.setMode('swiggy');
      container.activityService.record(
        'swiggy',
        'OAUTH_CALLBACK',
        'success',
        'Authenticated with Swiggy MCP via OAuth 2.1 PKCE.'
      );
      res.redirect(`${config.clientUrl}/meals?swiggy_auth=success`);
    })
  );

  router.post(
    '/swiggy/disconnect',
    asyncHandler(async (_req, res) => {
      await container.swiggyMcpClient.resetConnection();
      await container.swiggyAuthManager.disconnect();
      container.activityService.setMode('mock');
      container.activityService.record(
        'mock',
        'DISCONNECT',
        'info',
        'Disconnected from Swiggy MCP and returned to MockFoodService.'
      );
      ok(res, { disconnected: true, status: container.swiggyFoodService.getStatus() }, container);
    })
  );

  router.post(
    '/swiggy/tools/discover',
    asyncHandler(async (_req, res) => {
      const tools = await container.swiggyMcpClient.discoverTools();
      container.activityService.record(
        'swiggy',
        'DISCOVER_TOOLS',
        'success',
        `Discovered ${tools.length} Swiggy MCP tools.`
      );
      ok(res, tools, container);
    })
  );

  router.get(
    '/swiggy/addresses',
    asyncHandler(async (_req, res) => {
      const addresses = await container.swiggyFoodService.getSwiggyAddresses();
      ok(res, addresses, container);
    })
  );

  router.get(
    '/swiggy/restaurants',
    asyncHandler(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : 'meals';
      const addressId =
        typeof req.query.addressId === 'string' ? req.query.addressId : undefined;
      const restaurants = await container.swiggyFoodService.searchSwiggyRestaurants(q, addressId);
      ok(res, restaurants, container);
    })
  );

  router.get(
    '/swiggy/menu',
    asyncHandler(async (req, res) => {
      const restaurantId =
        typeof req.query.restaurantId === 'string' ? req.query.restaurantId : '';
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const addressId =
        typeof req.query.addressId === 'string' ? req.query.addressId : undefined;

      if (restaurantId) {
        const items = await container.swiggyFoodService.getSwiggyMenu(restaurantId, addressId);
        ok(res, items, container);
        return;
      }

      const vegOnly = req.query.vegOnly === 'true' ? true : undefined;
      const items = await container.swiggyFoodService.searchSwiggyMenu(
        q || 'bowl',
        addressId,
        vegOnly
      );
      ok(res, items, container);
    })
  );

  router.get(
    '/swiggy/cart',
    asyncHandler(async (req, res) => {
      const addressId =
        typeof req.query.addressId === 'string' ? req.query.addressId : '';
      if (!addressId) {
        throw new ValidationError('addressId query parameter is required for Swiggy get_food_cart.');
      }
      const restaurantName =
        typeof req.query.restaurantName === 'string' ? req.query.restaurantName : undefined;
      const cart = await container.swiggyFoodService.getSwiggyCart(addressId, restaurantName);
      ok(res, cart, container);
    })
  );

  router.post(
    '/swiggy/cart/update',
    asyncHandler(async (req, res) => {
      const { restaurantId, cartItems, addressId, restaurantName } = req.body as {
        restaurantId?: string;
        cartItems?: Array<Record<string, unknown>>;
        addressId?: string;
        restaurantName?: string;
      };
      if (!restaurantId || !Array.isArray(cartItems)) {
        throw new ValidationError('restaurantId and cartItems array are required.');
      }
      const result = await container.swiggyFoodService.updateSwiggyCart({
        restaurantId,
        cartItems,
        addressId,
        restaurantName,
      });
      ok(res, result, container);
    })
  );

  router.post(
    '/swiggy/cart/clear',
    asyncHandler(async (req, res) => {
      const { confirmed } = req.body as { confirmed?: boolean };
      const result = await container.swiggyFoodService.flushSwiggyCart(Boolean(confirmed));
      ok(res, result, container);
    })
  );

  router.get(
    '/swiggy/coupons',
    asyncHandler(async (req, res) => {
      const restaurantId =
        typeof req.query.restaurantId === 'string' ? req.query.restaurantId : '';
      const addressId =
        typeof req.query.addressId === 'string' ? req.query.addressId : '';
      const couponCode =
        typeof req.query.couponCode === 'string' ? req.query.couponCode : undefined;
      if (!restaurantId || !addressId) {
        throw new ValidationError('restaurantId and addressId are required.');
      }
      const coupons = await container.swiggyFoodService.fetchCoupons(
        restaurantId,
        addressId,
        couponCode
      );
      ok(res, coupons, container);
    })
  );

  router.post(
    '/swiggy/coupons/apply',
    asyncHandler(async (req, res) => {
      const { couponCode, addressId, cartId } = req.body as {
        couponCode?: string;
        addressId?: string;
        cartId?: string;
      };
      if (!couponCode || !addressId) {
        throw new ValidationError('couponCode and addressId are required.');
      }
      const result = await container.swiggyFoodService.applyCoupon(couponCode, addressId, cartId);
      ok(res, result, container);
    })
  );

  return router;
}
