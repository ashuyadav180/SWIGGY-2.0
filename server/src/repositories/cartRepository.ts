import type { Cart } from '@nutrilens/shared';
import type { ICartRepository, IDataStore } from './interfaces.js';

export class StoreCartRepository implements ICartRepository {
  constructor(private readonly store: IDataStore) {}

  async getCart(): Promise<Cart> {
    const state = await this.store.readState();
    return state.cart;
  }

  async saveCart(cart: Cart): Promise<Cart> {
    const saved: Cart = { ...cart, updatedAt: new Date().toISOString() };
    await this.store.updateState((draft) => {
      draft.cart = saved;
    });
    return saved;
  }

  async clearCart(): Promise<Cart> {
    const empty: Cart = {
      id: 'local-cart',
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
    await this.store.updateState((draft) => {
      draft.cart = empty;
    });
    return empty;
  }
}
