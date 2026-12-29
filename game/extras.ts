import { CharacterState, HeirloomItem } from './types';
import { pick, rand, uid } from './utils';

export interface ChallengeRequirement {
  id: string;
  label: string;
  check: (s: CharacterState) => boolean;
}

export interface ChallengeDef {
  id: string;
  title: string;
  icon: string;
  subtitle: string;
  requirements: ChallengeRequirement[];
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'big_break_weekly',
    title: 'Hollywood Icon Challenge',
    icon: '🏆',
    subtitle: 'Weekly Feature Challenge',
    requirements: [
      { id: 'c1', label: 'Have Acting talent above 70%', check: (s) => s.talent >= 70 },
      { id: 'c2', label: 'Reach 50% Fame', check: (s) => s.fame >= 50 },
      { id: 'c3', label: 'Star in 3 films or TV shows', check: (s) => s.filmCredits.length >= 3 },
      { id: 'c4', label: 'Win an Oscar or Golden Globe', check: (s) => s.oscars > 0 || s.goldenGlobes > 0 },
    ],
  },
  {
    id: 'rags_to_riches',
    title: 'Silver Screen Mogul',
    icon: '💰',
    subtitle: 'Wealth & Legacy Challenge',
    requirements: [
      { id: 'm1', label: 'Amass $1,000,000 in cash', check: (s) => s.cash >= 1_000_000 },
      { id: 'm2', label: 'Own at least 2 properties or vehicles', check: (s) => s.assets.length >= 2 },
      { id: 'm3', label: 'Claim a family heirloom', check: (s) => (s.heirlooms?.length ?? 0) >= 1 },
      { id: 'm4', label: 'Reach age 30', check: (s) => s.age >= 30 },
    ],
  },
  {
    id: 'family_first',
    title: 'All-American Legend',
    icon: '❤️',
    subtitle: 'Classic Life Challenge',
    requirements: [
      { id: 'f1', label: 'Graduate high school or university', check: (s) => s.degrees.length > 0 || (!s.droppedOut && s.age >= 18) },
      { id: 'f2', label: 'Get married', check: (s) => s.people.some((p) => p.role === 'Partner' && p.married) },
      { id: 'f3', label: 'Have at least 2 children', check: (s) => s.people.filter((p) => p.role === 'Child').length >= 2 },
      { id: 'f4', label: 'Keep Happiness above 80%', check: (s) => s.happiness >= 80 },
    ],
  },
];

const HEIRLOOM_DEFS: Array<{
  name: string;
  icon: string;
  value: number;
  rarity: HeirloomItem['rarity'];
  weight: number;
}> = [
  { name: 'Old Wooden Alarm Clock', icon: '⏰', value: 45, rarity: 'Common', weight: 28 },
  { name: 'Fine China Tea Set', icon: '🫖', value: 650, rarity: 'Common', weight: 22 },
  { name: 'First-Edition Storybook', icon: '📘', value: 1_850, rarity: 'Uncommon', weight: 18 },
  { name: 'Grandparent’s Pocket Watch', icon: '⌚', value: 3_400, rarity: 'Uncommon', weight: 14 },
  { name: 'Vintage Film Clapperboard', icon: '🎬', value: 6_200, rarity: 'Rare', weight: 9 },
  { name: 'Rare Gold Sovereign Coin', icon: '🪙', value: 14_500, rarity: 'Rare', weight: 5 },
  { name: 'Signed Classic Script', icon: '📜', value: 42_000, rarity: 'Super Rare', weight: 3 },
  { name: 'Antique Diamond Tiara', icon: '👑', value: 250_000, rarity: 'Super Rare', weight: 1 },
];

export function rollHeirloom(): HeirloomItem {
  const total = HEIRLOOM_DEFS.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * total;
  let chosen = HEIRLOOM_DEFS[0];
  for (const item of HEIRLOOM_DEFS) {
    r -= item.weight;
    if (r <= 0) {
      chosen = item;
      break;
    }
  }
  const condition = rand(48, 96);
  const value = Math.round(chosen.value * (0.85 + Math.random() * 0.3) * (0.6 + condition / 250));
  return {
    id: uid('hl'),
    name: chosen.name,
    icon: chosen.icon,
    value,
    rarity: chosen.rarity,
    condition,
    ageYears: rand(5, 80),
  };
}

export function getChallengeProgress(challenge: ChallengeDef, s: CharacterState) {
  const completed = challenge.requirements.filter((req) => req.check(s)).length;
  return {
    completed,
    total: challenge.requirements.length,
    done: completed === challenge.requirements.length,
  };
}

export function rarityColorClass(rarity: HeirloomItem['rarity']): string {
  switch (rarity) {
    case 'Super Rare':
      return 'text-amber-600 dark:text-amber-400';
    case 'Rare':
      return 'text-purple-600 dark:text-purple-400';
    case 'Uncommon':
      return 'text-sky-600 dark:text-sky-400';
    default:
      return 'text-[var(--bb-soft)]';
  }
}

export function talentBadgeEmoji(talent?: CharacterState['specialTalent']): string | null {
  switch (talent) {
    case 'Acting':
      return '🎭';
    case 'Music':
      return '🎵';
    case 'Sports':
      return '⚽';
    case 'Crime':
      return '🦝';
    default:
      return null;
  }
}

export const PRAY_FLAVORS = [
  'The sky feels unusually calm for a moment.',
  'I folded my hands and hoped for a better year.',
  'A quiet breeze swept past right as I finished.',
  'I whispered a quick wish into the dark.',
];

export function pickPrayFlavor(): string {
  return pick(PRAY_FLAVORS);
}
