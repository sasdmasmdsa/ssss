import { sfx } from './audio';
import { COUNTRIES, FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc, ensurePeers, getCountry } from './engine';
import { CharacterState, Gender, PopupRequest } from './types';
import { clamp, npcAgeOf, pick, pronounOf, rand, uid } from './utils';

function getPopularity(s: CharacterState): number {
  return s.schoolPopularity ?? clamp(s.looks * 0.4 + s.happiness * 0.35 + 15, 15, 85);
}

/* ============================================================================
 * 1. PICKING TEAMS (Gym class / recess draft, ages 6–14, ~17% / yr)
 * ============================================================================ */

const GYM_SPORTS = [
  'kickball',
  'dodgeball',
  'soccer',
  'basketball',
  'flag football',
  'capture the flag',
  'softball',
  'relay race',
];

const NERD_WIN_LOGS = [
  'I picked the nerdy kid last for my {sport} team, and {sub} surprised everyone by calculating the exact angles to win the game!',
  'The nerdy kid I drafted for {sport} memorized the other team’s patterns and led us to a shock victory!',
  'Everyone laughed when I picked the nerdy kid for {sport}, right up until {pos} strategy crushed the other squad.',
];

const NERD_LOSE_LOGS = [
  'I picked the nerdy kid last for {sport}, and we lost after {sub} got distracted explaining game theory.',
  'The nerdy kid tried hard during {sport}, though our team still ended up losing.',
];

const UNDERDOG_WIN_LOGS: Record<'wimpy' | 'scrawny' | 'uncoordinated', string[]> = {
  wimpy: [
    'Against all odds, the wimpy kid toughed it out in {sport} and made the game-winning play!',
    'I picked the wimpy kid for {sport}, and {sub} shocked the whole gym by carrying us in overtime!',
  ],
  scrawny: [
    'I picked the scrawny kid last for {sport}, and {sub} ended up scoring the game-winner!',
    'The scrawny kid turned out to be lightning fast and completely dominated {sport}!',
  ],
  uncoordinated: [
    'I picked the uncoordinated kid for {sport}, and {sub} tripped into a miraculous game-winning play!',
    'Somehow the uncoordinated kid’s wild flailing turned into pure magic and won us {sport}!',
  ],
};

const UNDERDOG_LOSE_LOGS: Record<'wimpy' | 'scrawny' | 'uncoordinated', string[]> = {
  wimpy: [
    'I picked the wimpy kid for {sport}, and {sub} hid behind the cones until we lost.',
    'The wimpy kid burst into tears halfway through {sport}, costing us the match.',
  ],
  scrawny: [
    'I picked the scrawny kid for {sport}, and {sub} got knocked flat out of the game early on.',
    'The scrawny kid gave it {pos} all in {sport}, though the other team easily overpowered us.',
  ],
  uncoordinated: [
    'I picked the uncoordinated kid for my {sport} team, and {sub} accidentally scored for the other side.',
    'The uncoordinated kid tripped over {pos} own shoelaces right as we needed a clutch play in {sport}.',
  ],
};

