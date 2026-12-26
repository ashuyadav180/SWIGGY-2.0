import type { MenuItem } from '@nutrilens/shared';
import type { IDataStore, IMealRepository } from './interfaces.js';
import { NotFoundError } from '../utils/errors.js';

export class StoreMealRepository implements IMealRepository {
  constructor(private readonly store: IDataStore) {}

  async findAll(): Promise<MenuItem[]> {
    const state = await this.store.readState();
    const restMap = new Map(state.restaurants.map((r) => [r.id, r.name]));
    return state.menuItems.map((m) => ({
      ...m,
      restaurantName: m.restaurantName || restMap.get(m.restaurantId) || 'Unknown Eatery',
    }));
  }

  async findById(id: string): Promise<MenuItem | undefined> {
    const all = await this.findAll();
    return all.find((m) => m.id === id);
  }

  async findByRestaurantId(restaurantId: string): Promise<MenuItem[]> {
    const all = await this.findAll();
    return all.filter((m) => m.restaurantId === restaurantId);
  }

  async create(meal: MenuItem): Promise<MenuItem> {
    await this.store.updateState((draft) => {
      draft.menuItems.push(meal);
    });
    return meal;
  }

  async update(id: string, patch: Partial<MenuItem>): Promise<MenuItem> {
    let updated: MenuItem | undefined;
    await this.store.updateState((draft) => {
      const idx = draft.menuItems.findIndex((m) => m.id === id);
      if (idx === -1) throw new NotFoundError(`Meal "${id}" not found.`);
      updated = { ...draft.menuItems[idx], ...patch, id, updatedAt: new Date().toISOString() };
      draft.menuItems[idx] = updated;
    });
    if (!updated) throw new NotFoundError(`Meal "${id}" not found.`);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.store.updateState((draft) => {
      const idx = draft.menuItems.findIndex((m) => m.id === id);
      if (idx === -1) throw new NotFoundError(`Meal "${id}" not found.`);
      const meal = draft.menuItems[idx];
      draft.menuItems.splice(idx, 1);
      if (meal.recipeId) {
        draft.recipes = draft.recipes.filter((r) => r.id !== meal.recipeId);
      }
    });
  }
}
