import type { BoostItem } from '@nutrilens/shared';
import { Check, Plus } from 'lucide-react';
import { formatINR, roundDisplay } from '../../utils/format';

interface BoostCardProps {
  boost: BoostItem;
  selectedQuantity: number;
  onToggle: () => void;
  onChangeQuantity?: (qty: number) => void;
}

export function BoostCard({
  boost,
  selectedQuantity,
  onToggle,
}: BoostCardProps) {
  const selected = selectedQuantity > 0;
  const nut = boost.nutrition?.perServing;
  const isComplete = Boolean(boost.nutrition?.isComplete);

  return (
    <div
      className={`rounded-xl border p-4 transition-all ${
        selected
          ? 'border-[#F26B1D] bg-[#FFF4EC]/60 shadow-sm'
          : 'border-[#E5E0D8] bg-white hover:border-[#D6CFC4]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-bold text-[#1C1C28]">{boost.name}</h4>
            <span className="text-sm font-extrabold text-[#F26B1D]">
              +{formatINR(boost.price)}
            </span>
          </div>
          {boost.description && (
            <p className="mt-1 text-xs text-[#64748B]">{boost.description}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-pressed={selected}
          className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
            selected
              ? 'bg-[#15803D] text-white hover:bg-[#166534]'
              : 'border border-[#E5E0D8] bg-white text-[#1C1C28] hover:border-[#F26B1D] hover:text-[#F26B1D]'
          }`}
        >
          {selected ? (
            <>
              <Check className="h-4 w-4" />
              Added
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add Boost
            </>
          )}
        </button>
      </div>

      {isComplete && nut ? (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="rounded-lg bg-[#DCFCE7] px-2.5 py-1 font-bold text-[#15803D]">
            +{roundDisplay(nut.protein, 1)} g Protein
          </span>
          <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-medium text-[#475569]">
            +{roundDisplay(nut.calories, 0)} kcal
          </span>
          <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-medium text-[#475569]">
            {roundDisplay(nut.carbs, 1)}g C · {roundDisplay(nut.fat, 1)}g F ·{' '}
            {roundDisplay(nut.fibre, 1)}g Fibre
          </span>
        </div>
      ) : (
        <div className="mt-2 text-xs text-amber-700">
          Incomplete nutrition data for this Boost item.
        </div>
      )}
    </div>
  );
}
