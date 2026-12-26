# NutriLens Architecture

## System Overview

NutriLens is structured as a modular TypeScript monorepo with three npm workspaces:

- `shared/` (`@nutrilens/shared`): Canonical TypeScript models (`Restaurant`, `Ingredient`, `Recipe`, `MenuItem`, `BoostItem`, `Cart`, `SwiggyConnectionStatus`, `ApiResponse`).
- `server/` (`@nutrilens/server`): Node.js + Express REST API, backend nutrition calculation engine, controlled recipe approval workflow, JSON persistence behind storage abstractions, and server-side Swiggy Food MCP integration.
- `client/` (`@nutrilens/client`): React 19 + TypeScript + Vite + Tailwind CSS SPA with Student Discovery, Meal Details + Boost, Persistent Cart, and Restaurant Owner Portal.

## Layered Backend Design

1. **Routes (`server/src/routes/apiRouter.ts`)**: HTTP boundary validating requests with Zod schemas (`server/src/validators/schemas.ts`) and returning consistent `{ success, data, error, meta }` envelopes.
2. **Services (`server/src/services/`)**:
   - `IFoodService` interface decoupling controllers/routes from the active food provider.
   - `MockFoodService`: Local sample campus eateries, dishes, Boost add-ons, and cart.
   - `SwiggyFoodService`: Live Swiggy Food MCP integration via `@modelcontextprotocol/sdk`.
   - `RecipeService`: Enforces the `DRAFT → CALCULATED → PENDING_REVIEW → APPROVED → PUBLISHED` state machine and approval invalidation upon recipe edits.
   - `IntegrationActivityService`: Honest activity log tracking active mode, MCP status, and errors.
3. **Nutrition Engine (`server/src/nutrition/`)**:
   - `calculator.ts`: Unit conversions (`g`, `kg`, `ml` with explicit density, `pieces` with explicit `gramsPerPiece`), macro calculation, division-by-zero protection, protein per ₹100 formula, and dietary validation (e.g., Vegan checks).
   - `recipeParser.ts`: Natural-language ingredient line parser that flags ambiguous food states and missing quantities rather than guessing.
   - `ingredients.json`: Sample food-composition table with explicit `dataStatus` (`sample` / `missing_data`) and source metadata.
4. **Repositories & Storage Abstraction (`server/src/repositories/`)**:
   - `IDataStore` interface + `JsonDataStore` atomic write-queue implementation (`nutrilens-db.json` initialized from `buildInitialSeedState`).
   - Repository interfaces (`IRestaurantRepository`, `IMealRepository`, `IRecipeRepository`, `IBoostRepository`, `ICartRepository`, `IIngredientRepository`) allow replacing JSON storage with PostgreSQL or MongoDB without modifying business services.
5. **External Integration (`server/src/integrations/swiggy/`)**:
   - `SwiggyAuthManager`: OAuth 2.1 with PKCE (`S256`), RFC 7591 Dynamic Client Registration, CSRF state validation, server-side token memory, proactive refresh, and logout.
   - `SwiggyMcpClient`: Streamable HTTP MCP client (`https://mcp.swiggy.com/food`), runtime `listTools()` discovery, and explicit guardrail blocking `place_food_order` / payment tools.
   - `SwiggyNormalizer`: Strict recipe-to-menu-item matching rule (never attaches sample nutrition to live Swiggy items).
