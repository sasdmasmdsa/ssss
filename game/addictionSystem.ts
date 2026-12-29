import { sfx } from './audio';
import { buildCuredPopup, recordCuredIllness } from './diseaseSystem';
import { addLog } from './engine';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

export interface AddictionDef {
  name: string;
  emoji: string;
  kind: 'hard' | 'nicotine' | 'soft' | 'behavioral';
  acquireOdds: number;
  healthDrainMin: number;
  healthDrainMax: number;
  costPerYearMin: number;
  costPerYearMax: number;
  cashPctDrain?: number; // for gambling/shopping
  overdoseOdds: number;
}

export const ADDICTION_CATALOG: AddictionDef[] = [
  { name: 'Alcohol Addiction', emoji: '🍺', kind: 'soft', acquireOdds: 0.16, healthDrainMin: 6, healthDrainMax: 13, costPerYearMin: 600, costPerYearMax: 2_500, overdoseOdds: 0.03 },
  { name: 'Nicotine Addiction', emoji: '🚬', kind: 'nicotine', acquireOdds: 0.28, healthDrainMin: 5, healthDrainMax: 10, costPerYearMin: 800, costPerYearMax: 2_200, overdoseOdds: 0 },
  { name: 'Marijuana Addiction', emoji: '🌿', kind: 'soft', acquireOdds: 0.14, healthDrainMin: 3, healthDrainMax: 7, costPerYearMin: 500, costPerYearMax: 2_000, overdoseOdds: 0 },
  { name: 'Gambling Addiction', emoji: '🎰', kind: 'behavioral', acquireOdds: 0.12, healthDrainMin: 2, healthDrainMax: 5, costPerYearMin: 1_000, costPerYearMax: 5_000, cashPctDrain: 0.12, overdoseOdds: 0 },
  { name: 'Shopping Addiction', emoji: '🛍️', kind: 'behavioral', acquireOdds: 0.1, healthDrainMin: 1, healthDrainMax: 3, costPerYearMin: 1_000, costPerYearMax: 6_000, cashPctDrain: 0.1, overdoseOdds: 0 },
  { name: 'Gaming Addiction', emoji: '🎮', kind: 'behavioral', acquireOdds: 0.1, healthDrainMin: 2, healthDrainMax: 5, costPerYearMin: 200, costPerYearMax: 1_200, overdoseOdds: 0 },
  { name: 'Porn Addiction', emoji: '📱', kind: 'behavioral', acquireOdds: 0.09, healthDrainMin: 1, healthDrainMax: 3, costPerYearMin: 0, costPerYearMax: 200, overdoseOdds: 0 },
  { name: 'Cocaine Addiction', emoji: '❄️', kind: 'hard', acquireOdds: 0.42, healthDrainMin: 14, healthDrainMax: 24, costPerYearMin: 3_000, costPerYearMax: 12_000, overdoseOdds: 0.055 },
  { name: 'Heroin Addiction', emoji: '💉', kind: 'hard', acquireOdds: 0.52, healthDrainMin: 18, healthDrainMax: 26, costPerYearMin: 3_500, costPerYearMax: 15_000, overdoseOdds: 0.075 },
  { name: 'Meth Addiction', emoji: '⚗️', kind: 'hard', acquireOdds: 0.48, healthDrainMin: 16, healthDrainMax: 25, costPerYearMin: 2_500, costPerYearMax: 10_000, overdoseOdds: 0.065 },
  { name: 'Prescription Painkiller Addiction', emoji: '💊', kind: 'nicotine', acquireOdds: 0.28, healthDrainMin: 9, healthDrainMax: 16, costPerYearMin: 1_200, costPerYearMax: 5_000, overdoseOdds: 0.045 },
];

export function isAddictionName(name: string): boolean {
  return /addiction/i.test(name);
}

