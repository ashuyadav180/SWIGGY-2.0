import { Link } from 'react-router-dom';
import { Calculator, CheckCircle2, Info, ShieldCheck, Sparkles, Zap } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#B44406]">
          About NutriLens
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-[#1C1C28]">
          Transparent Nutrition &amp; Value per Rupee for Campus Meals
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569]">
          College students eating at messes, canteens, and small local eateries rarely know
          how much protein or calories a meal provides, or which affordable meal offers the
          best nutritional value for their budget. Small eateries also lack expensive
          nutrition-analysis systems. NutriLens bridges that gap with owner-reviewed,
          recipe-based estimates.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-sm">
          <Calculator className="h-5 w-5 text-[#F26B1D]" />
          <h2 className="mt-3 text-base font-bold text-[#1C1C28]">
            Recipe-Based Methodology
          </h2>
          <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
            For each ingredient: <code>(grams ÷ 100) × nutrient per 100g</code>. Totals are
            divided by servings cleanly in our backend engine. Missing nutrition data or
            undefined unit conversions block approval rather than silently guessing.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-sm">
          <Sparkles className="h-5 w-5 text-[#15803D]" />
          <h2 className="mt-3 text-base font-bold text-[#1C1C28]">
            Protein per ₹100 (Before Fees)
          </h2>
          <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
            Calculated as <code>(Protein per serving ÷ Menu price) × 100</code>. Delivery
            charges and platform fees are excluded so students can compare core meal value
            fairly across eateries.
          </p>
        </div>
      </div>

      {/* Proposed Pilot Concept (Part 24.1) */}
      <section className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-[#15803D]" />
          <h2 className="text-lg font-extrabold text-[#1C1C28]">
            Proposed Campus Pilot Concept (Hypotheses)
          </h2>
        </div>
        <p className="text-sm text-[#475569]">
          The following pilot scope and measures are proposed hypotheses to evaluate product
          adoption, not proven outcomes:
        </p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm text-[#1C1C28] pt-1">
          <li className="rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] p-3">
            <strong>Scope:</strong> 1 campus · 3 partner eateries · 10 dishes per eatery · 4
            weeks
          </li>
          <li className="rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] p-3">
            <strong>Measures to Test:</strong> Approved dishes published, student discovery
            sessions, protein-per-₹100 sort usage, Boost add-on selection, repeat use, and
            eatery participation.
          </li>
        </ul>
      </section>

      {/* Illustrative Business Calculation (Part 24.2) */}
      <section className="rounded-2xl border border-[#E5E0D8] bg-[#FFF4EC] p-6 space-y-2">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-[#F26B1D]" />
          <h2 className="text-base font-extrabold text-[#1C1C28]">
            Illustrative Boost Scenario (Not a Forecast)
          </h2>
        </div>
        <p className="text-sm text-[#475569] leading-relaxed">
          As an illustrative arithmetic example only (not a forecast or actual result): if
          10% of 500 orders select an optional ₹25 Boost add-on (such as curd, sprouts, or
          boiled egg), that equals <strong>50 additional add-ons × ₹25 = ₹1,250</strong> in
          additional order value while increasing meal protein.
        </p>
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-[#E5E0D8] bg-white p-5 text-xs text-[#64748B]">
        <Info className="h-4 w-4 shrink-0 text-[#F26B1D] mt-0.5" />
        <p>
          All sample eateries (Campus Kitchen, Green Bowl Cafe) and sample nutrition numbers
          in this local prototype are for demonstration only. Verify food-composition tables
          against ICMR-NIN IFCT 2017 before production deployment.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/meals"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F26B1D] px-5 py-2.5 text-sm font-bold text-white"
        >
          Explore Meals
        </Link>
        <Link
          to="/privacy"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E5E0D8] bg-white px-5 py-2.5 text-sm font-bold text-[#1C1C28]"
        >
          <ShieldCheck className="h-4 w-4 text-[#15803D]" />
          Privacy &amp; Security Notes
        </Link>
      </div>
    </div>
  );
}
