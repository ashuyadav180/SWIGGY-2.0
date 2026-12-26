import type {
  BoostItem,
  Cart,
  CartBoostSelection,
  CartLine,
  MenuItem,
  Nutrients,
  Restaurant,
} from '@nutrilens/shared';
import { addNutrients, emptyNutrients } from '../nutrition/calculator.js';
import type {
  IBoostRepository,
  ICartRepository,
  IIngredientRepository,
  IMealRepository,
  IRecipeRepository,
  IRestaurantRepository,
} from '../repositories/interfaces.js';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors.js';
import type {
  AddCartItemInput,
  IFoodService,
  MealQueryFilters,
} from './foodService.interface.js';

export class MockFoodService implements IFoodService {
  public readonly mode = 'mock' as const;

  constructor(
    private readonly restaurantRepo: IRestaurantRepository,
    private readonly mealRepo: IMealRepository,
    private readonly recipeRepo: IRecipeRepository,
    private readonly boostRepo: IBoostRepository,
    private readonly cartRepo: ICartRepository,
    private readonly ingredientRepo: IIngredientRepository
  ) {}

  async listRestaurants(): Promise<Restaurant[]> {
    return this.restaurantRepo.findAll();
  }

  async getRestaurant(id: string): Promise<Restaurant> {
    const rest = await this.restaurantRepo.findById(id);
    if (!rest) {
      throw new NotFoundError(`Restaurant "${id}" not found.`);
    }
    return rest;
  }

  async listMeals(filters?: MealQueryFilters): Promise<MenuItem[]> {
    let meals = await this.mealRepo.findAll();

    if (!filters?.includeUnpublished) {
      meals = meals.filter(
        (m) => m.publicationStatus === 'published' && m.availability
      );
    }

    if (filters?.restaurantId) {
      meals = meals.filter((m) => m.restaurantId === filters.restaurantId);
    }

    if (filters?.dietaryType && filters.dietaryType !== 'All') {
      meals = meals.filter((m) => m.dietaryType === filters.dietaryType);
    }

    if (filters?.category && filters.category !== 'All') {
      meals = meals.filter((m) => m.category === filters.category);
    }

    if (filters?.minPrice !== undefined && Number.isFinite(filters.minPrice)) {
      meals = meals.filter((m) => m.price >= filters.minPrice!);
    }

    if (filters?.maxPrice !== undefined && Number.isFinite(filters.maxPrice)) {
      meals = meals.filter((m) => m.price <= filters.maxPrice!);
    }

    if (filters?.nutritionOnly) {
      meals = meals.filter((m) => m.nutrition !== null && m.nutrition.isApproved);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const recipes = await this.recipeRepo.findAll();
      const recipeMap = new Map(recipes.map((r) => [r.id, r]));

      meals = meals.filter((m) => {
        if (m.name.toLowerCase().includes(q)) return true;
        if (m.description.toLowerCase().includes(q)) return true;
        if ((m.restaurantName || '').toLowerCase().includes(q)) return true;
        if (m.category.toLowerCase().includes(q)) return true;
        if (m.recipeId) {
          const rec = recipeMap.get(m.recipeId);
          if (rec) {
            return rec.ingredients.some((ri) => {
              const ing = this.ingredientRepo.getById(ri.ingredientId);
              return (
                ing?.name.toLowerCase().includes(q) ||
                ing?.alternateNames.some((a) => a.toLowerCase().includes(q))
              );
            });
          }
        }
        return false;
      });
    }

    if (filters?.sortBy) {
      meals = [...meals].sort((a, b) => {
        const aApproved = Boolean(a.nutrition?.isApproved && a.nutrition?.isComplete);
        const bApproved = Boolean(b.nutrition?.isApproved && b.nutrition?.isComplete);

        if (filters.sortBy === 'price_asc') {
          return a.price - b.price;
        }

        // Nutrition-based sorts place meals with complete approved nutrition first
        if (aApproved !== bApproved) {
          return aApproved ? -1 : 1;
        }
        if (!aApproved && !bApproved) {
          return a.price - b.price;
        }

        const aNut = a.nutrition!;
        const bNut = b.nutrition!;

        switch (filters.sortBy) {
          case 'protein_per_100':
            return (bNut.proteinPer100Rupees ?? -1) - (aNut.proteinPer100Rupees ?? -1);
          case 'protein_desc':
            return bNut.perServing.protein - aNut.perServing.protein;
          case 'calories_asc':
            return aNut.perServing.calories - bNut.perServing.calories;
          case 'fibre_desc':
            return bNut.perServing.fibre - aNut.perServing.fibre;
          default:
            return 0;
        }
      });
    }

    return meals;
  }

