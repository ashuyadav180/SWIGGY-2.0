import type {
  BoostItem,
  Cart,
  Ingredient,
  MenuItem,
  Recipe,
  Restaurant,
} from '@nutrilens/shared';
import type { DatabaseState } from '../data/seeds/seedData.js';

export interface IDataStore {
  init(): Promise<void>;
  readState(): Promise<DatabaseState>;
  updateState(mutator: (draft: DatabaseState) => void | Promise<void>): Promise<DatabaseState>;
  resetToSeed(): Promise<DatabaseState>;
}

export interface IIngredientRepository {
  getAll(): Ingredient[];
  getById(id: string): Ingredient | undefined;
  search(query: string): Ingredient[];
  getMap(): Map<string, Ingredient>;
}

export interface IRestaurantRepository {
  findAll(): Promise<Restaurant[]>;
  findById(id: string): Promise<Restaurant | undefined>;
  create(restaurant: Restaurant): Promise<Restaurant>;
  update(id: string, patch: Partial<Restaurant>): Promise<Restaurant>;
  delete(id: string): Promise<void>;
}

export interface IMealRepository {
  findAll(): Promise<MenuItem[]>;
  findById(id: string): Promise<MenuItem | undefined>;
  findByRestaurantId(restaurantId: string): Promise<MenuItem[]>;
  create(meal: MenuItem): Promise<MenuItem>;
  update(id: string, patch: Partial<MenuItem>): Promise<MenuItem>;
  delete(id: string): Promise<void>;
}

export interface IRecipeRepository {
  findAll(): Promise<Recipe[]>;
  findById(id: string): Promise<Recipe | undefined>;
  findByMenuItemId(menuItemId: string): Promise<Recipe | undefined>;
  create(recipe: Recipe): Promise<Recipe>;
  update(id: string, patch: Partial<Recipe>): Promise<Recipe>;
  deleteByMenuItemId(menuItemId: string): Promise<void>;
}

export interface IBoostRepository {
  findByRestaurantId(restaurantId: string): Promise<BoostItem[]>;
  findById(id: string): Promise<BoostItem | undefined>;
  findAll(): Promise<BoostItem[]>;
  create(boost: BoostItem): Promise<BoostItem>;
  update(id: string, patch: Partial<BoostItem>): Promise<BoostItem>;
  delete(id: string): Promise<void>;
}

export interface ICartRepository {
  getCart(): Promise<Cart>;
  saveCart(cart: Cart): Promise<Cart>;
  clearCart(): Promise<Cart>;
}
