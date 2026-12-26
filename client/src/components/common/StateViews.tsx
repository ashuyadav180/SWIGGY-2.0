import React from 'react';
import { AlertCircle, RefreshCw, SearchX } from 'lucide-react';

export function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-[#E5E0D8] bg-white p-4 shadow-sm animate-pulse"
        >
          <div className="h-44 w-full rounded-xl bg-stone-200 mb-4" />
          <div className="h-5 w-2/3 rounded bg-stone-200 mb-2" />
          <div className="h-4 w-1/2 rounded bg-stone-100 mb-4" />
          <div className="grid grid-cols-3 gap-2">
            <div className="h-10 rounded-lg bg-stone-100" />
            <div className="h-10 rounded-lg bg-stone-100" />
            <div className="h-10 rounded-lg bg-stone-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CFC4] bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF8F5] text-[#64748B]">
        <SearchX className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-[#1C1C28]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#64748B]">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-red-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-red-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      )}
    </div>
  );
}