  async getMeal(id: string): Promise<MenuItem> {
    const meal = await this.mealRepo.findById(id);
    if (!meal) {
      throw new NotFoundError(`Meal "${id}" not found.`);
    }
    return meal;
  }

  async listBoostItems(restaurantId: string): Promise<BoostItem[]> {
    const items = await this.boostRepo.findByRestaurantId(restaurantId);
    return items.filter(
      (b) =>
        b.availability &&
        (b.approvalStatus === 'APPROVED' || b.approvalStatus === 'PUBLISHED')
    );
  }

  async getCart(): Promise<Cart> {
    return this.cartRepo.getCart();
  }

  private recomputeCart(cart: Cart): Cart {
    let subtotal = 0;
    let boostSubtotal = 0;
    let totalNutrition = emptyNutrients();
    let isNutritionComplete = cart.items.length > 0;
    const incompleteItemNames: string[] = [];

    const recomputedItems: CartLine[] = cart.items.map((line) => {
      const mealTotal = line.unitPrice * line.quantity;
      const boostTotalForLine =
        line.selectedBoostItems.reduce((sum, b) => sum + b.price * b.quantity, 0) *
        line.quantity;

      subtotal += mealTotal;
      boostSubtotal += boostTotalForLine;

      let lineNutrition: Nutrients | null = null;
      let lineComplete = true;

      if (line.isNutritionApproved && line.isNutritionComplete && line.perServingNutrition) {
        let oneServingWithBoosts: Nutrients = { ...line.perServingNutrition };
        for (const boost of line.selectedBoostItems) {
          if (boost.isNutritionComplete && boost.nutrition) {
            oneServingWithBoosts = {
              calories: oneServingWithBoosts.calories + boost.nutrition.calories * boost.quantity,
              protein: oneServingWithBoosts.protein + boost.nutrition.protein * boost.quantity,
              carbs: oneServingWithBoosts.carbs + boost.nutrition.carbs * boost.quantity,
              fat: oneServingWithBoosts.fat + boost.nutrition.fat * boost.quantity,
              fibre: oneServingWithBoosts.fibre + boost.nutrition.fibre * boost.quantity,
            };
          } else {
            lineComplete = false;
            incompleteItemNames.push(boost.name);
          }
        }
        lineNutrition = {
          calories: oneServingWithBoosts.calories * line.quantity,
          protein: oneServingWithBoosts.protein * line.quantity,
          carbs: oneServingWithBoosts.carbs * line.quantity,
          fat: oneServingWithBoosts.fat * line.quantity,
          fibre: oneServingWithBoosts.fibre * line.quantity,
        };
        totalNutrition = addNutrients(totalNutrition, lineNutrition);
      } else {
        lineComplete = false;
        incompleteItemNames.push(line.name);
      }

      if (!lineComplete) {
        isNutritionComplete = false;
      }

      return {
        ...line,
        lineSubtotal: mealTotal + boostTotalForLine,
        lineNutritionTotal: lineNutrition,
      };
    });

    if (recomputedItems.length === 0) {
      return {
        id: cart.id,
        restaurantId: null,
        restaurantName: null,
        items: [],
        subtotal: 0,
        boostSubtotal: 0,
        total: 0,
        nutritionSummary: null,
        dataSource: 'sample',
        updatedAt: new Date().toISOString(),
      };
    }

    return {
      ...cart,
      items: recomputedItems,
      subtotal,
      boostSubtotal,
      total: subtotal + boostSubtotal,
      nutritionSummary: {
        totalNutrition,
        isComplete: isNutritionComplete,
        incompleteItemNames: Array.from(new Set(incompleteItemNames)),
      },
      dataSource: 'sample',
      updatedAt: new Date().toISOString(),
    };
  }

  private async resolveBoostSelections(
    restaurantId: string,
    selections?: Array<{ boostId: string; quantity: number }>
  ): Promise<CartBoostSelection[]> {
    if (!selections || selections.length === 0) return [];

    const resolved: CartBoostSelection[] = [];
    for (const sel of selections) {
      if (!Number.isInteger(sel.quantity) || sel.quantity <= 0) {
        throw new ValidationError('Boost quantity must be a positive integer.');
      }
      const boost = await this.boostRepo.findById(sel.boostId);
      if (!boost) {
        throw new NotFoundError(`Boost item "${sel.boostId}" not found.`);
      }
      if (boost.restaurantId !== restaurantId) {
        throw new ValidationError(
          `Boost item "${boost.name}" belongs to a different restaurant and cannot be added to this meal.`
        );
      }
      if (!boost.availability) {
        throw new ValidationError(`Boost item "${boost.name}" is currently unavailable.`);
      }
      const isApproved =
        boost.approvalStatus === 'APPROVED' || boost.approvalStatus === 'PUBLISHED';

      resolved.push({
        boostId: boost.id,
        name: boost.name,
        price: boost.price,
        quantity: sel.quantity,
        nutrition: isApproved && boost.nutrition?.isComplete ? boost.nutrition.perServing : null,
        isNutritionComplete: Boolean(isApproved && boost.nutrition?.isComplete),
      });
    }
    return resolved;
  }

