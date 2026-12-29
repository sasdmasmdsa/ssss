import { clamp, statTone } from '../game/utils';

interface StatBarProps {
  label: string;
  value: number;
  showPercent?: boolean;
  compact?: boolean;
  toneOverride?: 'good' | 'warn' | 'bad';
}

export function StatBar({
  label,
  value,
  showPercent = true,
  compact = false,
  toneOverride,
}: StatBarProps) {
  const v = clamp(value);
  const tone = toneOverride ?? statTone(v);
  const fillClass =
    tone === 'bad'
      ? 'bg-red-600 dark:bg-red-500'
      : tone === 'warn'
        ? 'bg-amber-500'
        : 'bg-emerald-600 dark:bg-emerald-500';
  const textTone =
    tone === 'bad'
      ? 'text-red-700 dark:text-red-400'
      : tone === 'warn'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-[var(--bb-ink)]';

  return (
    <div className={`grid items-center gap-2 ${compact ? 'grid-cols-[120px_1fr_36px] text-xs' : 'grid-cols-[120px_1fr_42px] text-[13px]'}`}>
      <span className="truncate font-medium text-[var(--bb-ink)]">{label}</span>
      <div
        className={`overflow-hidden rounded-full bg-[var(--bb-line)] ${compact ? 'h-2' : 'h-2.5'}`}
        role="progressbar"
        aria-label={label}
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${fillClass}`}
          style={{ width: `${v}%` }}
        />
      </div>
      {showPercent && (
        <span className={`text-right font-semibold tabular-nums ${textTone}`}>{v}%</span>
      )}
    </div>
  );
}
