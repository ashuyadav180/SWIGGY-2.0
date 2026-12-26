import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { MenuItem, Recipe } from '@nutrilens/shared';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { ErrorState, LoadingSkeleton } from '../components/common/StateViews';
import { ApprovalStatusBadge, DietaryBadge } from '../components/nutrition/ApprovalStatusBadge';
import { NutritionCard } from '../components/nutrition/NutritionCard';
import { ProteinPer100Badge } from '../components/nutrition/ProteinPer100Badge';
import { OwnerSidebar } from '../components/owner/OwnerSidebar';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatDateShort, formatINR, roundDisplay } from '../utils/format';

export function NutritionReviewPage() {
  const { id } = useParams<{ id: string }>();
  const { addToast } = useApp();

  const [meal, setMeal] = useState<MenuItem | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ownerConfirmed, setOwnerConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const mealData = await api.getMeal(id);
      setMeal(mealData);
      if (mealData.recipeId) {
        const recData = await api.getRecipe(mealData.recipeId);
        setRecipe(recData);
        setOwnerConfirmed(recData.approvalConfirmedByOwner);
      } else {
        setRecipe(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load nutrition review.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [id]);

  const handleApprove = async () => {
    if (!recipe) return;
    setBusy(true);
    try {
      await api.approveRecipe(recipe.id, ownerConfirmed);
      addToast('success', 'Nutrition profile approved by owner.');
      await loadData();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!recipe) return;
    setBusy(true);
    try {
      await api.publishRecipe(recipe.id);
      addToast('success', 'Dish published! Students can now discover it.');
      await loadData();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Publishing failed.');
    } finally {
      setBusy(false);
    }
  };

  const calc = recipe?.calculatedNutrition;
  const canApprove = Boolean(calc?.isComplete && ownerConfirmed);
  const isApprovedOrPublished =
    recipe?.approvalStatus === 'APPROVED' || recipe?.approvalStatus === 'PUBLISHED';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <OwnerSidebar />

        <div className="flex-1 space-y-6">
          <div>
            <Link
              to="/owner/meals"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#F26B1D] mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dishes
            </Link>
            <h1 className="text-2xl font-extrabold text-[#1C1C28]">
              Review &amp; Approve Nutrition
            </h1>
            <p className="text-sm text-[#64748B]">
              Verify ingredients, missing-data disclosures, and per-serving nutrition before
              publishing to students.
            </p>
          </div>

          {loading ? (
            <LoadingSkeleton count={2} />
          ) : error || !meal ? (
            <ErrorState message={error || 'Dish not found.'} onRetry={() => void loadData()} />
          ) : !recipe || !calc ? (
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <p className="text-sm text-[#475569]">
                This dish does not have a calculated recipe yet.
              </p>
              <Link
                to={`/owner/recipe/${meal.id}`}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F26B1D] px-4 py-2 text-sm font-bold text-white"
              >
                Build Recipe
              </Link>
            </div>
          ) : (
            <>
              {/* Summary Header Card */}
              <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold text-[#1C1C28]">{meal.name}</h2>
                      <DietaryBadge type={meal.dietaryType} />
                      <ApprovalStatusBadge status={recipe.approvalStatus} />
                    </div>
                    <p className="mt-1 text-sm text-[#475569]">
                      Price: <strong>{formatINR(meal.price)}</strong> · Servings:{' '}
                      <strong>{recipe.servings}</strong> · Data Coverage:{' '}
                      <strong>{calc.dataCoveragePercent}%</strong>
                    </p>
                  </div>

                  <Link
                    to={`/owner/recipe/${meal.id}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-4 py-2 text-xs font-bold text-[#1C1C28] hover:border-[#F26B1D]"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    Edit Recipe
                  </Link>
                </div>

                {!calc.isComplete && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-bold">
                        Some ingredients are missing nutrition data or unit conversions.
                        Complete the recipe before approving.
                      </p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5">
                        {calc.warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <ProteinPer100Badge
                    value={
                      calc.isComplete
                        ? (calc.perServingNutrition.protein / meal.price) * 100
                        : null
                    }
                  />
                  {recipe.approvedAt && (
                    <span className="text-xs text-[#64748B]">
                      Last approved: {formatDateShort(recipe.approvedAt)}
                    </span>
                  )}
                </div>
              </div>

              {/* Per-Serving & Total Breakdown */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <NutritionCard
                  title="Per-Serving Nutrition Preview"
                  nutrition={calc.perServingNutrition}
                  isApproved={true}
                  estimationLabel={
                    calc.isComplete ? 'Calculated Complete' : 'Incomplete Calculation'
                  }
                />

                <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-sm space-y-4">
                  <h3 className="text-base font-bold text-[#1C1C28]">
                    Total Batch Nutrition ({recipe.servings} serving
                    {recipe.servings === 1 ? '' : 's'})
                  </h3>
                  <div className="grid grid-cols-5 gap-2 text-center">
                    <div className="rounded-xl bg-[#FAF8F5] p-3 border border-[#E5E0D8]">
                      <div className="text-[11px] text-[#64748B]">Cal</div>
                      <div className="font-bold text-sm">
                        {roundDisplay(calc.totalNutrition.calories, 0)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF8F5] p-3 border border-[#E5E0D8]">
                      <div className="text-[11px] text-[#15803D] font-semibold">Prot</div>
                      <div className="font-bold text-sm text-[#15803D]">
                        {roundDisplay(calc.totalNutrition.protein, 1)}g
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF8F5] p-3 border border-[#E5E0D8]">
                      <div className="text-[11px] text-[#64748B]">Carb</div>
                      <div className="font-bold text-sm">
                        {roundDisplay(calc.totalNutrition.carbs, 1)}g
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF8F5] p-3 border border-[#E5E0D8]">
                      <div className="text-[11px] text-[#64748B]">Fat</div>
                      <div className="font-bold text-sm">
                        {roundDisplay(calc.totalNutrition.fat, 1)}g
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF8F5] p-3 border border-[#E5E0D8]">
                      <div className="text-[11px] text-[#64748B]">Fibre</div>
                      <div className="font-bold text-sm">
                        {roundDisplay(calc.totalNutrition.fibre, 1)}g
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                      Food-Composition Sources Used
                    </h4>
                    <ul className="space-y-1 text-xs text-[#475569]">
                      {calc.sourcesUsed.map((s, idx) => (
                        <li key={idx}>
                          • <strong>{s.sourceName}</strong> ({s.dataStatus}) — {s.sourceReference}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Ingredient-Wise Contribution Table */}
              <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-sm overflow-x-auto">
                <h3 className="text-base font-bold text-[#1C1C28] mb-3">
                  Ingredient-Wise Nutrition Breakdown
                </h3>
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E0D8] text-[#64748B]">
                      <th className="py-2 pr-3 font-semibold">Ingredient</th>
                      <th className="py-2 px-2 font-semibold">Qty (Grams)</th>
                      <th className="py-2 px-2 font-semibold">Calories</th>
                      <th className="py-2 px-2 font-semibold">Protein</th>
                      <th className="py-2 px-2 font-semibold">Carbs</th>
                      <th className="py-2 px-2 font-semibold">Fat</th>
                      <th className="py-2 pl-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E0D8]">
                    {calc.ingredientBreakdown.map((row, i) => (
                      <tr key={i}>
                        <td className="py-2.5 pr-3 font-semibold text-[#1C1C28]">
                          {row.ingredientName}{' '}
                          <span className="font-normal text-[#64748B]">[{row.foodState}]</span>
                        </td>
                        <td className="py-2.5 px-2 text-[#475569]">
                          {row.quantity} {row.unit} (
                          {row.gramsEquivalent !== null
                            ? `${roundDisplay(row.gramsEquivalent, 1)}g`
                            : 'N/A'}
                          )
                        </td>
                        <td className="py-2.5 px-2">
                          {row.nutrients ? `${roundDisplay(row.nutrients.calories, 1)}` : '—'}
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-[#15803D]">
                          {row.nutrients ? `${roundDisplay(row.nutrients.protein, 1)}g` : '—'}
                        </td>
                        <td className="py-2.5 px-2">
                          {row.nutrients ? `${roundDisplay(row.nutrients.carbs, 1)}g` : '—'}
                        </td>
                        <td className="py-2.5 px-2">
                          {row.nutrients ? `${roundDisplay(row.nutrients.fat, 1)}g` : '—'}
                        </td>
                        <td className="py-2.5 pl-2">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              row.nutrients
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {row.dataStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Owner Approval & Publish Action */}
              <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-[#1C1C28] flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#15803D]" />
                  Owner Verification &amp; Publishing
                </h3>
                <label className="flex items-start gap-3 text-sm text-[#475569] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ownerConfirmed}
                    onChange={(e) => setOwnerConfirmed(e.target.checked)}
                    disabled={!calc.isComplete}
                    className="mt-1 h-4 w-4 accent-[#15803D]"
                  />
                  <span>
                    I confirm that the ingredients, quantities, and serving count accurately
                    reflect this dish&apos;s recipe, and I understand that these values are
                    transparent recipe-based estimates (not laboratory-verified).
                  </span>
                </label>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={!canApprove || busy}
                    onClick={() => void handleApprove()}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-50 transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Nutrition Profile
                  </button>

                  <button
                    type="button"
                    disabled={!isApprovedOrPublished || recipe.approvalStatus === 'PUBLISHED' || busy}
                    onClick={() => void handlePublish()}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#F26B1D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#D9580E] disabled:opacity-50 transition-colors"
                  >
                    <Globe className="h-4 w-4" />
                    {recipe.approvalStatus === 'PUBLISHED'
                      ? 'Already Published'
                      : 'Publish to Students'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
