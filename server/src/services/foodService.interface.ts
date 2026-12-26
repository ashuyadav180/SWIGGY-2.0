import type {
  BoostItem,
  Cart,
  DietaryType,
  FoodServiceMode,
  MealCategory,
  MenuItem,
  Restaurant,
  SwiggyAddress,
  SwiggyMenuItemSummary,
  SwiggyRestaurantSummary,
} from '@nutrilens/shared';

export interface MealQueryFilters {
  search?: string;
  restaurantId?: string;
  minPrice?: number;
  maxPrice?: number;
  dietaryType?: DietaryType | 'All';
  category?: MealCategory | 'All';
  nutritionOnly?: boolean;
  includeUnpublished?: boolean;
  sortBy?:
    | 'protein_per_100'
    | 'price_asc'
    | 'protein_desc'
    | 'calories_asc'
    | 'fibre_desc';
}

export interface AddCartItemInput {
  itemId: string;
  quantity: number;
  boostSelections?: Array<{ boostId: string; quantity: number }>;
  replaceExistingCart?: boolean;
}

export interface IFoodService {
  readonly mode: FoodServiceMode;
  listRestaurants(): Promise<Restaurant[]>;
  getRestaurant(id: string): Promise<Restaurant>;
  listMeals(filters?: MealQueryFilters): Promise<MenuItem[]>;
  getMeal(id: string): Promise<MenuItem>;
  listBoostItems(restaurantId: string): Promise<BoostItem[]>;
  getCart(): Promise<Cart>;
  addToCart(input: AddCartItemInput): Promise<Cart>;
  updateCartItem(
    lineId: string,
    patch: { quantity?: number; boostSelections?: Array<{ boostId: string; quantity: number }> }
  ): Promise<Cart>;
  removeCartItem(lineId: string): Promise<Cart>;
  clearCart(): Promise<Cart>;

  // Live provider discovery methods (used when mode === 'swiggy')
  getSwiggyAddresses?(): Promise<SwiggyAddress[]>;
  searchSwiggyRestaurants?(query: string, addressId?: string): Promise<SwiggyRestaurantSummary[]>;
  getSwiggyMenu?(restaurantId: string, addressId?: string): Promise<SwiggyMenuItemSummary[]>;
  searchSwiggyMenu?(
    query: string,
    addressId?: string,
    vegOnly?: boolean
  ): Promise<SwiggyMenuItemSummary[]>;
}
