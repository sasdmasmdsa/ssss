import { NPC } from './types';

export const clamp = (v: number, min = 0, max = 100): number =>
  Math.max(min, Math.min(max, Math.round(v)));

export const rand = (min: number, max: number): number =>
  min + Math.floor(Math.random() * (max - min + 1));

export const pick = <T,>(arr: readonly T[]): T =>
  arr[Math.floor(Math.random() * arr.length)];

let uidCounter = 1;
export const uid = (prefix = 'id'): string =>
  `${prefix}_${Date.now().toString(36)}_${(uidCounter++).toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export function formatMoney(dollars: number): string {
  const d = Math.round(dollars);
  const abs = Math.abs(d);
  const sign = d < 0 ? '-$' : '$';
  if (abs < 1_000_000) return sign + abs.toLocaleString('en-US');
  if (abs < 1_000_000_000) return sign + (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1) + 'm';
  return sign + (abs / 1_000_000_000).toFixed(2) + 'bn';
}

export function formatCompact(n: number): string {
  if (n < 1_000) return String(Math.round(n));
  if (n < 1_000_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'k';
  return (n / 1_000_000).toFixed(2).replace(/\.00$/, '') + 'm';
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const ZODIAC_SIGNS = [
  'Capricorn', 'Aquarius', 'Pisces', 'Aries', 'Taurus', 'Gemini',
  'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius',
];

const ZODIAC_CUSP = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];

export function monthName(monthIndex: number): string {
  return MONTHS[Math.max(0, Math.min(11, monthIndex))];
}

export function zodiacFor(monthIndex: number, day: number): string {
  const idx = day < ZODIAC_CUSP[monthIndex] ? monthIndex : (monthIndex + 1) % 12;
  return ZODIAC_SIGNS[idx];
}

export function npcAgeOf(npc: NPC, playerAge: number): number {
  if (npc.role === 'Late' && npc.diedAge != null) return npc.diedAge;
  if (npc.bornAt != null) return Math.max(0, playerAge - npc.bornAt);
  if (npc.fixedAge != null) return npc.fixedAge;
  return Math.max(0, playerAge + (npc.ageOffset ?? 0));
}

export function npcLabel(npc: NPC): string {
  if (npc.role === 'Late') {
    if (npc.formerRole === 'Partner') return npc.married ? 'Late Spouse' : 'Late Ex';
    if (npc.formerRole === 'Mother') return npc.isStepParent ? 'Late Stepmother' : 'Late Mother';
    if (npc.formerRole === 'Father') return npc.isStepParent ? 'Late Stepfather' : 'Late Father';
    if (npc.formerRole === 'Child') return npc.isStepChild ? (npc.gender === 'F' ? 'Late Stepdaughter' : 'Late Stepson') : npc.gender === 'F' ? 'Late Daughter' : 'Late Son';
    if (npc.formerRole === 'Grandchild') return npc.gender === 'F' ? 'Late Granddaughter' : 'Late Grandson';
    return npc.formerRole ?? 'Deceased';
  }
  if (npc.role === 'Mother') return npc.isStepParent ? 'Stepmother' : 'Mother';
  if (npc.role === 'Father') return npc.isStepParent ? 'Stepfather' : 'Father';
  if (npc.role === 'Ex') return 'Ex';
  if (npc.role === 'Fling') return 'Fling';
  if (npc.role === 'Enemy') return 'Enemy';
  if (npc.role === 'Partner') {
    if (npc.married) return npc.gender === 'F' ? 'Wife' : 'Husband';
    if (npc.engaged) return npc.gender === 'F' ? 'Fiancée' : 'Fiancé';
    return npc.gender === 'F' ? 'Girlfriend' : 'Boyfriend';
  }
  if (npc.role === 'Sibling') {
    const base = npc.gender === 'F' ? 'Sister' : 'Brother';
    if (npc.isTwin) return `Twin ${base}`;
    if (npc.isHalfSibling) return `Half-${base}`;
    if (npc.isStepSibling) return `Step-${base}`;
    return base;
  }
  if (npc.role === 'Child') {
    const base = npc.gender === 'F' ? 'Daughter' : 'Son';
    return npc.isStepChild ? `Step${base.toLowerCase()}` : base;
  }
  if (npc.role === 'Grandchild') return npc.gender === 'F' ? 'Granddaughter' : 'Grandson';
  if (npc.role === 'Nephew') return npc.gender === 'F' ? 'Niece' : 'Nephew';
  if (npc.role === 'Friend' && npc.isBestFriend) return 'Best Friend';
  if (npc.role === 'Coworker' && npc.isSupervisor) return 'Supervisor';
  return npc.role;
}

const PARTNER_FACES = {
  F: ['👱‍♀️', '👩', '👩‍🦰', '👩🏽', '👩🏿'],
  M: ['👱‍♂️', '👨', '👨‍🦰', '👨🏽', '👨🏿'],
};

export function npcEmoji(npc: NPC, playerAge: number): string {
  if (npc.role === 'Late') return '🕯️';
  const a = npcAgeOf(npc, playerAge);
  const f = npc.gender === 'F';
  if (a < 3) return '👶';
  if (a < 13) return f ? '👧' : '👦';
  if (a > 64) return f ? '👵' : '👴';
  return PARTNER_FACES[npc.gender][npc.face % 5];
}

export function statTone(v: number): 'good' | 'warn' | 'bad' {
  const c = clamp(v);
  if (c < 25) return 'bad';
  if (c < 50) return 'warn';
  return 'good';
}

export function pronounOf(gender: 'F' | 'M') {
  return gender === 'F'
    ? { sub: 'she', Sub: 'She', obj: 'her', pos: 'her', Pos: 'Her' }
    : { sub: 'he', Sub: 'He', obj: 'him', pos: 'his', Pos: 'His' };
}

export function sanitizeName(raw: string): string {
  return raw.replace(/[<>&"'`]/g, '').trim().slice(0, 24);
}
