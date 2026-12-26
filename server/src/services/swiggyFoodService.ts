import type {
  BoostItem,
  Cart,
  MenuItem,
  Restaurant,
  SwiggyAddress,
  SwiggyConnectionStatus,
  SwiggyMenuItemSummary,
  SwiggyRestaurantSummary,
} from '@nutrilens/shared';
import { config } from '../config/env.js';
import type { IMealRepository } from '../repositories/interfaces.js';
import { ExternalIntegrationError, UnauthorizedError } from '../utils/errors.js';
import type { SwiggyAuthManager } from '../integrations/swiggy/swiggyAuthManager.js';
import type { SwiggyMcpClient } from '../integrations/swiggy/swiggyMcpClient.js';
import {
  normalizeSwiggyAddresses,
  normalizeSwiggyMenuItems,
  normalizeSwiggyRestaurants,
} from '../integrations/swiggy/swiggyNormalizer.js';
import type {
  AddCartItemInput,
  IFoodService,
  MealQueryFilters,
} from './foodService.interface.js';
import type { IntegrationActivityService } from './integrationActivityService.js';

export class SwiggyFoodService implements IFoodService {
  public readonly mode = 'swiggy' as const;

  constructor(
    private readonly authManager: SwiggyAuthManager,
    private readonly mcpClient: SwiggyMcpClient,
    private readonly mealRepo: IMealRepository,
    private readonly activity: IntegrationActivityService
  ) {}

  public getStatus(): SwiggyConnectionStatus {
    const connected = this.authManager.isConnected();
    return {
      mode: this.activity.getMode(),
      connected,
      configured: true,
      mcpUrl: config.swiggy.mcpUrl,
      oauthIssuer: config.swiggy.oauthIssuer,
      redirectUri: config.swiggy.redirectUri,
      hasClientRegistration: this.authManager.hasClientRegistration(),
      tokenExpiresAt: this.authManager.getTokenExpiryIso(),
      discoveredTools: this.mcpClient.getDiscoveredTools(),
      supportedToolsCatalog: [
        { name: 'get_addresses', stage: 'Address', description: 'Fetch user saved Swiggy delivery addresses', enabled: true },
        { name: 'search_restaurants', stage: 'Discovery', description: 'Search live restaurants by query and location', enabled: true },
        { name: 'get_restaurant_menu', stage: 'Discovery', description: 'Fetch paginated menu items for a restaurant', enabled: true },
        { name: 'search_menu', stage: 'Discovery', description: 'Search dishes across Swiggy menus (supports vegFilter)', enabled: true },
        { name: 'get_food_cart', stage: 'Cart', description: 'Read server-side Swiggy Food cart and valid_addons', enabled: true },
        { name: 'update_food_cart', stage: 'Cart', description: 'Add/update cart items with variants and addons', enabled: true },
        { name: 'flush_food_cart', stage: 'Cart', description: 'Clear active Swiggy Food cart after user confirmation', enabled: true },
        { name: 'fetch_food_coupons', stage: 'Offers', description: 'List applicable restaurant/cart coupons', enabled: true },
        { name: 'apply_food_coupon', stage: 'Offers', description: 'Apply coupon code to current Swiggy cart', enabled: true },
        { name: 'place_food_order', stage: 'Safety', description: 'Intentionally blocked in prototype (no real orders or payments)', enabled: false },
      ],
      lastError: this.mcpClient.getLastError(),
      notice: connected
        ? 'Connected to live Swiggy Food MCP server. Order placement and payments remain disabled.'
        : 'Swiggy is not connected. Complete OAuth 2.1 sign-in or use Sample Data mode.',
    };
  }

  private ensureConnectedOrThrow(): void {
    if (!this.authManager.isConnected()) {
      throw new UnauthorizedError(
        'Swiggy is not connected. You are currently viewing sample data unless you sign in via Swiggy OAuth.'
      );
    }
  }

  async listRestaurants(): Promise<Restaurant[]> {
    this.ensureConnectedOrThrow();
    const summaries = await this.searchSwiggyRestaurants('meals');
    const now = new Date().toISOString();
    return summaries.map((s) => ({
      id: s.restaurantId,
      name: s.name,
      description: `Live Swiggy Restaurant (${s.cuisines.join(', ')})`,
      address: s.area || 'Swiggy Delivery Area',
      campusArea: s.area || 'Live Delivery Zone',
      cuisine: s.cuisines,
      operatingHours: s.deliveryTimeRange,
      menuStatus: 'active',
      isFictionalSample: false,
      dataSource: 'swiggy_live',
      createdAt: now,
      updatedAt: now,
    }));
  }

