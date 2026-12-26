export type DataSourceType = 'sample' | 'owner_submitted' | 'swiggy_live';

export type FoodServiceMode = 'mock' | 'swiggy';

export type MealCategory =
  | 'Breakfast'
  | 'Lunch'
  | 'Dinner'
  | 'Snacks'
  | 'Beverages'
  | 'Add-ons';

export type DietaryType = 'Vegetarian' | 'Egg' | 'Non-vegetarian' | 'Vegan';

export type FoodState = 'raw' | 'cooked' | 'boiled' | 'prepared';

export type QuantityUnit = 'g' | 'kg' | 'ml' | 'pieces';

export type ApprovalStatus =
  | 'DRAFT'
  | 'CALCULATED'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED';

export type IngredientDataStatus = 'sample' | 'verified' | 'missing_data';

export interface Nutrients {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
}

export interface Ingredient {
  id: string;
  name: string;
  alternateNames: string[];
  foodState: FoodState;
  nutrientsPer100g: Nutrients | null;
  densityGPerMl?: number;
  defaultGramsPerPiece?: number;
  suitableForVegan: boolean;
  containsEgg: boolean;
  containsDairy: boolean;
  containsMeat: boolean;
  sourceName: string;
  sourceReference: string;
  dataStatus: IngredientDataStatus;
  lastUpdated: string;
}

export interface RecipeIngredientInput {
  id?: string;
  ingredientId: string;
  ingredientName?: string;
  quantity: number;
  unit: QuantityUnit;
  gramsPerPiece?: number;
  notes?: string;
}

export interface IngredientNutritionContribution {
  ingredientId: string;
  ingredientName: string;
  foodState: FoodState | 'unknown';
  quantity: number;
  unit: QuantityUnit;
  gramsEquivalent: number | null;
  nutrients: Nutrients | null;
  dataStatus: IngredientDataStatus | 'unsupported';
  sourceName: string;
  sourceReference: string;
  warning?: string;
}

export interface CalculatedNutrition {
  totalNutrition: Nutrients;
  perServingNutrition: Nutrients;
  ingredientBreakdown: IngredientNutritionContribution[];
  dataCoveragePercent: number;
  isComplete: boolean;
  missingIngredients: string[];
  warnings: string[];
  sourcesUsed: Array<{
    sourceName: string;
    sourceReference: string;
    dataStatus: IngredientDataStatus;
  }>;
  calculatedAt: string;
  calculationVersion: string;
}

export interface RecipeChangeEntry {
  timestamp: string;
  action:
    | 'CREATED'
    | 'UPDATED'
    | 'CALCULATED'
    | 'SUBMITTED_FOR_REVIEW'
    | 'APPROVED'
    | 'PUBLISHED'
    | 'UNPUBLISHED'
    | 'APPROVAL_INVALIDATED';
  summary: string;
  previousStatus?: ApprovalStatus;
  newStatus: ApprovalStatus;
}

