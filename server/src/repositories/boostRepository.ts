import type { BoostItem } from '@nutrilens/shared';
import type { IBoostRepository, IDataStore } from './interfaces.js';
import { NotFoundError } from '../utils/errors.js';

export class StoreBoostRepository implements IBoostRepository {
  constructor(private readonly store: IDataStore) {}

  async findAll(): Promise<BoostItem[]> {
    const state = await this.store.readState();
    return state.boostItems;
  }

  async findByRestaurantId(restaurantId: string): Promise<BoostItem[]> {
    const state = await this.store.readState();
    return state.boostItems.filter((b) => b.restaurantId === restaurantId);
  }

  async findById(id: string): Promise<BoostItem | undefined> {
    const state = await this.store.readState();
    return state.boostItems.find((b) => b.id === id);
  }

  async create(boost: BoostItem): Promise<BoostItem> {
    await this.store.updateState((draft) => {
      draft.boostItems.push(boost);
    });
    return boost;
  }

  async update(id: string, patch: Partial<BoostItem>): Promise<BoostItem> {
    let updated: BoostItem | undefined;
    await this.store.updateState((draft) => {
      const idx = draft.boostItems.findIndex((b) => b.id === id);
      if (idx === -1) throw new NotFoundError(`Boost item "${id}" not found.`);
      updated = { ...draft.boostItems[idx], ...patch, id, updatedAt: new Date().toISOString() };
      draft.boostItems[idx] = updated;
    });
    if (!updated) throw new NotFoundError(`Boost item "${id}" not found.`);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.store.updateState((draft) => {
      const exists = draft.boostItems.some((b) => b.id === id);
      if (!exists) throw new NotFoundError(`Boost item "${id}" not found.`);
      draft.boostItems = draft.boostItems.filter((b) => b.id !== id);
    });
  }
}