  async getRestaurant(id: string): Promise<Restaurant> {
    const list = await this.listRestaurants();
    const found = list.find((r) => r.id === id);
    if (!found) {
      throw new ExternalIntegrationError(`Swiggy restaurant "${id}" not found.`, undefined, 404);
    }
    return found;
  }

  async listMeals(filters?: MealQueryFilters): Promise<MenuItem[]> {
    this.ensureConnectedOrThrow();
    const items = await this.searchSwiggyMenu(filters?.search || 'bowl');
    const now = new Date().toISOString();
    return items.map((item) => ({
      id: item.menuItemId,
      restaurantId: item.restaurantId,
      restaurantName: item.restaurantName || 'Swiggy Restaurant',
      name: item.name,
      description: item.description || '',
      price: item.price,
      category: 'Lunch',
      dietaryType: item.isVeg ? 'Vegetarian' : 'Non-vegetarian',
      image: item.imageUrl || '/images/paneer-rice-bowl.jpg',
      recipeId: null,
      nutrition: item.verifiedNutritionMatch,
      approvalStatus: item.verifiedNutritionMatch ? 'APPROVED' : 'DRAFT',
      availability: item.inStock ?? true,
      publicationStatus: 'published',
      isSampleData: false,
      dataSource: 'swiggy_live',
      swiggyMenuItemId: item.menuItemId,
      swiggyRestaurantId: item.restaurantId,
      createdAt: now,
      updatedAt: now,
    }));
  }

  async getMeal(): Promise<MenuItem> {
    throw new ExternalIntegrationError(
      'Direct meal lookup by ID is not supported without restaurant context in live Swiggy mode.'
    );
  }

  async listBoostItems(): Promise<BoostItem[]> {
    // Boost add-ons are restaurant-owned NutriLens items; Swiggy items use valid_addons from cart/menu
    return [];
  }

