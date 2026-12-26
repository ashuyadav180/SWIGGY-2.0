import React, { useState } from 'react';
import type {
  DietaryType,
  Ingredient,
  MealCategory,
  ParsedRecipeLine,
  RecipeIngredientInput,
} from '@nutrilens/shared';
import { AlertCircle, CheckCircle2, Plus, Sparkles, Wand2 } from 'lucide-react';
import { api } from '../../services/api';
import { IngredientRow } from './IngredientRow';

export interface RecipeFormState {
  restaurantId: string;
  name: string;
  description: string;
  price: string;
  category: MealCategory;
  dietaryType: DietaryType;
  image: string;
  servings: string;
  ingredients: RecipeIngredientInput[];
}

const PRESET_DISH_IMAGES = [
  { label: 'Paneer Bowl', url: '/images/paneer-rice-bowl.jpg' },
  { label: 'Dal Rice', url: '/images/dal-rice-meal.jpg' },
  { label: 'Egg Bhurji Roti', url: '/images/egg-bhurji-roti.jpg' },
  { label: 'Sprouts Chaat', url: '/images/sprouts-chaat.jpg' },
  { label: 'Veg Khichdi', url: '/images/vegetable-khichdi.jpg' },
  { label: 'Curd Rice', url: '/images/curd-rice.jpg' },
];

interface RecipeFormProps {
  initialState: RecipeFormState;
  allIngredients: Ingredient[];
  submitLabel: string;
  submitting: boolean;
  validationError: string | null;
  onSubmit: (state: RecipeFormState) => Promise<void>;
}

const CATEGORIES: MealCategory[] = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snacks',
  'Beverages',
  'Add-ons',
];

const DIETARY_TYPES: DietaryType[] = ['Vegetarian', 'Egg', 'Non-vegetarian', 'Vegan'];

