import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { sfx } from '../game/audio';
import { CharacterState, NpcStats, PopupRequest } from '../game/types';
import { clamp } from '../game/utils';
import { StatBar } from './StatBar';

interface PopupModalProps {
  popup: PopupRequest | null;
  state: CharacterState;
  muted: boolean;
  onDismiss: () => void;
  onGodUpdatePlayer: (patch: Partial<Pick<CharacterState, 'happiness' | 'health' | 'smarts' | 'looks' | 'fame' | 'talent' | 'karma'>>) => void;
  onGodUpdateNpc: (npcId: string, rel: number, stats: Partial<NpcStats>) => void;
}

export function PopupModal({
  popup,
  state,
  muted,
  onDismiss,
  onGodUpdatePlayer,
  onGodUpdateNpc,
}: PopupModalProps) {
  const [inputVal, setInputVal] = useState('');
  const [selectVal, setSelectVal] = useState('');
  const [extraVal, setExtraVal] = useState('');
  const [sliderVal, setSliderVal] = useState(0);

  useEffect(() => {
    if (!popup) return;
    if (popup.input) setInputVal(popup.input.defaultValue);
    if (popup.select) {
      setSelectVal(popup.select.defaultValue);
      setExtraVal(popup.select.extraSelect?.defaultValue ?? '');
    }
    if (popup.slider) setSliderVal(popup.slider.defaultValue);
  }, [popup]);

  if (!popup) return null;

  const godNpc =
    popup.godModeTarget?.kind === 'npc'
      ? state.people.find((p) => p.id === popup.godModeTarget?.npcId)
      : undefined;

  const hasChoices =
    !popup.input &&
    !popup.select &&
    !popup.slider &&
    !popup.godModeTarget &&
    (popup.buttons?.length ?? 0) >= 2;

  const isSimpleResultCard =
    popup.dismissibleBackdrop &&
    !popup.buttons?.length &&
    !popup.input &&
    !popup.select &&
    !popup.slider &&
    !popup.godModeTarget;

  // Match BitLife's signature thick colored borders:
  // - Orange-red for interactive choice/dilemma cards
  // - Blue for quick tap-to-dismiss result cards
  // - Green for positive/single-button milestone cards
  // - Red for bad/danger single-button cards
  const borderClass = hasChoices
    ? 'border-[#e64415]'
    : isSimpleResultCard
      ? 'border-[#0069c7]'
      : popup.tone === 'bad'
        ? 'border-[#d92626]'
        : popup.tone === 'award'
          ? 'border-[#e6a800]'
          : 'border-[#1d8f28]';

  const ribbonBg = hasChoices
    ? 'bg-[#e64415] text-white'
    : popup.tone === 'bad'
      ? 'bg-[#d92626] text-white'
      : popup.tone === 'award'
        ? 'bg-[#e6a800] text-amber-950'
        : isSimpleResultCard
          ? 'bg-[#0069c7] text-white'
          : 'bg-[#1d8f28] text-white';

  const titleColor = isSimpleResultCard
    ? 'text-[#005aa8] dark:text-sky-300'
    : 'text-[var(--bb-ink)]';

  const showSurprise =
    hasChoices &&
    popup.buttons &&
    popup.buttons.length >= 2 &&
    !popup.buttons.some((b) => /cancel/i.test(b.label));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={popup.title}
      onClick={() => {
        if (isSimpleResultCard) {
          sfx.feedbackDismiss(muted);
          onDismiss();
        }
      }}
    >
      <div
        className={`animate-pop-in relative w-full max-w-[325px] rounded-[18px] border-[4px] bg-[var(--bb-surface)] text-[var(--bb-ink)] shadow-2xl ${borderClass}`}
        onClick={(e) => {
          if (!isSimpleResultCard) e.stopPropagation();
        }}
      >
        {/* Top-Right Ribbon Tag (BitLife signature card header) */}
        {popup.kicker && (
          <div
            className={`absolute -top-[1px] right-0 rounded-bl-[10px] rounded-tr-[13px] px-3 py-0.5 text-[11px] font-extrabold tracking-wide shadow-sm ${ribbonBg}`}
          >
            {popup.kicker}
          </div>
        )}

        {/* Optional Top-Left Close X for simple/select/input cards */}
        {(popup.input || popup.select || popup.slider) && (
          <button
            type="button"
            onClick={() => {
              sfx.close(muted);
              onDismiss();
            }}
            aria-label="Close"
            className="absolute -top-3 -left-3 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#d92626] text-white shadow-md transition-transform active:scale-90"
          >
            <X className="h-4 w-4 stroke-[3]" />
          </button>
        )}

        <div className="max-h-[72vh] overflow-y-auto px-5 pt-6 pb-4 text-center">
          <h2 className={`font-display text-[17.5px] font-extrabold leading-snug ${titleColor}`}>
            {popup.title}
          </h2>

          {popup.body && (
            <p className="mt-2 whitespace-pre-line text-[13px] leading-[1.42] text-[var(--bb-diary)]">
              {popup.body}
            </p>
          )}

          {popup.meters && popup.meters.length > 0 && (
            <div className="mt-3.5 space-y-2 border-t border-[var(--bb-line)] pt-3 text-left">
              {popup.meters.map((m) => (
                <StatBar key={m.label} label={m.label} value={m.value} toneOverride={m.tone} compact />
              ))}
            </div>
          )}

          {popup.input && (
            <div className="mt-4 text-left">
              <label className="mb-1 block text-xs font-bold text-[var(--bb-soft)]">
                {popup.input.label}
              </label>
              <input
                type="text"
                value={inputVal}
                maxLength={24}
                placeholder={popup.input.placeholder}
                onChange={(e) => setInputVal(e.target.value)}
                className="w-full rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-2 text-[13.5px] text-[var(--bb-ink)] focus:border-[#0073d1] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  sfx.dismiss(muted);
                  const submit = popup.input?.onSubmit;
                  onDismiss();
                  submit?.(inputVal);
                }}
                className="mt-3 w-full rounded-[7px] bg-[#169122] px-4 py-2.5 text-[13.5px] font-extrabold text-white transition-transform hover:opacity-95 active:scale-[0.98]"
              >
                OK
              </button>
            </div>
          )}

          {popup.select && (
            <div className="mt-4 space-y-3 text-left">
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--bb-soft)]">
                  {popup.select.label}
                </label>
                <select
                  value={selectVal}
                  onChange={(e) => {
                    sfx.dropdown(muted);
                    setSelectVal(e.target.value);
                  }}
                  className="w-full rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-2 text-[13.5px] text-[var(--bb-ink)] focus:border-[#0073d1] focus:outline-none"
                >
                  {popup.select.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              {popup.select.extraSelect && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--bb-soft)]">
                    {popup.select.extraSelect.label}
                  </label>
                  <select
                    value={extraVal}
                    onChange={(e) => {
                      sfx.dropdown(muted);
                      setExtraVal(e.target.value);
                    }}
                    className="w-full rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-2 text-[13.5px] text-[var(--bb-ink)] focus:border-[#0073d1] focus:outline-none"
                  >
                    {popup.select.extraSelect.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sfx.choice(muted);
                    const confirm = popup.select?.onConfirm;
                    onDismiss();
                    confirm?.(selectVal, extraVal);
                  }}
                  className="w-full rounded-[7px] bg-[#0073d1] px-4 py-2.5 text-[13.5px] font-extrabold text-white transition-transform hover:opacity-95 active:scale-[0.98]"
                >
                  {popup.select.actionLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.close(muted);
                    onDismiss();
                  }}
                  className="w-full rounded-[7px] bg-slate-200 px-4 py-2 text-[12.5px] font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {popup.slider && (
            <div className="mt-4 space-y-3 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--bb-soft)]">{popup.slider.label}</span>
                <span className="font-extrabold tabular-nums text-[var(--bb-ink)]">
                  {popup.slider.formatValue(sliderVal)}
                </span>
              </div>
              <input
                type="range"
                min={popup.slider.min}
                max={popup.slider.max}
                step={popup.slider.step}
                value={sliderVal}
                onChange={(e) => setSliderVal(Number(e.target.value))}
                className="w-full accent-[#0073d1]"
              />
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sfx.choice(muted);
                    const confirm = popup.slider?.onConfirm;
                    onDismiss();
                    confirm?.(sliderVal);
                  }}
                  className="w-full rounded-[7px] bg-[#0073d1] px-4 py-2.5 text-[13.5px] font-extrabold text-white transition-transform hover:opacity-95 active:scale-[0.98]"
                >
                  {popup.slider.actionLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.close(muted);
                    onDismiss();
                  }}
                  className="w-full rounded-[7px] bg-slate-200 px-4 py-2 text-[12.5px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {popup.godModeTarget?.kind === 'player' && (
            <div className="mt-3 space-y-2.5 text-left">
              {(
                [
                  ['Happiness', 'happiness', state.happiness],
                  ['Health', 'health', state.health],
                  ['Smarts', 'smarts', state.smarts],
                  ['Looks', 'looks', state.looks],
                  ['Talent', 'talent', state.talent],
                  ['Fame', 'fame', state.fame],
                  ['Karma', 'karma', state.karma],
                ] as const
              ).map(([label, key, val]) => (
                <div key={key} className="grid grid-cols-[80px_1fr_32px] items-center gap-2 text-xs">
                  <span className="font-bold">{label}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={clamp(val)}
                    onChange={(e) => onGodUpdatePlayer({ [key]: Number(e.target.value) })}
                    className="w-full accent-[#0073d1]"
                  />
                  <span className="text-right font-extrabold tabular-nums">{clamp(val)}</span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  sfx.dismiss(muted);
                  onDismiss();
                }}
                className="mt-2 w-full rounded-[7px] bg-[#169122] px-4 py-2.5 text-[13.5px] font-extrabold text-white"
              >
                Done
              </button>
            </div>
          )}

          {godNpc && (
            <div className="mt-3 space-y-2.5 text-left">
              <div className="grid grid-cols-[90px_1fr_32px] items-center gap-2 text-xs">
                <span className="font-bold">Relationship</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={clamp(godNpc.rel)}
                  onChange={(e) => onGodUpdateNpc(godNpc.id, Number(e.target.value), {})}
                  className="w-full accent-[#0073d1]"
                />
                <span className="text-right font-extrabold tabular-nums">{clamp(godNpc.rel)}</span>
              </div>
              {(Object.keys(godNpc.stats) as Array<keyof NpcStats>).map((key) => (
                <div key={key} className="grid grid-cols-[90px_1fr_32px] items-center gap-2 text-xs">
                  <span className="font-bold">{key}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={clamp(godNpc.stats[key])}
                    onChange={(e) =>
                      onGodUpdateNpc(godNpc.id, godNpc.rel, { [key]: Number(e.target.value) })
                    }
                    className="w-full accent-[#0073d1]"
                  />
                  <span className="text-right font-extrabold tabular-nums">
                    {clamp(godNpc.stats[key])}
                  </span>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  sfx.dismiss(muted);
                  onDismiss();
                }}
                className="mt-2 w-full rounded-[7px] bg-[#169122] px-4 py-2.5 text-[13.5px] font-extrabold text-white"
              >
                Done
              </button>
            </div>
          )}

          {!popup.input && !popup.select && !popup.slider && !popup.godModeTarget && (
            <div className="mt-4 flex flex-col gap-2">
              {popup.buttons && popup.buttons.length > 0 ? (
                <>
                  {popup.buttons.map((b, idx) => {
                    const cls = hasChoices
                      ? 'bg-[#0073d1] text-white hover:bg-[#0063b5]'
                      : b.variant === 'danger'
                        ? 'bg-[#d92626] text-white hover:bg-[#b91c1c]'
                        : b.variant === 'secondary'
                          ? 'bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100'
                          : 'bg-[#169122] text-white hover:bg-[#127a1d]';
                    return (
                      <button
                        key={`${b.label}-${idx}`}
                        type="button"
                        onClick={() => {
                          if (hasChoices) sfx.choice(muted);
                          else sfx.dismiss(muted);
                          onDismiss();
                          b.onClick?.();
                        }}
                        className={`min-h-[40px] w-full rounded-[7px] px-3 py-2 text-[13px] font-extrabold transition-transform active:scale-[0.98] ${cls}`}
                      >
                        {b.label}
                      </button>
                    );
                  })}
                  {showSurprise && popup.buttons && (
                    <button
                      type="button"
                      onClick={() => {
                        sfx.dice(muted);
                        const chosen =
                          popup.buttons![Math.floor(Math.random() * popup.buttons!.length)];
                        onDismiss();
                        chosen.onClick?.();
                      }}
                      className="mt-0.5 flex items-center justify-center gap-1 py-1 text-[11.5px] font-bold text-[#0069c7] hover:underline dark:text-sky-300"
                    >
                      <span>😊</span>
                      <span>Surprise me!</span>
                    </button>
                  )}
                </>
              ) : isSimpleResultCard ? (
                <div className="pt-1 text-[10.5px] font-semibold text-[var(--bb-soft)]">
                  tap anywhere to continue
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sfx.dismiss(muted);
                    onDismiss();
                  }}
                  className="min-h-[40px] w-full rounded-[7px] bg-[#169122] px-4 py-2 text-[13.5px] font-extrabold text-white transition-transform hover:opacity-95 active:scale-[0.98]"
                >
                  {popup.dismissLabel ?? 'OK'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
