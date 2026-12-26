import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="text-6xl font-extrabold text-[#F26B1D]">404</div>
      <h1 className="mt-3 text-2xl font-extrabold text-[#1C1C28]">Page not found</h1>
      <p className="mt-2 text-sm text-[#64748B]">
        The page you requested does not exist or may have been moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F26B1D] px-5 py-2.5 text-sm font-bold text-white"
        >
          <Home className="h-4 w-4" />
          Go Home
        </Link>
        <Link
          to="/meals"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E5E0D8] bg-white px-5 py-2.5 text-sm font-bold text-[#1C1C28]"
        >
          <Search className="h-4 w-4" />
          Explore Meals
        </Link>
      </div>
    </div>
  );
}
