import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Baby,
  Briefcase,
  Clapperboard,
  GraduationCap,
  Heart,
  Lock,
  Menu,
  MoreHorizontal,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AvatarSvg } from './components/AvatarSvg';
import { renderCareerSheet, SheetContext } from './components/CareerSheets';
import { renderLifeSheet } from './components/LifeSheets';
import { PopupModal } from './components/PopupModal';
import { SheetShell } from './components/SheetShell';
import { preloadCoreAudio, setAudioMuted, sfx } from './game/audio';
import { buildCuredPopup, recordCuredIllness } from './game/diseaseSystem';
import {
  addLog,
  computeLifeSummary,
  continueAsChild,
  createNewLife,
  getCountry,
  getStatusLabel,
  META_KEY,
  SAVE_KEY,
} from './game/engine';
import {
  CHALLENGES,
  getChallengeProgress,
  pickPrayFlavor,
  rollHeirloom,
  talentBadgeEmoji,
} from './game/extras';
import {
  CharacterState,
  CustomLifeOptions,
  DiaryEntry,
  HeirloomItem,
  NpcStats,
  PopupRequest,
  SavedMeta,
  SheetRoute,
} from './game/types';
import { clamp, formatMoney, npcAgeOf, pick, rand, uid } from './game/utils';
import { runYearTick } from './game/yearTick';

interface FloatingDelta {
  id: string;
  label: string;
  delta: number;
}

interface ConfettiPiece {
  id: string;
  emoji: string;
  dx: number;
  dy: number;
}

function loadInitialState(): CharacterState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CharacterState;
      if (parsed && typeof parsed.age === 'number' && Array.isArray(parsed.diary)) {
        const migratedHeirlooms: HeirloomItem[] = Array.isArray(parsed.heirlooms)
          ? parsed.heirlooms.map((h) => ({
              id: h.id,
              name: h.name,
              icon: h.icon,
              value: h.value,
              rarity: h.rarity ?? 'Common',
              condition: h.condition ?? 80,
              ageYears: h.ageYears ?? 10,
              playedThisYear: h.playedThisYear ?? false,
              refurbished: h.refurbished ?? false,
            }))
          : [];
        return {
          ...parsed,
          specialTalent: parsed.specialTalent ?? 'Acting',
          heirloomReady: parsed.heirloomReady ?? true,
          heirlooms: migratedHeirlooms,
          prayReady: parsed.prayReady ?? true,
          prisonBehavior: parsed.prisonBehavior ?? 65,
          prisonRespect: parsed.prisonRespect ?? 45,
          prisonRelations: parsed.prisonRelations ?? 50,
          formerlySuffered: parsed.formerlySuffered ?? [],
          infertile: parsed.infertile ?? false,
          willpower: parsed.willpower ?? 55,
          totalTripsTaken: parsed.totalTripsTaken ?? 0,
          challengeCompletedIds: parsed.challengeCompletedIds ?? [],
        };
      }
    }
  } catch {
    // ignore corrupted save
  }
  return createNewLife();
}

function loadInitialMeta(): SavedMeta {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedMeta;
      if (parsed && Array.isArray(parsed.cemetery)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted meta
  }
  return { cemetery: [], ribbons: [], darkMode: false };
}