export function getAddictionDef(name: string): AddictionDef | undefined {
  return ADDICTION_CATALOG.find((a) => a.name.toLowerCase() === name.toLowerCase());
}

export function getActiveAddictions(s: CharacterState): string[] {
  return s.illnesses.filter((i) => isAddictionName(i.name)).map((i) => i.name);
}

function getWillpower(s: CharacterState): number {
  return s.willpower ?? 50;
}

/**
 * Stage 1: Roll addiction (or elevated 40–60% post-cure relapse!) on exposure.
 */
export function rollAddictionExposure(
  s: CharacterState,
  substanceName: string,
  contextLabel = 'recent behavior',
): PopupRequest | null {
  const fullName = /addiction/i.test(substanceName) ? substanceName : `${substanceName} Addiction`;
  if (s.illnesses.some((i) => i.name.toLowerCase() === fullName.toLowerCase())) return null;

  const def = getAddictionDef(fullName);
  if (!def) return null;

  // Immediate fatal overdose check for hard drugs
  if (def.kind === 'hard' && Math.random() < def.overdoseOdds * 0.7) {
    s.health = 0;
    s.dead = true;
    s.deathCause = `Overdose (${def.name.replace(' Addiction', '')})`;
    addLog(s, `I overdosed from ${def.name.replace(' Addiction', '').toLowerCase()}!`, 'bad');
    return {
      id: uid('add_od'),
      kicker: 'Overdose',
      title: '☠️ Fatal Overdose',
      tone: 'bad',
      body: `You suffered a fatal overdose while using ${def.name.replace(' Addiction', '').toLowerCase()}.`,
      dismissLabel: 'OK',
    };
  }

  const previouslyCured = !!s.formerlySuffered?.some((x) => x.toLowerCase() === fullName.toLowerCase());
  const wpMod = (50 - getWillpower(s)) / 300;
  // Post-cure relapse rate is ~40–60% (roughly double normal!)
  const chance = previouslyCured
    ? clamp(Math.round(50 + wpMod * 100), 40, 62) / 100
    : clamp(Math.round((def.acquireOdds + wpMod) * 100), 5, 65) / 100;

  if (Math.random() >= chance) return null;

  s.illnesses.push({ name: def.name, severity: def.healthDrainMin, yearsActive: 0 });
  s.happiness = clamp(s.happiness - rand(6, 12));
  addLog(
    s,
    previouslyCured
      ? `I relapsed into ${def.name.toLowerCase()} after ${contextLabel}!`
      : `I became addicted to ${def.name.replace(' Addiction', '').toLowerCase()} after ${contextLabel}.`,
    'bad',
  );

  return {
    id: uid('add_dx'),
    kicker: previouslyCured ? 'Relapse!' : 'Addiction',
    title: `${def.emoji} ${def.name}`,
    tone: 'bad',
    body: previouslyCured
      ? `You relapsed into ${def.name.toLowerCase()}!`
      : `You have developed an addiction to ${def.name.replace(' Addiction', '').toLowerCase()}!`,
    dismissLabel: 'OK',
  };
}

/**
 * Rehab program tiers (NHS/universal-healthcare countries get free inpatient too!).
 */
export function getRehabTiers(s: CharacterState) {
  const freeStandard = [
    'United Kingdom',
    'Canada',
    'France',
    'Ireland',
    'Spain',
    'Japan',
    'Australia',
  ].includes(s.country);

  return [
    {
      id: 'basic' as const,
      label: '12-Step / Outpatient Program',
      cost: 0,
      baseOdds: 0.28,
      desc: 'Free community meetings (~25–35% success)',
    },
    {
      id: 'standard' as const,
      label: 'Standard Inpatient Rehab',
      cost: freeStandard ? 0 : 5_000,
      baseOdds: 0.56,
      desc: freeStandard ? 'Covered by public healthcare (~50–65% success)' : '$5,000 (~50–65% success)',
    },
    {
      id: 'luxury' as const,
      label: 'Luxury / Executive Rehab',
      cost: 25_000,
      baseOdds: 0.8,
      desc: '$25,000 (~75–90% success)',
    },
  ];
}

