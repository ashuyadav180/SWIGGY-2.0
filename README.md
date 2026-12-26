# NutriLens

**"Know what's in your meal, and what you get for your money."**

NutriLens is a full-stack local prototype built for college students and small campus eateries (messes, canteens, and local cafes). It provides **transparent recipe-based nutrition estimates**, **owner-reviewed approval workflows**, **protein per ₹100** meal comparison, **optional Boost add-ons**, and an architecture ready for the official **Swiggy Food MCP** server.

---

## 1. Project Introduction & Problem Statement

College students frequently eat at small eateries around campus and struggle to know:
- How much protein, calories, carbs, fat, and fibre a meal provides.
- Which affordable meal gives the best nutrition value per rupee spent.
- Whether adding simple items like curd, boiled eggs, or sprouts meaningfully improves a meal.

Small eateries rarely have lab analysis or enterprise nutrition software. NutriLens solves this with **recipe-based nutrition calculation** and **owner-reviewed transparency** rather than opaque image guesses.

## 2. Solution Overview

- **Restaurant Owner Experience**: Register/select an eatery, create dishes, enter ingredients (structured or natural-language with explicit confirmation), calculate nutrition in the backend, review coverage and warnings, approve, publish to students, and manage Boost add-ons.
- **Student Experience**: Explore campus meals, set a budget, filter by dietary preference/category, sort by **Protein per ₹100 (before fees)**, inspect recipe-based macros, select optional Boost add-ons, and manage a persistent single-restaurant cart.

## 3. Main Features

- Backend Nutrition Calculation Engine (`g`, `kg`, `ml` with explicit density, `pieces` with explicit `gramsPerPiece`).
- Natural-Language Recipe Helper (`"250 g paneer, 150 g cooked rice, 30 g onion, 5 g oil"`) with ambiguity detection and mandatory owner confirmation.
- Controlled Recipe Approval State Machine: `DRAFT → CALCULATED → PENDING_REVIEW → APPROVED → PUBLISHED`, with automatic approval invalidation on recipe edits.
- Student Meal Discovery with search, min/max budget, dietary filters (including strict Vegan validation), and sorting (`protein_per_100`, `price_asc`, `protein_desc`, `calories_asc`, `fibre_desc`).
- Same-restaurant Boost Add-ons with live combined price & protein previews (no double-counting).
- Persistent Shopping Cart with single-restaurant confirmation dialogs.
- Dual Food Service Architecture (`MockFoodService` default + `SwiggyFoodService` via `@modelcontextprotocol/sdk` + OAuth 2.1 PKCE).
- Demo Mode banner, Integration Activity panel, and one-click Reset Demo.

## 4. Technology Stack

- **Frontend**: React 19, TypeScript, Vite, React Router DOM, Tailwind CSS v4, Lucide React
- **Backend**: Node.js, Express.js, TypeScript, Zod validation, centralized error handling
- **Persistence**: Atomic JSON file persistence (`IDataStore` abstraction ready for PostgreSQL/MongoDB)
- **External Integration**: Official Swiggy Food MCP (`@modelcontextprotocol/sdk`, Streamable HTTP, OAuth 2.1 + PKCE)
- **Testing**: Vitest, Supertest, React Testing Library, JSDOM

## 5. Architecture & Folder Structure

```text
NutriLens/
├── client/                  # React + Vite frontend
│   ├── public/images/       # Custom SVG food illustrations
│   └── src/
│       ├── components/      # Reusable UI, layout, meals, nutrition, owner, cart
│       ├── context/         # Global cart, integration mode & toast state
│       ├── pages/           # All 11 application routes + error boundary
│       ├── services/        # Typed REST API client
│       └── utils/           # Display rounding & formatting
├── server/                  # Node.js + Express backend
│   └── src/
│       ├── config/          # Environment configuration
│       ├── data/seeds/      # Fictional sample eateries & meals generator
│       ├── integrations/swiggy/ # OAuth 2.1 PKCE, MCP client, normalizer
│       ├── middleware/      # Centralized error handler
│       ├── nutrition/       # ingredients.json, calculator.ts, recipeParser.ts
│       ├── repositories/    # IDataStore & JSON persistence
│       ├── routes/          # Express REST endpoints
│       ├── services/        # MockFoodService, SwiggyFoodService, RecipeService
│       └── validators/      # Zod request schemas
├── shared/                  # Shared TypeScript interfaces (@nutrilens/shared)
├── tests/                   # Unit, integration, and frontend component tests
├── docs/                    # Architecture, API, Nutrition, and Swiggy docs
├── .env.example             # Environment variable placeholders
└── package.json             # Workspace scripts
```

## 6. Prerequisites & Installation

- **Node.js**: v20+ (verified on v22.17.1)
- **npm**: v10+

```powershell
npm install
```

## 7. Environment Configuration

Copy `.env.example` to `.env` if you wish to customize ports or Swiggy OAuth settings (not required for default Demo/Mock mode):

```powershell
Copy-Item .env.example .env
```

Never commit `.env` or real OAuth tokens.

## 8. Running the Application (Windows PowerShell)

Start both backend and frontend concurrently from the root directory:

```powershell
npm run dev
```

- **Frontend URL**: `http://localhost:5173`
- **Backend API URL**: `http://localhost:3001/api`

