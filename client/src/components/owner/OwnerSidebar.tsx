import { NavLink } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, Store, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function OwnerSidebar() {
  const { restaurants, selectedRestaurantId, setSelectedRestaurantId } = useApp();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#F26B1D] text-white shadow-sm'
        : 'text-[#1C1C28] hover:bg-[#FFF4EC] hover:text-[#F26B1D]'
    }`;

  return (
    <aside className="w-full lg:w-64 shrink-0 space-y-4">
      <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm">
        <label
          htmlFor="owner-restaurant-select"
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B]"
        >
          <Store className="h-3.5 w-3.5 text-[#F26B1D]" />
          Active Eatery
        </label>
        <select
          id="owner-restaurant-select"
          value={selectedRestaurantId}
          onChange={(e) => setSelectedRestaurantId(e.target.value)}
          className="mt-2 w-full min-h-[44px] rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-sm font-semibold text-[#1C1C28]"
        >
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} {r.isFictionalSample ? '(Sample)' : ''}
            </option>
          ))}
        </select>

        <nav className="mt-4 space-y-1.5" aria-label="Owner portal navigation">
          <NavLink to="/owner" end className={navClass}>
            <LayoutDashboard className="h-4 w-4" />
            Dashboard Overview
          </NavLink>
          <NavLink to="/owner/meals" className={navClass}>
            <UtensilsCrossed className="h-4 w-4" />
            Dishes &amp; Boosts
          </NavLink>
          <NavLink to="/owner/recipe/new" className={navClass}>
            <PlusCircle className="h-4 w-4" />
            New Dish Recipe
          </NavLink>
        </nav>
      </div>
    </aside>
  );
}
