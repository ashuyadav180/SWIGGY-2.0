import type {
  MenuItem,
  SwiggyAddress,
  SwiggyMenuItemSummary,
  SwiggyRestaurantSummary,
} from '@nutrilens/shared';

export function normalizeSwiggyAddresses(raw: unknown): SwiggyAddress[] {
  const payload = raw as { addresses?: Array<Record<string, unknown>> } | undefined;
  const list = Array.isArray(payload?.addresses)
    ? payload.addresses
    : Array.isArray(raw)
      ? (raw as Array<Record<string, unknown>>)
      : [];

  return list
    .filter((a) => typeof a?.addressId === 'string' || typeof a?.id === 'string')
    .map((a) => ({
      addressId: String(a.addressId || a.id),
      label: typeof a.label === 'string' ? a.label : typeof a.addressTag === 'string' ? a.addressTag : undefined,
      addressLine: typeof a.addressLine === 'string' ? a.addressLine : typeof a.address === 'string' ? a.address : undefined,
      area: typeof a.area === 'string' ? a.area : undefined,
      city: typeof a.city === 'string' ? a.city : undefined,
      latitude: typeof a.latitude === 'number' ? a.latitude : undefined,
      longitude: typeof a.longitude === 'number' ? a.longitude : undefined,
    }));
}

export function normalizeSwiggyRestaurants(raw: unknown): SwiggyRestaurantSummary[] {
  const payload = raw as { restaurants?: Array<Record<string, unknown>> } | undefined;
  const list = Array.isArray(payload?.restaurants)
    ? payload.restaurants
    : Array.isArray(raw)
      ? (raw as Array<Record<string, unknown>>)
      : [];

  return list.map((r) => ({
    restaurantId: String(r.restaurantId || r.id || ''),
    name: String(r.name || 'Unnamed Restaurant'),
    cuisines: Array.isArray(r.cuisines) ? r.cuisines.map(String) : [],
    area: typeof r.area === 'string' ? r.area : typeof r.locality === 'string' ? r.locality : undefined,
    deliveryTimeRange: typeof r.deliveryTimeRange === 'string' ? r.deliveryTimeRange : undefined,
    costForTwo: typeof r.costForTwo === 'string' ? r.costForTwo : undefined,
    rating: r.rating !== undefined ? String(r.rating) : undefined,
    imageUrl: typeof r.imageUrl === 'string' ? r.imageUrl : undefined,
    isLiveSwiggyData: true,
  }));
}

/**
 * CRITICAL NUTRITION MATCHING RULE (Part 14.5):
 * Never attach NutriLens sample nutrition values to real Swiggy menu items.
 * Only associate a nutrition profile when there is a verified recipe-to-menu-item match
 * using explicit swiggyRestaurantId + swiggyMenuItemId and validated approval status.
 */
export function normalizeSwiggyMenuItems(
  raw: unknown,
  verifiedMeals: MenuItem[],
  fallbackRestaurantId?: string,
  fallbackRestaurantName?: string
): SwiggyMenuItemSummary[] {
  const payload = raw as Record<string, unknown> | undefined;

  const rawItems: Array<Record<string, unknown>> = [];
  if (Array.isArray(payload?.items)) {
    rawItems.push(...(payload.items as Array<Record<string, unknown>>));
  } else if (Array.isArray(payload?.categories)) {
    for (const cat of payload.categories as Array<Record<string, unknown>>) {
      if (Array.isArray(cat.items)) {
        rawItems.push(...(cat.items as Array<Record<string, unknown>>));
      }
    }
  } else if (Array.isArray(raw)) {
    rawItems.push(...(raw as Array<Record<string, unknown>>));
  }

  return rawItems.map((item) => {
    const restaurantId = String(
      item.restaurantId || fallbackRestaurantId || ''
    );
    const menuItemId = String(item.menu_item_id || item.menuItemId || item.id || '');
    const rawPrice = Number(item.price ?? item.final_price ?? 0);
    const price = Number.isFinite(rawPrice) ? rawPrice : 0;

    // Strict verified match check (no name/image guessing!)
    const verifiedMatch = verifiedMeals.find(
      (m) =>
        !m.isSampleData &&
        m.swiggyRestaurantId === restaurantId &&
        m.swiggyMenuItemId === menuItemId &&
        m.nutrition?.isApproved &&
        m.nutrition?.isComplete
    );

    return {
      menuItemId,
      restaurantId,
      restaurantName:
        typeof item.restaurantName === 'string'
          ? item.restaurantName
          : fallbackRestaurantName,
      name: String(item.name || 'Unnamed Dish'),
      description: typeof item.description === 'string' ? item.description : undefined,
      price,
      category: typeof item.category === 'string' ? item.category : undefined,
      isVeg:
        typeof item.is_veg === 'boolean'
          ? item.is_veg
          : typeof item.isVeg === 'boolean'
            ? item.isVeg
            : undefined,
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
      inStock: typeof item.in_stock === 'boolean' ? item.in_stock : true,
      verifiedNutritionMatch: verifiedMatch?.nutrition ?? null,
      nutritionMessage: verifiedMatch
        ? "Estimated from the restaurant's verified recipe"
        : 'Nutrition data not available for this live menu item.',
      isLiveSwiggyData: true,
    };
  });
}
