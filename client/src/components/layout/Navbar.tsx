import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { ChefHat, Menu, ShoppingBag, Utensils, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function Navbar() {
  const { cartCount } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#FFF4EC] text-[#F26B1D]'
        : 'text-[#1C1C28] hover:bg-stone-100'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#1C1C28]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F26B1D] text-white shadow-sm">
            <Utensils className="h-5 w-5" />
          </span>
          <span>
            Nutri<span className="text-[#F26B1D]">Lens</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/meals" className={linkClass}>
            Explore Meals
          </NavLink>
          <NavLink to="/owner" className={linkClass}>
            <ChefHat className="h-4 w-4" />
            Owner Portal
          </NavLink>
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `ml-2 inline-flex items-center gap-2 min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-[#D9580E] text-white'
                  : 'bg-[#1C1C28] text-white hover:bg-[#313144]'
              }`
            }
          >
            <ShoppingBag className="h-4 w-4" />
            Cart
            {cartCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F26B1D] px-1.5 text-xs font-bold text-white">
                {cartCount}
              </span>
            )}
          </NavLink>
        </nav>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            aria-label={`Shopping cart with ${cartCount} items`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1C1C28] text-white"
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F26B1D] px-1 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E0D8] text-[#1C1C28]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          className="border-t border-[#E5E0D8] bg-white px-4 py-3 md:hidden flex flex-col gap-1"
          aria-label="Mobile navigation"
        >
          <NavLink
            to="/"
            end
            className={linkClass}
            onClick={() => setMobileOpen(false)}
          >
            Home
          </NavLink>
          <NavLink
            to="/meals"
            className={linkClass}
            onClick={() => setMobileOpen(false)}
          >
            Explore Meals
          </NavLink>
          <NavLink
            to="/owner"
            className={linkClass}
            onClick={() => setMobileOpen(false)}
          >
            <ChefHat className="h-4 w-4" />
            Owner Portal
          </NavLink>
          <NavLink
            to="/owner/meals"
            className={linkClass}
            onClick={() => setMobileOpen(false)}
          >
            Manage Dishes
          </NavLink>
          <NavLink
            to="/about"
            className={linkClass}
            onClick={() => setMobileOpen(false)}
          >
            About
          </NavLink>
          <NavLink
            to="/privacy"
            className={linkClass}
            onClick={() => setMobileOpen(false)}
          >
            Privacy
          </NavLink>
        </nav>
      )}
    </header>
  );
}