export interface Recipe {
  id: string;
  menuItemId: string;
  ingredients: RecipeIngredientInput[];
  servings: number;
  calculatedNutrition: CalculatedNutrition | null;
  calculationVersion: string;
  approvalStatus: ApprovalStatus;
  approvalConfirmedByOwner: boolean;
  approvedAt: string | null;
  publishedAt: string | null;
  changeHistory: RecipeChangeEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface Restaurant {
  id: string;
  name: string;
  description: string;
  address: string;
  campusArea: string;
  cuisine: string[];
  contact?: string;
  operatingHours?: string;
  menuStatus: 'active' | 'paused';
  isFictionalSample: boolean;
  dataSource: DataSourceType;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItemNutritionSummary {
  perServing: Nutrients;
  proteinPer100Rupees: number | null;
  isApproved: boolean;
  isComplete: boolean;
  dataCoveragePercent: number;
  estimationLabel: string;
  dataSourceLabel: string;
  approvedAt: string | null;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  restaurantName?: string;
  name: string;
  description: string;
  price: number;
  category: MealCategory;
  dietaryType: DietaryType;
  image: string;
  recipeId: string | null;
  nutrition: MenuItemNutritionSummary | null;
  approvalStatus: ApprovalStatus;
  availability: boolean;
  publicationStatus: 'draft' | 'published' | 'unpublished';
  isSampleData: boolean;
  dataSource: DataSourceType;
  swiggyMenuItemId?: string;
  swiggyRestaurantId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoostItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  ingredients: RecipeIngredientInput[];
  nutrition: {
    perServing: Nutrients;
    isComplete: boolean;
    dataCoveragePercent: number;
    sourceLabel: string;
  } | null;
  approvalStatus: ApprovalStatus;
  availability: boolean;
  isSampleData: boolean;
  dataSource: DataSourceType;
  createdAt: string;
  updatedAt: string;
}

export interface CartBoostSelection {
  boostId: string;
  name: string;
  price: number;
  quantity: number;
  nutrition: Nutrients | null;
  isNutritionComplete: boolean;
}

export interface CartLine {
  lineId: string;
  itemId: string;
  itemType: 'meal' | 'swiggy_meal';
  restaurantId: string;
  restaurantName: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  selectedBoostItems: CartBoostSelection[];
  perServingNutrition: Nutrients | null;
  isNutritionApproved: boolean;
  isNutritionComplete: boolean;
  lineSubtotal: number;
  lineNutritionTotal: Nutrients | null;
}

export interface Cart {
  id: string;
  restaurantId: string | null;
  restaurantName: string | null;
  items: CartLine[];
  subtotal: number;
  boostSubtotal: number;
  total: number;
  nutritionSummary: {
    totalNutrition: Nutrients;
    isComplete: boolean;
    incompleteItemNames: string[];
  } | null;
  dataSource: DataSourceType;
  updatedAt: string;
}

export interface ParsedRecipeLine {
  rawText: string;
  quantity: number | null;
  unit: QuantityUnit | null;
  ingredientQuery: string;
  matchedIngredient: Ingredient | null;
  ambiguousMatches: Ingredient[];
  status: 'matched' | 'ambiguous' | 'missing_quantity' | 'missing_unit' | 'unknown';
  message: string;
}

export interface SwiggyConnectionStatus {
  mode: FoodServiceMode;
  connected: boolean;
  configured: boolean;
  mcpUrl: string;
  oauthIssuer: string;
  redirectUri: string;
  hasClientRegistration: boolean;
  tokenExpiresAt: string | null;
  discoveredTools: Array<{
    name: string;
    description?: string;
    inputSchema?: Record<string, unknown>;
  }>;
  supportedToolsCatalog: Array<{
    name: string;
    stage: 'Address' | 'Discovery' | 'Cart' | 'Offers' | 'Safety';
    description: string;
    enabled: boolean;
  }>;
  lastError: string | null;
  notice: string;
}

export interface IntegrationActivityEntry {
  id: string;
  timestamp: string;
  mode: FoodServiceMode;
  operation: string;
  status: 'success' | 'error' | 'info';
  message: string;
  details?: string;
}

export interface SwiggyAddress {
  addressId: string;
  label?: string;
  addressLine?: string;
  area?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
}

export interface SwiggyRestaurantSummary {
  restaurantId: string;
  name: string;
  cuisines: string[];
  area?: string;
  deliveryTimeRange?: string;
  costForTwo?: string;
  rating?: string;
  imageUrl?: string;
  isLiveSwiggyData: true;
}

export interface SwiggyMenuItemSummary {
  menuItemId: string;
  restaurantId: string;
  restaurantName?: string;
  name: string;
  description?: string;
  price: number;
  category?: string;
  isVeg?: boolean;
  imageUrl?: string;
  inStock?: boolean;
  verifiedNutritionMatch: MenuItemNutritionSummary | null;
  nutritionMessage: string;
  isLiveSwiggyData: true;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    dataSource?: DataSourceType;
    mode?: FoodServiceMode;
    timestamp: string;
  };
}