export function RecipeForm({
  initialState,
  allIngredients,
  submitLabel,
  submitting,
  validationError,
  onSubmit,
}: RecipeFormProps) {
  const [form, setForm] = useState<RecipeFormState>(initialState);
  const [nlText, setNlText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<ParsedRecipeLine[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [ambiguousChoices, setAmbiguousChoices] = useState<Record<number, string>>({});

  const handleParseText = async () => {
    if (!nlText.trim()) return;
    setParsing(true);
    setParseError(null);
    try {
      const results = await api.parseRecipeText(nlText);
      setParsedPreview(results);
      const defaults: Record<number, string> = {};
      results.forEach((line, idx) => {
        if (line.status === 'ambiguous' && line.ambiguousMatches[0]) {
          defaults[idx] = line.ambiguousMatches[0].id;
        }
      });
      setAmbiguousChoices(defaults);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse recipe text.');
    } finally {
      setParsing(false);
    }
  };

  const applyParsedIngredients = () => {
    if (!parsedPreview) return;
    const confirmedRows: RecipeIngredientInput[] = [];

    parsedPreview.forEach((line, idx) => {
      if (line.status === 'matched' && line.matchedIngredient && line.quantity && line.unit) {
        confirmedRows.push({
          ingredientId: line.matchedIngredient.id,
          ingredientName: line.matchedIngredient.name,
          quantity: line.quantity,
          unit: line.unit,
          gramsPerPiece:
            line.unit === 'pieces' ? line.matchedIngredient.defaultGramsPerPiece : undefined,
        });
      } else if (
        line.status === 'ambiguous' &&
        ambiguousChoices[idx] &&
        line.quantity &&
        line.unit
      ) {
        const chosen = allIngredients.find((i) => i.id === ambiguousChoices[idx]);
        if (chosen) {
          confirmedRows.push({
            ingredientId: chosen.id,
            ingredientName: chosen.name,
            quantity: line.quantity,
            unit: line.unit,
            gramsPerPiece:
              line.unit === 'pieces' ? chosen.defaultGramsPerPiece : undefined,
          });
        }
      }
    });

    if (confirmedRows.length > 0) {
      setForm((prev) => ({
        ...prev,
        ingredients: confirmedRows,
      }));
      setParsedPreview(null);
      setNlText('');
    }
  };

  const handleAddRow = () => {
    setForm((prev) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        { ingredientId: '', quantity: 100, unit: 'g' },
      ],
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-700 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Dish Info */}
      <section className="rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#1C1C28]">1. Dish Details</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="dish-name" className="block text-xs font-semibold text-[#475569] mb-1">
              Dish Name *
            </label>
            <input
              id="dish-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Paneer Rice Bowl"
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C28]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dish-price" className="block text-xs font-semibold text-[#475569] mb-1">
                Menu Price (₹) *
              </label>
              <input
                id="dish-price"
                type="number"
                required
                min="1"
                step="any"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="100"
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C28]"
              />
            </div>

            <div>
              <label
                htmlFor="dish-servings"
                className="block text-xs font-semibold text-[#475569] mb-1"
              >
                Servings *
              </label>
              <input
                id="dish-servings"
                type="number"
                required
                min="0.5"
                step="any"
                value={form.servings}
                onChange={(e) => setForm({ ...form, servings: e.target.value })}
                placeholder="1"
                className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C28]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="dish-category"
              className="block text-xs font-semibold text-[#475569] mb-1"
            >
              Category
            </label>
            <select
              id="dish-category"
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as MealCategory })
              }
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C28]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dish-dietary"
              className="block text-xs font-semibold text-[#475569] mb-1"
            >
              Dietary Classification
            </label>
            <select
              id="dish-dietary"
              value={form.dietaryType}
              onChange={(e) =>
                setForm({ ...form, dietaryType: e.target.value as DietaryType })
              }
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C28]"
            >
              {DIETARY_TYPES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="dish-desc" className="block text-xs font-semibold text-[#475569] mb-1">
            Description
          </label>
          <textarea
            id="dish-desc"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe preparation style and portion..."
            className="w-full rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1C28]"
          />
        </div>

        <div>
          <label htmlFor="dish-image" className="block text-xs font-semibold text-[#475569] mb-1">
            Dish Photo (Choose a preset or enter an image URL)
          </label>
          <div className="flex flex-wrap gap-2 mb-2.5">
            {PRESET_DISH_IMAGES.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => setForm({ ...form, image: preset.url })}
                className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  form.image === preset.url
                    ? 'border-[#F26B1D] bg-[#FFF4EC] text-[#B44406]'
                    : 'border-[#E5E0D8] bg-[#FAF8F5] text-[#475569] hover:border-[#F26B1D]'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  className="h-6 w-6 rounded-md object-cover"
                />
                {preset.label}
              </button>
            ))}
          </div>
          <input
            id="dish-image"
            type="text"
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            placeholder="/images/paneer-rice-bowl.jpg"
            className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C28]"
          />
        </div>
      </section>

      {/* Natural Language Quick Entry */}
      <section className="rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Wand2 className="h-4 w-4 text-[#F26B1D]" />
          <h2 className="text-base font-bold text-[#1C1C28]">
            2. Quick Natural-Language Recipe Helper (Optional)
          </h2>
        </div>
        <p className="text-xs text-[#64748B]">
          Type explicit quantities and ingredients (e.g.{' '}
          <code>250 g paneer, 150 g cooked rice, 30 g onion, 5 g oil</code>). NutriLens never
          guesses missing quantities or cooking oil and asks you to confirm ambiguous states.
        </p>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label="Natural-language recipe input"
            value={nlText}
            onChange={(e) => setNlText(e.target.value)}
            placeholder="250 g paneer, 150 g cooked rice, 30 g onion, 5 g oil"
            className="flex-1 min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1C28]"
          />
          <button
            type="button"
            onClick={() => void handleParseText()}
            disabled={parsing || !nlText.trim()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F26B1D] bg-[#FFF4EC] px-4 py-2 text-sm font-semibold text-[#F26B1D] hover:bg-orange-100 disabled:opacity-50 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            {parsing ? 'Parsing...' : 'Parse Ingredients'}
          </button>
        </div>

        {parseError && <p className="text-xs text-red-700">{parseError}</p>}

        {parsedPreview && (
          <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
              Confirm Parsed Ingredients Before Applying
            </h3>
            <div className="space-y-2">
              {parsedPreview.map((line, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-2 rounded-lg bg-white p-3 border border-[#E5E0D8] text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1C1C28]">{line.rawText}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        line.status === 'matched'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {line.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[#475569]">{line.message}</p>
                  {line.status === 'ambiguous' && line.ambiguousMatches.length > 0 && (
                    <select
                      aria-label={`Confirm ingredient state for ${line.rawText}`}
                      value={ambiguousChoices[idx] || ''}
                      onChange={(e) =>
                        setAmbiguousChoices({ ...ambiguousChoices, [idx]: e.target.value })
                      }
                      className="min-h-[40px] rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-[#1C1C28]"
                    >
                      {line.ambiguousMatches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} [{m.foodState}]
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={applyParsedIngredients}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Confirm &amp; Replace Ingredient Rows
              </button>
              <button
                type="button"
                onClick={() => setParsedPreview(null)}
                className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-4 py-2 text-xs font-semibold text-[#475569]"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Structured Ingredient Rows */}
      <section className="rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#1C1C28]">3. Recipe Ingredients</h2>
            <p className="text-xs text-[#64748B]">
              Specify exact quantities for the whole batch (divided automatically by servings).
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-xs font-semibold text-[#1C1C28] hover:border-[#F26B1D] hover:text-[#F26B1D] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Ingredient
          </button>
        </div>

        <div className="space-y-3">
          {form.ingredients.map((row, idx) => (
            <IngredientRow
              key={idx}
              index={idx}
              value={row}
              ingredients={allIngredients}
              canRemove={form.ingredients.length > 1}
              onChange={(next) => {
                const copy = [...form.ingredients];
                copy[idx] = next;
                setForm({ ...form, ingredients: copy });
              }}
              onRemove={() => {
                setForm({
                  ...form,
                  ingredients: form.ingredients.filter((_, i) => i !== idx),
                });
              }}
            />
          ))}
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#F26B1D] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#D9580E] disabled:opacity-50 transition-colors"
        >
          {submitting ? 'Saving & Calculating...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
