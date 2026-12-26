import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MenuItem } from '@nutrilens/shared';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChefHat,
  Scale,
  ShieldCheck,
  Sparkles,
  Utensils,
  Zap,
} from 'lucide-react';
import { MealCard } from '../components/meals/MealCard';
import { ErrorState, LoadingSkeleton } from '../components/common/StateViews';
import { DietaryBadge } from '../components/nutrition/ApprovalStatusBadge';
import { api } from '../services/api';
import { formatINR, roundDisplay } from '../utils/format';

export function HomePage() {
  const [featuredMeals, setFeaturedMeals] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMeals = async () => {
    setLoading(true);
    setError(null);
    try {
      const meals = await api.listMeals({ sortBy: 'protein_per_100' });
      setFeaturedMeals(meals);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample meals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMeals();
  }, []);

  const previewComparison = featuredMeals
    .filter((m) => m.nutrition?.isApproved && m.nutrition?.isComplete)
    .slice(0, 4);

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E5E0D8] bg-gradient-to-br from-[#FFF4EC] via-[#FAF8F5] to-[#F0FDF4]/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#B44406] shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#F26B1D]" />
                Recipe-Based Nutrition &amp; Swiggy MCP Ready
              </div>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1C1C28] sm:text-5xl lg:leading-[1.1]">
                Know what&apos;s in your meal, and what you get for your money.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg">
                Discover affordable campus meals, compare nutrition, and make smarter food
                choices. Built for local messes, canteens, and small eateries with transparent
                recipe estimates and protein per ₹100 rankings.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/meals"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#F26B1D] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#D9580E] transition-colors"
                >
                  Explore Meals
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/owner"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D6CFC4] bg-white px-6 py-3 text-sm font-bold text-[#1C1C28] hover:border-[#F26B1D] hover:text-[#F26B1D] transition-colors"
                >
                  <ChefHat className="h-4 w-4" />
                  Restaurant Owner? Add Your Menu
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#E5E0D8] pt-6 max-w-lg">
                <div>
                  <div className="text-xl font-extrabold text-[#1C1C28]">Recipe-First</div>
                  <div className="text-xs text-[#64748B]">No image guessing</div>
                </div>
                <div>
                  <div className="text-xl font-extrabold text-[#15803D]">g / ₹100</div>
                  <div className="text-xs text-[#64748B]">Value before fees</div>
                </div>
                <div>
                  <div className="text-xl font-extrabold text-[#F26B1D]">Swiggy MCP</div>
                  <div className="text-xs text-[#64748B]">OAuth 2.1 PKCE ready</div>
                </div>
              </div>
            </div>

            {/* Hero Showcase Card with Meal Photography */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3.5">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Top Protein Value Leaderboard
                    </span>
                    <div className="text-sm font-extrabold text-[#1C1C28]">
                      Ranked by Protein per ₹100 (Before Fees)
                    </div>
                  </div>
                  <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
                    Sample Data
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {previewComparison.length > 0 ? (
                    previewComparison.slice(0, 3).map((meal, idx) => (
                      <Link
                        key={meal.id}
                        to={`/meal/${meal.id}`}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E5E0D8] bg-[#FAF8F5] p-3 hover:border-[#F26B1D] hover:bg-white transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1C1C28] text-xs font-bold text-white">
                            {idx + 1}
                          </span>
                          <img
                            src={meal.image}
                            alt={meal.name}
                            className="h-14 w-16 shrink-0 rounded-xl object-cover border border-[#E5E0D8]"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#1C1C28] truncate group-hover:text-[#F26B1D]">
                              {meal.name}
                            </div>
                            <div className="text-xs text-[#64748B] truncate">
                              {meal.restaurantName} · {formatINR(meal.price)}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="inline-block rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-extrabold text-[#15803D]">
                            {roundDisplay(meal.nutrition?.proteinPer100Rupees, 1)}g / ₹100
                          </div>
                          <div className="mt-1 text-[11px] font-medium text-[#64748B]">
                            {roundDisplay(meal.nutrition?.perServing.protein, 1)}g protein ·{' '}
                            {roundDisplay(meal.nutrition?.perServing.calories, 0)} kcal
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="py-8 text-center text-sm text-[#64748B]">
                      Loading sample comparison...
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between pt-2 text-[11px] text-[#64748B]">
                  <span>Estimated from restaurant recipes</span>
                  <Link to="/meals" className="font-bold text-[#F26B1D] hover:underline">
                    Compare all {featuredMeals.length} meals →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How NutriLens Works */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl font-extrabold text-[#1C1C28] sm:text-3xl">
            How NutriLens Works
          </h2>
          <p className="mt-2 text-sm text-[#64748B] sm:text-base">
            Recipe-based calculation instead of image-based guesses, reviewed by the kitchen
            owner.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF4EC] text-[#F26B1D]">
              <Calculator className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#1C1C28]">
              1. Kitchen Enters Recipe
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Small eateries enter exact ingredients, quantities, and servings. Our backend
              engine calculates macros from food-composition tables without guessing oil or
              hidden weights.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#1C1C28]">
              2. Owner Reviews &amp; Approves
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Owners inspect missing-data warnings and approve the profile before publishing.
              Any recipe edit invalidates prior approval until reviewed again.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-[#1C1C28]">
              <Scale className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#1C1C28]">
              3. Students Compare &amp; Boost
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Students filter by budget and diet, sort by protein per ₹100, and optionally add
              affordable Boost items like boiled eggs, curd, or sprouts.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Featured Sample Meals */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="inline-block rounded-full bg-orange-100 px-3 py-0.5 text-xs font-bold text-[#B44406]">
              Sample Campus Catalog
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#1C1C28]">
              Featured Sample Meals
            </h2>
          </div>
          <Link
            to="/meals"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#F26B1D] hover:text-[#D9580E]"
          >
            View All &amp; Filter
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadMeals()} />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredMeals.slice(0, 6).map((meal) => (
              <MealCard key={meal.id} meal={meal} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Side-by-Side Nutrition Comparison Preview */}
      {previewComparison.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#E5E0D8] bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-extrabold text-[#1C1C28] sm:text-2xl">
                  Nutrition &amp; Value Comparison Preview
                </h2>
                <p className="text-sm text-[#64748B]">
                  Side-by-side sample comparison across campus eateries (estimated from recipes).
                </p>
              </div>
              <Link
                to="/meals"
                className="text-xs font-bold text-[#F26B1D] hover:underline"
              >
                Open Full Explorer →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0D8] text-xs uppercase tracking-wider text-[#64748B]">
                    <th className="py-3 pr-4 font-semibold">Meal</th>
                    <th className="py-3 px-3 font-semibold">Diet</th>
                    <th className="py-3 px-3 font-semibold">Price</th>
                    <th className="py-3 px-3 font-semibold">Calories</th>
                    <th className="py-3 px-3 font-semibold">Protein</th>
                    <th className="py-3 px-3 font-semibold">Fibre</th>
                    <th className="py-3 pl-3 font-semibold text-right">Protein / ₹100</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8]">
                  {previewComparison.map((m) => (
                    <tr key={m.id} className="hover:bg-[#FAF8F5] transition-colors">
                      <td className="py-3 pr-4">
                        <Link
                          to={`/meal/${m.id}`}
                          className="flex items-center gap-3 font-bold text-[#1C1C28] hover:text-[#F26B1D]"
                        >
                          <img
                            src={m.image}
                            alt={m.name}
                            className="h-10 w-12 rounded-lg object-cover border border-[#E5E0D8]"
                          />
                          <div>
                            <div>{m.name}</div>
                            <div className="text-xs font-normal text-[#64748B]">
                              {m.restaurantName}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 px-3">
                        <DietaryBadge type={m.dietaryType} />
                      </td>
                      <td className="py-3 px-3 font-bold">{formatINR(m.price)}</td>
                      <td className="py-3 px-3">
                        {roundDisplay(m.nutrition?.perServing.calories, 0)} kcal
                      </td>
                      <td className="py-3 px-3 font-bold text-[#15803D]">
                        {roundDisplay(m.nutrition?.perServing.protein, 1)} g
                      </td>
                      <td className="py-3 px-3">
                        {roundDisplay(m.nutrition?.perServing.fibre, 1)} g
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <span className="inline-block rounded-lg bg-[#DCFCE7] px-2.5 py-1 text-xs font-extrabold text-[#15803D]">
                          {roundDisplay(m.nutrition?.proteinPer100Rupees, 1)} g
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 5 & 6. Protein per ₹100 + Boost Add-ons */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#E5E0D8] bg-white p-7 shadow-xs">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#15803D]">
              <Utensils className="h-3.5 w-3.5" />
              Protein per ₹100 — Before Fees
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-[#1C1C28]">
              Compare nutrition value for your budget
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              NutriLens computes <code>(Protein per serving ÷ Menu price) × 100</code> before
              delivery charges so you can spot affordable high-protein options immediately.
            </p>
            <div className="mt-5 rounded-2xl bg-[#FAF8F5] border border-[#E5E0D8] p-4 text-sm">
              <div className="flex justify-between py-1">
                <span className="text-[#475569]">Example Dish Protein</span>
                <span className="font-bold text-[#1C1C28]">20 g</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#475569]">Menu Price</span>
                <span className="font-bold text-[#1C1C28]">₹100</span>
              </div>
              <div className="mt-2 border-t border-[#E5E0D8] pt-2 flex justify-between">
                <span className="font-semibold text-[#15803D]">Protein per ₹100</span>
                <span className="font-extrabold text-[#15803D]">20 g / ₹100</span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E5E0D8] bg-white p-7 shadow-xs">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF4EC] px-3 py-1 text-xs font-bold text-[#B44406]">
              <Zap className="h-3.5 w-3.5 text-[#F26B1D]" />
              Optional Boost Add-Ons
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-[#1C1C28]">
              Upgrade any meal with simple add-ons
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Select an optional Boost add-on on any meal page to see the exact updated
              protein, calories, and price before adding to cart.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                <div className="text-xs font-bold text-[#1C1C28]">Boiled Egg</div>
                <div className="mt-1 text-xs font-semibold text-[#15803D]">+6.3g Protein</div>
                <div className="text-[11px] text-[#64748B]">₹15</div>
              </div>
              <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                <div className="text-xs font-bold text-[#1C1C28]">Sprouts Cup</div>
                <div className="mt-1 text-xs font-semibold text-[#15803D]">+6.0g Protein</div>
                <div className="text-[11px] text-[#64748B]">₹20</div>
              </div>
              <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3">
                <div className="text-xs font-bold text-[#1C1C28]">Curd Cup</div>
                <div className="mt-1 text-xs font-semibold text-[#15803D]">+3.5g Protein</div>
                <div className="text-[11px] text-[#64748B]">₹20</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Swiggy MCP + Owner CTA */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#1C1C28] p-8 text-white sm:p-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-orange-300 mb-3">
              <ShieldCheck className="h-3.5 w-3.5" />
              Swiggy Food MCP Architecture Included
            </div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Run a mess, canteen, or campus eatery?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-stone-300 leading-relaxed">
              Enter your kitchen recipes once, review transparent nutrition breakdowns, and
              publish approved dishes to students without needing expensive lab software.
            </p>
          </div>
          <Link
            to="/owner/recipe/new"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F26B1D] px-6 py-3 text-sm font-bold text-white hover:bg-[#D9580E] transition-colors"
          >
            <ChefHat className="h-4 w-4" />
            Create Your First Recipe
          </Link>
        </div>
      </section>
    </div>
  );
}
