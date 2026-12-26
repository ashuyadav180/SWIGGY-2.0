import type { Recipe } from '@nutrilens/shared';
import type { IDataStore, IRecipeRepository } from './interfaces.js';
import { NotFoundError } from '../utils/errors.js';

export class StoreRecipeRepository implements IRecipeRepository {
  constructor(private readonly store: IDataStore) {}

  async findAll(): Promise<Recipe[]> {
    const state = await this.store.readState();
    return state.recipes;
  }

  async findById(id: string): Promise<Recipe | undefined> {
    const state = await this.store.readState();
    return state.recipes.find((r) => r.id === id);
  }

  async findByMenuItemId(menuItemId: string): Promise<Recipe | undefined> {
    const state = await this.store.readState();
    return state.recipes.find((r) => r.menuItemId === menuItemId);
  }

  async create(recipe: Recipe): Promise<Recipe> {
    await this.store.updateState((draft) => {
      draft.recipes.push(recipe);
      const meal = draft.menuItems.find((m) => m.id === recipe.menuItemId);
      if (meal) {
        meal.recipeId = recipe.id;
        meal.updatedAt = new Date().toISOString();
      }
    });
    return recipe;
  }

  async update(id: string, patch: Partial<Recipe>): Promise<Recipe> {
    let updated: Recipe | undefined;
    await this.store.updateState((draft) => {
      const idx = draft.recipes.findIndex((r) => r.id === id);
      if (idx === -1) throw new NotFoundError(`Recipe "${id}" not found.`);
      updated = { ...draft.recipes[idx], ...patch, id, updatedAt: new Date().toISOString() };
      draft.recipes[idx] = updated;
    });
    if (!updated) throw new NotFoundError(`Recipe "${id}" not found.`);
    return updated;
  }

  async deleteByMenuItemId(menuItemId: string): Promise<void> {
    await this.store.updateState((draft) => {
      draft.recipes = draft.recipes.filter((r) => r.menuItemId !== menuItemId);
    });
  }
}
