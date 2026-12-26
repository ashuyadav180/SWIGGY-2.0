import type { Nutrients } from '@nutrilens/shared';
import { ShieldCheck } from 'lucide-react';
import { roundDisplay } from '../../utils/format';
import { MacroProgressBar } from './MacroProgressBar';

interface NutritionCardProps {
  nutrition: Nutrients | null;
  isApproved: boolean;
  estimationLabel?: string;
  dataSourceLabel?: string;
  title?: string;
}

export function NutritionCard({
  nutrition,
  isApproved,
  estimationLabel = "Estimated from the restaurant's recipe",
  dataSourceLabel,
  title = 'Nutrition per serving',
}: NutritionCardProps) {
  if (!nutrition || !isApproved) {
    return (
      <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5">
        <h3 className="text-base font-bold text-[#1C1C28]">{title}</h3>
        <p className="mt-2 text-sm text-[#64748B]">
          Nutrition data is not available for this dish. Only owner-reviewed, complete
          recipe calculations are displayed.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-bold text-[#1C1C28]">{title}</h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
          <ShieldCheck className="h-3.5 w-3.5" />
          {estimationLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 mb-5">
        <div className="rounded-xl bg-[#FFF4EC] p-3 text-center">
          <div className="text-xs font-medium text-[#64748B]">Calories</div>
          <div className="mt-0.5 text-lg font-extrabold text-[#1C1C28]">
            {roundDisplay(nutrition.calories, 0)}
          </div>
          <div className="text-[11px] text-[#64748B]">kcal</div>
        </div>
        <div className="rounded-xl bg-[#DCFCE7] p-3 text-center">
          <div className="text-xs font-medium text-[#166534]">Protein</div>
          <div className="mt-0.5 text-lg font-extrabold text-[#15803D]">
            {roundDisplay(nutrition.protein, 1)} g
          </div>
          <div className="text-[11px] text-[#166534]">per serving</div>
        </div>
        <div className="rounded-xl bg-[#FAF8F5] p-3 text-center border border-[#E5E0D8]">
          <div className="text-xs font-medium text-[#64748B]">Carbs</div>
          <div className="mt-0.5 text-lg font-bold text-[#1C1C28]">
            {roundDisplay(nutrition.carbs, 1)} g
          </div>
        </div>
        <div className="rounded-xl bg-[#FAF8F5] p-3 text-center border border-[#E5E0D8]">
          <div className="text-xs font-medium text-[#64748B]">Fat</div>
          <div className="mt-0.5 text-lg font-bold text-[#1C1C28]">
            {roundDisplay(nutrition.fat, 1)} g
          </div>
        </div>
        <div className="rounded-xl bg-[#FAF8F5] p-3 text-center border border-[#E5E0D8] col-span-2 sm:col-span-1">
          <div className="text-xs font-medium text-[#64748B]">Fibre</div>
          <div className="mt-0.5 text-lg font-bold text-[#1C1C28]">
            {roundDisplay(nutrition.fibre, 1)} g
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <MacroProgressBar
          label="Protein"
          grams={nutrition.protein}
          maxReference={40}
          colorClass="bg-[#15803D]"
        />
        <MacroProgressBar
          label="Carbohydrates"
          grams={nutrition.carbs}
          maxReference={90}
          colorClass="bg-[#F26B1D]"
        />
        <MacroProgressBar
          label="Fat"
          grams={nutrition.fat}
          maxReference={40}
          colorClass="bg-amber-500"
        />
        <MacroProgressBar
          label="Dietary Fibre"
          grams={nutrition.fibre}
          maxReference={20}
          colorClass="bg-emerald-500"
        />
      </div>

      {dataSourceLabel && (
        <p className="mt-4 text-xs text-[#64748B]">
          <strong>Data Source:</strong> {dataSourceLabel}
        </p>
      )}
    </div>
  );
}
