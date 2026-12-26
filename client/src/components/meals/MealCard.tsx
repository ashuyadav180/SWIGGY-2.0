import type { MenuItem } from '@nutrilens/shared';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Flame, Store } from 'lucide-react';
import { formatINR, roundDisplay } from '../../utils/format';
import { DietaryBadge } from '../nutrition/ApprovalStatusBadge';
import { ProteinPer100Badge } from '../nutrition/ProteinPer100Badge';

export function MealCard({ meal }: { meal: MenuItem }) {
  const hasNutrition = Boolean(meal.nutrition?.isApproved && meal.nutrition?.isComplete);
  const perServing = meal.nutrition?.perServing;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E0D8] bg-white shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      <Link
        to={`/meal/${meal.id}`}
        className="relative block aspect-[16/10] overflow-hidden bg-stone-100"
      >
        <img
          src={meal.image || '/images/paneer-rice-bowl.jpg'}
          alt={meal.name}
          loading="lazy"
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <DietaryBadge type={meal.dietaryType} />
          {meal.isSampleData && (
            <span className="rounded-full bg-[#1C1C28]/80 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Sample
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-semibold text-white drop-shadow-xs">
          <Store className="h-3.5 w-3.5 text-[#F26B1D]" />
          <span>{meal.restaurantName || 'Campus Eatery'}</span>
        </div>
        <div className="absolute bottom-3 right-3 rounded-xl bg-white px-3 py-1 text-base font-extrabold text-[#1C1C28] shadow-md">
          {formatINR(meal.price)}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
          <span className="rounded-md bg-[#FAF8F5] border border-[#E5E0D8] px-2 py-0.5 font-semibold text-[#475569]">
            {meal.category}
          </span>
          {hasNutrition && perServing && (
            <span className="inline-flex items-center gap-1 font-medium text-[#475569]">
              <Flame className="h-3.5 w-3.5 text-[#F26B1D]" />
              {roundDisplay(perServing.calories, 0)} kcal
            </span>
          )}
        </div>

        <Link
          to={`/meal/${meal.id}`}
          className="mt-2 text-lg font-extrabold tracking-tight text-[#1C1C28] hover:text-[#F26B1D] transition-colors line-clamp-1"
        >
          {meal.name}
        </Link>

        <p className="mt-1 text-xs leading-relaxed text-[#64748B] line-clamp-2">
          {meal.description || 'Prepared fresh with transparent recipe breakdown.'}
        </p>

        <div className="mt-3.5">
          {hasNutrition ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ProteinPer100Badge value={meal.nutrition?.proteinPer100Rupees} compact />
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]"
                title="Estimated from owner-reviewed recipe"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Recipe Approved
              </span>
            </div>
          ) : (
            <div className="rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-medium text-[#64748B]">
              Nutrition not available
            </div>
          )}
        </div>

        {hasNutrition && perServing && (
          <div className="mt-3.5 grid grid-cols-5 gap-1.5 rounded-xl bg-[#FAF8F5] p-2.5 text-center border border-[#E5E0D8]">
            <div>
              <div className="text-[10px] font-medium text-[#64748B]">Cal</div>
              <div className="text-xs font-bold text-[#1C1C28]">
                {roundDisplay(perServing.calories, 0)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#15803D] font-bold">Prot</div>
              <div className="text-xs font-extrabold text-[#15803D]">
                {roundDisplay(perServing.protein, 1)}g
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[#64748B]">Carb</div>
              <div className="text-xs font-bold text-[#1C1C28]">
                {roundDisplay(perServing.carbs, 1)}g
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[#64748B]">Fat</div>
              <div className="text-xs font-bold text-[#1C1C28]">
                {roundDisplay(perServing.fat, 1)}g
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[#64748B]">Fibre</div>
              <div className="text-xs font-bold text-[#1C1C28]">
                {roundDisplay(perServing.fibre, 1)}g
              </div>
            </div>
          </div>
        )}

        <div className="mt-auto pt-4">
          <Link
            to={`/meal/${meal.id}`}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F26B1D] px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#D9580E] transition-colors"
          >
            View Details &amp; Boost
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
