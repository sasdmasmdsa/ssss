import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { AssetItem, CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, pick, pronounOf, rand, uid } from './utils';

function getPopularity(s: CharacterState): number {
  return s.schoolPopularity ?? clamp(s.looks * 0.4 + s.happiness * 0.35 + 15, 15, 85);
}

function markSeen(draft: CharacterState, key: string) {
  if (!draft.seenEvents) draft.seenEvents = [];
  if (!draft.seenEvents.includes(key)) draft.seenEvents.push(key);
}

/* ============================================================================
 * 1. PARENTS OFFERING A CAR (Unlocked with Driver's License, ages 16–19)
 * ============================================================================ */

interface CarSpec {
  name: string;
  price: number;
  condition: number;
}

const STARTER_CARS: CarSpec[] = [
  { name: 'Used Honda Civic', price: 7_800, condition: 78 },
  { name: 'Used Toyota Corolla', price: 8_400, condition: 82 },
  { name: 'Used Ford Focus', price: 6_500, condition: 74 },
  { name: 'Used Volkswagen Golf', price: 9_200, condition: 79 },
  { name: 'Used Mazda 3', price: 8_900, condition: 81 },
  { name: 'Used Subaru Impreza', price: 10_200, condition: 84 },
];

const UPGRADED_CARS: CarSpec[] = [
  { name: 'Brand-new BMW 3 Series', price: 46_000, condition: 100 },
  { name: 'Brand-new Audi A4', price: 44_000, condition: 100 },
  { name: 'Brand-new Lexus ES', price: 45_500, condition: 100 },
  { name: 'Brand-new Tesla Model 3', price: 42_000, condition: 100 },
  { name: 'Brand-new Mercedes-Benz C-Class', price: 48_500, condition: 100 },
  { name: 'Brand-new Porsche Macan', price: 62_000, condition: 100 },
];

function makeGiftVehicle(car: CarSpec, inSchool: boolean): AssetItem {
  return {
    id: uid('asset'),
    name: car.name,
    icon: '🚗',
    category: 'vehicle',
    basePrice: car.price,
    currentValue: car.price,
    condition: car.condition,
    age: 0,
    maintenanceCost: inSchool ? 0 : Math.round(car.price * 0.03),
  };
}

/**
 * Triggers once per life after passing the Driving Test (ages 16–19, living parent).
 * High parent Wealth + Generosity + Relationship => ~50–75% chance; low => ~5–15%.
 */