export function resolveRehabAttempt(
  s: CharacterState,
  targetAddiction: string,
  tierId: 'basic' | 'standard' | 'luxury',
  onMutate: MutateFn,
): PopupRequest {
  const tier = getRehabTiers(s).find((t) => t.id === tierId)!;
  const wpBonus = (getWillpower(s) - 50) / 300;
  const happyBonus = s.happiness >= 60 ? 0.05 : -0.05;
  const odds = clamp(Math.round((tier.baseOdds + wpBonus + happyBonus) * 100), 15, 94) / 100;
  const success = Math.random() < odds;

  if (success) {
    onMutate((d) => {
      d.cash -= tier.cost;
      d.illnesses = d.illnesses.filter((i) => i.name !== targetAddiction);
      recordCuredIllness(d, targetAddiction);
      d.health = clamp(d.health + rand(12, 20));
      d.happiness = clamp(d.happiness + rand(14, 22));
      addLog(d, `I successfully completed rehab and overcame my ${targetAddiction.toLowerCase()}!`, 'milestone');
    }, undefined, true);
    return buildCuredPopup(
      [targetAddiction],
      `You have successfully completed rehab and overcome your ${targetAddiction.toLowerCase()}!`,
    );
  }

  onMutate((d) => {
    d.cash -= tier.cost;
    d.happiness = clamp(d.happiness - 8);
    addLog(d, `I checked myself out of rehab early and went right back to ${targetAddiction.replace(' Addiction', '').toLowerCase()}.`, 'bad');
  });

  return {
    id: uid('rehab_fail'),
    kicker: 'Relapsed',
    title: 'Checked Out Early',
    tone: 'bad',
    body: `You checked yourself out of rehab early and went right back to ${targetAddiction.replace(' Addiction', '').toLowerCase()}.`,
    dismissLabel: 'OK',
  };
}

/**
 * Stage 2: Annual addiction drain, firing check, overdose check, and Craving / Intervention popups.
 */
