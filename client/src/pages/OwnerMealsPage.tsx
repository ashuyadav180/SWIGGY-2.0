import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ApprovalStatus, BoostItem, Ingredient, MenuItem } from '@nutrilens/shared';
import {
  CheckCircle,
  Edit,
  EyeOff,
  Plus,
  Search,
  Trash2,
  Zap,
} from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Modal } from '../components/common/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/common/StateViews';
import { ApprovalStatusBadge, DietaryBadge } from '../components/nutrition/ApprovalStatusBadge';
import { OwnerSidebar } from '../components/owner/OwnerSidebar';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatINR, roundDisplay } from '../utils/format';

export function OwnerMealsPage() {
  const { selectedRestaurantId, addToast } = useApp();

  const [meals, setMeals] = useState<MenuItem[]>([]);
  const [boosts, setBoosts] = useState<BoostItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | 'ALL'>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  // Boost creation modal
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [boostForm, setBoostForm] = useState({
    name: '',
    description: '',
    price: '20',
    ingredientId: 'ing-boiled-egg',
    quantity: '50',
    unit: 'g' as 'g' | 'kg' | 'ml' | 'pieces',
    gramsPerPiece: '',
    ownerConfirmed: true,
  });

  const loadData = async () => {
    if (!selectedRestaurantId) return;
    setLoading(true);
    setError(null);
    try {
      const [mealList, boostList, ingList] = await Promise.all([
        api.listMeals({ restaurantId: selectedRestaurantId, includeUnpublished: true }),
        api.listRestaurantBoosts(selectedRestaurantId, true),
        api.listIngredients(),
      ]);
      setMeals(mealList);
      setBoosts(boostList);
      setIngredients(ingList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dishes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [selectedRestaurantId]);

  const filteredMeals = meals.filter((m) => {
    if (statusFilter !== 'ALL' && m.approvalStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDeleteMeal = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteMeal(deleteTarget.id);
      addToast('info', `Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete dish.');
    }
  };

  const handleUnpublish = async (meal: MenuItem) => {
    if (!meal.recipeId) return;
    try {
      await api.unpublishRecipe(meal.recipeId);
      addToast('info', `Unpublished "${meal.name}" from student discovery.`);
      await loadData();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to unpublish.');
    }
  };

  const handleCreateBoost = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createBoost(selectedRestaurantId, {
        name: boostForm.name,
        description: boostForm.description,
        price: Number(boostForm.price),
        ingredients: [
          {
            ingredientId: boostForm.ingredientId,
            quantity: Number(boostForm.quantity),
            unit: boostForm.unit,
            gramsPerPiece:
              boostForm.unit === 'pieces' && boostForm.gramsPerPiece
                ? Number(boostForm.gramsPerPiece)
                : undefined,
          },
        ],
        ownerConfirmed: boostForm.ownerConfirmed,
      });
      setBoostModalOpen(false);
      setBoostForm({
        name: '',
        description: '',
        price: '20',
        ingredientId: 'ing-boiled-egg',
        quantity: '50',
        unit: 'g',
        gramsPerPiece: '',
        ownerConfirmed: true,
      });
      addToast('success', 'Boost add-on created.');
      await loadData();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to create Boost add-on.');
    }
  };

  const handleDeleteBoost = async (id: string) => {
    try {
      await api.deleteBoost(id);
      addToast('info', 'Removed Boost add-on.');
      await loadData();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete Boost item.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <OwnerSidebar />

        <div className="flex-1 space-y-8">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1C1C28]">Manage Menu &amp; Boosts</h1>
              <p className="text-sm text-[#64748B]">
                Edit recipes, review nutrition calculations, approve, and publish dishes.
              </p>
            </div>
            <Link
              to="/owner/recipe/new"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F26B1D] px-4 py-2 text-xs font-bold text-white hover:bg-[#D9580E]"
            >
              <Plus className="h-4 w-4" />
              Add Dish
            </Link>
          </div>

          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                aria-label="Search owner dishes"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes by name or category..."
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] pl-9 pr-3 py-2 text-sm"
              />
            </div>

            <select
              aria-label="Filter dishes by approval status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ApprovalStatus | 'ALL')}
              className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm font-semibold"
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="CALCULATED">Calculated (Needs Review)</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>

          {/* Dishes List */}
          {loading ? (
            <LoadingSkeleton count={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : filteredMeals.length === 0 ? (
            <EmptyState
              title="No matching dishes"
              message="Add a new dish recipe or adjust your search/status filter."
              action={
                <Link
                  to="/owner/recipe/new"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F26B1D] px-4 py-2 text-sm font-bold text-white"
                >
                  Create Recipe
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredMeals.map((meal) => (
                <div
                  key={meal.id}
                  className="rounded-2xl border border-[#E5E0D8] bg-white p-4 sm:p-5 shadow-sm flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#1C1C28]">{meal.name}</h2>
                      <span className="text-sm font-extrabold text-[#F26B1D]">
                        {formatINR(meal.price)}
                      </span>
                      <DietaryBadge type={meal.dietaryType} />
                      <ApprovalStatusBadge status={meal.approvalStatus} />
                    </div>
                    <p className="text-xs text-[#64748B]">
                      {meal.category} ·{' '}
                      {meal.nutrition?.isApproved
                        ? `${roundDisplay(meal.nutrition.perServing.calories, 0)} kcal · ${roundDisplay(
                            meal.nutrition.perServing.protein,
                            1
                          )}g protein`
                        : 'Nutrition not yet approved'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/owner/recipe/${meal.id}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1C1C28] hover:border-[#F26B1D]"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Edit Recipe
                    </Link>
                    <Link
                      to={`/owner/review/${meal.id}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      Review &amp; Publish
                    </Link>
                    {meal.publicationStatus === 'published' && (
                      <button
                        type="button"
                        onClick={() => void handleUnpublish(meal)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D8] px-3 py-1.5 text-xs font-semibold text-[#475569] hover:bg-stone-100"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Unpublish
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(meal)}
                      aria-label={`Delete ${meal.name}`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Boost Add-ons Section */}
          <section className="pt-4 border-t border-[#E5E0D8] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#1C1C28] flex items-center gap-2">
                  <Zap className="h-5 w-5 text-[#F26B1D]" />
                  Boost Add-Ons
                </h2>
                <p className="text-xs text-[#64748B]">
                  Optional nutrition add-ons students can add to meals from this eatery.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBoostModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#F26B1D] bg-[#FFF4EC] px-4 py-2 text-xs font-bold text-[#F26B1D] hover:bg-orange-100"
              >
                <Plus className="h-4 w-4" />
                Add Boost Item
              </button>
            </div>

            {boosts.length === 0 ? (
              <p className="text-sm text-[#64748B]">No Boost items configured yet.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {boosts.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-[#E5E0D8] bg-white p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1C1C28]">{b.name}</span>
                        <span className="text-xs font-extrabold text-[#F26B1D]">
                          +{formatINR(b.price)}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">{b.description}</p>
                      {b.nutrition?.isComplete && (
                        <p className="mt-1.5 text-xs font-semibold text-[#15803D]">
                          +{roundDisplay(b.nutrition.perServing.protein, 1)}g protein ·{' '}
                          {roundDisplay(b.nutrition.perServing.calories, 0)} kcal
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteBoost(b.id)}
                      aria-label={`Delete boost ${b.name}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#64748B] hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete dish?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" and its recipe?`
            : ''
        }
        confirmLabel="Delete Dish"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteMeal()}
      />

      <Modal
        open={boostModalOpen}
        onClose={() => setBoostModalOpen(false)}
        title="Add Boost Add-on"
      >
        <form onSubmit={handleCreateBoost} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Boost Name *
            </label>
            <input
              required
              value={boostForm.name}
              onChange={(e) => setBoostForm({ ...boostForm, name: e.target.value })}
              placeholder="e.g. Extra Curd Cup (100g)"
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Description
            </label>
            <input
              value={boostForm.description}
              onChange={(e) => setBoostForm({ ...boostForm, description: e.target.value })}
              placeholder="Short description..."
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Price (₹) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={boostForm.price}
                onChange={(e) => setBoostForm({ ...boostForm, price: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Ingredient *
              </label>
              <select
                value={boostForm.ingredientId}
                onChange={(e) => setBoostForm({ ...boostForm, ingredientId: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              >
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Quantity *
              </label>
              <input
                type="number"
                required
                min="0.1"
                step="any"
                value={boostForm.quantity}
                onChange={(e) => setBoostForm({ ...boostForm, quantity: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">Unit *</label>
              <select
                value={boostForm.unit}
                onChange={(e) =>
                  setBoostForm({
                    ...boostForm,
                    unit: e.target.value as 'g' | 'kg' | 'ml' | 'pieces',
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              >
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="pieces">pieces</option>
              </select>
            </div>
          </div>
          {boostForm.unit === 'pieces' && (
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Grams per piece *
              </label>
              <input
                type="number"
                required
                min="1"
                value={boostForm.gramsPerPiece}
                onChange={(e) => setBoostForm({ ...boostForm, gramsPerPiece: e.target.value })}
                placeholder="e.g. 50"
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-xs text-[#475569]">
            <input
              type="checkbox"
              checked={boostForm.ownerConfirmed}
              onChange={(e) => setBoostForm({ ...boostForm, ownerConfirmed: e.target.checked })}
              className="h-4 w-4 accent-[#F26B1D]"
            />
            Approve this Boost item immediately for student selection
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBoostModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-[#E5E0D8] px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#F26B1D] px-5 py-2 text-sm font-bold text-white"
            >
              Save Boost Item
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
