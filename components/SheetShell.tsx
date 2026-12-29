import React from 'react';
import { ChevronLeft, ChevronRight, Lock, X } from 'lucide-react';
import { sfx } from '../game/audio';

interface SheetShellProps {
  title: string;
  canGoBack: boolean;
  onBack: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

export function SheetShell({ title, canGoBack, onBack, onClose, children }: SheetShellProps) {
  return (
    <div
      className="animate-sheet-in absolute inset-0 z-30 flex flex-col overflow-hidden bg-[var(--bb-bg)] text-[var(--bb-ink)]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex h-[42px] shrink-0 items-center justify-between bg-[#004e92] px-2.5 text-white shadow-sm">
        <button
          type="button"
          onClick={canGoBack ? onBack : onClose}
          aria-label={canGoBack ? 'Back' : 'Close'}
          className="flex h-7 w-7 items-center justify-center rounded-full border-[2px] border-white/85 bg-transparent text-white transition-transform hover:bg-white/15 active:scale-90"
        >
          {canGoBack ? (
            <ChevronLeft className="h-4 w-4 stroke-[3]" />
          ) : (
            <X className="h-4 w-4 stroke-[3]" />
          )}
        </button>

        <h2 className="font-display truncate px-2 text-[14.5px] font-black uppercase tracking-wider">
          {title}
        </h2>

        {canGoBack ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-full border-[2px] border-white/75 text-white transition-transform hover:bg-white/15 active:scale-90"
          >
            <X className="h-3.5 w-3.5 stroke-[3]" />
          </button>
        ) : (
          <div className="w-7" />
        )}
      </div>

      <div className="flex-1 overflow-y-auto bg-[var(--bb-surface)] pb-8">{children}</div>
    </div>
  );
}

export function SheetSection({ title }: { title: string }) {
  return (
    <div className="border-y border-[#c7d1dc] bg-[#8d9ba8] px-3 py-1 text-center text-[11px] font-extrabold tracking-wide text-white dark:border-slate-700 dark:bg-slate-700">
      {title}
    </div>
  );
}

interface SheetRowProps {
  icon?: string;
  title: string;
  subtitle?: React.ReactNode;
  rightText?: string;
  locked?: boolean;
  onClick?: () => void;
  danger?: boolean;
}

export function SheetRow({
  icon,
  title,
  subtitle,
  rightText,
  locked,
  onClick,
  danger,
}: SheetRowProps) {
  return (
    <button
      type="button"
      onClick={() => {
        if (locked) sfx.bounds();
        else sfx.row();
        onClick?.();
      }}
      className={`flex min-h-[54px] w-full items-center gap-2.5 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] px-3.5 py-2.5 text-left transition-colors active:bg-[var(--bb-surface-alt)] ${
        locked ? 'opacity-55' : 'hover:bg-[var(--bb-surface-alt)]'
      }`}
    >
      {icon && (
        <span className={`w-8 shrink-0 text-center text-[22px] leading-none ${locked ? 'grayscale' : ''}`}>
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div
          className={`truncate text-[13.5px] font-bold leading-snug ${
            danger ? 'text-red-600 dark:text-red-400' : 'text-[var(--bb-ink)]'
          }`}
        >
          {title}
        </div>
        {subtitle && (
          <div className="mt-0.5 text-[11.5px] leading-tight text-[var(--bb-soft)]">{subtitle}</div>
        )}
      </div>
      {rightText && (
        <span className="shrink-0 text-[11.5px] font-bold tabular-nums text-[var(--bb-soft)]">
          {rightText}
        </span>
      )}
      {locked ? (
        <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--bb-soft)]" />
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--bb-soft)]" />
      )}
    </button>
  );
}
