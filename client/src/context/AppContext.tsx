import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  Cart,
  FoodServiceMode,
  IntegrationActivityEntry,
  Restaurant,
  SwiggyConnectionStatus,
} from '@nutrilens/shared';
import { api, ApiClientError } from '../services/api';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface PendingRestaurantConflict {
  currentRestaurantName: string;
  newRestaurantName: string;
  payload: {
    itemId: string;
    quantity: number;
    boostSelections?: Array<{ boostId: string; quantity: number }>;
  };
}

interface AppContextValue {
  cart: Cart | null;
  cartCount: number;
  restaurants: Restaurant[];
  selectedRestaurantId: string;
  setSelectedRestaurantId: (id: string) => void;
  mode: FoodServiceMode;
  swiggyStatus: SwiggyConnectionStatus | null;
  activities: IntegrationActivityEntry[];
  toasts: ToastMessage[];
  pendingConflict: PendingRestaurantConflict | null;
  activityPanelOpen: boolean;
  setActivityPanelOpen: (open: boolean) => void;
  addToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
  refreshCart: () => Promise<void>;
  refreshIntegration: () => Promise<void>;
  refreshRestaurants: () => Promise<void>;
  addToCart: (payload: {
    itemId: string;
    quantity: number;
    boostSelections?: Array<{ boostId: string; quantity: number }>;
    replaceExistingCart?: boolean;
  }) => Promise<boolean>;
  confirmReplaceCart: () => Promise<void>;
  cancelReplaceCart: () => void;
  updateCartQuantity: (lineId: string, quantity: number) => Promise<void>;
  updateCartBoosts: (
    lineId: string,
    boostSelections: Array<{ boostId: string; quantity: number }>
  ) => Promise<void>;
  removeCartLine: (lineId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  switchMode: (mode: FoodServiceMode) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('rest-campus-kitchen');
  const [mode, setMode] = useState<FoodServiceMode>('mock');
  const [swiggyStatus, setSwiggyStatus] = useState<SwiggyConnectionStatus | null>(null);
  const [activities, setActivities] = useState<IntegrationActivityEntry[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingConflict, setPendingConflict] = useState<PendingRestaurantConflict | null>(null);
  const [activityPanelOpen, setActivityPanelOpen] = useState(false);

  const addToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const c = await api.getCart();
      setCart(c);
    } catch {
      // ignore initial offline error until user interacts
    }
  }, []);

  const refreshRestaurants = useCallback(async () => {
    try {
      const list = await api.listRestaurants();
      setRestaurants(list);
      if (list.length > 0 && !list.some((r) => r.id === selectedRestaurantId)) {
        setSelectedRestaurantId(list[0].id);
      }
    } catch {
      // handled per page
    }
  }, [selectedRestaurantId]);

  const refreshIntegration = useCallback(async () => {
    try {
      const data = await api.getIntegrationActivity();
      setMode(data.mode);
      setSwiggyStatus(data.swiggyStatus);
      setActivities(data.activities);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshCart();
    void refreshRestaurants();
    void refreshIntegration();
  }, [refreshCart, refreshRestaurants, refreshIntegration]);

  const addToCart = useCallback(
    async (payload: {
      itemId: string;
      quantity: number;
      boostSelections?: Array<{ boostId: string; quantity: number }>;
      replaceExistingCart?: boolean;
    }): Promise<boolean> => {
      try {
        const updated = await api.addToCart(payload);
        setCart(updated);
        addToast('success', 'Added to cart.');
        return true;
      } catch (err) {
        if (
          err instanceof ApiClientError &&
          err.status === 409 &&
          err.details &&
          typeof err.details === 'object' &&
          (err.details as { code?: string }).code === 'RESTAURANT_CONFLICT'
        ) {
          const details = err.details as {
            currentRestaurantName?: string;
            newRestaurantName?: string;
          };
          setPendingConflict({
            currentRestaurantName: details.currentRestaurantName || 'another restaurant',
            newRestaurantName: details.newRestaurantName || 'this restaurant',
            payload,
          });
          return false;
        }
        addToast(
          'error',
          err instanceof Error ? err.message : 'Could not add meal to cart.'
        );
        return false;
      }
    },
    [addToast]
  );

  const confirmReplaceCart = useCallback(async () => {
    if (!pendingConflict) return;
    const ok = await addToCart({
      ...pendingConflict.payload,
      replaceExistingCart: true,
    });
    if (ok) setPendingConflict(null);
  }, [pendingConflict, addToCart]);

  const cancelReplaceCart = useCallback(() => {
    setPendingConflict(null);
  }, []);

  const updateCartQuantity = useCallback(
    async (lineId: string, quantity: number) => {
      try {
        const updated = await api.updateCartItem(lineId, { quantity });
        setCart(updated);
      } catch (err) {
        addToast('error', err instanceof Error ? err.message : 'Failed to update quantity.');
      }
    },
    [addToast]
  );

  const updateCartBoosts = useCallback(
    async (lineId: string, boostSelections: Array<{ boostId: string; quantity: number }>) => {
      try {
        const updated = await api.updateCartItem(lineId, { boostSelections });
        setCart(updated);
        addToast('success', 'Updated Boost add-ons.');
      } catch (err) {
        addToast('error', err instanceof Error ? err.message : 'Failed to update Boost add-ons.');
      }
    },
    [addToast]
  );

  const removeCartLine = useCallback(
    async (lineId: string) => {
      try {
        const updated = await api.removeCartItem(lineId);
        setCart(updated);
        addToast('info', 'Removed item from cart.');
      } catch (err) {
        addToast('error', err instanceof Error ? err.message : 'Failed to remove item.');
      }
    },
    [addToast]
  );

  const clearCart = useCallback(async () => {
    try {
      const updated = await api.clearCart();
      setCart(updated);
      addToast('info', 'Cart cleared.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to clear cart.');
    }
  }, [addToast]);

  const switchMode = useCallback(
    async (nextMode: FoodServiceMode) => {
      try {
        const res = await api.setIntegrationMode(nextMode);
        setMode(res.mode);
        setSwiggyStatus(res.swiggyStatus);
        await refreshIntegration();
        addToast(
          'info',
          nextMode === 'mock'
            ? 'Switched to Sample Data (MockFoodService).'
            : 'Switched to Swiggy Food MCP mode.'
        );
      } catch (err) {
        addToast('error', err instanceof Error ? err.message : 'Could not switch mode.');
      }
    },
    [addToast, refreshIntegration]
  );

  const resetDemoData = useCallback(async () => {
    try {
      await api.resetDemo();
      await Promise.all([refreshCart(), refreshRestaurants(), refreshIntegration()]);
      addToast('success', 'Demo data restored to initial sample state.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to reset demo data.');
    }
  }, [addToast, refreshCart, refreshRestaurants, refreshIntegration]);

  const cartCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <AppContext.Provider
      value={{
        cart,
        cartCount,
        restaurants,
        selectedRestaurantId,
        setSelectedRestaurantId,
        mode,
        swiggyStatus,
        activities,
        toasts,
        pendingConflict,
        activityPanelOpen,
        setActivityPanelOpen,
        addToast,
        dismissToast,
        refreshCart,
        refreshIntegration,
        refreshRestaurants,
        addToCart,
        confirmReplaceCart,
        cancelReplaceCart,
        updateCartQuantity,
        updateCartBoosts,
        removeCartLine,
        clearCart,
        switchMode,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