export function rollPickingTeamsPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'primary' || s.education?.stage === 'secondary';
  if (!inSchool || s.age < 6 || s.age > 14 || s.jailYears > 0) return null;
  if (Math.random() > 0.17) return null;

  const sport = pick(GYM_SPORTS);
  const teacher =
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty' && /pe/i.test(p.jobTitle ?? '')) ??
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ??
    null;

  const pickUnderdog = (kind: 'wimpy' | 'scrawny' | 'uncoordinated', label: string) => ({
    label,
    variant: 'primary' as const,
    onClick: () => {
      const won = Math.random() < 0.35;
      const g: Gender = Math.random() < 0.5 ? 'M' : 'F';
      const pr = pronounOf(g);
      const template = won ? pick(UNDERDOG_WIN_LOGS[kind]) : pick(UNDERDOG_LOSE_LOGS[kind]);
      const logLine = template
        .replace(/\{sport\}/g, sport)
        .replace(/\{sub\}/g, pr.sub)
        .replace(/\{pos\}/g, pr.pos);

      onMutate(
        (draft) => {
          if (won) {
            draft.happiness = clamp(draft.happiness + 15);
            draft.schoolPopularity = clamp(getPopularity(draft) + rand(5, 10));
            draft.karma = clamp(draft.karma + 6);
            addLog(draft, logLine, 'milestone');
          } else {
            draft.karma = clamp(draft.karma + rand(5, 10));
            draft.schoolPopularity = clamp(getPopularity(draft) - rand(4, 8));
            draft.happiness = clamp(draft.happiness - 5);
            addLog(draft, logLine);
          }
        },
        [
          {
            id: uid('pt_und'),
            kicker: won ? 'Clutch Victory!' : 'Good Karma',
            title: won ? 'Underdog Hero' : 'Rough Loss',
            tone: won ? 'good' : 'default',
            body: logLine,
            dismissibleBackdrop: true,
          },
        ],
      );
    },
  });

  return {
    id: uid('pick_teams'),
    kicker: 'Gym Class',
    title: 'Last Pick!',
    body: `You’re team captain for ${sport} in gym class, and there’s only one spot left on your roster.\n\nWho will you pick?`,
    buttons: [
      {
        label: 'The nerdy kid',
        variant: 'primary',
        onClick: () => {
          const won = Math.random() < 0.6;
          const g: Gender = Math.random() < 0.5 ? 'M' : 'F';
          const pr = pronounOf(g);
          const newFriend = won && Math.random() < 0.25;
          const friendName = `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`;
          const baseLine = (won ? pick(NERD_WIN_LOGS) : pick(NERD_LOSE_LOGS))
            .replace(/\{sport\}/g, sport)
            .replace(/\{sub\}/g, pr.sub)
            .replace(/\{pos\}/g, pr.pos);
          const logLine = newFriend
            ? `${baseLine} ${friendName} and I became friends afterward!`
            : baseLine;

          onMutate(
            (draft) => {
              if (won) {
                draft.happiness = clamp(draft.happiness + rand(10, 15));
                draft.smarts = clamp(draft.smarts + 4);
                draft.karma = clamp(draft.karma + 5);
                if (newFriend) {
                  draft.people.push(
                    createNpc({
                      name: friendName,
                      role: 'Friend',
                      gender: g,
                      rel: rand(55, 78),
                      ageOffset: 0,
                    }),
                  );
                }
                addLog(draft, logLine, 'milestone');
              } else {
                draft.schoolPopularity = clamp(getPopularity(draft) - rand(4, 8));
                draft.happiness = clamp(draft.happiness - rand(4, 8));
                addLog(draft, logLine);
              }
            },
            [
              {
                id: uid('pt_nerd'),
                kicker: won ? 'Big Brain Win' : 'Lost the Match',
                title: won ? 'Surprise MVP!' : 'Tough Game',
                tone: won ? 'good' : 'default',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      pickUnderdog('wimpy', 'The wimpy kid'),
      pickUnderdog('scrawny', 'The scrawny kid'),
      pickUnderdog('uncoordinated', 'The uncoordinated kid'),
      {
        label: 'Pick neither of them',
        variant: 'secondary',
        onClick: () => {
          const scolded = Math.random() < 0.85;
          const logLine = scolded
            ? `I refused to pick any of the remaining kids for my ${sport} team, so the teacher scolded me for poor sportsmanship and forced one onto my roster anyway.`
            : `I refused to pick a last teammate for ${sport}. We played one player short and lost badly.`;

          onMutate(
            (draft) => {
              if (scolded) {
                draft.karma = clamp(draft.karma - rand(10, 15));
                draft.happiness = clamp(draft.happiness - 8);
                if (teacher) {
                  const tch = draft.people.find((p) => p.id === teacher.id);
                  if (tch) tch.rel = clamp(tch.rel - 10);
                }
              } else {
                draft.happiness = clamp(draft.happiness - 8);
              }
              addLog(draft, logLine, 'bad');
            },
            [
              {
                id: uid('pt_none'),
                kicker: scolded ? 'Scolded!' : 'Short-Handed',
                title: scolded ? 'Poor Sportsmanship' : 'Team Lost',
                tone: 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 2. FAMILY TRIPS (International vacations & road trips, ages 4–17)
 * ============================================================================ */

const EXTRA_VACATION_DESTINATIONS = [
  'Rome, Italy',
  'Amsterdam, Netherlands',
  'Bali, Indonesia',
  'Cancun, Mexico',
  'Reykjavik, Iceland',
  'Athens, Greece',
  'Seoul, South Korea',
  'Zurich, Switzerland',
  'Lisbon, Portugal',
  'Maui, Hawaii',
];

export function rollFamilyTripPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 4 || s.age > 17 || s.inOrphanage || s.jailYears > 0) return null;
  const parents = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Mother' || p.role === 'Father'),
  );
  if (!parents.length) return null;

  const avgMoney = parents.reduce((sum, p) => sum + p.stats.Money, 0) / parents.length;
  const avgGen = parents.reduce((sum, p) => sum + p.stats.Generosity, 0) / parents.length;
  const odds = avgMoney >= 65 ? 0.24 : 0.16;
  if (Math.random() > odds) return null;

  const isInternational = Math.random() < (avgMoney >= 55 ? 0.62 : 0.35);
  let destination = '';
  if (isInternational) {
    if (Math.random() < 0.5) {
      const otherCountries = COUNTRIES.filter((c) => c.name !== s.country);
      const target = pick(otherCountries);
      destination = `${pick(target.cities)}, ${target.name}`;
    } else {
      destination = pick(EXTRA_VACATION_DESTINATIONS);
    }
  } else {
    const home = getCountry(s.country);
    const otherCities = home.cities.filter((c) => c !== s.city);
    destination = `${pick(otherCities.length ? otherCities : home.cities)}, ${s.country}`;
  }

  const parentLabel = parents.length > 1 ? 'your parents' : `your ${parents[0].role.toLowerCase()}`;
  const parentCap = parentLabel.charAt(0).toUpperCase() + parentLabel.slice(1);
  const homeSib = s.people.find(
    (p) => p.diedAt == null && p.role === 'Sibling' && npcAgeOf(p, s.age) <= 20,
  );
  const tripPhrase = isInternational
    ? `a family vacation to ${destination}`
    : `a road trip to visit relatives in ${destination}`;

  const playTravelSfx = () => {
    if (isInternational) sfx.plane(s.muted);
    else sfx.car(s.muted);
  };

  return {
    id: uid('fam_trip'),
    kicker: isInternational ? 'Family Vacation ✈️' : 'Family Road Trip 🚘',
    title: destination,
    body: isInternational
      ? `${parentCap} booked ${tripPhrase}${homeSib ? ` with you and ${homeSib.name}` : ''}!\n\nHow will you behave?`
      : `${parentCap} want to take you${homeSib ? ` and ${homeSib.name}` : ''} on ${tripPhrase}.\n\nHow will you behave?`,
    buttons: [
      {
        label: 'Be appreciative',
        variant: 'primary',
        onClick: () => {
          playTravelSfx();
          const happyGain = rand(15, 25);
          const parentGain = rand(10, 20);
          const sibGain = rand(5, 15);
          const logLine = `I was appreciative to ${parentLabel} for taking me on ${tripPhrase}. We had a wonderful time!`;

          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness + happyGain);
              draft.people.forEach((p) => {
                if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                  p.rel = clamp(p.rel + parentGain);
                }
                if (homeSib && p.id === homeSib.id) {
                  p.rel = clamp(p.rel + sibGain);
                }
              });
              addLog(draft, `${isInternational ? '✈️' : '🚘'} ${logLine}`, 'milestone');
            },
            [
              {
                id: uid('ft_app'),
                kicker: 'Great Trip!',
                title: destination,
                tone: 'good',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Complain, but go anyway',
        variant: 'secondary',
        onClick: () => {
          const leftBehindOdds = s.age >= 14 ? 0.36 : avgGen < 40 ? 0.32 : 0.22;
          const leftBehind = Math.random() < leftBehindOdds;
          if (!leftBehind) playTravelSfx();

          const parentDrop = leftBehind ? rand(15, 25) : rand(10, 20);
          const logLine = leftBehind
            ? `I complained so much about ${tripPhrase} that ${parentLabel} got fed up and left me at home.`
            : `I complained about ${tripPhrase}, so ${parentLabel} dragged me along anyway.`;

          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness + (leftBehind ? -rand(8, 12) : rand(5, 10)));
              draft.people.forEach((p) => {
                if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                  p.rel = clamp(p.rel - parentDrop);
                }
              });
              addLog(draft, logLine, leftBehind ? 'bad' : 'normal');
            },
            [
              {
                id: uid('ft_cmp'),
                kicker: leftBehind ? 'Left Behind' : 'Dragged Along',
                title: leftBehind ? 'Stayed Home' : destination,
                tone: leftBehind ? 'bad' : 'default',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Refuse to go',
        variant: 'danger',
        onClick: () => {
          const forcedOdds = s.age < 12 ? 0.38 : 0.16;
          const forced = Math.random() < forcedOdds;
          if (forced) playTravelSfx();

          const logLine = forced
            ? `I tried refusing to go on ${tripPhrase}, but ${parentLabel} forced me into the ${isInternational ? 'plane' : 'car'} anyway!`
            : `I flat-out refused to go with ${parentLabel} on ${tripPhrase}.`;

          onMutate(
            (draft) => {
              draft.people.forEach((p) => {
                if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                  p.rel = clamp(p.rel - (forced ? 20 : rand(20, 35)));
                }
                if (!forced && homeSib && p.id === homeSib.id) {
                  p.rel = clamp(p.rel - 10);
                }
              });
              if (forced) draft.happiness = clamp(draft.happiness - 15);
              addLog(draft, logLine, 'bad');
            },
            [
              {
                id: uid('ft_ref'),
                kicker: forced ? 'No Choice!' : 'Grounded',
                title: forced ? 'Forced to Go' : 'Missed the Trip',
                tone: 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 3. FAMILY EMIGRATION (Rare automatic relocation, ages 1–17)
 * ============================================================================ */

const CONFLICT_COUNTRIES = new Set(['Afghanistan', 'Syria', 'Iraq', 'Somalia', 'Yemen']);

export function rollFamilyEmigrationPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 1 || s.age > 17 || s.inOrphanage || s.jailYears > 0) return null;
  const parents = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Mother' || p.role === 'Father'),
  );
  if (!parents.length) return null;

  const fromConflict = CONFLICT_COUNTRIES.has(s.country);
  // Stable nations: ~0.4% / yr (~6.6% over ages 1–17); conflict zones: ~3.5% / yr
  const odds = fromConflict ? 0.035 : 0.004;
  if (Math.random() > odds) return null;

  const targets = COUNTRIES.filter((c) => c.name !== s.country);
  if (!targets.length) return null;
  const dest = pick(targets);
  const destCity = pick(dest.cities);
  const oldCountry = s.country;
  const parentLabel = parents.length > 1 ? 'Your parents' : `Your ${parents[0].role.toLowerCase()}`;
  const reason = fromConflict
    ? `to escape the ongoing conflict in ${oldCountry}`
    : 'in search of a fresh start and better opportunities';
  const happyDelta = fromConflict ? rand(10, 25) : -rand(5, 10);

  sfx.plane(s.muted);

  const logLine = `At age ${s.age}, ${parentLabel.toLowerCase()} emigrated our family from ${oldCountry} to ${destCity}, ${dest.name} ${reason}.`;
  // Mutate immediately (no opt-out while under 18)
  s.country = dest.name;
  s.city = destCity;
  s.happiness = clamp(s.happiness + happyDelta);
  if (s.education?.stage === 'primary' || s.education?.stage === 'secondary') {
    s.people = s.people.filter((p) => p.role !== 'Classmate' && p.role !== 'Faculty');
    s.education.clubs = [];
    ensurePeers(s, 'Classmate', 4);
    ensurePeers(s, 'Faculty', 4);
  }
  addLog(s, `✈️ ${logLine}`, 'milestone');

  void onMutate;
  return {
    id: uid('fam_emig'),
    kicker: 'Family Emigration ✈️',
    title: `Moved to ${dest.name}!`,
    tone: fromConflict ? 'good' : 'default',
    body: `${parentLabel} decided it was time to move ${reason}.\n\nYour family has permanently relocated to ${destCity}, ${dest.name}!${s.education ? ' You have been enrolled at a new local school.' : ''}`,
    dismissibleBackdrop: true,
  };
}
