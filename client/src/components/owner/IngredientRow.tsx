import type { Ingredient, QuantityUnit, RecipeIngredientInput } from '@nutrilens/shared';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { roundDisplay } from '../../utils/format';

interface IngredientRowProps {
  index: number;
  value: RecipeIngredientInput;
  ingredients: Ingredient[];
  onChange: (next: RecipeIngredientInput) => void;
  onRemove: () => void;
  canRemove: boolean;
}

export function IngredientRow({
  index,
  value,
  ingredients,
  onChange,
  onRemove,
  canRemove,
}: IngredientRowProps) {
  const selectedIng = ingredients.find((i) => i.id === value.ingredientId);
  const missingData = selectedIng?.dataStatus === 'missing_data' || !selectedIng?.nutrientsPer100g;
  const needsDensityError =
    value.unit === 'ml' && (!selectedIng?.densityGPerMl || selectedIng.densityGPerMl <= 0);
  const needsPiecesWeight =
    value.unit === 'pieces' && (!value.gramsPerPiece || value.gramsPerPiece <= 0);

  let gramsPreview: number | null = null;
  if (value.quantity > 0) {
    if (value.unit === 'g') gramsPreview = value.quantity;
    else if (value.unit === 'kg') gramsPreview = value.quantity * 1000;
    else if (value.unit === 'ml' && selectedIng?.densityGPerMl)
      gramsPreview = value.quantity * selectedIng.densityGPerMl;
    else if (value.unit === 'pieces' && value.gramsPerPiece && value.gramsPerPiece > 0)
      gramsPreview = value.quantity * value.gramsPerPiece;
  }

  return (
    <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3.5 space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <label
            htmlFor={`ing-select-${index}`}
            className="block text-xs font-semibold text-[#475569] mb-1"
          >
            Ingredient #{index + 1}
          </label>
          <select
            id={`ing-select-${index}`}
            value={value.ingredientId}
            onChange={(e) => {
              const nextIng = ingredients.find((i) => i.id === e.target.value);
              onChange({
                ...value,
                ingredientId: e.target.value,
                ingredientName: nextIng?.name,
                gramsPerPiece:
                  value.unit === 'pieces'
                    ? value.gramsPerPiece ?? nextIng?.defaultGramsPerPiece
                    : undefined,
              });
            }}
            className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-3 py-2 text-sm text-[#1C1C28]"
          >
            <option value="">Select ingredient...</option>
            {ingredients.map((ing) => (
              <option key={ing.id} value={ing.id}>
                {ing.name} [{ing.foodState}]
                {ing.dataStatus === 'missing_data' ? ' — Missing Nutrition' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={`ing-qty-${index}`}
            className="block text-xs font-semibold text-[#475569] mb-1"
          >
            Quantity
          </label>
          <input
            id={`ing-qty-${index}`}
            type="number"
            min="0.1"
            step="any"
            value={value.quantity || ''}
            onChange={(e) =>
              onChange({ ...value, quantity: Number(e.target.value) })
            }
            placeholder="e.g. 150"
            className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-3 py-2 text-sm text-[#1C1C28]"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={`ing-unit-${index}`}
            className="block text-xs font-semibold text-[#475569] mb-1"
          >
            Unit
          </label>
          <select
            id={`ing-unit-${index}`}
            value={value.unit}
            onChange={(e) => {
              const nextUnit = e.target.value as QuantityUnit;
              onChange({
                ...value,
                unit: nextUnit,
                gramsPerPiece:
                  nextUnit === 'pieces'
                    ? value.gramsPerPiece ?? selectedIng?.defaultGramsPerPiece
                    : undefined,
              });
            }}
            className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-3 py-2 text-sm text-[#1C1C28]"
          >
            <option value="g">g (grams)</option>
            <option value="kg">kg (kilograms)</option>
            <option value="ml">ml (millilitres)</option>
            <option value="pieces">pieces</option>
          </select>
        </div>

        {value.unit === 'pieces' ? (
          <div className="md:col-span-2">
            <label
              htmlFor={`ing-gpp-${index}`}
              className="block text-xs font-semibold text-[#475569] mb-1"
            >
              g / piece *
            </label>
            <input
              id={`ing-gpp-${index}`}
              type="number"
              min="1"
              step="any"
              value={value.gramsPerPiece ?? ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  gramsPerPiece: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder="e.g. 50"
              className="w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-3 py-2 text-sm text-[#1C1C28]"
            />
          </div>
        ) : (
          <div className="md:col-span-2 text-xs text-[#64748B] pb-2.5">
            {gramsPreview !== null && selectedIng?.nutrientsPer100g ? (
              <span>
                ≈ <strong>{roundDisplay(gramsPreview, 1)} g</strong> ·{' '}
                <strong className="text-[#15803D]">
                  {roundDisplay((gramsPreview / 100) * selectedIng.nutrientsPer100g.protein, 1)}g P
                </strong>
              </span>
            ) : (
              <span>Select valid unit</span>
            )}
          </div>
        )}

        <div className="md:col-span-1 flex justify-end">
          <button
            type="button"
            onClick={onRemove}
            disabled={!canRemove}
            aria-label={`Remove ingredient ${index + 1}`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E0D8] bg-white text-[#64748B] hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {(missingData || needsDensityError || needsPiecesWeight) && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            {missingData && (
              <p>
                <strong>Missing nutrition data:</strong> &quot;{selectedIng?.name}&quot; lacks
                food-composition data and cannot be approved until replaced or completed.
              </p>
            )}
            {needsDensityError && (
              <p>
                <strong>No ml conversion defined:</strong> &quot;{selectedIng?.name}&quot; has no
                millilitre density defined. Switch unit to grams (g).
              </p>
            )}
            {needsPiecesWeight && (
              <p>
                <strong>Weight per piece required:</strong> Enter explicit grams per piece before
                calculating.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
