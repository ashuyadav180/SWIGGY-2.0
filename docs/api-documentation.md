# NutriLens REST API Documentation

Base URL: `http://localhost:3001/api`

All responses follow the envelope:
```json
{
  "success": true,
  "data": {},
  "meta": { "mode": "mock", "dataSource": "sample", "timestamp": "..." }
}
```
Errors return HTTP `4xx`/`5xx` with `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`.

## Health & Demo Control
- `GET /api/health` — Server health check.
- `GET /api/integration/activity` — Active mode, Swiggy connection status, and recent activity entries.
- `POST /api/integration/mode` — Switch active food service mode (`{ "mode": "mock" | "swiggy" }`).
- `POST /api/demo/reset` — Restore initial seed restaurants, meals, boost items, and empty cart.

## Restaurants
- `GET /api/restaurants` — List all restaurants.
- `GET /api/restaurants/:id` — Get restaurant by ID.
- `POST /api/restaurants` — Register a new restaurant (Zod validated).
- `PUT /api/restaurants/:id` — Update restaurant profile.
- `DELETE /api/restaurants/:id` — Delete restaurant.

## Ingredients
- `GET /api/ingredients` — List all ingredients in the food-composition dataset.
- `GET /api/ingredients/search?q=` — Search ingredients by name, alternate names, or food state.
- `GET /api/ingredients/:id` — Get single ingredient details.

## Meals
- `GET /api/meals` — Query meals. Supports `search`, `restaurantId`, `minPrice`, `maxPrice`, `dietaryType`, `category`, `nutritionOnly`, `includeUnpublished`, `sortBy` (`protein_per_100`, `price_asc`, `protein_desc`, `calories_asc`, `fibre_desc`).
- `GET /api/meals/:id` — Get dish details.
- `POST /api/meals` — Create a new dish (starts in `DRAFT`, `nutrition: null`).
- `PUT /api/meals/:id` — Update dish metadata (re-validates dietary rules and updates `proteinPer100Rupees` if approved).
- `DELETE /api/meals/:id` — Delete dish and linked recipe.

## Recipes & Approval Workflow
- `POST /api/recipes/parse` — Parse natural-language text (`{ "text": "250 g paneer, 150 g cooked rice" }`) into structured candidate rows for owner confirmation.
- `POST /api/recipes` — Create recipe for a dish and calculate nutrition.
- `GET /api/recipes/:id` — Get recipe details and breakdown.
- `GET /api/recipes/by-meal/:mealId` — Get recipe by dish ID.
- `PUT /api/recipes/:id` — Update ingredients/servings; recalculates nutrition and invalidates prior approval if nutrition-affecting fields changed.
- `POST /api/recipes/:id/calculate` — Recalculate recipe nutrition.
- `POST /api/recipes/:id/submit` — Move recipe to `PENDING_REVIEW`.
- `POST /api/recipes/:id/approve` — Owner approval (`{ "ownerConfirmed": true }`). Fails if data coverage < 100% or unconfirmed.
- `POST /api/recipes/:id/publish` — Publish an `APPROVED` recipe to student discovery.
- `POST /api/recipes/:id/unpublish` — Unpublish a dish from student discovery.

## Boost Add-ons
- `GET /api/boost` — List all Boost items.
- `GET /api/restaurants/:id/boost` — List approved, available Boost items for a restaurant (`?includeUnapproved=true` for owners).
- `POST /api/restaurants/:id/boost` — Create a Boost item with recipe-based nutrition calculation.
- `PUT /api/boost/:id` — Update Boost item.
- `DELETE /api/boost/:id` — Delete Boost item.

## Cart
- `GET /api/cart` — Get persistent local cart.
- `POST /api/cart/items` — Add meal + optional Boost items (`replaceExistingCart: true` required if switching restaurants; returns `409 CONFLICT` otherwise).
- `PUT /api/cart/items/:id` — Update line quantity (`0` removes line) or Boost selections.
- `DELETE /api/cart/items/:id` — Remove cart line.
- `DELETE /api/cart` — Clear entire cart.

## Swiggy Food MCP
- `GET /api/swiggy/status` — Honest Swiggy OAuth/MCP status & discovered tools.
- `GET /api/swiggy/auth/start` — Generate OAuth 2.1 + PKCE authorization URL.
- `GET /api/swiggy/auth/callback` — Handle OAuth redirect callback and exchange code for server-side token.
- `POST /api/swiggy/disconnect` — Revoke Swiggy session and reset to `mock` mode.
- `POST /api/swiggy/tools/discover` — Query `listTools()` from Swiggy MCP server.
- `GET /api/swiggy/addresses` — Invoke `get_addresses`.
- `GET /api/swiggy/restaurants?q=&addressId=` — Invoke `search_restaurants`.
- `GET /api/swiggy/menu?restaurantId=&q=&addressId=&vegOnly=` — Invoke `get_restaurant_menu` or `search_menu`.
- `GET /api/swiggy/cart?addressId=` — Invoke `get_food_cart`.
- `POST /api/swiggy/cart/update` — Invoke `update_food_cart`.
- `POST /api/swiggy/cart/clear` — Invoke `flush_food_cart` (requires `{ "confirmed": true }`).
- `GET /api/swiggy/coupons?restaurantId=&addressId=` — Invoke `fetch_food_coupons`.
- `POST /api/swiggy/coupons/apply` — Invoke `apply_food_coupon`.
