import type { CartLine } from '@nutrilens/shared';
import { Minus, Plus, Trash2, Zap } from 'lucide-react';
import { formatINR, roundDisplay } from '../../utils/format';

interface CartItemRowProps {
  line: CartLine;
  onUpdateQty: (qty: number) => void;
  onRemoveBoost: (boostId: string) => void;
  onRemoveLine: () => void;
}

export function CartItemRow({
  line,
  onUpdateQty,
  onRemoveBoost,
  onRemoveLine,
}: CartItemRowProps) {
  return (
    <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <img
            src={line.image || '/images/paneer-rice-bowl.jpg'}
            alt={line.name}
            className="h-20 w-20 shrink-0 rounded-xl object-cover bg-stone-100 border border-[#E5E0D8]"
          />
          <div>
            <h3 className="text-base font-bold text-[#1C1C28]">{line.name}</h3>
            <p className="text-xs text-[#64748B]">{line.restaurantName}</p>
            <p className="mt-1 text-sm font-semibold text-[#1C1C28]">
              {formatINR(line.unitPrice)} each
            </p>

            {line.selectedBoostItems.length > 0 && (
              <div className="mt-2 space-y-1">
                {line.selectedBoostItems.map((b) => (
                  <div
                    key={b.boostId}
                    className="inline-flex items-center gap-2 mr-2 rounded-lg bg-[#FFF4EC] border border-orange-200 px-2.5 py-1 text-xs"
                  >
                    <Zap className="h-3.5 w-3.5 text-[#F26B1D]" />
                    <span className="font-medium text-[#1C1C28]">
                      {b.name} (+{formatINR(b.price)}/meal)
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveBoost(b.boostId)}
                      aria-label={`Remove ${b.name} boost`}
                      className="text-[#64748B] hover:text-red-600 font-bold"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3">
          <div className="text-right">
            <div className="text-lg font-extrabold text-[#1C1C28]">
              {formatINR(line.lineSubtotal)}
            </div>
            {line.lineNutritionTotal ? (
              <div className="text-xs font-medium text-[#15803D]">
                {roundDisplay(line.lineNutritionTotal.calories, 0)} kcal ·{' '}
                {roundDisplay(line.lineNutritionTotal.protein, 1)}g protein
              </div>
            ) : (
              <div className="text-xs text-[#64748B]">Nutrition not available</div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-[#E5E0D8] bg-[#FAF8F5]">
              <button
                type="button"
                onClick={() => onUpdateQty(line.quantity - 1)}
                aria-label={`Decrease quantity of ${line.name}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-l-xl hover:bg-stone-200 transition-colors"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[32px] text-center text-sm font-bold">
                {line.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(line.quantity + 1)}
                aria-label={`Increase quantity of ${line.name}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-r-xl hover:bg-stone-200 transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onRemoveLine}
              aria-label={`Remove ${line.name} from cart`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E0D8] text-[#64748B] hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