export function tickActiveAddictions(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest[] {
  const active = getActiveAddictions(s);
  if (!active.length) return [];
  const popups: PopupRequest[] = [];

  for (const name of active) {
    const def = getAddictionDef(name);
    if (!def) continue;

    // Habit cost + cash pct drain for gambling/shopping
    const habitCost = rand(def.costPerYearMin, def.costPerYearMax);
    const pctCost = def.cashPctDrain && s.cash > 0 ? Math.round(s.cash * def.cashPctDrain) : 0;
    s.cash -= habitCost + pctCost;
    s.happiness = clamp(s.happiness - rand(4, 9));

    // Health drain already partially ticked in diseaseSystem, apply extra substance wear gently
    if (def.kind === 'hard') {
      s.health = clamp(s.health - rand(6, 12));
    }

    // Fatal overdose roll for hard drugs & severe alcoholism
    if (def.overdoseOdds > 0) {
      const odOdds = s.health < 25 ? Math.max(0.16, def.overdoseOdds * 2.5) : def.overdoseOdds;
      if (Math.random() < odOdds) {
        s.health = 0;
        s.dead = true;
        s.deathCause = `Overdose (${name.replace(' Addiction', '')})`;
        addLog(s, `I suffered a fatal ${name.replace(' Addiction', '').toLowerCase()} overdose.`, 'bad');
        return popups;
      }
    }

    // Workplace firing check for alcohol/hard drugs
    if (
      s.work &&
      (def.kind === 'hard' || name === 'Alcohol Addiction') &&
      Math.random() < 0.14
    ) {
      const title = s.work.title;
      s.work = null;
      s.people = s.people.filter((p) => p.role !== 'Coworker');
      s.happiness = clamp(s.happiness - 16);
      addLog(s, `I was fired from my job as ${title} due to my ${name.toLowerCase()}.`, 'bad');
      popups.push({
        id: uid('add_fire'),
        kicker: 'Fired!',
        title: 'Lost My Job',
        tone: 'bad',
        body: `You were fired as ${title} because of your ${name.toLowerCase()}.`,
        dismissLabel: 'OK',
      });
    }
  }

  // Interactive annual Craving OR Intervention popup (max 1)
  const target = pick(active);
  const def = getAddictionDef(target);
  const shortLabel = target.replace(' Addiction', '').toLowerCase();
  const partner = s.people.find((p) => p.role === 'Partner');
  const parent = s.people.find((p) => p.role === 'Mother' || p.role === 'Father');
  const intervener = partner ?? (s.age <= 26 ? parent : undefined);

  if (intervener && Math.random() < 0.24) {
    const fn = intervener.name.split(' ')[0];
    const relWord = intervener.role === 'Partner' ? (intervener.married ? 'spouse' : 'partner') : intervener.role.toLowerCase();
    popups.push({
      id: uid('add_int'),
      kicker: 'Intervention',
      title: `${def?.emoji ?? '⚠️'} Intervention`,
      body: `Your ${relWord}, ${fn}, sat you down for an intervention about your ${shortLabel} addiction and threatened to leave you unless you get help. How will you respond?`,
      buttons: [
        {
          label: 'Go to Rehab (Free Standard)',
          variant: 'primary',
          onClick: () => {
            const res = resolveRehabAttempt(s, target, 'standard', onMutate);
            onMutate(() => {}, [res]);
          },
        },
        {
          label: 'Refuse help',
          variant: 'danger',
          onClick: () => {
            const leave = intervener.role === 'Partner' && Math.random() < 0.5;
            onMutate((d) => {
              const npc = d.people.find((p) => p.id === intervener.id);
              if (npc) {
                npc.rel = clamp(npc.rel - rand(40, 68));
                if (leave) {
                  npc.role = 'Ex';
                  npc.married = false;
                  npc.engaged = false;
                }
              }
              addLog(
                d,
                `I refused ${fn}'s intervention about my ${shortLabel} addiction.${leave ? ` ${fn} left me!` : ''}`,
                'bad',
              );
            });
          },
        },
      ],
    });
  } else if (Math.random() < 0.34) {
    popups.push({
      id: uid('add_crave'),
      kicker: 'Craving',
      title: `${def?.emoji ?? '⚠️'} Intense Craving`,
      body: `You are having an intense craving for ${shortLabel} right now. What will you do?`,
      buttons: [
        {
          label: 'Fight the urge',
          variant: 'primary',
          onClick: () => {
            const resisted = Math.random() < 0.45 + getWillpower(s) / 250;
            onMutate((d) => {
              if (resisted) {
                d.willpower = clamp(getWillpower(d) + 3);
                d.happiness = clamp(d.happiness + 4);
                addLog(d, `I resisted a tough ${shortLabel} craving.`);
              } else {
                d.health = clamp(d.health - rand(4, 9));
                addLog(d, `I tried to resist, but gave in to my ${shortLabel} craving.`, 'bad');
              }
            });
          },
        },
        {
          label: 'Give in',
          variant: 'danger',
          onClick: () => {
            const od = !!def && def.overdoseOdds > 0 && Math.random() < def.overdoseOdds;
            if (od) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              d.health = clamp(d.health - rand(8, 18));
              d.happiness = clamp(d.happiness + 6);
              if (od) {
                d.health = 0;
                d.dead = true;
                d.deathCause = `Overdose (${shortLabel})`;
                addLog(d, `I gave in to a ${shortLabel} craving and overdosed!`, 'bad');
              } else {
                addLog(d, `I gave in to my ${shortLabel} craving.`, 'bad');
              }
            });
          },
        },
      ],
    });
  }

  return popups;
}