function ClassicStatRow({
  label,
  emoji,
  value,
  compact,
  accentOverride,
}: {
  label: string;
  emoji: string;
  value: number;
  compact?: boolean;
  accentOverride?: string;
}) {
  const v = clamp(value);
  const fillColor =
    accentOverride ?? (v >= 60 ? '#1b9e25' : v >= 30 ? '#f4a400' : '#f25c05');
  const isLow = v < 20 && !accentOverride;
  const textInsideFill = v >= 42;

  return (
    <div className="grid grid-cols-[112px_1fr] items-center">
      <div className="flex items-center justify-end gap-1.5 pr-2">
        {isLow && (
          <span className="text-[11px] leading-none" title="Critically low">
            ⚠️
          </span>
        )}
        <span
          className={`${compact ? 'text-[12px]' : 'text-[12.5px]'} font-extrabold text-[#004b93] dark:text-sky-300`}
        >
          {label}
        </span>
        <span className={`w-5 text-center ${compact ? 'text-[15.5px]' : 'text-[17.5px]'} leading-none`}>
          {emoji}
        </span>
      </div>
      <div className={`border-l border-[#cfd8e3] ${compact ? 'py-[2px]' : 'py-[3px]'} dark:border-slate-600`}>
        <div className={`relative ${compact ? 'h-[18px]' : 'h-[20px]'} bg-[#e1e9f2] dark:bg-slate-700/80`}>
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{ width: `${v}%`, backgroundColor: fillColor }}
          />
          {textInsideFill ? (
            <span
              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 pr-1.5 ${
                compact ? 'text-[10.5px]' : 'text-[11.5px]'
              } font-extrabold tabular-nums text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]`}
              style={{ right: `${100 - v}%` }}
            >
              {v}%
            </span>
          ) : (
            <span
              className={`pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 ${
                compact ? 'text-[10.5px]' : 'text-[11.5px]'
              } font-extrabold tabular-nums text-[#004b93] dark:text-white`}
            >
              {v}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<CharacterState>(loadInitialState);
  const [history, setHistory] = useState<CharacterState[]>([]);
  const [meta, setMeta] = useState<SavedMeta>(loadInitialMeta);
  const [sheetStack, setSheetStack] = useState<SheetRoute[]>([]);
  const [lastRoute, setLastRoute] = useState<SheetRoute | null>(null);
  const [popupQueue, setPopupQueue] = useState<PopupRequest[]>([]);
  const [deltas, setDeltas] = useState<FloatingDelta[]>([]);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const prevStatsRef = useRef<{
    id: string;
    happiness: number;
    health: number;
    smarts: number;
    looks: number;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', meta.darkMode);
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage errors
    }
  }, [meta]);

  useEffect(() => {
    setAudioMuted(state.muted);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  useEffect(() => {
    const unlock = () => {
      preloadCoreAudio();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [state.diary.length]);

  useEffect(() => {
    const prev = prevStatsRef.current;
    const now = {
      id: state.id,
      happiness: state.happiness,
      health: state.health,
      smarts: state.smarts,
      looks: state.looks,
    };
    if (prev && prev.id === now.id) {
      const changed: FloatingDelta[] = [];
      (
        [
          ['Happiness', 'happiness'],
          ['Health', 'health'],
          ['Smarts', 'smarts'],
          ['Looks', 'looks'],
        ] as const
      ).forEach(([label, key]) => {
        const diff = now[key] - prev[key];
        if (diff !== 0) changed.push({ id: uid('d'), label, delta: diff });
      });
      if (changed.length > 0) {
        setDeltas((cur) => [...cur.slice(-4), ...changed]);
        setTimeout(() => {
          setDeltas((cur) => cur.filter((x) => !changed.some((c) => c.id === x.id)));
        }, 950);
      }
    }
    prevStatsRef.current = now;
  }, [state.id, state.happiness, state.health, state.smarts, state.looks]);

  const fireConfetti = useCallback(() => {
    const pieces: ConfettiPiece[] = Array.from({ length: 20 }, () => ({
      id: uid('cf'),
      emoji: pick(['🎉', '⭐', '✨', '🎊', '🏆']),
      dx: Math.round((Math.random() - 0.5) * 300),
      dy: Math.round(-60 - Math.random() * 190),
    }));
    setConfetti((cur) => [...cur, ...pieces]);
    setTimeout(() => {
      setConfetti((cur) => cur.filter((p) => !pieces.some((n) => n.id === p.id)));
    }, 1150);
  }, []);

  const enqueuePopups = useCallback(
    (items: PopupRequest[]) => {
      if (!items.length) return;
      const first = items[0];
      const isSimpleResult =
        first.dismissibleBackdrop &&
        !first.buttons?.length &&
        !first.input &&
        !first.select &&
        !first.slider &&
        !first.godModeTarget;
      const isChoiceCard =
        !first.input &&
        !first.select &&
        !first.slider &&
        !first.godModeTarget &&
        (first.buttons?.length ?? 0) >= 2;
      if (first.tone === 'bad') sfx.bad(state.muted);
      else if (first.tone === 'award') sfx.achievement(state.muted);
      else if (isSimpleResult) sfx.feedbackOpen(state.muted);
      else if (isChoiceCard) sfx.scenario(state.muted);
      else sfx.popupOpen(state.muted);
      setPopupQueue((cur) => [...cur, ...items]);
    },
    [state.muted],
  );

  const mutate = useCallback(
    (
      fn: (draft: CharacterState) => void,
      extraPopups?: PopupRequest[],
      shouldConfetti?: boolean,
    ) => {
      setState((prev) => {
        const draft = structuredClone(prev);
        fn(draft);
        return draft;
      });
      if (extraPopups && extraPopups.length > 0) {
        enqueuePopups(extraPopups);
      }
      if (shouldConfetti) {
        fireConfetti();
        sfx.win(state.muted);
      }
    },
    [enqueuePopups, fireConfetti, state.muted],
  );

  const toastInfo = useCallback(
    (
      title: string,
      body: string,
      tone: 'default' | 'good' | 'bad' | 'award' = 'default',
      kicker?: string,
    ) => {
      enqueuePopups([{ id: uid('pop'), title, body, tone, kicker, dismissibleBackdrop: true }]);
    },
    [enqueuePopups],
  );

  const recordDeathIfNeeded = useCallback((finalState: CharacterState) => {
    const entry = computeLifeSummary(finalState);
    setMeta((prev) => {
      if (prev.cemetery.some((c) => c.id === entry.id)) return prev;
      return {
        ...prev,
        cemetery: [entry, ...prev.cemetery],
        ribbons: prev.ribbons.includes(entry.ribbon) ? prev.ribbons : [...prev.ribbons, entry.ribbon],
      };
    });
  }, []);

  const handleAgeUp = useCallback(() => {
    if (state.dead) return;
    setHistory((prevHist) => [...prevHist.slice(-4), structuredClone(state)]);
    setState((prev) => {
      const draft = structuredClone(prev);
      const res = runYearTick(draft, mutate);
      if (res.died) sfx.death(draft.muted);
      else if (res.sound === 'win') sfx.achievement(draft.muted);
      else if (res.sound === 'bad') sfx.bad(draft.muted);
      else if (prev.cash >= 0 && draft.cash < 0) sfx.bankruptcy(draft.muted);
      else sfx.age(draft.muted);
      if (res.confetti) fireConfetti();
      if (res.popups.length > 0) {
        setTimeout(() => enqueuePopups(res.popups), 40);
      }
      if (res.died) {
        setTimeout(() => recordDeathIfNeeded(draft), 60);
      }
      return draft;
    });
  }, [state, mutate, fireConfetti, enqueuePopups, recordDeathIfNeeded]);

  const handleAgeBack = useCallback(() => {
    if (history.length === 0) {
      toastInfo('Time Machine', 'Age up at least once to step back a year.');
      return;
    }
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setState(previous);
    setPopupQueue([]);
    sfx.close(state.muted);
  }, [history, state.muted, toastInfo]);

  const handleClaimHeirloom = useCallback(() => {
    if (!state.heirloomReady) return;
    const found = rollHeirloom();
    sfx.chest(state.muted);
    setTimeout(() => sfx.reward(state.muted), 180);
    mutate(
      (d) => {
        d.heirloomReady = false;
        d.heirlooms = [...(d.heirlooms ?? []), found];
        addLog(
          d,
          `${found.icon} I discovered a ${found.rarity} family heirloom: ${found.name} (est. ${formatMoney(found.value)}).`,
          'milestone',
        );
      },
      [
        {
          id: uid('pop'),
          kicker: `${found.rarity} Heirloom`,
          title: found.name,
          tone: found.rarity === 'Super Rare' || found.rarity === 'Rare' ? 'award' : 'good',
          body: `${found.icon} I found a ${found.name} tucked away!\n\nAge: ${found.ageYears} years · Condition: ${found.condition}%\nEstimated value: ${formatMoney(found.value)}`,
          buttons: [
            {
              label: 'Keep in Collection',
              variant: 'primary',
            },
            {
              label: 'Play With It',
              variant: 'secondary',
              onClick: () =>
                mutate((d) => {
                  const h = d.heirlooms?.find((x) => x.id === found.id);
                  if (h) {
                    h.playedThisYear = true;
                    h.condition = clamp(h.condition - rand(1, 4));
                  }
                  d.happiness = clamp(d.happiness + rand(6, 12));
                  addLog(d, `${found.icon} I played with my newly found ${found.name}. (+Happiness)`);
                }),
            },
            {
              label: 'Donate',
              variant: 'secondary',
              onClick: () =>
                mutate((d) => {
                  d.heirlooms = (d.heirlooms ?? []).filter((x) => x.id !== found.id);
                  d.karma = clamp(d.karma + rand(8, 16));
                  d.happiness = clamp(d.happiness + 6);
                  addLog(d, `I donated my ${found.name} to charity. (+Karma)`);
                }),
            },
            {
              label: `Sell (${formatMoney(found.value)})`,
              variant: 'danger',
              onClick: () =>
                mutate((d) => {
                  d.heirlooms = (d.heirlooms ?? []).filter((x) => x.id !== found.id);
                  d.cash += found.value;
                  addLog(d, `I sold my ${found.name} for ${formatMoney(found.value)}.`);
                }),
            },
          ],
        },
      ],
      found.rarity === 'Super Rare' || found.rarity === 'Rare',
    );
  }, [state.heirloomReady, state.muted, mutate]);

  const handlePray = useCallback(() => {
    if (!state.prayReady || state.dead) return;
    sfx.pray(state.muted);
    enqueuePopups([
      {
        id: uid('pray'),
        kicker: 'Pray',
        title: 'What will I pray for?',
        body: pickPrayFlavor(),
        dismissibleBackdrop: true,
        buttons: [
          {
            label: 'Health',
            variant: 'primary',
            onClick: () => {
              const miracleIllness =
                state.illnesses.length > 0 && Math.random() < 0.03
                  ? state.illnesses[Math.floor(Math.random() * state.illnesses.length)]
                  : null;
              mutate(
                (d) => {
                  d.prayReady = false;
                  d.health = clamp(d.health + rand(8, 16));
                  d.karma = clamp(d.karma + 3);
                  if (miracleIllness) {
                    d.illnesses = d.illnesses.filter((i) => i.name !== miracleIllness.name);
                    recordCuredIllness(d, miracleIllness.name);
                    d.health = clamp(d.health + 20);
                    d.happiness = clamp(d.happiness + 18);
                    addLog(d, `I was cured of ${miracleIllness.name}.`, 'milestone');
                  } else {
                    addLog(d, '🙏 I prayed for good health and felt stronger afterward.');
                  }
                },
                miracleIllness
                  ? [buildCuredPopup([miracleIllness.name], 'Your prayer was answered!')]
                  : undefined,
                !!miracleIllness,
              );
            },
          },
          {
            label: 'Happiness',
            variant: 'secondary',
            onClick: () =>
              mutate((d) => {
                d.prayReady = false;
                d.happiness = clamp(d.happiness + rand(10, 18));
                addLog(d, '🙏 I prayed for happiness and felt a wave of peace.');
              }),
          },
          {
            label: 'Wealth',
            variant: 'secondary',
            onClick: () =>
              mutate((d) => {
                d.prayReady = false;
                const bonus = rand(250, 2_500);
                d.cash += bonus;
                addLog(d, `🙏 I prayed for wealth and later found ${formatMoney(bonus)} unexpectedly.`);
              }),
          },
          {
            label: 'Fame & Luck',
            variant: 'secondary',
            onClick: () =>
              mutate((d) => {
                d.prayReady = false;
                d.talent = clamp(d.talent + rand(2, 5));
                d.fame = clamp(d.fame + rand(3, 8));
                addLog(d, '🙏 I prayed for fame and got an encouraging burst of momentum.');
              }),
          },
        ],
      },
    ]);
  }, [state.prayReady, state.dead, state.muted, enqueuePopups, mutate]);

  const startRandomLife = useCallback(() => {
    const fresh = createNewLife();
    fresh.muted = state.muted;
    setState(fresh);
    setHistory([]);
    setSheetStack([]);
    setPopupQueue([]);
    if (fresh.diary[0]?.text.startsWith('👑')) sfx.royal(state.muted);
    else sfx.birth(state.muted);
  }, [state.muted]);

  const startCustomLife = useCallback(
    (opts: CustomLifeOptions) => {
      const fresh = createNewLife(opts);
      fresh.muted = state.muted;
      setState(fresh);
      setHistory([]);
      setSheetStack([]);
      setPopupQueue([]);
      if (fresh.diary[0]?.text.startsWith('👑')) sfx.royal(state.muted);
      else sfx.birth(state.muted);
    },
    [state.muted],
  );

  const handleContinueAsChild = useCallback(
    (childId: string) => {
      const child = state.people.find((p) => p.id === childId && p.role === 'Child');
      if (!child) return;
      const next = continueAsChild(state, child);
      next.muted = state.muted;
      setState(next);
      setHistory([]);
      setSheetStack([]);
      setPopupQueue([]);
      sfx.win(state.muted);
    },
    [state, state.muted],
  );

  const pushSheet = useCallback(
    (route: SheetRoute, sound?: 'menuBtn' | 'hyperlink' | 'challengeActive' | 'toolbar') => {
      if (sound === 'menuBtn') sfx.menuBtn(state.muted);
      else if (sound === 'hyperlink') sfx.hyperlink(state.muted);
      else if (sound === 'challengeActive') sfx.challengeActive(state.muted);
      else if (sound === 'toolbar') sfx.toolbar(state.muted);
      else if (sheetStack.length > 0) sfx.sublist(state.muted);
      else sfx.menuOpen(state.muted);
      setLastRoute(route);
      setSheetStack((cur) => [...cur, route]);
    },
    [state.muted, sheetStack.length],
  );

  const popSheet = useCallback(() => {
    sfx.close(state.muted);
    setSheetStack((cur) => cur.slice(0, -1));
  }, [state.muted]);

  const closeAllSheets = useCallback(() => {
    sfx.close(state.muted);
    setSheetStack([]);
  }, [state.muted]);

  const sheetCtx: SheetContext = useMemo(
    () => ({
      state,
      push: pushSheet,
      pop: popSheet,
      closeAll: closeAllSheets,
      mutate,
      notify: (p) => enqueuePopups([p]),
      toastInfo,
      triggerConfetti: fireConfetti,
      onStartNewLife: (custom) => {
        if (custom) pushSheet({ type: 'customLife' });
        else {
          enqueuePopups([
            {
              id: uid('pop'),
              title: 'Start a new life?',
              body: 'This will replace my current active life.',
              buttons: [
                { label: 'Start New Life', variant: 'danger', onClick: startRandomLife },
                { label: 'Cancel', variant: 'secondary' },
              ],
            },
          ]);
        }
      },
      onContinueAsChild: handleContinueAsChild,
      onToggleDark: () => setMeta((m) => ({ ...m, darkMode: !m.darkMode })),
      darkMode: meta.darkMode,
    }),
    [
      state,
      pushSheet,
      popSheet,
      closeAllSheets,
      mutate,
      enqueuePopups,
      toastInfo,
      fireConfetti,
      startRandomLife,
      handleContinueAsChild,
      meta.darkMode,
    ],
  );

  const groupedDiary = useMemo(() => {
    const groups: Array<{ age: number; entries: DiaryEntry[] }> = [];
    for (const entry of state.diary) {
      const last = groups[groups.length - 1];
      if (!last || last.age !== entry.age) {
        groups.push({ age: entry.age, entries: [entry] });
      } else {
        last.entries.push(entry);
      }
    }
    return groups;
  }, [state.diary]);

  const activeRoute = sheetStack[sheetStack.length - 1] ?? null;
  const activeSheet = activeRoute
    ? renderCareerSheet(activeRoute, sheetCtx) ??
      renderLifeSheet({
        route: activeRoute,
        ctx: sheetCtx,
        meta,
        onCreateCustomLife: startCustomLife,
      })
    : null;

  const currentPopup = popupQueue[0] ?? null;
  const countryObj = getCountry(state.country);
  const livingKids = state.people.filter((p) => p.role === 'Child');
  const deathSummary = state.dead ? computeLifeSummary(state) : null;

  const isSchool = state.education?.stage === 'primary' || state.education?.stage === 'secondary';
  const isPrison = state.jailYears > 0;
  const isYoungLocked = state.age < 5 && !isPrison && !state.activeFilm;
  const assetsLocked =
    state.age < 5 &&
    state.assets.length === 0 &&
    (state.heirlooms?.length ?? 0) === 0;
  const activitiesLocked = state.age < 3 && !isPrison;

  const talentIcon = talentBadgeEmoji(state.specialTalent);
  const statusIcon = isPrison
    ? '🔒'
    : state.activeFilm
      ? '🎬'
      : isSchool || state.education
        ? '🍎'
        : state.work
          ? '💼'
          : state.age < 5
            ? '🍼'
            : '🙂';

  const statusText = getStatusLabel(state);
  const firstSlotLabel = isPrison
    ? 'Prison'
    : state.activeFilm
      ? 'Actor'
      : isYoungLocked
        ? state.age === 0
          ? 'Infant'
          : 'Toddler'
        : isSchool
          ? 'School'
          : 'Job';

  const firstSlotRoute: SheetRoute = isPrison
    ? { type: 'prison' }
    : state.activeFilm
      ? { type: 'myRole' }
      : isSchool
        ? { type: 'school' }
        : { type: 'job' };

  const handleGodUpdatePlayer = (
    patch: Partial<
      Pick<CharacterState, 'happiness' | 'health' | 'smarts' | 'looks' | 'fame' | 'talent' | 'karma'>
    >,
  ) => {
    mutate((d) => {
      Object.entries(patch).forEach(([k, v]) => {
        if (typeof v === 'number') {
          const key = k as 'happiness' | 'health' | 'smarts' | 'looks' | 'fame' | 'talent' | 'karma';
          d[key] = clamp(v);
        }
      });
    });
  };

  const handleGodUpdateNpc = (npcId: string, rel: number, stats: Partial<NpcStats>) => {
    mutate((d) => {
      const npc = d.people.find((x) => x.id === npcId);
      if (!npc) return;
      npc.rel = clamp(rel);
      Object.entries(stats).forEach(([k, v]) => {
        if (typeof v === 'number') {
          npc.stats[k as keyof NpcStats] = clamp(v);
        }
      });
    });
  };

  const weeklyChallenge = CHALLENGES[0];
  const weeklyProgress = getChallengeProgress(weeklyChallenge, state);

  const bannerText = state.activeFilm
    ? `Filming: ${state.activeFilm.title}`
    : `${weeklyChallenge.title} (${weeklyProgress.completed}/${weeklyProgress.total})`;
  const bannerEmoji = state.activeFilm ? '🎬' : weeklyProgress.done ? '👑' : weeklyChallenge.icon;
  const showFameBar = !isPrison && state.fame > 0;

  return (
    <div className="flex h-[100dvh] w-full justify-center overflow-hidden bg-[var(--bb-bg)]">
      {/* Strictly Vertical Tall/Thin Phone-Ratio Game Frame */}
      <div className="relative flex h-full w-full max-w-[385px] flex-col overflow-hidden bg-[var(--bb-surface)] shadow-2xl sm:border-x sm:border-[var(--bb-line)]">
        {/* 0. Classic Crimson Top Menu Bar */}
        <div className="flex h-[40px] shrink-0 items-center justify-between bg-gradient-to-b from-[#d91c1c] to-[#b11111] px-2.5 text-white shadow-sm">
          <button
            type="button"
            onClick={() => pushSheet({ type: 'menu' }, 'menuBtn')}
            aria-label="Open menu"
            className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/15 active:scale-95"
          >
            <Menu className="h-5 w-5 stroke-[2.6]" />
          </button>

          <button
            type="button"
            onClick={() => pushSheet({ type: 'menu' }, 'menuBtn')}
            className="font-display text-[17px] font-black tracking-wide uppercase drop-shadow-sm"
          >
            Big Break
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => pushSheet({ type: 'challenges' }, 'challengeActive')}
              aria-label="Challenges"
              className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/15 active:scale-95"
            >
              <Trophy className="h-[17px] w-[17px] text-[#ffe14d]" />
            </button>
            <button
              type="button"
              onClick={() => {
                const nextMuted = !state.muted;
                if (!nextMuted) sfx.toolbar(false);
                mutate((d) => {
                  d.muted = nextMuted;
                });
              }}
              aria-label={state.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/15 active:scale-95"
            >
              {state.muted ? (
                <VolumeX className="h-[17px] w-[17px] opacity-85" />
              ) : (
                <Volume2 className="h-[17px] w-[17px]" />
              )}
            </button>
          </div>
        </div>

        {/* 1. Light Ice-Blue Character Header */}
        <header className="flex shrink-0 items-center gap-2.5 border-b border-[#b9d2e8] bg-gradient-to-b from-[#edf6fd] to-[#d9eaf8] px-3 py-2 dark:border-slate-700 dark:from-[#1f2d42] dark:to-[#182334]">
          <button
            type="button"
            onClick={() => pushSheet({ type: 'avatar' })}
            aria-label="Edit appearance"
            className="h-[52px] w-[52px] shrink-0 transition-transform active:scale-95"
          >
            <AvatarSvg avatar={state.avatar} age={state.age} className="h-full w-full" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[18px] leading-none" aria-hidden="true">
                {countryObj.flag}
              </span>
              <button
                type="button"
                onClick={() => pushSheet({ type: 'profile' }, 'hyperlink')}
                title="View Character Profile"
                className="font-display truncate text-[18.5px] font-extrabold leading-tight text-[#0057a8] underline decoration-[2px] underline-offset-2 dark:text-sky-300"
              >
                {state.name}
              </button>
              {talentIcon && (
                <span className="shrink-0 text-[15px] leading-none" title={`Special Talent: ${state.specialTalent}`}>
                  {talentIcon}
                </span>
              )}
              {state.fame >= 40 && (
                <span className="shrink-0 text-[14px] leading-none" title="Famous">
                  ⭐
                </span>
              )}
              {state.illnesses.length > 0 && (
                <span className="shrink-0 text-[14px] leading-none" title={state.illnesses.map((i) => i.name).join(', ')}>
                  🤒
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-[#0057a8] dark:text-sky-200/90">
              <span className="text-[14px] leading-none" aria-hidden="true">
                {statusIcon}
              </span>
              <span className="truncate">{statusText}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => pushSheet({ type: 'assets' }, 'hyperlink')}
            className="shrink-0 text-right transition-transform active:scale-95"
          >
            <div
              className={`font-display text-[21px] font-extrabold tabular-nums leading-tight ${
                state.cash < 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-[#0057a8] dark:text-sky-300'
              }`}
            >
              {formatMoney(state.cash)}
            </div>
            <div className="text-[11px] font-medium leading-tight text-[#0057a8] dark:text-sky-200/80">
              Bank Balance
            </div>
          </button>
        </header>

        {/* Body Area Below Pinned Header (Hosts Main View & Sliding Sub-Sheets) */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* 2. Glossy Twin Banner Strip */}
          <div className="grid shrink-0 grid-cols-[22%_1fr] gap-[2px] border-b border-[#2e4358] bg-[#2e4358] py-[1px] dark:border-slate-700 dark:bg-slate-700">
            <button
              type="button"
              onClick={() => pushSheet({ type: 'challenges' }, 'challengeActive')}
              aria-label="World and challenges"
              className="flex h-[34px] items-center justify-center rounded-r-[7px] bg-gradient-to-b from-[#f3f9fe] via-[#e4f1fb] to-[#c7dff4] transition-opacity active:opacity-85 dark:from-slate-700 dark:to-slate-800"
            >
              <span className="text-[18px] leading-none">🌍</span>
            </button>
            <button
              type="button"
              onClick={() =>
                pushSheet(
                  state.activeFilm ? { type: 'myRole' } : { type: 'challenges' },
                  state.activeFilm ? 'toolbar' : 'challengeActive',
                )
              }
              className="relative flex h-[34px] items-center justify-between overflow-hidden rounded-l-[7px] bg-gradient-to-b from-[#f3f9fe] via-[#e4f1fb] to-[#c7dff4] px-2.5 text-left transition-opacity active:opacity-85 dark:from-slate-700 dark:to-slate-800"
            >
              <span className="truncate text-[11.5px] font-extrabold text-[#004b93] dark:text-sky-200">
                {bannerText}
              </span>
              <span className="ml-1.5 flex h-[34px] w-9 shrink-0 items-end justify-center rounded-t-full bg-[#b5d2ec]/70 text-[20px] leading-none dark:bg-slate-600/60">
                {bannerEmoji}
              </span>
            </button>
          </div>

          {/* 3. Main Scrolling White Diary Area + Anchored Floating Controls */}
          <div className="relative flex min-h-0 flex-1 flex-col bg-[var(--bb-surface)]">
            <div className="flex-1 overflow-y-auto px-3 pt-2.5 pb-14">
              {groupedDiary.map((group) => (
                <div key={`age-${group.age}`} className="mb-3.5">
                  <h3 className="mb-0.5 text-[13.5px] font-extrabold leading-tight text-[#004b93] dark:text-sky-300">
                    Age: {group.age} {group.age === 1 ? 'year' : 'years'}
                  </h3>
                  <div className="space-y-0.5">
                    {group.entries.map((entry) => (
                      <p
                        key={entry.id}
                        className={`text-[12.8px] leading-[1.33] ${
                          entry.kind === 'bad'
                            ? 'text-red-700 dark:text-red-400'
                            : entry.kind === 'award'
                              ? 'font-semibold text-[#004b93] dark:text-amber-300'
                              : 'text-[var(--bb-diary)]'
                        }`}
                      >
                        {entry.text}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>

          {/* Floating Stat Deltas */}
          {deltas.length > 0 && (
            <div className="pointer-events-none absolute right-3 bottom-12 z-20 flex flex-col items-end gap-0.5">
              {deltas.map((d) => (
                <span
                  key={d.id}
                  className={`animate-delta-rise text-xs font-extrabold tabular-nums ${
                    d.delta > 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {d.delta > 0 ? '+' : ''}
                  {d.delta} {d.label}
                </span>
              ))}
            </div>
          )}

          {/* 4. Floating Yellow "New Heirloom!" Pill (Left) + Pray & Conditional "Back" Tab (Right) */}
          <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-10 flex items-end justify-between">
            {state.heirloomReady ? (
              <button
                type="button"
                onClick={handleClaimHeirloom}
                className="pointer-events-auto mb-2.5 flex items-center gap-1.5 rounded-r-full border border-l-0 border-[#e0aa00] bg-gradient-to-b from-[#fff04d] to-[#ffd200] py-1.5 pr-3.5 pl-2.5 shadow-md transition-transform active:scale-95"
              >
                <span className="text-[17px] leading-none">🎁</span>
                <span className="text-[12.5px] font-extrabold text-[#cf1616]">
                  New Heirloom!
                </span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex flex-col items-end gap-1.5">
              {state.age >= 18 && state.prayReady && !state.dead && (
                <button
                  type="button"
                  onClick={handlePray}
                  className="pointer-events-auto mr-1.5 flex items-center gap-1 rounded-full border border-[#c5d7ea] bg-white/95 px-2.5 py-1 text-[11.5px] font-extrabold text-[#005aa8] shadow-md transition-transform active:scale-95 dark:border-slate-600 dark:bg-slate-800 dark:text-sky-300"
                >
                  <span className="text-[13px] leading-none">🙏</span>
                  <span>Pray</span>
                </button>
              )}

              {lastRoute !== null && (
                <button
                  type="button"
                  onClick={() => pushSheet(lastRoute)}
                  className="pointer-events-auto flex items-center gap-1.5 rounded-tl-[7px] bg-[#00cbbd] py-2 pr-3 pl-3 text-[13px] font-extrabold text-white shadow-md transition-transform hover:bg-[#00b8ab] active:scale-95"
                >
                  <Undo2 className="h-4 w-4 stroke-[2.6]" />
                  <span>Back</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 5. Deep-Blue Bottom Navigation Bar with Age-Gating & Floating Green +Age / Red -Age */}
        <nav
          aria-label="Primary actions"
          className="relative z-20 grid h-[74px] shrink-0 grid-cols-5 items-center bg-[#005aa8] text-white"
        >
          {/* Slot 1: Infant / School / Job / Actor / Prison */}
          <button
            type="button"
            disabled={isYoungLocked}
            onClick={() => pushSheet(firstSlotRoute)}
            className={`flex h-full flex-col items-center justify-center gap-1 border-r border-[#004582] px-1 transition-colors ${
              isYoungLocked ? 'cursor-not-allowed opacity-55' : 'hover:bg-white/10 active:bg-white/15'
            }`}
          >
            <span
              className={`flex h-[35px] w-[35px] items-center justify-center rounded-full shadow-inner ${
                isYoungLocked
                  ? 'bg-slate-400'
                  : isPrison
                    ? 'bg-[#d9381e]'
                    : 'bg-[#ff6f00]'
              }`}
            >
              {isPrison ? (
                <Lock className="h-[18px] w-[18px] text-white" />
              ) : state.activeFilm ? (
                <Clapperboard className="h-[18px] w-[18px] text-white" />
              ) : isYoungLocked ? (
                <Baby className="h-[19px] w-[19px] text-white" />
              ) : isSchool ? (
                <GraduationCap className="h-[19px] w-[19px] text-white" />
              ) : (
                <Briefcase className="h-[18px] w-[18px] text-white" />
              )}
            </span>
            <span className="text-[11px] font-bold leading-none">{firstSlotLabel}</span>
          </button>

          {/* Slot 2: Assets (Grayed out when baby with no assets/heirlooms) */}
          <button
            type="button"
            disabled={assetsLocked}
            onClick={() => pushSheet({ type: 'assets' })}
            className={`flex h-full flex-col items-center justify-center gap-1 border-r border-[#004582] px-1 transition-colors ${
              assetsLocked ? 'cursor-not-allowed opacity-55' : 'hover:bg-white/10 active:bg-white/15'
            }`}
          >
            <span
              className={`flex h-[35px] w-[35px] items-center justify-center rounded-full text-[18px] font-black text-white shadow-inner ${
                assetsLocked ? 'bg-slate-400' : 'bg-[#00e0d4]'
              }`}
            >
              $
            </span>
            <span className="text-[11px] font-bold leading-none">Assets</span>
          </button>

          {/* Slot 3: Overhanging Center Green + Age & Red - Age */}
          <div className="relative flex h-full items-center justify-center">
            <button
              type="button"
              onClick={handleAgeUp}
              disabled={state.dead}
              aria-label="Age up"
              className="absolute -top-[18px] left-1/2 z-20 flex h-[84px] w-[84px] -translate-x-1/2 flex-col items-center justify-center rounded-full border-[4px] border-white bg-[#099e16] text-white shadow-[0_3px_10px_rgba(0,0,0,0.3)] transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-60"
            >
              <span className="-mt-1 text-[42px] leading-[0.8] font-bold">+</span>
              <span className="font-display mt-0.5 text-[15px] font-extrabold leading-none">
                Age
              </span>
            </button>

            <button
              type="button"
              onClick={handleAgeBack}
              disabled={history.length === 0}
              aria-label="Step back one year"
              title={history.length ? 'Go back 1 year' : 'Age up first to undo'}
              className={`absolute -bottom-[22px] left-[calc(50%+16px)] z-30 flex h-[38px] w-[38px] flex-col items-center justify-center rounded-full border-[3px] border-white text-white shadow-[0_2px_6px_rgba(0,0,0,0.32)] transition-transform ${
                history.length > 0
                  ? 'bg-[#e02424] hover:scale-105 active:scale-90'
                  : 'cursor-not-allowed bg-slate-400 opacity-75'
              }`}
            >
              <span className="-mt-0.5 text-[17px] leading-[0.7] font-extrabold">−</span>
              <span className="mt-[2px] text-[8px] font-extrabold leading-none">Age</span>
            </button>
          </div>

          {/* Slot 4: Relationships (Always active aqua-teal) */}
          <button
            type="button"
            onClick={() => pushSheet({ type: 'relationships' })}
            className="flex h-full flex-col items-center justify-center gap-1 border-l border-[#004582] px-1 transition-colors hover:bg-white/10 active:bg-white/15"
          >
            <span className="flex h-[35px] w-[35px] items-center justify-center rounded-full bg-[#00e0d4] shadow-inner">
              <Heart className="h-[18px] w-[18px] fill-white text-white" />
            </span>
            <span className="text-[10.5px] font-bold leading-none">Relationships</span>
          </button>

          {/* Slot 5: Activities (Grayed out for infants/very young toddlers) */}
          <button
            type="button"
            disabled={activitiesLocked}
            onClick={() => pushSheet({ type: 'activities' })}
            className={`flex h-full flex-col items-center justify-center gap-1 border-l border-[#004582] px-1 transition-colors ${
              activitiesLocked ? 'cursor-not-allowed opacity-55' : 'hover:bg-white/10 active:bg-white/15'
            }`}
          >
            <span
              className={`flex h-[35px] w-[35px] items-center justify-center rounded-full shadow-inner ${
                activitiesLocked ? 'bg-slate-400' : 'bg-[#00e0d4]'
              }`}
            >
              <MoreHorizontal className="h-[21px] w-[21px] stroke-[2.8] text-white" />
            </span>
            <span className="text-[11px] font-bold leading-none">Activities</span>
          </button>
        </nav>

        {/* 6. Crisp Square-Cornered Bottom Vital Meters (Dynamic Prison & Fame Modes) */}
        <section
          className={`shrink-0 bg-[var(--bb-surface)] px-4 ${
            showFameBar ? 'pt-[24px] pb-[10px]' : 'pt-[24px] pb-[12px]'
          }`}
        >
          {isPrison ? (
            <>
              <ClassicStatRow label="Happiness" emoji="😃" value={state.happiness} />
              <ClassicStatRow label="Health" emoji="❤️" value={state.health} />
              <ClassicStatRow
                label="Behavior"
                emoji="🧍"
                value={state.prisonBehavior ?? 65}
              />
              <ClassicStatRow
                label="Respect"
                emoji="👊"
                value={state.prisonRespect ?? 45}
              />
            </>
          ) : (
            <>
              <ClassicStatRow label="Happiness" emoji="😃" value={state.happiness} compact={showFameBar} />
              <ClassicStatRow label="Health" emoji="❤️" value={state.health} compact={showFameBar} />
              <ClassicStatRow label="Smarts" emoji="🧠" value={state.smarts} compact={showFameBar} />
              <ClassicStatRow label="Looks" emoji="🌤️" value={state.looks} compact={showFameBar} />
              {showFameBar && (
                <ClassicStatRow
                  label="Fame"
                  emoji="⭐"
                  value={state.fame}
                  compact
                  accentOverride="#e6a800"
                />
              )}
            </>
          )}
        </section>

          {/* Active Sheet Docked Directly Beneath Pinned Header */}
          {activeSheet && (
            <SheetShell
              title={activeSheet.title}
              canGoBack={sheetStack.length > 1}
              onBack={popSheet}
              onClose={closeAllSheets}
            >
              {activeSheet.body}
            </SheetShell>
          )}
        </div>
      </div>

      {/* Unified Popup Modal */}
      <PopupModal
        popup={currentPopup}
        state={state}
        muted={state.muted}
        onDismiss={() => setPopupQueue((cur) => cur.slice(1))}
        onGodUpdatePlayer={handleGodUpdatePlayer}
        onGodUpdateNpc={handleGodUpdateNpc}
      />

      {/* Death / Life Summary Overlay */}
      {deathSummary && !currentPopup && !activeSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="animate-pop-in w-full max-w-[390px] overflow-hidden rounded-2xl bg-[var(--bb-surface)] text-[var(--bb-ink)] shadow-2xl">
            <div className="bg-[#005aa8] px-6 py-5 text-center text-white">
              <div className="text-xs font-medium opacity-80">
                Life Summary · Generation {deathSummary.generation}
              </div>
              <h2 className="font-display mt-1 text-2xl font-extrabold">{deathSummary.name}</h2>
              <p className="mt-0.5 text-sm opacity-90">
                Died aged {deathSummary.age} · {deathSummary.deathCause}
              </p>
            </div>
            <div className="p-5">
              <div className="mb-4 flex items-center justify-around rounded-xl bg-[var(--bb-surface-alt)] py-3.5 text-center">
                <div>
                  <div className="font-display text-2xl font-extrabold tabular-nums text-[#005aa8] dark:text-sky-300">
                    {deathSummary.rating}
                  </div>
                  <div className="text-[11px] text-[var(--bb-soft)]">Rating / 100</div>
                </div>
                <div>
                  <div className="font-display text-lg font-extrabold text-amber-600 dark:text-amber-400">
                    🎗️ {deathSummary.ribbon}
                  </div>
                  <div className="text-[11px] text-[var(--bb-soft)]">Ribbon Earned</div>
                </div>
              </div>

              <div className="mb-4 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--bb-soft)]">Final Net Worth</span>
                  <span className="font-bold tabular-nums">{formatMoney(deathSummary.netWorth)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--bb-soft)]">Career Peak</span>
                  <span className="font-semibold">{deathSummary.peak}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--bb-soft)]">Children</span>
                  <span className="font-semibold tabular-nums">{deathSummary.children}</span>
                </div>
              </div>

              <div className="space-y-2">
                {livingKids.length > 0 && (
                  <div className="mb-2 border-t border-[var(--bb-line)] pt-3">
                    <div className="mb-1.5 text-xs font-semibold text-[var(--bb-soft)]">
                      Continue Legacy As Child
                    </div>
                    <div className="grid gap-1.5">
                      {livingKids.slice(0, 3).map((kid) => (
                        <button
                          key={kid.id}
                          type="button"
                          onClick={() => handleContinueAsChild(kid.id)}
                          className="w-full rounded-xl bg-[#099e16] px-4 py-2.5 text-sm font-bold text-white hover:opacity-95"
                        >
                          Play as {kid.name} (Age {npcAgeOf(kid, state.age)})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={startRandomLife}
                  className="w-full rounded-xl bg-[#005aa8] px-4 py-3 text-sm font-bold text-white hover:opacity-95"
                >
                  Start Random New Life
                </button>
                <button
                  type="button"
                  onClick={() => pushSheet({ type: 'customLife' })}
                  className="w-full rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-4 py-2.5 text-sm font-semibold"
                >
                  Create Custom Life
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confetti overlay */}
      {confetti.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
          {confetti.map((c) => (
            <span
              key={c.id}
              className="animate-confetti fixed top-[38%] left-1/2 text-2xl"
              style={
                {
                  '--dx': `${c.dx}px`,
                  '--dy': `${c.dy}px`,
                } as React.CSSProperties
              }
            >
              {c.emoji}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
