import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Ingredient } from '@nutrilens/shared';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { ErrorState, LoadingSkeleton } from '../components/common/StateViews';
import { OwnerSidebar } from '../components/owner/OwnerSidebar';
import { RecipeForm, type RecipeFormState } from '../components/owner/RecipeForm';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

export function RecipeBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { selectedRestaurantId, addToast } = useApp();

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [initialState, setInitialState] = useState<RecipeFormState | null>(null);
  const [existingRecipeId, setExistingRecipeId] = useState<string | null>(null);
  const [wasPreviouslyApproved, setWasPreviouslyApproved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const ingList = await api.listIngredients();
        if (cancelled) return;
        setIngredients(ingList);

        if (isEditing && id) {
          const meal = await api.getMeal(id);
          const recipe = meal.recipeId
            ? await api.getRecipe(meal.recipeId).catch(() => null)
            : null;
          if (cancelled) return;

          setExistingRecipeId(recipe?.id ?? null);
          setWasPreviouslyApproved(
            meal.approvalStatus === 'APPROVED' || meal.approvalStatus === 'PUBLISHED'
          );
          setInitialState({
            restaurantId: meal.restaurantId,
            name: meal.name,
            description: meal.description,
            price: String(meal.price),
            category: meal.category,
            dietaryType: meal.dietaryType,
            image: meal.image || '/images/paneer-rice-bowl.jpg',
            servings: String(recipe?.servings ?? 1),
            ingredients: recipe?.ingredients?.length
              ? recipe.ingredients
              : [{ ingredientId: '', quantity: 100, unit: 'g' }],
          });
        } else {
          setInitialState({
            restaurantId: selectedRestaurantId,
            name: '',
            description: '',
            price: '',
            category: 'Lunch',
            dietaryType: 'Vegetarian',
            image: '/images/paneer-rice-bowl.jpg',
            servings: '1',
            ingredients: [{ ingredientId: '', quantity: 100, unit: 'g' }],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load recipe builder.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, isEditing, selectedRestaurantId]);

  const handleSubmit = async (state: RecipeFormState) => {
    setValidationError(null);

    const price = Number(state.price);
    const servings = Number(state.servings);

    if (!state.name.trim()) {
      setValidationError('Dish name is required.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setValidationError('Menu price must be greater than zero.');
      return;
    }
    if (!Number.isFinite(servings) || servings <= 0) {
      setValidationError('Number of servings must be greater than zero.');
      return;
    }
    if (state.ingredients.length === 0 || state.ingredients.some((i) => !i.ingredientId)) {
      setValidationError('Select a supported ingredient for every row.');
      return;
    }
    if (state.ingredients.some((i) => !Number.isFinite(i.quantity) || i.quantity <= 0)) {
      setValidationError('All ingredient quantities must be positive numbers.');
      return;
    }

    setSubmitting(true);
    try {
      let mealId = id;

      if (isEditing && mealId) {
        await api.updateMeal(mealId, {
          name: state.name.trim(),
          description: state.description.trim(),
          price,
          category: state.category,
          dietaryType: state.dietaryType,
          image: state.image.trim() || '/images/paneer-rice-bowl.jpg',
        });
      } else {
        const createdMeal = await api.createMeal({
          restaurantId: selectedRestaurantId || state.restaurantId,
          name: state.name.trim(),
          description: state.description.trim(),
          price,
          category: state.category,
          dietaryType: state.dietaryType,
          image: state.image.trim() || '/images/paneer-rice-bowl.jpg',
        });
        mealId = createdMeal.id;
      }

      if (existingRecipeId) {
        await api.updateRecipe(existingRecipeId, {
          servings,
          ingredients: state.ingredients,
        });
      } else {
        await api.createRecipe({
          menuItemId: mealId!,
          servings,
          ingredients: state.ingredients,
        });
      }

      addToast(
        'success',
        isEditing
          ? 'Recipe updated and nutrition recalculated. Review & approve to publish.'
          : 'Dish & recipe created! Review nutrition to approve and publish.'
      );
      navigate(`/owner/review/${mealId}`);
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Failed to save recipe.');
    } finally {
      setSubmitting(false);
    }
  };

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
              {isEditing ? 'Edit Dish & Recipe' : 'Create New Dish Recipe'}
            </h1>
            <p className="text-sm text-[#64748B]">
              Enter exact ingredients and servings to calculate transparent per-serving
              nutrition.
            </p>
          </div>

          {wasPreviouslyApproved && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
              <span>
                <strong>Approval Notice:</strong> This dish is currently approved/published.
                Changing ingredients or serving count will automatically invalidate existing
                approval until you review and approve again.
              </span>
            </div>
          )}

          {loading ? (
            <LoadingSkeleton count={2} />
          ) : loadError || !initialState ? (
            <ErrorState message={loadError || 'Unable to initialize form.'} />
          ) : (
            <RecipeForm
              initialState={initialState}
              allIngredients={ingredients}
              submitLabel={
                isEditing
                  ? 'Save & Recalculate Nutrition'
                  : 'Save & Calculate Nutrition'
              }
              submitting={submitting}
              validationError={validationError}
              onSubmit={handleSubmit}
            />
          )}
        </div>
      </div>
    </div>
  );
}
