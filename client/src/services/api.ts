import type {
  ApiResponse,
  BoostItem,
  Cart,
  DietaryType,
  FoodServiceMode,
  Ingredient,
  IntegrationActivityEntry,
  MealCategory,
  MenuItem,
  ParsedRecipeLine,
  Recipe,
  RecipeIngredientInput,
  Restaurant,
  SwiggyAddress,
  SwiggyConnectionStatus,
  SwiggyMenuItemSummary,
  SwiggyRestaurantSummary,
} from '@nutrilens/shared';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      ...init,
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the NutriLens server. Check that the backend is running.'
    );
  }

  let body: ApiResponse<T> | null = null;
  try {
    body = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      res.status,
      'INVALID_RESPONSE',
      `Server returned an unexpected response (${res.status}).`
    );
  }

  if (!res.ok || !body.success) {
    throw new ApiClientError(
      res.status,
      body.error?.code || 'API_ERROR',
      body.error?.message || `Request failed (${res.status})`,
      body.error?.details
    );
  }

  return body.data as T;
}

export interface MealFiltersQuery {
  search?: string;
  restaurantId?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  dietaryType?: DietaryType | 'All';
  category?: MealCategory | 'All';
  nutritionOnly?: boolean;
  includeUnpublished?: boolean;
  sortBy?: string;
}