  async addToCart(input: AddCartItemInput): Promise<Cart> {
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      throw new ValidationError('Quantity must be a positive integer.');
    }

    const meal = await this.getMeal(input.itemId);
    if (!meal.availability) {
      throw new ValidationError(`"${meal.name}" is currently unavailable.`);
    }

    const restaurant = await this.getRestaurant(meal.restaurantId);
    let cart = await this.cartRepo.getCart();

    if (
      cart.items.length > 0 &&
      cart.restaurantId &&
      cart.restaurantId !== meal.restaurantId
    ) {
      if (!input.replaceExistingCart) {
        throw new ConflictError(
          `Your cart currently contains items from "${cart.restaurantName}". Adding "${meal.name}" from "${restaurant.name}" requires clearing your existing cart.`,
          {
            code: 'RESTAURANT_CONFLICT',
            currentRestaurantId: cart.restaurantId,
            currentRestaurantName: cart.restaurantName,
            newRestaurantId: restaurant.id,
            newRestaurantName: restaurant.name,
          }
        );
      }
      cart = await this.cartRepo.clearCart();
    }

    const boostSelections = await this.resolveBoostSelections(
      meal.restaurantId,
      input.boostSelections
    );

    const boostSignature = boostSelections
      .map((b) => `${b.boostId}:${b.quantity}`)
      .sort()
      .join('|');

    const existingIdx = cart.items.findIndex((line) => {
      if (line.itemId !== meal.id) return false;
      const lineSig = line.selectedBoostItems
        .map((b) => `${b.boostId}:${b.quantity}`)
        .sort()
        .join('|');
      return lineSig === boostSignature;
    });

    if (existingIdx >= 0) {
      cart.items[existingIdx] = {
        ...cart.items[existingIdx],
        quantity: cart.items[existingIdx].quantity + input.quantity,
      };
    } else {
      const hasApprovedNutrition = Boolean(
        meal.nutrition && meal.nutrition.isApproved && meal.nutrition.isComplete
      );

      const newLine: CartLine = {
        lineId: `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        itemId: meal.id,
        itemType: 'meal',
        restaurantId: meal.restaurantId,
        restaurantName: restaurant.name,
        name: meal.name,
        image: meal.image,
        quantity: input.quantity,
        unitPrice: meal.price,
        selectedBoostItems: boostSelections,
        perServingNutrition: hasApprovedNutrition ? meal.nutrition!.perServing : null,
        isNutritionApproved: Boolean(meal.nutrition?.isApproved),
        isNutritionComplete: hasApprovedNutrition,
        lineSubtotal: 0,
        lineNutritionTotal: null,
      };
      cart.items.push(newLine);
    }

    cart.restaurantId = restaurant.id;
    cart.restaurantName = restaurant.name;
    const recomputed = this.recomputeCart(cart);
    return this.cartRepo.saveCart(recomputed);
  }

  async updateCartItem(
    lineId: string,
    patch: { quantity?: number; boostSelections?: Array<{ boostId: string; quantity: number }> }
  ): Promise<Cart> {
    const cart = await this.cartRepo.getCart();
    const idx = cart.items.findIndex((i) => i.lineId === lineId);
    if (idx === -1) {
      throw new NotFoundError(`Cart line "${lineId}" not found.`);
    }

    const line = cart.items[idx];
    if (patch.quantity !== undefined) {
      if (!Number.isInteger(patch.quantity) || patch.quantity < 0) {
        throw new ValidationError('Quantity must be a non-negative integer.');
      }
      if (patch.quantity === 0) {
        cart.items.splice(idx, 1);
      } else {
        line.quantity = patch.quantity;
      }
    }

    if (patch.boostSelections !== undefined && patch.quantity !== 0) {
      line.selectedBoostItems = await this.resolveBoostSelections(
        line.restaurantId,
        patch.boostSelections
      );
    }

    const recomputed = this.recomputeCart(cart);
    return this.cartRepo.saveCart(recomputed);
  }

  async removeCartItem(lineId: string): Promise<Cart> {
    const cart = await this.cartRepo.getCart();
    const exists = cart.items.some((i) => i.lineId === lineId);
    if (!exists) {
      throw new NotFoundError(`Cart line "${lineId}" not found.`);
    }
    cart.items = cart.items.filter((i) => i.lineId !== lineId);
    const recomputed = this.recomputeCart(cart);
    return this.cartRepo.saveCart(recomputed);
  }

  async clearCart(): Promise<Cart> {
    return this.cartRepo.clearCart();
  }
}
