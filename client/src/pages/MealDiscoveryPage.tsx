import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  DietaryType,
  MealCategory,
  MenuItem,
  SwiggyAddress,
  SwiggyMenuItemSummary,
  SwiggyRestaurantSummary,
} from '@nutrilens/shared';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  ExternalLink,
  Filter,
  Lock,
  Search,
  ShieldAlert,
  Sparkles,
  Terminal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/common/StateViews';
import { MealCard } from '../components/meals/MealCard';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatINR } from '../utils/format';

const CATEGORIES: Array<MealCategory | 'All'> = [
  'All',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snacks',
  'Beverages',
  'Add-ons',
];

const DIETARY_OPTIONS: Array<DietaryType | 'All'> = [
  'All',
  'Vegetarian',
  'Vegan',
  'Egg',
  'Non-vegetarian',
];

const BUDGET_PRESETS = [
  { label: 'All Budgets', max: '' },
  { label: 'Under ₹60', max: '60' },
  { label: 'Under ₹80', max: '80' },
  { label: 'Under ₹100', max: '100' },
];

export function MealDiscoveryPage() {
  const { mode, swiggyStatus, switchMode, refreshIntegration, addToast } = useApp();
  const [searchParams] = useSearchParams();

  const [meals, setMeals] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [dietaryType, setDietaryType] = useState<DietaryType | 'All'>('All');
  const [category, setCategory] = useState<MealCategory | 'All'>('All');
  const [nutritionOnly, setNutritionOnly] = useState(false);
  const [sortBy, setSortBy] = useState('protein_per_100');

  // Swiggy live explorer state
  const [swiggyQuery, setSwiggyQuery] = useState('biryani');
  const [swiggyVegOnly, setSwiggyVegOnly] = useState(false);
  const [swiggyAddresses, setSwiggyAddresses] = useState<SwiggyAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [swiggyRestaurants, setSwiggyRestaurants] = useState<SwiggyRestaurantSummary[]>([]);
  const [swiggyMenuItems, setSwiggyMenuItems] = useState<SwiggyMenuItemSummary[]>([]);
  const [swiggyCartPreview, setSwiggyCartPreview] = useState<unknown>(null);
  const [swiggyLoading, setSwiggyLoading] = useState(false);
  const [swiggyError, setSwiggyError] = useState<string | null>(null);

  useEffect(() => {
    const authStatus = searchParams.get('swiggy_auth');
    if (authStatus === 'success') {
      addToast('success', 'Authenticated with Swiggy Food MCP.');
      void refreshIntegration();
    } else if (authStatus === 'error') {
      addToast(
        'error',
        `Swiggy authentication failed: ${searchParams.get('reason') || 'cancelled'}`
      );
    }
  }, [searchParams, addToast, refreshIntegration]);

  const fetchMeals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listMeals({
        search,
        minPrice,
        maxPrice,
        dietaryType,
        category,
        nutritionOnly,
        sortBy,
      });
      setMeals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load meals.');
    } finally {
      setLoading(false);
    }
  }, [search, minPrice, maxPrice, dietaryType, category, nutritionOnly, sortBy]);

  useEffect(() => {
    if (mode === 'mock') {
      void fetchMeals();
    }
  }, [mode, fetchMeals]);

  const handleStartSwiggyAuth = async () => {
    try {
      const { authorizationUrl } = await api.startSwiggyAuth();
      window.location.href = authorizationUrl;
    } catch (err) {
      addToast(
        'error',
        err instanceof Error ? err.message : 'Could not initiate Swiggy OAuth flow.'
      );
    }
  };

  const handleDisconnectSwiggy = async () => {
    try {
      await api.disconnectSwiggy();
      await refreshIntegration();
      setSwiggyRestaurants([]);
      setSwiggyMenuItems([]);
      setSwiggyCartPreview(null);
      addToast('info', 'Disconnected from Swiggy MCP.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to disconnect.');
    }
  };

  const handleDiscoverTools = async () => {
    setSwiggyLoading(true);
    setSwiggyError(null);
    try {
      const tools = await api.discoverSwiggyTools();
      await refreshIntegration();
      addToast('success', `Discovered ${tools.length} live Swiggy MCP tools.`);
    } catch (err) {
      setSwiggyError(err instanceof Error ? err.message : 'Tool discovery failed.');
    } finally {
      setSwiggyLoading(false);
    }
  };

  const handleSwiggySearch = async () => {
    setSwiggyLoading(true);
    setSwiggyError(null);
    try {
      const [rests, items] = await Promise.all([
        api.searchSwiggyRestaurants(swiggyQuery, selectedAddressId || undefined),
        api.getSwiggyMenu({
          q: swiggyQuery,
          addressId: selectedAddressId || undefined,
          vegOnly: swiggyVegOnly,
        }),
      ]);
      setSwiggyRestaurants(rests);
      setSwiggyMenuItems(items);
      await refreshIntegration();
    } catch (err) {
      setSwiggyError(err instanceof Error ? err.message : 'Swiggy search failed.');
    } finally {
      setSwiggyLoading(false);
    }
  };

  const handleLoadRestaurantMenu = async (restaurant: SwiggyRestaurantSummary) => {
    setSwiggyLoading(true);
    setSwiggyError(null);
    try {
      const items = await api.getSwiggyMenu({
        restaurantId: restaurant.restaurantId,
        addressId: selectedAddressId || undefined,
      });
      setSwiggyMenuItems(items);
      await refreshIntegration();
    } catch (err) {
      setSwiggyError(err instanceof Error ? err.message : 'Failed to fetch restaurant menu.');
    } finally {
      setSwiggyLoading(false);
    }
  };

  const loadSwiggyAddresses = async () => {
    setSwiggyError(null);
    try {
      const addrs = await api.getSwiggyAddresses();
      setSwiggyAddresses(addrs);
      if (addrs[0]) setSelectedAddressId(addrs[0].addressId);
      addToast('success', `Loaded ${addrs.length} saved Swiggy address(es).`);
    } catch (err) {
      setSwiggyError(err instanceof Error ? err.message : 'Failed to load Swiggy addresses.');
    }
  };

  const handleFetchSwiggyCart = async () => {
    if (!selectedAddressId) {
      setSwiggyError('Load and select a saved address first to query get_food_cart.');
      return;
    }
    setSwiggyError(null);
    try {
      const cartData = await api.getSwiggyCart(selectedAddressId);
      setSwiggyCartPreview(cartData);
    } catch (err) {
      setSwiggyError(err instanceof Error ? err.message : 'Failed to load live Swiggy cart.');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setDietaryType('All');
    setCategory('All');
    setNutritionOnly(false);
    setSortBy('protein_per_100');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1C1C28] sm:text-3xl">
            Explore Campus Meals
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Compare calories, macros, and protein per ₹100 (before fees) across campus eateries.
          </p>
        </div>

        {/* Food Service Mode Toggle */}
        <div className="inline-flex rounded-xl border border-[#E5E0D8] bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => void switchMode('mock')}
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
              mode === 'mock'
                ? 'bg-[#F26B1D] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#1C1C28]'
            }`}
          >
            Sample Campus Data
          </button>
          <button
            type="button"
            onClick={() => void switchMode('swiggy')}
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-bold transition-colors ${
              mode === 'swiggy'
                ? 'bg-[#F26B1D] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#1C1C28]'
            }`}
          >
            Live Swiggy MCP
          </button>
        </div>
      </div>

      {/* Swiggy MCP Live Mode View */}
      {mode === 'swiggy' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {swiggyStatus?.connected ? (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                    <Wifi className="h-5 w-5" />
                  </div>
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF4EC] text-[#F26B1D]">
                    <WifiOff className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-[#1C1C28]">
                      Swiggy Food MCP Server
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        swiggyStatus?.connected
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {swiggyStatus?.connected ? 'Connected (OAuth 2.1)' : 'Authentication Required'}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    Endpoint: <code>{swiggyStatus?.mcpUrl || 'https://mcp.swiggy.com/food'}</code> ·
                    OAuth Issuer: <code>{swiggyStatus?.oauthIssuer || 'https://mcp.swiggy.com/auth'}</code>
                  </p>
                  <p className="text-sm text-[#475569] mt-2">
                    {swiggyStatus?.connected
                      ? 'Authenticated via OAuth 2.1 + PKCE (S256). Live Swiggy items only show nutrition when matched to a verified restaurant recipe.'
                      : 'Swiggy Food MCP uses OAuth 2.1 with PKCE and Dynamic Client Registration (/auth/register). Sign in with your Swiggy account via phone + OTP, or switch back to Sample Campus Data.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {swiggyStatus?.connected ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDiscoverTools()}
                      className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-4 py-2 text-xs font-bold text-[#1C1C28] hover:border-[#F26B1D]"
                    >
                      Refresh MCP Tools
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadSwiggyAddresses()}
                      className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-4 py-2 text-xs font-bold text-[#1C1C28] hover:border-[#F26B1D]"
                    >
                      Load Addresses
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleFetchSwiggyCart()}
                      className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-4 py-2 text-xs font-bold text-[#1C1C28] hover:border-[#F26B1D]"
                    >
                      View Swiggy Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDisconnectSwiggy()}
                      className="min-h-[44px] rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700"
                    >
                      Disconnect
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleStartSwiggyAuth()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F26B1D] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#D9580E]"
                    >
                      Connect Swiggy (OAuth 2.1 PKCE)
                      <ExternalLink className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void switchMode('mock')}
                      className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1C28] hover:border-[#F26B1D]"
                    >
                      Use Sample Data
                    </button>
                  </>
                )}
              </div>
            </div>

            {!swiggyStatus?.connected && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                <Lock className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                <div>
                  <strong>OAuth Redirect Note:</strong> Swiggy&apos;s OAuth allowlist permits{' '}
                  <code>http://localhost</code> callbacks for local development (configured:{' '}
                  <code>{swiggyStatus?.redirectUri}</code>). Tokens remain strictly on the
                  server and are never stored in browser storage.
                </div>
              </div>
            )}

            {swiggyStatus?.connected && (
              <div className="pt-4 border-t border-[#E5E0D8] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                {swiggyAddresses.length > 0 && (
                  <select
                    aria-label="Swiggy saved address"
                    value={selectedAddressId}
                    onChange={(e) => setSelectedAddressId(e.target.value)}
                    className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
                  >
                    {swiggyAddresses.map((a) => (
                      <option key={a.addressId} value={a.addressId}>
                        {a.label || a.area || a.addressId}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={swiggyQuery}
                  onChange={(e) => setSwiggyQuery(e.target.value)}
                  placeholder="Search Swiggy restaurants or dishes..."
                  className="flex-1 min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm"
                />
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1C28] px-2">
                  <input
                    type="checkbox"
                    checked={swiggyVegOnly}
                    onChange={(e) => setSwiggyVegOnly(e.target.checked)}
                    className="h-4 w-4 accent-[#15803D]"
                  />
                  Veg Only
                </label>
                <button
                  type="button"
                  onClick={() => void handleSwiggySearch()}
                  disabled={swiggyLoading}
                  className="min-h-[44px] rounded-xl bg-[#1C1C28] px-5 py-2 text-sm font-bold text-white hover:bg-[#313144]"
                >
                  {swiggyLoading ? 'Searching...' : 'Search Live Swiggy'}
                </button>
              </div>
            )}
          </div>

          {swiggyError && <ErrorState message={swiggyError} />}

          {/* Swiggy MCP Tool Catalog & Safety Guardrails */}
          {swiggyStatus?.supportedToolsCatalog && (
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-[#F26B1D]" />
                  <h3 className="text-sm font-extrabold text-[#1C1C28]">
                    Swiggy Food MCP Tool Contracts &amp; Safety Guardrails
                  </h3>
                </div>
                <span className="text-xs text-[#64748B]">
                  SDK: <code>@modelcontextprotocol/sdk</code> (Streamable HTTP)
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {swiggyStatus.supportedToolsCatalog.map((tool) => (
                  <div
                    key={tool.name}
                    className={`rounded-xl border p-3 text-xs ${
                      tool.enabled
                        ? 'border-[#E5E0D8] bg-[#FAF8F5]'
                        : 'border-red-200 bg-red-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <code className="font-bold text-[#1C1C28]">{tool.name}</code>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          tool.enabled
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {tool.enabled ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <ShieldAlert className="h-3 w-3" />
                        )}
                        {tool.enabled ? tool.stage : 'BLOCKED'}
                      </span>
                    </div>
                    <p className="mt-1 text-[#475569]">{tool.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {swiggyCartPreview !== null && (
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-[#1C1C28] mb-2">
                Live Swiggy Cart (`get_food_cart`)
              </h3>
              <pre className="max-h-60 overflow-auto rounded-xl bg-[#1C1C28] p-3 text-xs text-stone-100">
                {JSON.stringify(swiggyCartPreview, null, 2)}
              </pre>
            </div>
          )}

          {swiggyRestaurants.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-[#1C1C28]">
                Live Swiggy Restaurants ({swiggyRestaurants.length})
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {swiggyRestaurants.map((r) => (
                  <div
                    key={r.restaurantId}
                    className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-[#1C1C28]">{r.name}</h4>
                        {r.rating && (
                          <span className="text-xs font-bold text-[#15803D]">★ {r.rating}</span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">
                        {r.cuisines.join(', ')} {r.area ? `· ${r.area}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleLoadRestaurantMenu(r)}
                      className="min-h-[40px] shrink-0 rounded-xl bg-[#FFF4EC] px-3 py-1.5 text-xs font-bold text-[#F26B1D] hover:bg-orange-100"
                    >
                      View Menu
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {swiggyMenuItems.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-[#1C1C28]">
                Live Swiggy Menu Results ({swiggyMenuItems.length})
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {swiggyMenuItems.map((item) => (
                  <div
                    key={`${item.restaurantId}-${item.menuItemId}`}
                    className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#B44406]">
                          LIVE SWIGGY DATA
                        </span>
                        <h4 className="mt-1 font-bold text-[#1C1C28]">{item.name}</h4>
                        <p className="text-xs text-[#64748B]">{item.restaurantName}</p>
                      </div>
                      <span className="font-extrabold text-[#1C1C28]">
                        {formatINR(item.price)}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-2 text-xs text-[#475569] line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    <div className="mt-3 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] p-2.5 text-xs text-[#475569]">
                      <AlertCircle className="inline h-3.5 w-3.5 mr-1 text-[#64748B]" />
                      {item.nutritionMessage}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Sample / Mock Student Meal Discovery */
        <>
          {/* Filter Bar */}
          <section
            aria-label="Search and filter meals"
            className="mb-6 rounded-2xl border border-[#E5E0D8] bg-white p-4 sm:p-5 shadow-xs space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="search"
                  aria-label="Search meals by dish, restaurant, ingredient, or category"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search dish, restaurant, or ingredient (e.g. paneer, sprouts)..."
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] pl-10 pr-3.5 py-2 text-sm text-[#1C1C28]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 md:col-span-3">
                <input
                  type="number"
                  aria-label="Minimum budget in rupees"
                  min="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min ₹"
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  aria-label="Maximum budget in rupees"
                  min="0"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max ₹"
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>

              <div className="md:col-span-4 flex items-center gap-2">
                <ArrowUpDown className="h-4 w-4 shrink-0 text-[#64748B]" />
                <select
                  aria-label="Sort meals"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm font-semibold text-[#1C1C28]"
                >
                  <option value="protein_per_100">Protein per ₹100 — Highest First</option>
                  <option value="price_asc">Lowest Price First</option>
                  <option value="protein_desc">Highest Protein per Serving</option>
                  <option value="calories_asc">Lowest Calories First</option>
                  <option value="fibre_desc">Highest Fibre First</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E0D8]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B]">
                  <Filter className="h-3.5 w-3.5" />
                  Diet:
                </span>
                {DIETARY_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietaryType(d)}
                    className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      dietaryType === d
                        ? 'bg-[#1C1C28] text-white'
                        : 'bg-[#FAF8F5] text-[#475569] border border-[#E5E0D8] hover:border-[#F26B1D]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {BUDGET_PRESETS.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice(b.max);
                    }}
                    className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      maxPrice === b.max && minPrice === ''
                        ? 'bg-[#FFF4EC] text-[#B44406] border border-[#F26B1D]'
                        : 'bg-[#FAF8F5] text-[#475569] border border-[#E5E0D8] hover:border-[#F26B1D]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E0D8]">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MealCategory | 'All')}
                  className="min-h-[40px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1C1C28]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c === 'All' ? 'All Categories' : c}
                    </option>
                  ))}
                </select>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1C28] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nutritionOnly}
                    onChange={(e) => setNutritionOnly(e.target.checked)}
                    className="h-4 w-4 accent-[#F26B1D]"
                  />
                  Approved nutrition only
                </label>
              </div>

              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-bold text-[#F26B1D] hover:underline"
              >
                Reset Filters
              </button>
            </div>
          </section>

          {/* Results Summary */}
          <div className="mb-4 flex items-center justify-between text-xs text-[#64748B]">
            <span>
              Showing <strong className="text-[#1C1C28]">{meals.length}</strong> campus meal
              {meals.length === 1 ? '' : 's'}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
              <Sparkles className="h-3.5 w-3.5" />
              Protein per ₹100 calculated before delivery fees
            </span>
          </div>

          {loading ? (
            <LoadingSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void fetchMeals()} />
          ) : meals.length === 0 ? (
            <EmptyState
              title="No meals found"
              message="No meals found. Try changing your filters or budget range."
              action={
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[44px] rounded-xl bg-[#F26B1D] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {meals.map((meal) => (
                <MealCard key={meal.id} meal={meal} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
