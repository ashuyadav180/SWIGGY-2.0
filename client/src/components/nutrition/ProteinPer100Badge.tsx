import { Sparkles } from 'lucide-react';
import { roundDisplay } from '../../utils/format';

interface ProteinPer100BadgeProps {
  value: number | null | undefined;
  compact?: boolean;
}

export function ProteinPer100Badge({ value, compact = false }: ProteinPer100BadgeProps) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-[#64748B]">
        Protein/₹100 N/A
      </span>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-xl bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      } font-bold`}
      title="Protein per ₹100 — before fees"
    >
      <Sparkles className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      <span>{roundDisplay(value, 1)} g / ₹100</span>
      {!compact && (
        <span className="font-normal text-[11px] text-[#166534] ml-0.5">
          (before fees)
        </span>
      )}
    </div>
  );
}
