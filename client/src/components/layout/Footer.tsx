import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, RotateCcw, Utensils } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function Footer() {
  const { setActivityPanelOpen, resetDemoData } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <footer className="mt-16 border-t border-[#E5E0D8] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 text-lg font-extrabold text-[#1C1C28]">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F26B1D] text-white">
                <Utensils className="h-4 w-4" />
              </span>
              <span>
                Nutri<span className="text-[#F26B1D]">Lens</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#64748B]">
              Transparent recipe-based nutrition estimates and protein-per-₹100 discovery
              built for small campus eateries and budget-conscious college students.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
              <strong>Nutrition Disclaimer:</strong> Displayed nutrition values are
              estimates calculated from the restaurant&apos;s declared recipe and
              food-composition reference tables. They are not laboratory-verified and do
              not constitute medical or dietary advice.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1C28]">
              For Students
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#475569]">
              <li>
                <Link to="/meals" className="hover:text-[#F26B1D] transition-colors">
                  Explore Meals
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-[#F26B1D] transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#F26B1D] transition-colors">
                  Methodology &amp; Pilot
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1C28]">
              For Restaurant Owners
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#475569]">
              <li>
                <Link to="/owner" className="hover:text-[#F26B1D] transition-colors">
                  Owner Dashboard
                </Link>
              </li>
              <li>
                <Link to="/owner/meals" className="hover:text-[#F26B1D] transition-colors">
                  Manage Menu &amp; Boosts
                </Link>
              </li>
              <li>
                <Link
                  to="/owner/recipe/new"
                  className="hover:text-[#F26B1D] transition-colors"
                >
                  Create Dish Recipe
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[#F26B1D] transition-colors">
                  Privacy &amp; Security
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-[#E5E0D8] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>
            NutriLens Local Prototype · Sample campus eateries are fictional · No real
            orders or payments are placed.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActivityPanelOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5 font-semibold text-[#1C1C28] hover:border-[#F26B1D] transition-colors"
            >
              <Activity className="h-3.5 w-3.5 text-[#F26B1D]" />
              Integration Status
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5 font-semibold text-[#1C1C28] hover:border-[#F26B1D] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#64748B]" />
              Reset Demo
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Demo Data?"
        description="This will restore the two fictional sample restaurants (Campus Kitchen and Green Bowl Cafe), six sample meals, sample Boost add-ons, and clear the shopping cart. Any custom dishes or edits will be reset."
        confirmLabel="Restore Sample Data"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          void resetDemoData();
        }}
      />
    </footer>
  );
}
