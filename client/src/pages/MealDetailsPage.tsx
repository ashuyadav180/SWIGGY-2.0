import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { BoostItem, Ingredient, MenuItem, Recipe } from '@nutrilens/shared';
import {
  ArrowLeft,
  Info,
  ShoppingBag,
  Store,
  Zap,
} from 'lucide-react';
import { ErrorState, LoadingSkeleton } from '../components/common/StateViews';
import { BoostCard } from '../components/meals/BoostCard';
import { DietaryBadge } from '../components/nutrition/ApprovalStatusBadge';
import { NutritionCard } from '../components/nutrition/NutritionCard';
import { ProteinPer100Badge } from '../components/nutrition/ProteinPer100Badge';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatINR, roundDisplay } from '../utils/format';

export function MealDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useApp();

  const [meal, setMeal] = useState<MenuItem | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [ingredientsMap, setIngredientsMap] = useState<Map<string, Ingredient>>(new Map());
  const [boosts, setBoosts] = useState<BoostItem[]>([]);
  const [selectedBoostIds, setSelectedBoostIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [mealData, allIngs] = await Promise.all([
          api.getMeal(id),
          api.listIngredients(),
        ]);
        if (cancelled) return;

        setMeal(mealData);
        setIngredientsMap(new Map(allIngs.map((i) => [i.id, i])));

        const [boostData, recipeData] = await Promise.all([
          api.listRestaurantBoosts(mealData.restaurantId),
          mealData.recipeId ? api.getRecipe(mealData.recipeId).catch(() => null) : Promise.resolve(null),
        ]);
        if (cancelled) return;

        setBoosts(boostData);
        setRecipe(recipeData);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load meal details.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <LoadingSkeleton count={2} />
      </div>
    );
  }

  if (error || !meal) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState
          title="Meal unavailable"
          message={error || 'This meal could not be found.'}
          onRetry={() => navigate('/meals')}
        />
      </div>
    );
  }

  const hasApprovedNutrition = Boolean(meal.nutrition?.isApproved && meal.nutrition?.isComplete);
  const selectedBoosts = boosts.filter((b) => selectedBoostIds.includes(b.id));
  const boostPricePerMeal = selectedBoosts.reduce((s, b) => s + b.price, 0);
  const combinedUnitPrice = meal.price + boostPricePerMeal;
  const combinedTotalPrice = combinedUnitPrice * quantity;

  const baseProtein = meal.nutrition?.perServing.protein ?? 0;
  const baseCalories = meal.nutrition?.perServing.calories ?? 0;
  const boostProtein = selectedBoosts.reduce(
    (s, b) => s + (b.nutrition?.isComplete ? b.nutrition.perServing.protein : 0),
    0
  );
  const boostCalories = selectedBoosts.reduce(
    (s, b) => s + (b.nutrition?.isComplete ? b.nutrition.perServing.calories : 0),
    0
  );

  const combinedProteinPerServing = baseProtein + boostProtein;
  const combinedCaloriesPerServing = baseCalories + boostCalories;
  const allBoostNutritionComplete = selectedBoosts.every((b) => b.nutrition?.isComplete);

  const toggleBoost = (boostId: string) => {
    setSelectedBoostIds((prev) =>
      prev.includes(boostId) ? prev.filter((x) => x !== boostId) : [...prev, boostId]
    );
  };

  const handleAddToCart = async () => {
    setAdding(true);
    await addToCart({
      itemId: meal.id,
      quantity,
      boostSelections: selectedBoostIds.map((boostId) => ({ boostId, quantity: 1 })),
    });
    setAdding(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/meals"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#475569] hover:text-[#F26B1D] mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Meals
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Image, Details, Ingredients */}
        <div className="lg:col-span-7 space-y-6">
          <div className="overflow-hidden rounded-3xl border border-[#E5E0D8] bg-white shadow-sm">
            <div className="relative h-64 sm:h-80 bg-stone-100">
              <img
                src={meal.image || '/images/paneer-rice-bowl.jpg'}
                alt={meal.name}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />
              <div className="absolute top-4 left-4 flex gap-2">
                <DietaryBadge type={meal.dietaryType} />
                {meal.isSampleData && (
                  <span className="rounded-full bg-[#1C1C28]/85 px-3 py-0.5 text-xs font-semibold text-white">
                    Sample Data
                  </span>
                )}
              </div>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium text-[#64748B]">
                    <Store className="h-4 w-4 text-[#F26B1D]" />
                    <span>{meal.restaurantName}</span>
                    <span>·</span>
                    <span>{meal.category}</span>
                  </div>
                  <h1 className="mt-1.5 text-2xl font-extrabold text-[#1C1C28] sm:text-3xl">
                    {meal.name}
                  </h1>
                </div>
                <div className="text-2xl font-extrabold text-[#1C1C28]">
                  {formatINR(meal.price)}
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                {meal.description || 'Freshly prepared campus meal.'}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {hasApprovedNutrition ? (
                  <ProteinPer100Badge value={meal.nutrition?.proteinPer100Rupees} />
                ) : (
                  <span className="rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-semibold text-[#64748B]">
                    Nutrition data is not available for this dish.
                  </span>
                )}
                {recipe && (
                  <span className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#475569]">
                    Recipe yields {recipe.servings} serving{recipe.servings === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <NutritionCard
            nutrition={meal.nutrition?.perServing ?? null}
            isApproved={hasApprovedNutrition}
            estimationLabel={meal.nutrition?.estimationLabel}
            dataSourceLabel={meal.nutrition?.dataSourceLabel}
          />

          {/* Ingredients */}
          {recipe && hasApprovedNutrition && (
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#1C1C28] mb-3">
                Declared Recipe Ingredients (Total Batch)
              </h2>
              <ul className="divide-y divide-[#E5E0D8] text-sm">
                {recipe.ingredients.map((ri, idx) => {
                  const ing = ingredientsMap.get(ri.ingredientId);
                  return (
                    <li key={idx} className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-[#1C1C28]">
                        {ing?.name || ri.ingredientName || ri.ingredientId}
                      </span>
                      <span className="text-xs font-semibold text-[#64748B]">
                        {ri.quantity} {ri.unit}
                        {ri.unit === 'pieces' && ri.gramsPerPiece
                          ? ` (${ri.gramsPerPiece} g/pc)`
                          : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Mandatory Estimation Disclaimer */}
          <div className="flex items-start gap-3 rounded-2xl border border-[#E5E0D8] bg-white p-4 text-xs leading-relaxed text-[#475569]">
            <Info className="h-4 w-4 shrink-0 text-[#F26B1D] mt-0.5" />
            <p>
              Nutrition values are estimates calculated from the restaurant&apos;s declared
              recipe and food-composition data. Actual nutrition may vary with ingredient
              brands, preparation methods, and portion sizes.
            </p>
          </div>
        </div>

        {/* Right: Boost Your Meal & Add to Cart */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl border border-[#E5E0D8] bg-white p-6 shadow-sm sticky top-24 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4EC] text-[#F26B1D]">
                  <Zap className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[#1C1C28]">Boost your meal</h2>
                  <p className="text-xs text-[#64748B]">
                    Optional add-ons from {meal.restaurantName}
                  </p>
                </div>
              </div>
            </div>

            {boosts.length === 0 ? (
              <p className="rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] p-4 text-xs text-[#64748B]">
                No approved Boost add-ons are currently offered by this eatery.
              </p>
            ) : (
              <div className="space-y-3">
                {boosts.map((boost) => (
                  <BoostCard
                    key={boost.id}
                    boost={boost}
                    selectedQuantity={selectedBoostIds.includes(boost.id) ? 1 : 0}
                    onToggle={() => toggleBoost(boost.id)}
                  />
                ))}
              </div>
            )}

            {/* Updated Summary */}
            <div className="rounded-2xl bg-[#FAF8F5] border border-[#E5E0D8] p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#475569]">Base meal price</span>
                <span className="font-semibold">{formatINR(meal.price)}</span>
              </div>
              {selectedBoosts.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#475569]">
                    Selected Boost ({selectedBoosts.length})
                  </span>
                  <span className="font-semibold text-[#F26B1D]">
                    +{formatINR(boostPricePerMeal)}
                  </span>
                </div>
              )}

              {hasApprovedNutrition ? (
                <div className="border-t border-[#E5E0D8] pt-2 mt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#166534] font-semibold">
                      Updated Protein / meal
                    </span>
                    <span className="font-extrabold text-[#15803D]">
                      {roundDisplay(combinedProteinPerServing, 1)} g
                      {boostProtein > 0 && (
                        <span className="ml-1 font-normal">
                          (+{roundDisplay(boostProtein, 1)}g Boost)
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#64748B]">Updated Calories / meal</span>
                    <span className="font-bold text-[#1C1C28]">
                      {roundDisplay(combinedCaloriesPerServing, 0)} kcal
                    </span>
                  </div>
                  {!allBoostNutritionComplete && (
                    <p className="text-[11px] text-amber-700 pt-1">
                      One or more selected Boost items have incomplete nutrition data.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#64748B] pt-1 border-t border-[#E5E0D8]">
                  Combined meal nutrition unavailable until base dish recipe is approved.
                </p>
              )}
            </div>

            {/* Quantity & Add to Cart */}
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-[#E5E0D8] bg-[#FAF8F5]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="h-12 w-11 text-lg font-bold hover:bg-stone-200 rounded-l-xl"
                >
                  −
                </button>
                <span className="min-w-[32px] text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="h-12 w-11 text-lg font-bold hover:bg-stone-200 rounded-r-xl"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleAddToCart()}
                disabled={adding}
                className="flex-1 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F26B1D] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#D9580E] disabled:opacity-60 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                {adding
                  ? 'Adding...'
                  : `Add to Cart · ${formatINR(combinedTotalPrice)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