Other workspace commands:
- `npm run dev:server` — Backend only
- `npm run dev:client` — Frontend only
- `npm run build` — Build `shared`, `server`, and `client`
- `npm run lint` — TypeScript typecheck across all workspaces
- `npm test` — Run all Vitest unit, API integration, and React component tests

## 9. API Documentation

See [docs/api-documentation.md](docs/api-documentation.md) for full request/response contracts across Restaurants, Ingredients, Meals, Recipes, Boost, Cart, Integration Activity, and Swiggy MCP routes.

## 10. Nutrition Calculation Methodology & Limitations

See [docs/nutrition-methodology.md](docs/nutrition-methodology.md).

- **Formula**: `(grams / 100) × nutrient_per_100g`, divided by `servings`.
- **Data Limitations**: All seeded ingredients in `ingredients.json` are explicitly labeled `dataStatus: "sample"`. NutriLens does not claim sample values are verified against ICMR-NIN IFCT 2017 unless independently checked.
- **No Guessing**: Zero servings, missing nutrition values, undefined `ml` densities, or `pieces` without `gramsPerPiece` block approval.

## 11. Recipe Approval Workflow

`DRAFT → CALCULATED → PENDING_REVIEW → APPROVED → PUBLISHED`

Editing ingredients, quantities, units, or servings invalidates previous approval and hides nutrition from students until the owner re-reviews and re-approves. Owner approval confirms recipe accuracy; it is not laboratory verification.

## 12. Protein-per-₹100 Methodology

$$\text{Protein per ₹100} = \left(\frac{\text{Protein per serving (g)}}{\text{Menu price (₹)}}\right) \times 100$$

Calculated strictly before delivery charges or fees, and only displayed for approved, complete dishes with price > 0.

## 13. Boost Functionality

Boost items (e.g., Boiled Egg, Extra Paneer, Curd Cup, Sprouts, Chickpeas) belong to the same restaurant as the selected meal. Students explicitly opt in and see updated protein, calories, and cart totals without double-counting.

## 14. Mock Service & Swiggy Food MCP Integration

See [docs/swiggy-integration.md](docs/swiggy-integration.md).

- **Mock Mode (Default)**: Uses `MockFoodService` with two fictional eateries (`Campus Kitchen`, `Green Bowl Cafe`), six sample dishes, and sample Boost items.
- **Swiggy Mode**: Uses `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) against `https://mcp.swiggy.com/food` with OAuth 2.1 + PKCE + Dynamic Client Registration (`/auth/register`).
- **OAuth & Credentials**: Uses Swiggy's browser phone+OTP OAuth consent flow (`/auth/authorize`). If a custom redirect URI is needed outside localhost, register with Swiggy Builders (`builders@swiggy.in`).
- **Safety Guardrails**: `place_food_order` is explicitly blocked. Live Swiggy items never display sample nutrition unless matched to a verified restaurant recipe.

## 15. Security Notes

- OAuth tokens, PKCE `code_verifier`, and `state` stay strictly server-side.
- Prototype JSON persistence and owner portal switching are for local demonstration and not multi-tenant production auth.

## 16. Pilot Concept & Illustrative Scenario

- **Proposed Pilot (Hypotheses)**: 1 campus · 3 eateries · 10 dishes/eatery · 4 weeks. Measures to test: approved dishes, student discovery usage, protein-per-₹100 sorting usage, Boost selection, repeat use, and eatery participation.
- **Illustrative Boost Arithmetic (Not a Forecast)**: If 10% of 500 orders add a ₹25 Boost item, that equals `50 × ₹25 = ₹1,250` additional order value.

## 17. Two-Minute Demonstration Script

1. **Problem (0:00–0:20)**: Open `/` (`HomePage`). Explain that students eating at campus messes/canteens don't know meal macros or protein per rupee, and small eateries lack lab software.
2. **Owner Workflow & Nutrition Engine (0:20–0:55)**: Click **"Owner Portal"** (`/owner`), show Campus Kitchen counts, open **"New Dish Recipe"** (`/owner/recipe/new`), paste `"150 g paneer, 100 g cooked rice, 5 g oil"`, confirm parsed ingredients, save & review on `/owner/review/:id`, inspect ingredient breakdown, check confirmation, **Approve** & **Publish**.
3. **Student Discovery & Protein per ₹100 (0:55–1:25)**: Open **"Explore Meals"** (`/meals`), filter by budget (e.g. Max ₹100) and diet, sort by **Protein per ₹100**, highlight the `g / ₹100 (before fees)` badge.
4. **Boost & Persistent Cart (1:25–1:45)**: Open a meal (`/meal/:id`), toggle a **Boost** add-on (e.g. Boiled Egg), watch protein and price update live, click **Add to Cart**, open `/cart`, adjust quantity, refresh the page to prove JSON persistence.
5. **Swiggy MCP Integration (1:45–2:00)**: Click **Integration Status** in the banner to show `MockFoodService` vs. `SwiggyFoodService` (OAuth 2.1 PKCE, `place_food_order` disabled, strict nutrition matching).

## 18. Known Limitations & Future Improvements

- Replace JSON file store with PostgreSQL/MongoDB via `IDataStore` for multi-user concurrency.
- Add owner authentication (JWT/session) and multi-eatery RBAC.
- Verify and cite all ingredient entries directly against ICMR-NIN IFCT 2017 tables.
