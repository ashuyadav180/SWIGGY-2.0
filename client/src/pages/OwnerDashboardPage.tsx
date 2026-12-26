import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BoostItem, MenuItem, Recipe } from '@nutrilens/shared';
import {
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  Plus,
  Store,
  Utensils,
  Zap,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { ErrorState, LoadingSkeleton } from '../components/common/StateViews';
import { OwnerSidebar } from '../components/owner/OwnerSidebar';
import { ApprovalStatusBadge } from '../components/nutrition/ApprovalStatusBadge';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { formatDateShort } from '../utils/format';

export function OwnerDashboardPage() {
  const {
    restaurants,
    selectedRestaurantId,
    setSelectedRestaurantId,
    refreshRestaurants,
    addToast,
  } = useApp();

  const [meals, setMeals] = useState<MenuItem[]>([]);
  const [boosts, setBoosts] = useState<BoostItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    description: '',
    address: '',
    campusArea: '',
    cuisine: '',
    contact: '',
    operatingHours: '',
    menuStatus: 'active' as 'active' | 'paused',
  });

  const activeRestaurant = restaurants.find((r) => r.id === selectedRestaurantId);

  const loadDashboard = async () => {
    if (!selectedRestaurantId) return;
    setLoading(true);
    setError(null);
    try {
      const [mealList, boostList] = await Promise.all([
        api.listMeals({ restaurantId: selectedRestaurantId, includeUnpublished: true }),
        api.listRestaurantBoosts(selectedRestaurantId, true),
      ]);
      setMeals(mealList);
      setBoosts(boostList);

      const recipeResults = await Promise.all(
        mealList
          .filter((m) => m.recipeId)
          .map((m) => api.getRecipe(m.recipeId!).catch(() => null))
      );
      setRecipes(recipeResults.filter((r): r is Recipe => r !== null));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load owner dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, [selectedRestaurantId]);

  const openEditProfile = () => {
    if (!activeRestaurant) return;
    setFormState({
      name: activeRestaurant.name,
      description: activeRestaurant.description,
      address: activeRestaurant.address,
      campusArea: activeRestaurant.campusArea,
      cuisine: activeRestaurant.cuisine.join(', '),
      contact: activeRestaurant.contact || '',
      operatingHours: activeRestaurant.operatingHours || '',
      menuStatus: activeRestaurant.menuStatus,
    });
    setEditModalOpen(true);
  };

  const openCreateRestaurant = () => {
    setFormState({
      name: '',
      description: '',
      address: '',
      campusArea: '',
      cuisine: 'North Indian, Bowls',
      contact: '',
      operatingHours: '9:00 AM – 9:00 PM',
      menuStatus: 'active',
    });
    setCreateModalOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRestaurant) return;
    try {
      await api.updateRestaurant(activeRestaurant.id, {
        name: formState.name,
        description: formState.description,
        address: formState.address,
        campusArea: formState.campusArea,
        cuisine: formState.cuisine
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        contact: formState.contact || undefined,
        operatingHours: formState.operatingHours || undefined,
        menuStatus: formState.menuStatus,
      });
      await refreshRestaurants();
      setEditModalOpen(false);
      addToast('success', 'Restaurant profile updated.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update profile.');
    }
  };

  const handleCreateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createRestaurant({
        name: formState.name,
        description: formState.description,
        address: formState.address,
        campusArea: formState.campusArea,
        cuisine: formState.cuisine
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        contact: formState.contact || undefined,
        operatingHours: formState.operatingHours || undefined,
      });
      await refreshRestaurants();
      setSelectedRestaurantId(created.id);
      setCreateModalOpen(false);
      addToast('success', `Created eatery "${created.name}".`);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to create eatery.');
    }
  };

  const totalDishes = meals.length;
  const approvedCount = meals.filter(
    (m) => m.approvalStatus === 'APPROVED' || m.approvalStatus === 'PUBLISHED'
  ).length;
  const pendingCount = meals.filter(
    (m) => m.approvalStatus === 'PENDING_REVIEW' || m.approvalStatus === 'CALCULATED'
  ).length;
  const draftCount = meals.filter((m) => m.approvalStatus === 'DRAFT').length;

  const recentUpdates = recipes
    .flatMap((r) => {
      const meal = meals.find((m) => m.id === r.menuItemId);
      return r.changeHistory.map((h) => ({
        ...h,
        mealId: r.menuItemId,
        mealName: meal?.name || 'Dish',
      }));
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <OwnerSidebar />

        <div className="flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1C1C28] sm:text-3xl">
                Owner Dashboard
              </h1>
              <p className="text-sm text-[#64748B]">
                Manage recipes, review nutrition estimates, and publish verified campus meals.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openCreateRestaurant}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D8] bg-white px-4 py-2 text-xs font-bold text-[#1C1C28] hover:border-[#F26B1D]"
              >
                <Store className="h-4 w-4 text-[#F26B1D]" />
                Register Eatery
              </button>
              <Link
                to="/owner/recipe/new"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F26B1D] px-4 py-2 text-xs font-bold text-white hover:bg-[#D9580E]"
              >
                <Plus className="h-4 w-4" />
                Add Dish &amp; Recipe
              </Link>
            </div>
          </div>

          {/* Restaurant Profile Card */}
          {activeRestaurant && (
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-[#1C1C28]">
                      {activeRestaurant.name}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        activeRestaurant.menuStatus === 'active'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-stone-100 text-[#64748B]'
                      }`}
                    >
                      {activeRestaurant.menuStatus === 'active' ? 'Menu Active' : 'Paused'}
                    </span>
                    {activeRestaurant.isFictionalSample && (
                      <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-[#B44406]">
                        Fictional Sample Eatery
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-[#475569]">{activeRestaurant.description}</p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#64748B]">
                    <span>
                      <strong>Campus Area:</strong> {activeRestaurant.campusArea}
                    </span>
                    <span>
                      <strong>Address:</strong> {activeRestaurant.address}
                    </span>
                    <span>
                      <strong>Cuisine:</strong> {activeRestaurant.cuisine.join(', ')}
                    </span>
                    {activeRestaurant.operatingHours && (
                      <span>
                        <strong>Hours:</strong> {activeRestaurant.operatingHours}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openEditProfile}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-4 py-2 text-xs font-bold text-[#1C1C28] hover:border-[#F26B1D]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadDashboard()} />
          ) : (
            <>
              {/* Real Application Count Cards */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
                    <Utensils className="h-4 w-4 text-[#F26B1D]" />
                    Total Dishes
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-[#1C1C28]">{totalDishes}</div>
                </div>

                <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D]">
                    <CheckCircle2 className="h-4 w-4" />
                    Approved
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-[#15803D]">
                    {approvedCount}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
                    <Clock className="h-4 w-4" />
                    Needs Review
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-amber-700">
                    {pendingCount}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
                    <FileText className="h-4 w-4" />
                    Drafts
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-[#1C1C28]">{draftCount}</div>
                </div>

                <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm col-span-2 sm:col-span-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F26B1D]">
                    <Zap className="h-4 w-4" />
                    Boost Items
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-[#1C1C28]">
                    {boosts.length}
                  </div>
                </div>
              </div>

              {/* Recent Recipe Updates */}
              <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-[#1C1C28]">Recent Recipe Updates</h2>
                  <Link
                    to="/owner/meals"
                    className="text-xs font-bold text-[#F26B1D] hover:underline"
                  >
                    Manage All Dishes →
                  </Link>
                </div>

                {recentUpdates.length === 0 ? (
                  <p className="text-sm text-[#64748B]">No recipe updates recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5E0D8]">
                    {recentUpdates.map((u, idx) => (
                      <div
                        key={idx}
                        className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <Link
                            to={`/owner/review/${u.mealId}`}
                            className="font-bold text-[#1C1C28] hover:text-[#F26B1D]"
                          >
                            {u.mealName}
                          </Link>
                          <p className="text-xs text-[#64748B]">{u.summary}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <ApprovalStatusBadge status={u.newStatus} />
                          <span className="text-xs text-[#64748B]">
                            {formatDateShort(u.timestamp)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Edit / Create Restaurant Modal */}
      <Modal
        open={editModalOpen || createModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setCreateModalOpen(false);
        }}
        title={createModalOpen ? 'Register New Eatery' : 'Edit Restaurant Profile'}
      >
        <form
          onSubmit={createModalOpen ? handleCreateRestaurant : handleSaveProfile}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Restaurant Name *
            </label>
            <input
              required
              value={formState.name}
              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Description *
            </label>
            <textarea
              required
              rows={2}
              value={formState.description}
              onChange={(e) => setFormState({ ...formState, description: e.target.value })}
              className="w-full rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Campus Area *
              </label>
              <input
                required
                value={formState.campusArea}
                onChange={(e) => setFormState({ ...formState, campusArea: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Address *
              </label>
              <input
                required
                value={formState.address}
                onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              Cuisines (comma-separated) *
            </label>
            <input
              required
              value={formState.cuisine}
              onChange={(e) => setFormState({ ...formState, cuisine: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Contact (optional)
              </label>
              <input
                value={formState.contact}
                onChange={(e) => setFormState({ ...formState, contact: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Operating Hours (optional)
              </label>
              <input
                value={formState.operatingHours}
                onChange={(e) => setFormState({ ...formState, operatingHours: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditModalOpen(false);
                setCreateModalOpen(false);
              }}
              className="min-h-[44px] rounded-xl border border-[#E5E0D8] px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#F26B1D] px-5 py-2 text-sm font-bold text-white hover:bg-[#D9580E]"
            >
              {createModalOpen ? 'Create Eatery' : 'Save Profile'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