export function rollCarGiftOfferPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
  opts?: { immediate?: boolean },
): PopupRequest | null {
  if (!s.hasLicense || s.age < 16 || s.age > 19 || s.inOrphanage || s.jailYears > 0) return null;
  if (s.seenEvents?.includes('parent_car_offer')) return null;

  const parents = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Mother' || p.role === 'Father'),
  );
  if (!parents.length) return null;

  const avgMoney = parents.reduce((sum, p) => sum + p.stats.Money, 0) / parents.length;
  const avgGen = parents.reduce((sum, p) => sum + p.stats.Generosity, 0) / parents.length;
  const avgRel = parents.reduce((sum, p) => sum + p.rel, 0) / parents.length;
  const isHighTier = avgMoney >= 55 && avgGen >= 52 && avgRel >= 58;

  const triggerChance = isHighTier
    ? opts?.immediate
      ? 0.62
      : 0.72
    : opts?.immediate
      ? 0.08
      : 0.12;
  if (Math.random() > triggerChance) return null;

  const starter = pick(STARTER_CARS);
  const upgraded = pick(UPGRADED_CARS);
  const parentLabel = parents.length > 1 ? 'your parents' : `your ${parents[0].role.toLowerCase()}`;
  const parentCap = parentLabel.charAt(0).toUpperCase() + parentLabel.slice(1);
  const inSchool = s.education?.stage === 'primary' || s.education?.stage === 'secondary';

  // Mark seen right when the offer fires (inside the caller's mutate or draft hook if immediate)
  if (!opts?.immediate) {
    markSeen(s, 'parent_car_offer');
  }

  return {
    id: uid('car_gift'),
    kicker: 'First Car!',
    title: `A Gift From ${parentCap}`,
    tone: 'good',
    body: `Now that you’ve got your driver’s license, ${parentLabel} want to buy you a ${starter.name} as a gift!\n\nHow do you respond?`,
    buttons: [
      {
        label: 'Accept it gratefully',
        variant: 'primary',
        onClick: () => {
          sfx.car(s.muted);
          const happyGain = rand(15, 25);
          const relGain = rand(10, 20);
          const logs = [
            `${parentCap} bought me a ${starter.name}! I thanked them profusely.`,
            `I got the keys to my very first car—a ${starter.name}—courtesy of ${parentLabel}!`,
            `${parentCap} surprised me with a ${starter.name} after passing my road test. I’m thrilled!`,
          ];
          const logLine = pick(logs);
          onMutate(
            (draft) => {
              markSeen(draft, 'parent_car_offer');
              draft.assets.push(makeGiftVehicle(starter, inSchool));
              draft.happiness = clamp(draft.happiness + happyGain);
              draft.people.forEach((p) => {
                if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                  p.rel = clamp(p.rel + relGain);
                }
              });
              addLog(draft, `🚗 ${logLine}`, 'milestone');
            },
            [
              {
                id: uid('car_acc'),
                kicker: 'New Vehicle',
                title: starter.name,
                tone: 'good',
                body: `${logLine} Added to Assets → Vehicles!`,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Ask for a more expensive car',
        variant: 'danger',
        onClick: () => {
          const upgradeOdds =
            avgMoney >= 70 && avgGen >= 65
              ? 0.4
              : avgMoney >= 55 && avgGen >= 55
                ? 0.3
                : 0.15;
          const gotUpgrade = Math.random() < upgradeOdds;

          if (gotUpgrade) {
            sfx.car(s.muted);
            const logs = [
              `I asked ${parentLabel} for a nicer car, and they ended up buying me a ${upgraded.name}!`,
              `I pushed my luck asking for an upgrade—and ${parentLabel} actually sprang for a ${upgraded.name}!`,
              `Spoiled? Maybe. But ${parentLabel} caved and gifted me a ${upgraded.name}!`,
            ];
            const logLine = pick(logs);
            onMutate(
              (draft) => {
                markSeen(draft, 'parent_car_offer');
                draft.assets.push(makeGiftVehicle(upgraded, inSchool));
                draft.happiness = clamp(draft.happiness + rand(22, 30));
                draft.karma = clamp(draft.karma - 5);
                addLog(draft, `🚗 ${logLine}`, 'milestone');
              },
              [
                {
                  id: uid('car_upg'),
                  kicker: 'Major Upgrade!',
                  title: upgraded.name,
                  tone: 'award',
                  body: `${logLine} Added to Assets → Vehicles!`,
                  dismissibleBackdrop: true,
                },
              ],
            );
          } else {
            const relLoss = rand(15, 30);
            const happyLoss = rand(10, 20);
            const logs = [
              `I asked ${parentLabel} for a more expensive car, so they decided not to buy me one at all.`,
              `${parentCap} called me ungrateful for demanding a fancier car and rescinded the offer.`,
              `My greedy ask backfired—${parentLabel} canceled the ${starter.name} and told me to save up myself.`,
            ];
            const logLine = pick(logs);
            onMutate(
              (draft) => {
                markSeen(draft, 'parent_car_offer');
                draft.happiness = clamp(draft.happiness - happyLoss);
                draft.karma = clamp(draft.karma - 6);
                draft.people.forEach((p) => {
                  if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                    p.rel = clamp(p.rel - relLoss);
                  }
                });
                addLog(draft, logLine, 'bad');
              },
              [
                {
                  id: uid('car_lost'),
                  kicker: 'Offer Rescinded',
                  title: 'No Car for You',
                  tone: 'bad',
                  body: logLine,
                  dismissibleBackdrop: true,
                },
              ],
            );
          }
        },
      },
      {
        label: 'Turn it down',
        variant: 'secondary',
        onClick: () => {
          const relLoss = rand(5, 10);
          const logs = [
            `I turned down ${parentLabel}’s offer to buy me a ${starter.name}.`,
            `I politely declined the ${starter.name}, saying I’d rather earn my own wheels.`,
          ];
          const logLine = pick(logs);
          onMutate(
            (draft) => {
              markSeen(draft, 'parent_car_offer');
              draft.people.forEach((p) => {
                if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                  p.rel = clamp(p.rel - relLoss);
                }
              });
              addLog(draft, logLine);
            },
            [
              {
                id: uid('car_no'),
                kicker: 'Declined',
                title: 'No Thanks',
                tone: 'default',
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
 * 2. SCHOOL DANCE 🎶 (Ages 12–18, enrolled in school, ~25% / yr)
 * ============================================================================ */

const DANCE_THEMES = [
  'spring dance',
  'homecoming dance',
  'winter formal',
  'masquerade dance',
  'neon glow dance',
  'fall barn dance',
  'retro ’80s dance',
  'Sadie Hawkins dance',
];

const DANCE_PROM_THEMES = ['senior prom', 'junior prom', 'spring formal'];

const DANCE_YES_LOGS = [
  'I asked my crush, {name}, to the {dance} and {sub} said yes! We had an amazing time.',
  '{name} lit up when I asked {obj} to the {dance}. We danced all night!',
  'I worked up the nerve to invite {name} to the {dance}, and {sub} accepted with a huge smile.',
  'My dream came true—{name} went to the {dance} with me and we were inseparable.',
];

const DANCE_NO_LOGS = [
  'I asked my crush, {name}, to the {dance}, but {sub} turned me down in front of everyone.',
  '{name} laughed awkwardly and said {sub} already had plans for the {dance}. Ouch.',
  'I tried asking {name} to the {dance}, and {sub} politely rejected me. Super embarrassing.',
  'Word got around fast after {name} shot me down for the {dance}.',
];

const DANCE_SOLO_GOOD_LOGS = [
  'I went to the {dance} by myself and danced the night away.',
  'I flew solo to the {dance}, raided the punch bowl, and had a surprisingly great time.',
  'I showed up alone to the {dance}, jumped into a group dance circle, and owned the floor.',
];

const DANCE_SOLO_BAD_LOGS = [
  'I went to the {dance} alone and spent most of the night awkwardly checking my phone by the wall.',
  'Going solo to the {dance} left me feeling pretty lonely watching everyone slow dance.',
];

const DANCE_SKIP_LOGS = [
  'I decided to skip the {dance} and stayed home.',
  'I passed on the {dance} and binged snacks on the couch instead.',
  'I skipped out on the {dance}—way too much drama for one Friday night.',
];

export function rollSchoolDancePopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'secondary' || (s.education?.stage === 'primary' && s.age >= 12);
  if (!inSchool || s.age < 12 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.25) return null;

  const dance = s.age >= 17 ? pick(DANCE_PROM_THEMES) : pick(DANCE_THEMES);
  const peers = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Classmate' || p.role === 'Friend'),
  );
  const existingCrush = peers.length > 0 ? pick(peers) : null;
  const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
  const crush: NPC =
    existingCrush ??
    createNpc({
      name: `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`,
      role: 'Classmate',
      gender: g,
      rel: rand(42, 72),
      ageOffset: rand(-1, 1),
    });
  const isNewCrush = !existingCrush;
  const pr = pronounOf(crush.gender);
  const alreadyDating = s.people.some((p) => p.role === 'Partner' && p.diedAt == null);

  const ensureCrush = (draft: CharacterState): NPC => {
    let found = draft.people.find((p) => p.id === crush.id);
    if (!found && isNewCrush) {
      found = structuredClone(crush);
      draft.people.push(found);
    }
    return found ?? crush;
  };

  return {
    id: uid('dance'),
    kicker: 'School Dance 🎶',
    title: dance.replace(/\b\w/g, (c) => c.toUpperCase()),
    body: `Your school is hosting a ${dance} this Friday night!\n\nWhat are your plans?`,
    buttons: [
      {
        label: `Ask ${crush.name} out`,
        variant: 'primary',
        onClick: () => {
          const pop = getPopularity(s);
          const acceptOdds =
            clamp(
              42 + (s.looks - 50) * 0.35 + (pop - 50) * 0.2 + (crush.rel - 50) * 0.25,
              25,
              80,
            ) / 100;
          const accepted = Math.random() < acceptOdds;

          if (accepted) {
            const relGain = rand(20, 40);
            const happyGain = rand(15, 25);
            const popGain = rand(5, 10);
            const datingFollowup = !alreadyDating && Math.random() < 0.3;
            const logLine = pick(DANCE_YES_LOGS)
              .replace(/\{name\}/g, crush.name)
              .replace(/\{dance\}/g, dance)
              .replace(/\{sub\}/g, pr.sub)
              .replace(/\{obj\}/g, pr.obj);

            const nextPops: PopupRequest[] = datingFollowup
              ? [
                  {
                    id: uid('dance_date'),
                    kicker: 'After the Dance',
                    title: `Date ${crush.name}?`,
                    tone: 'good',
                    body: `${logLine}\n\nAfter the last song, ${crush.name} asked if you want to make things official!`,
                    buttons: [
                      {
                        label: 'Yes, let’s date!',
                        variant: 'primary',
                        onClick: () => {
                          onMutate((draft) => {
                            const c = ensureCrush(draft);
                            c.role = 'Partner';
                            c.sinceAge = draft.age;
                            c.rel = clamp(c.rel + 12);
                            draft.happiness = clamp(draft.happiness + 12);
                            addLog(draft, `💕 ${crush.name} and I started dating after the ${dance}!`, 'love');
                          });
                        },
                      },
                      {
                        label: 'Stay friends',
                        variant: 'secondary',
                        onClick: () => {
                          onMutate((draft) => {
                            addLog(draft, `I told ${crush.name} I’d rather keep things friendly for now.`);
                          });
                        },
                      },
                    ],
                  },
                ]
              : [
                  {
                    id: uid('dance_ok'),
                    kicker: 'Great Night!',
                    title: 'She Said Yes!'.replace('She', pr.Sub),
                    tone: 'good',
                    body: `${logLine} (You didn’t become official, but things feel warmer between you.)`,
                    dismissibleBackdrop: true,
                  },
                ];

            onMutate((draft) => {
              const c = ensureCrush(draft);
              c.rel = clamp(c.rel + relGain);
              draft.happiness = clamp(draft.happiness + happyGain);
              draft.schoolPopularity = clamp(getPopularity(draft) + popGain);
              addLog(draft, `🎶 ${logLine}`, 'love');
            }, nextPops);
          } else {
            const relLoss = rand(20, 40);
            const happyLoss = rand(15, 25);
            const popLoss = rand(5, 10);
            const logLine = pick(DANCE_NO_LOGS)
              .replace(/\{name\}/g, crush.name)
              .replace(/\{dance\}/g, dance)
              .replace(/\{sub\}/g, pr.sub);

            onMutate(
              (draft) => {
                const c = ensureCrush(draft);
                c.rel = clamp(c.rel - relLoss);
                draft.happiness = clamp(draft.happiness - happyLoss);
                draft.schoolPopularity = clamp(getPopularity(draft) - popLoss);
                addLog(draft, logLine, 'bad');
              },
              [
                {
                  id: uid('dance_no'),
                  kicker: 'Rejected',
                  title: 'Ouch...',
                  tone: 'bad',
                  body: logLine,
                  dismissibleBackdrop: true,
                },
              ],
            );
          }
        },
      },
      {
        label: 'Go by yourself',
        variant: 'primary',
        onClick: () => {
          const goodTime = Math.random() < 0.75;
          const logLine = (goodTime ? pick(DANCE_SOLO_GOOD_LOGS) : pick(DANCE_SOLO_BAD_LOGS)).replace(
            /\{dance\}/g,
            dance,
          );
          onMutate(
            (draft) => {
              if (goodTime) {
                draft.happiness = clamp(draft.happiness + rand(5, 10));
                draft.schoolPopularity = clamp(getPopularity(draft) + rand(2, 5));
                addLog(draft, `🎶 ${logLine}`);
              } else {
                draft.happiness = clamp(draft.happiness - 5);
                addLog(draft, logLine, 'bad');
              }
            },
            [
              {
                id: uid('dance_solo'),
                kicker: goodTime ? 'Fun Night' : 'Awkward',
                title: goodTime ? 'Solo Vibe' : 'Felt Lonely',
                tone: goodTime ? 'good' : 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Don’t go at all',
        variant: 'secondary',
        onClick: () => {
          const logLine = pick(DANCE_SKIP_LOGS).replace(/\{dance\}/g, dance);
          onMutate(
            (draft) => {
              draft.schoolPopularity = clamp(getPopularity(draft) - rand(2, 5));
              addLog(draft, logLine);
            },
            [
              {
                id: uid('dance_skip'),
                kicker: 'Skipped',
                title: 'Stayed Home',
                tone: 'default',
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
 * 3. "NAUGHTY STUFF" / SWEAR CLUB 🤬 (Ages 7–13, ~13% / yr, once per life)
 * ============================================================================ */

const SWEAR_CLUB_LOCATIONS = [
  'in an old backyard treehouse',
  'behind the school bleachers after recess',
  'inside a creaky garden shed down the street',
  'at the far edge of the park cul-de-sac',
  'under the covered bridge by the creek',
];

const SWEAR_CLUB_JOIN_LABELS = [
  'Join them (“Let me in, dammit!”)',
  'Join the club (“Hell yeah!”)',
  'Join them (“Sign me the heck up!”)',
];

const SWEAR_CLUB_JOIN_LOGS = [
  'I joined a secret profanity club for kids in my neighborhood.',
  'I swore my oath and joined the neighborhood cuss-word gang.',
  'I sneaked off with the rebel kids and became an official member of their swear club.',
];

const SWEAR_CLUB_SHUTDOWN_LOGS = [
  'I told an adult about the secret swear club, and the parents shut it down immediately.',
  'I tattled on the profanity gang, earning praise from the grown-ups as the club disbanded.',
  'The principal busted up the bad-word club after I quietly tipped off a teacher.',
];

const SWEAR_CLUB_RETALIATE_LOGS = [
  'I tattled on the swear club—adults shut it down, but the kids shoved me on the playground later (-{dmg} Health).',
  'After I ratted out the profanity gang, they cornered me and hurled insults until I teared up.',
];

export function rollSwearClubPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 7 || s.age > 13 || s.jailYears > 0) return null;
  if (s.seenEvents?.includes('swear_club')) return null;
  if (Math.random() > 0.13) return null;

  const location = pick(SWEAR_CLUB_LOCATIONS);
  const joinLabel = pick(SWEAR_CLUB_JOIN_LABELS);

  return {
    id: uid('swear_club'),
    kicker: 'Naughty Stuff 🤬',
    title: 'Secret Swear Club',
    tone: 'bad',
    body: `A group of neighborhood kids started a secret club ${location} where you’re only allowed in if you say bad words.\n\nWhat will you do?`,
    buttons: [
      {
        label: joinLabel,
        variant: 'danger',
        onClick: () => {
          const logLine = pick(SWEAR_CLUB_JOIN_LOGS);
          onMutate(
            (draft) => {
              markSeen(draft, 'swear_club');
              markSeen(draft, 'joined_swear_club');
              draft.karma = clamp(draft.karma - rand(10, 15));
              draft.happiness = clamp(draft.happiness + rand(8, 12));
              addLog(draft, `🤬 ${logLine}`, 'bad');
            },
            [
              {
                id: uid('sw_join'),
                kicker: 'Rebel',
                title: 'You’re In!',
                tone: 'bad',
                body: `${logLine} Your parents would definitely wash your mouth out with soap if they knew.`,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () => {
          onMutate((draft) => {
            markSeen(draft, 'swear_club');
            addLog(draft, 'I walked past a bunch of kids running a secret swear club and minded my own business.');
          });
        },
      },
      {
        label: 'Tell an adult',
        variant: 'primary',
        onClick: () => {
          const retaliated = Math.random() < 0.15;
          const physical = retaliated && Math.random() < 0.5;
          const dmg = rand(4, 9);
          const logLine = retaliated
            ? pick(SWEAR_CLUB_RETALIATE_LOGS).replace(/\{dmg\}/g, String(dmg))
            : pick(SWEAR_CLUB_SHUTDOWN_LOGS);
          if (physical) sfx.damage(s.gender, s.muted);

          onMutate(
            (draft) => {
              markSeen(draft, 'swear_club');
              draft.karma = clamp(draft.karma + rand(10, 15));
              if (retaliated) {
                draft.happiness = clamp(draft.happiness - 5);
                if (physical) draft.health = clamp(draft.health - dmg);
                addLog(draft, logLine, 'bad');
              } else {
                draft.happiness = clamp(draft.happiness + 4);
                addLog(draft, logLine, 'milestone');
              }
            },
            [
              {
                id: uid('sw_tell'),
                kicker: retaliated ? 'Payback!' : 'Shut Down',
                title: retaliated ? 'Kids Retaliated' : 'Club Busted',
                tone: retaliated ? 'bad' : 'good',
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
