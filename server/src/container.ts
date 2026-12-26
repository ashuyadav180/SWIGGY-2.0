import path from 'node:path';
import { config } from './config/env.js';
import { SwiggyAuthManager } from './integrations/swiggy/swiggyAuthManager.js';
import { SwiggyMcpClient } from './integrations/swiggy/swiggyMcpClient.js';
import { StoreBoostRepository } from './repositories/boostRepository.js';
import { StoreCartRepository } from './repositories/cartRepository.js';
import { JsonIngredientRepository } from './repositories/ingredientRepository.js';
import type { IDataStore } from './repositories/interfaces.js';
import { JsonDataStore } from './repositories/jsonStore.js';
import { StoreMealRepository } from './repositories/mealRepository.js';
import { StoreRecipeRepository } from './repositories/recipeRepository.js';
import { StoreRestaurantRepository } from './repositories/restaurantRepository.js';
import type { IFoodService } from './services/foodService.interface.js';
import { IntegrationActivityService } from './services/integrationActivityService.js';
import { MockFoodService } from './services/mockFoodService.js';
import { RecipeService } from './services/recipeService.js';
import { SwiggyFoodService } from './services/swiggyFoodService.js';

export interface AppContainer {
  store: IDataStore;
  ingredientRepo: JsonIngredientRepository;
  restaurantRepo: StoreRestaurantRepository;
  mealRepo: StoreMealRepository;
  recipeRepo: StoreRecipeRepository;
  boostRepo: StoreBoostRepository;
  cartRepo: StoreCartRepository;
  recipeService: RecipeService;
  mockFoodService: MockFoodService;
  swiggyAuthManager: SwiggyAuthManager;
  swiggyMcpClient: SwiggyMcpClient;
  swiggyFoodService: SwiggyFoodService;
  activityService: IntegrationActivityService;
  getActiveFoodService: () => IFoodService;
}

export function createAppContainer(options?: {
  storeDir?: string;
  dbFileName?: string;
}): AppContainer {
  const storeDir = options?.storeDir ?? path.join(config.dataDir, 'store');
  const ingredientRepo = new JsonIngredientRepository();
  const store = new JsonDataStore(storeDir, ingredientRepo, options?.dbFileName);

  const restaurantRepo = new StoreRestaurantRepository(store);
  const mealRepo = new StoreMealRepository(store);
  const recipeRepo = new StoreRecipeRepository(store);
  const boostRepo = new StoreBoostRepository(store);
  const cartRepo = new StoreCartRepository(store);

  const recipeService = new RecipeService(recipeRepo, mealRepo, ingredientRepo);
  const mockFoodService = new MockFoodService(
    restaurantRepo,
    mealRepo,
    recipeRepo,
    boostRepo,
    cartRepo,
    ingredientRepo
  );

  const activityService = new IntegrationActivityService(config.foodServiceMode);
  const swiggyAuthManager = new SwiggyAuthManager();
  const swiggyMcpClient = new SwiggyMcpClient(swiggyAuthManager);
  const swiggyFoodService = new SwiggyFoodService(
    swiggyAuthManager,
    swiggyMcpClient,
    mealRepo,
    activityService
  );

  const getActiveFoodService = (): IFoodService => {
    return activityService.getMode() === 'swiggy' ? swiggyFoodService : mockFoodService;
  };

  return {
    store,
    ingredientRepo,
    restaurantRepo,
    mealRepo,
    recipeRepo,
    boostRepo,
    cartRepo,
    recipeService,
    mockFoodService,
    swiggyAuthManager,
    swiggyMcpClient,
    swiggyFoodService,
    activityService,
    getActiveFoodService,
  };
}