export const api = {
  // Restaurants
  listRestaurants: () => request<Restaurant[]>('/restaurants'),
  getRestaurant: (id: string) => request<Restaurant>(`/restaurants/${encodeURIComponent(id)}`),
  createRestaurant: (payload: {
    name: string;
    description: string;
    address: string;
    campusArea: string;
    cuisine: string[];
    contact?: string;
    operatingHours?: string;
  }) => request<Restaurant>('/restaurants', { method: 'POST', body: JSON.stringify(payload) }),
  updateRestaurant: (id: string, payload: Partial<Restaurant>) =>
    request<Restaurant>(`/restaurants/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Ingredients
  listIngredients: () => request<Ingredient[]>('/ingredients'),
  searchIngredients: (q: string) =>
    request<Ingredient[]>(`/ingredients/search?q=${encodeURIComponent(q)}`),

  // Meals
  listMeals: (filters?: MealFiltersQuery) => {
    const params = new URLSearchParams();
    if (filters?.search) params.set('search', filters.search);
    if (filters?.restaurantId) params.set('restaurantId', filters.restaurantId);
    if (filters?.minPrice !== undefined && filters.minPrice !== '')
      params.set('minPrice', String(filters.minPrice));
    if (filters?.maxPrice !== undefined && filters.maxPrice !== '')
      params.set('maxPrice', String(filters.maxPrice));
    if (filters?.dietaryType && filters.dietaryType !== 'All')
      params.set('dietaryType', filters.dietaryType);
    if (filters?.category && filters.category !== 'All')
      params.set('category', filters.category);
    if (filters?.nutritionOnly) params.set('nutritionOnly', 'true');
    if (filters?.includeUnpublished) params.set('includeUnpublished', 'true');
    if (filters?.sortBy) params.set('sortBy', filters.sortBy);
    const qs = params.toString();
    return request<MenuItem[]>(`/meals${qs ? `?${qs}` : ''}`);
  },
  getMeal: (id: string) => request<MenuItem>(`/meals/${encodeURIComponent(id)}`),
  createMeal: (payload: {
    restaurantId: string;
    name: string;
    description: string;
    price: number;
    category: MealCategory;
    dietaryType: DietaryType;
    image?: string;
    availability?: boolean;
  }) => request<MenuItem>('/meals', { method: 'POST', body: JSON.stringify(payload) }),
  updateMeal: (id: string, payload: Partial<MenuItem>) =>
    request<MenuItem>(`/meals/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteMeal: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/meals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Recipes
  parseRecipeText: (text: string) =>
    request<ParsedRecipeLine[]>('/recipes/parse', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  getRecipe: (id: string) => request<Recipe>(`/recipes/${encodeURIComponent(id)}`),
  getRecipeByMeal: (mealId: string) =>
    request<Recipe>(`/recipes/by-meal/${encodeURIComponent(mealId)}`),
  createRecipe: (payload: {
    menuItemId: string;
    servings: number;
    ingredients: RecipeIngredientInput[];
  }) => request<Recipe>('/recipes', { method: 'POST', body: JSON.stringify(payload) }),
  updateRecipe: (
    id: string,
    payload: { servings: number; ingredients: RecipeIngredientInput[] }
  ) =>
    request<Recipe>(`/recipes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  calculateRecipe: (id: string) =>
    request<Recipe>(`/recipes/${encodeURIComponent(id)}/calculate`, { method: 'POST' }),
  submitRecipeForReview: (id: string) =>
    request<Recipe>(`/recipes/${encodeURIComponent(id)}/submit`, { method: 'POST' }),
  approveRecipe: (id: string, ownerConfirmed: boolean) =>
    request<Recipe>(`/recipes/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: JSON.stringify({ ownerConfirmed }),
    }),
  publishRecipe: (id: string) =>
    request<Recipe>(`/recipes/${encodeURIComponent(id)}/publish`, { method: 'POST' }),
  unpublishRecipe: (id: string) =>
    request<Recipe>(`/recipes/${encodeURIComponent(id)}/unpublish`, { method: 'POST' }),

  // Boost
  listAllBoosts: () => request<BoostItem[]>('/boost'),
  listRestaurantBoosts: (restaurantId: string, includeUnapproved = false) =>
    request<BoostItem[]>(
      `/restaurants/${encodeURIComponent(restaurantId)}/boost${
        includeUnapproved ? '?includeUnapproved=true' : ''
      }`
    ),
  createBoost: (
    restaurantId: string,
    payload: {
      name: string;
      description: string;
      price: number;
      ingredients: RecipeIngredientInput[];
      availability?: boolean;
      ownerConfirmed?: boolean;
    }
  ) =>
    request<BoostItem>(`/restaurants/${encodeURIComponent(restaurantId)}/boost`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBoost: (id: string, payload: Record<string, unknown>) =>
    request<BoostItem>(`/boost/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteBoost: (id: string) =>
    request<{ deleted: boolean }>(`/boost/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Cart
  getCart: () => request<Cart>('/cart'),
  addToCart: (payload: {
    itemId: string;
    quantity: number;
    boostSelections?: Array<{ boostId: string; quantity: number }>;
    replaceExistingCart?: boolean;
  }) => request<Cart>('/cart/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateCartItem: (
    lineId: string,
    payload: {
      quantity?: number;
      boostSelections?: Array<{ boostId: string; quantity: number }>;
    }
  ) =>
    request<Cart>(`/cart/items/${encodeURIComponent(lineId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  removeCartItem: (lineId: string) =>
    request<Cart>(`/cart/items/${encodeURIComponent(lineId)}`, { method: 'DELETE' }),
  clearCart: () => request<Cart>('/cart', { method: 'DELETE' }),

  // Integration & Demo
  getIntegrationActivity: () =>
    request<{
      mode: FoodServiceMode;
      swiggyStatus: SwiggyConnectionStatus;
      activities: IntegrationActivityEntry[];
    }>('/integration/activity'),
  setIntegrationMode: (mode: FoodServiceMode) =>
    request<{ mode: FoodServiceMode; swiggyStatus: SwiggyConnectionStatus }>(
      '/integration/mode',
      { method: 'POST', body: JSON.stringify({ mode }) }
    ),
  resetDemo: () => request<{ reset: boolean }>('/demo/reset', { method: 'POST' }),

  // Swiggy MCP
  getSwiggyStatus: () => request<SwiggyConnectionStatus>('/swiggy/status'),
  startSwiggyAuth: () =>
    request<{ authorizationUrl: string; state: string }>('/swiggy/auth/start'),
  disconnectSwiggy: () =>
    request<{ disconnected: boolean; status: SwiggyConnectionStatus }>('/swiggy/disconnect', {
      method: 'POST',
    }),
  discoverSwiggyTools: () =>
    request<Array<{ name: string; description?: string }>>('/swiggy/tools/discover', {
      method: 'POST',
    }),
  getSwiggyAddresses: () => request<SwiggyAddress[]>('/swiggy/addresses'),
  searchSwiggyRestaurants: (q: string, addressId?: string) => {
    const p = new URLSearchParams({ q });
    if (addressId) p.set('addressId', addressId);
    return request<SwiggyRestaurantSummary[]>(`/swiggy/restaurants?${p.toString()}`);
  },
  getSwiggyMenu: (params: { restaurantId?: string; q?: string; addressId?: string; vegOnly?: boolean }) => {
    const p = new URLSearchParams();
    if (params.restaurantId) p.set('restaurantId', params.restaurantId);
    if (params.q) p.set('q', params.q);
    if (params.addressId) p.set('addressId', params.addressId);
    if (params.vegOnly !== undefined) p.set('vegOnly', String(params.vegOnly));
    return request<SwiggyMenuItemSummary[]>(`/swiggy/menu?${p.toString()}`);
  },
  getSwiggyCart: (addressId: string, restaurantName?: string) => {
    const p = new URLSearchParams({ addressId });
    if (restaurantName) p.set('restaurantName', restaurantName);
    return request<unknown>(`/swiggy/cart?${p.toString()}`);
  },
  clearSwiggyCart: (confirmed: boolean) =>
    request<unknown>('/swiggy/cart/clear', {
      method: 'POST',
      body: JSON.stringify({ confirmed }),
    }),
};
