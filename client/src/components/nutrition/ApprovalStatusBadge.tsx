import type { ApprovalStatus, DietaryType } from '@nutrilens/shared';
import { CheckCircle2, Clock, FileEdit, Globe } from 'lucide-react';

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  switch (status) {
    case 'PUBLISHED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
          <Globe className="h-3.5 w-3.5" />
          Published
        </span>
      );
    case 'APPROVED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Owner Approved
        </span>
      );
    case 'PENDING_REVIEW':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <Clock className="h-3.5 w-3.5" />
          Pending Review
        </span>
      );
    case 'CALCULATED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-800">
          <Clock className="h-3.5 w-3.5" />
          Calculated (Needs Review)
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-[#64748B]">
          <FileEdit className="h-3.5 w-3.5" />
          Draft
        </span>
      );
  }
}

export function DietaryBadge({ type }: { type: DietaryType }) {
  const styles: Record<DietaryType, string> = {
    Vegan: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Vegetarian: 'bg-green-50 text-green-800 border-green-200',
    Egg: 'bg-amber-50 text-amber-800 border-amber-200',
    'Non-vegetarian': 'bg-rose-50 text-rose-800 border-rose-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[type]}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          type === 'Non-vegetarian'
            ? 'bg-rose-600'
            : type === 'Egg'
              ? 'bg-amber-500'
              : 'bg-green-600'
        }`}
      />
      {type}
    </span>
  );
}