  async getSwiggyAddresses(): Promise<SwiggyAddress[]> {
    this.ensureConnectedOrThrow();
    try {
      const raw = await this.mcpClient.callTool('get_addresses', { page: 1, pageSize: 10 });
      const addresses = normalizeSwiggyAddresses(raw);
      this.activity.record('swiggy', 'get_addresses', 'success', `Fetched ${addresses.length} saved address(es).`);
      return addresses;
    } catch (err) {
      this.activity.record('swiggy', 'get_addresses', 'error', err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  async searchSwiggyRestaurants(query: string, addressId?: string): Promise<SwiggyRestaurantSummary[]> {
    this.ensureConnectedOrThrow();
    const args: Record<string, unknown> = { query: query || 'meals' };
    if (addressId) {
      args.addressId = addressId;
    } else {
      args.latitude = config.swiggy.defaultLat;
      args.longitude = config.swiggy.defaultLng;
    }
    try {
      const raw = await this.mcpClient.callTool('search_restaurants', args);
      const list = normalizeSwiggyRestaurants(raw);
      this.activity.record('swiggy', 'search_restaurants', 'success', `Found ${list.length} restaurants for "${args.query}".`);
      return list;
    } catch (err) {
      this.activity.record('swiggy', 'search_restaurants', 'error', err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  async getSwiggyMenu(restaurantId: string, addressId?: string): Promise<SwiggyMenuItemSummary[]> {
    this.ensureConnectedOrThrow();
    const args: Record<string, unknown> = { restaurantId };
    if (addressId) {
      args.addressId = addressId;
    } else {
      args.latitude = config.swiggy.defaultLat;
      args.longitude = config.swiggy.defaultLng;
    }
    try {
      const raw = await this.mcpClient.callTool('get_restaurant_menu', args);
      const verifiedMeals = await this.mealRepo.findAll();
      const list = normalizeSwiggyMenuItems(raw, verifiedMeals, restaurantId);
      this.activity.record('swiggy', 'get_restaurant_menu', 'success', `Fetched ${list.length} menu items for restaurant ${restaurantId}.`);
      return list;
    } catch (err) {
      this.activity.record('swiggy', 'get_restaurant_menu', 'error', err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  async searchSwiggyMenu(
    query: string,
    addressId?: string,
    vegOnly?: boolean
  ): Promise<SwiggyMenuItemSummary[]> {
    this.ensureConnectedOrThrow();
    const args: Record<string, unknown> = { query: query || 'bowl' };
    if (vegOnly !== undefined) args.vegFilter = vegOnly ? 1 : 0;
    if (addressId) {
      args.addressId = addressId;
    } else {
      args.latitude = config.swiggy.defaultLat;
      args.longitude = config.swiggy.defaultLng;
    }
    try {
      const raw = await this.mcpClient.callTool('search_menu', args);
      const verifiedMeals = await this.mealRepo.findAll();
      const list = normalizeSwiggyMenuItems(raw, verifiedMeals);
      this.activity.record('swiggy', 'search_menu', 'success', `Found ${list.length} menu items for "${args.query}".`);
      return list;
    } catch (err) {
      this.activity.record('swiggy', 'search_menu', 'error', err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  async getSwiggyCart(addressId: string, restaurantName?: string): Promise<unknown> {
    this.ensureConnectedOrThrow();
    const args: Record<string, unknown> = { addressId };
    if (restaurantName) args.restaurantName = restaurantName;
    try {
      const raw = await this.mcpClient.callTool('get_food_cart', args);
      this.activity.record('swiggy', 'get_food_cart', 'success', 'Fetched live Swiggy cart.');
      return raw;
    } catch (err) {
      this.activity.record('swiggy', 'get_food_cart', 'error', err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  async updateSwiggyCart(params: {
    restaurantId: string;
    cartItems: Array<Record<string, unknown>>;
    addressId?: string;
    restaurantName?: string;
  }): Promise<unknown> {
    this.ensureConnectedOrThrow();
    const args: Record<string, unknown> = {
      restaurantId: params.restaurantId,
      cartItems: params.cartItems,
    };
    if (params.addressId) {
      args.addressId = params.addressId;
    } else {
      args.latitude = config.swiggy.defaultLat;
      args.longitude = config.swiggy.defaultLng;
    }
    if (params.restaurantName) args.restaurantName = params.restaurantName;

    try {
      const raw = await this.mcpClient.callTool('update_food_cart', args);
      this.activity.record('swiggy', 'update_food_cart', 'success', `Updated live Swiggy cart for restaurant ${params.restaurantId}.`);
      return raw;
    } catch (err) {
      this.activity.record('swiggy', 'update_food_cart', 'error', err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  async flushSwiggyCart(confirmed: boolean): Promise<unknown> {
    this.ensureConnectedOrThrow();
    if (!confirmed) {
      throw new ExternalIntegrationError('Clearing a live Swiggy cart requires explicit user confirmation.', undefined, 400);
    }
    try {
      const raw = await this.mcpClient.callTool('flush_food_cart', {});
      this.activity.record('swiggy', 'flush_food_cart', 'success', 'Cleared live Swiggy cart after confirmation.');
      return raw;
    } catch (err) {
      this.activity.record('swiggy', 'flush_food_cart', 'error', err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  async fetchCoupons(restaurantId: string, addressId: string, couponCode?: string): Promise<unknown> {
    this.ensureConnectedOrThrow();
    const args: Record<string, unknown> = { restaurantId, addressId };
    if (couponCode) args.couponCode = couponCode;
    return this.mcpClient.callTool('fetch_food_coupons', args);
  }

  async applyCoupon(couponCode: string, addressId: string, cartId?: string): Promise<unknown> {
    this.ensureConnectedOrThrow();
    const args: Record<string, unknown> = { couponCode, addressId };
    if (cartId) args.cartId = cartId;
    return this.mcpClient.callTool('apply_food_coupon', args);
  }

  // IFoodService cart adapters
  async getCart(): Promise<Cart> {
    throw new ExternalIntegrationError('Use /api/swiggy/cart with addressId for live Swiggy cart.');
  }

  async addToCart(_input: AddCartItemInput): Promise<Cart> {
    throw new ExternalIntegrationError('Use /api/swiggy/cart/update for live Swiggy cart mutations.');
  }

  async updateCartItem(): Promise<Cart> {
    throw new ExternalIntegrationError('Use /api/swiggy/cart/update for live Swiggy cart mutations.');
  }

  async removeCartItem(): Promise<Cart> {
    throw new ExternalIntegrationError('Use /api/swiggy/cart/update for live Swiggy cart mutations.');
  }

  async clearCart(): Promise<Cart> {
    await this.flushSwiggyCart(true);
    return {
      id: 'swiggy-cart',
      restaurantId: null,
      restaurantName: null,
      items: [],
      subtotal: 0,
      boostSubtotal: 0,
      total: 0,
      nutritionSummary: null,
      dataSource: 'swiggy_live',
      updatedAt: new Date().toISOString(),
    };
  }
}
