import type { Restaurant } from '@nutrilens/shared';
import type { IDataStore, IRestaurantRepository } from './interfaces.js';
import { NotFoundError } from '../utils/errors.js';

export class StoreRestaurantRepository implements IRestaurantRepository {
  constructor(private readonly store: IDataStore) {}

  async findAll(): Promise<Restaurant[]> {
    const state = await this.store.readState();
    return state.restaurants;
  }

  async findById(id: string): Promise<Restaurant | undefined> {
    const state = await this.store.readState();
    return state.restaurants.find((r) => r.id === id);
  }

  async create(restaurant: Restaurant): Promise<Restaurant> {
    await this.store.updateState((draft) => {
      draft.restaurants.push(restaurant);
    });
    return restaurant;
  }

  async update(id: string, patch: Partial<Restaurant>): Promise<Restaurant> {
    let updated: Restaurant | undefined;
    await this.store.updateState((draft) => {
      const idx = draft.restaurants.findIndex((r) => r.id === id);
      if (idx === -1) throw new NotFoundError(`Restaurant "${id}" not found.`);
      updated = { ...draft.restaurants[idx], ...patch, id, updatedAt: new Date().toISOString() };
      draft.restaurants[idx] = updated;
      // Keep restaurantName denormalized on meals in sync
      if (patch.name) {
        draft.menuItems = draft.menuItems.map((m) =>
          m.restaurantId === id ? { ...m, restaurantName: patch.name } : m
        );
      }
    });
    if (!updated) throw new NotFoundError(`Restaurant "${id}" not found.`);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.store.updateState((draft) => {
      const exists = draft.restaurants.some((r) => r.id === id);
      if (!exists) throw new NotFoundError(`Restaurant "${id}" not found.`);
      draft.restaurants = draft.restaurants.filter((r) => r.id !== id);
    });
  }
}
