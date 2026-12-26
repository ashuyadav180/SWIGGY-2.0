import { roundDisplay } from '../../utils/format';

interface MacroProgressBarProps {
  label: string;
  grams: number;
  maxReference?: number;
  colorClass?: string;
}

export function MacroProgressBar({
  label,
  grams,
  maxReference = 60,
  colorClass = 'bg-[#F26B1D]',
}: MacroProgressBarProps) {
  const pct = Math.min(100, Math.max(4, Math.round((grams / maxReference) * 100)));

  return (
    <div>
      <div className="flex items-center justify-between text-xs font-medium mb-1">
        <span className="text-[#475569]">{label}</span>
        <span className="font-bold text-[#1C1C28]">{roundDisplay(grams, 1)} g</span>
      </div>
      <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${grams <= 0 ? 0 : pct}%` }}
        />
      </div>
    </div>
  );
}
