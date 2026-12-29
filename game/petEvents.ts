import { sfx } from './audio';
import { addLog, calcNetWorth } from './engine';
import { triggerLoverArgument } from './romanceAndParenting';
import { CharacterState, Pet, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const PET_ACTS: Record<Pet['kind'], string[]> = {
  Dog: [
    'chewed up your favorite pair of sneakers',
    'peed on the living room carpet',
    'barked furiously at the mailman for twenty minutes',
    'stole a whole roast chicken off the kitchen counter',
    'dug a massive crater in the backyard',
  ],
  Cat: [
    'scratched the new sofa to shreds',
    'knocked your favorite mug straight off the table',
    'brought a half-dead mouse onto your pillow',
    'coughed up a giant hairball inside your shoe',
    'shredded every roll of toilet paper in the bathroom',
  ],
  Rabbit: [
    'chewed right through the TV power cord',
    'shredded the bottom edge of your curtains',
    'left droppings all over your bed',
  ],
  Bird: [
    'screeched non-stop at 5 AM',
    'learned to swear in front of your guests',
    'pooped right on your laptop keyboard',
  ],
  Hamster: [
    'escaped its wheel and kept you awake rattling the cage bars',
    'stuffed an entire slice of pizza inside its cheeks',
    'chewed through a plastic tunnel in the middle of the night',
  ],
  Horse: [
    'kicked the stall door open and trotted onto the lawn',
    'ate an entire basket of apples meant for baking',
    'bucked wildly when you tried to put on the saddle',
  ],
  Exotic: [
    'destroyed an expensive piece of furniture while you were out',
    'cornered the delivery driver on your front porch',
    'escaped its enclosure and frightened the entire neighborhood',
    'shredded a stack of curtains in a sudden frenzy',
  ],
};

const PET_TREATS: Record<Pet['kind'], string> = {
  Dog: 'a Milk-Bone',
  Cat: 'a spoonful of tuna',
  Rabbit: 'a crisp carrot',
  Bird: 'a handful of sunflower seeds',
  Hamster: 'a yogurt drop',
  Horse: 'a crisp red apple',
  Exotic: 'a raw meat treat',
};

const ARGUE_VERBS = ['yelled at', 'screamed at', 'scolded', 'lectured'];

const HIDING_SPOTS = [
  "hiding under the neighbor's porch",
  'curled up behind the trash cans',
  'napping inside a parked van down the street',
  'stuck in a bush at the local park',
  'begging for scraps outside the bakery',
];

const DEATH_PLACES = [
  'on the side of the road',
  'near the storm drain',
  'after a tangle with a wild coyote',
  'in the middle of the highway',
];

const KILL_METHODS = [
  'snapped its neck',
  'cornered it behind the sofa',
  'mauled it during the night',
  'bit straight through it',
];

function petCrazinessOf(pet: Pet): number {
  if (pet.craziness != null) return pet.craziness;
  return pet.kind === 'Exotic'
    ? 74
    : pet.kind === 'Cat'
      ? 55
      : pet.kind === 'Dog'
        ? 42
        : pet.kind === 'Horse'
          ? 38
          : pet.kind === 'Bird'
            ? 48
            : 30;
}

function currencySymbolFor(country: string): string {
  if (country === 'United Kingdom') return '£';
  if (country === 'France' || country === 'Ireland' || country === 'Spain') return '€';
  return '$';
}

function formatRansom(amount: number, country: string): string {
  return `${currencySymbolFor(country)}${Math.round(amount).toLocaleString('en-US')}`;
}

function isPredatorPreyPair(killer: Pet, victim: Pet): boolean {
  const preds = new Set<Pet['kind']>(['Dog', 'Cat', 'Exotic']);
  const prey = new Set<Pet['kind']>(['Bird', 'Hamster', 'Rabbit']);
  return preds.has(killer.kind) && prey.has(victim.kind);
}

function placeWordFor(s: CharacterState): string {
  if (s.work) return 'work';
  if (s.education?.stage === 'university' || s.education?.stage === 'grad') return 'university';
  if (s.education) return 'school';
  return 'class';
}

/**
 * 1. Behavior (😧 Pet Misbehavior Event)
 */
export function rollPetBehaviorPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const live = s.pets.filter((p) => p.diedAt == null);
  if (!live.length) return null;
  const pet = pick(live);
  const craziness = petCrazinessOf(pet);
  const odds = clamp(Math.round(22 + craziness * 0.28 + (pet.age <= 2 ? 10 : 0)), 18, 55) / 100;
  if (Math.random() > odds) return null;

  const act = pick(PET_ACTS[pet.kind]);
  const treat = PET_TREATS[pet.kind];
  const argue = pick(ARGUE_VERBS);

  return {
    id: uid('pet_beh'),
    kicker: 'Behavior',
    title: `😧 ${pet.name}`,
    body: `Your ${pet.kind}, ${pet.name}, ${act}.\nWhat will you do?`,
    buttons: [
      {
        label: 'Train it not to do that',
        variant: 'primary',
        onClick: () => {
          const success = Math.random() < 0.75;
          const bit = !success && Math.random() < (craziness > 65 ? 0.3 : 0.08);
          if (bit) sfx.damage(s.gender, s.muted);
          onMutate(
            (d) => {
              const target = d.pets.find((p) => p.id === pet.id);
              if (target) {
                if (success) {
                  target.craziness = clamp(petCrazinessOf(target) - rand(10, 15));
                  target.happiness = clamp(target.happiness + rand(5, 10));
                  target.rel = clamp((target.rel ?? 75) + rand(4, 9));
                  d.happiness = clamp(d.happiness + 4);
                } else if (bit) {
                  target.rel = clamp((target.rel ?? 75) - rand(8, 14));
                }
              }
              if (bit) d.health = clamp(d.health - (pet.isExotic ? 22 : 10));
              addLog(
                d,
                success
                  ? `I worked with my ${pet.kind}, ${pet.name}, on its behavior.`
                  : bit
                    ? `I tried to train my ${pet.kind}, ${pet.name}, and it snapped at me! (-${pet.isExotic ? 22 : 10} Health)`
                    : `I tried working with my ${pet.kind}, ${pet.name}, but it completely ignored me.`,
                bit ? 'bad' : 'normal',
              );
            },
            [
              {
                id: uid('pet_b_tr'),
                kicker: pick(["Let's not do that", `Silly ${pet.kind}`]),
                title: success ? 'Good Progress!' : bit ? 'Ouch!' : 'Stubborn!',
                tone: success ? 'good' : 'bad',
                body: success
                  ? `You worked with your ${pet.kind}, ${pet.name}, on its behavior.`
                  : bit
                    ? `${pet.name} snapped and bit you! (-${pet.isExotic ? 22 : 10} Health)`
                    : `${pet.name} ignored your training completely.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Yell at it',
        variant: 'danger',
        onClick: () => {
          const attacked = Math.random() < (craziness > 65 ? (pet.isExotic ? 0.34 : 0.16) : 0.06);
          const dmg = pet.isExotic ? rand(18, 34) : rand(10, 22);
          if (attacked) sfx.damage(s.gender, s.muted);
          const followUps: PopupRequest[] = [
            {
              id: uid('pet_b_yl'),
              kicker: pick(['Take that', `Stupid ${pet.kind}`]),
              title: attacked ? 'It Bit Back!' : 'Scolded',
              tone: 'bad',
              body: `You ${argue} your ${pet.kind}, ${pet.name}.${attacked ? `\n\nIt bit or scratched you! (-${dmg} Health)` : ''}`,
              dismissLabel: 'OK',
            },
          ];
          if (attacked && s.people.some((p) => p.role === 'Partner') && Math.random() < 0.45) {
            const arg = triggerLoverArgument(s, 'pet_attack', onMutate);
            if (arg) followUps.push(arg);
          }
          onMutate(
            (d) => {
              const target = d.pets.find((p) => p.id === pet.id);
              if (target) {
                target.happiness = clamp(target.happiness - rand(15, 30));
                target.rel = clamp((target.rel ?? 75) - rand(12, 22));
              }
              if (attacked) d.health = clamp(d.health - dmg);
              addLog(
                d,
                `I ${argue} my ${pet.kind}, ${pet.name}.${attacked ? ` It attacked me back! (-${dmg} Health)` : ''}`,
                'bad',
              );
            },
            followUps,
          );
        },
      },
      {
        label: 'Reward it',
        variant: 'secondary',
        onClick: () => {
          onMutate(
            (d) => {
              const target = d.pets.find((p) => p.id === pet.id);
              if (target) {
                target.happiness = clamp(target.happiness + rand(15, 25));
                target.rel = clamp((target.rel ?? 75) + rand(8, 14));
                target.craziness = clamp(petCrazinessOf(target) + rand(10, 15));
              }
              d.happiness = clamp(d.happiness + 5);
              addLog(d, `I rewarded my ${pet.kind}, ${pet.name}, with ${treat}.`);
            },
            [
              {
                id: uid('pet_b_rw'),
                kicker: pick([`Thats my ${pet.kind}`, "Isn't it cute?", `Good ${pet.kind}`]),
                title: 'Rewarded!',
                tone: 'good',
                body: `You rewarded your ${pet.kind}, ${pet.name}, with ${treat}.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Do nothing',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            addLog(d, `My ${pet.kind}, ${pet.name}, ${act}. I decided not to address its behavior.`);
          }),
      },
    ],
  };
}

/**
 * 2. Escape (💨 Missing Pet Event)
 */
export function rollPetEscapePopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const live = s.pets.filter((p) => p.diedAt == null);
  if (!live.length) return null;
  const pet = pick(live);
  const craziness = petCrazinessOf(pet);
  const odds = clamp(Math.round(9 + craziness * 0.1 + (pet.happiness < 40 ? 6 : 0)), 8, 22) / 100;
  if (Math.random() > odds) return null;

  const place = placeWordFor(s);

  return {
    id: uid('pet_esc'),
    kicker: 'Escape',
    title: `💨 ${pet.name} Escaped!`,
    body: `You just came home from ${place} to discover that your ${pet.kind}, ${pet.name}, escaped.\nWhat will you do?`,
    buttons: [
      {
        label: 'Look for it anywhere',
        variant: 'primary',
        onClick: () => {
          const karmaBoost = (s.karma - 50) / 300;
          const roll = Math.random();
          if (roll < 0.56 + karmaBoost) {
            const spot = pick(HIDING_SPOTS);
            onMutate(
              (d) => {
                d.happiness = clamp(d.happiness + rand(10, 15));
                addLog(d, `You found your ${pet.kind}, ${pet.name}, ${spot}.`, 'milestone');
              },
              [
                {
                  id: uid('pet_e_ok'),
                  kicker: pick(['Phew', 'Thank goodness', 'There is a god', 'I hope it right']),
                  title: 'Found Safe!',
                  tone: 'good',
                  body: `You found your ${pet.kind}, ${pet.name}, ${spot}.`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else if (roll < 0.87 + karmaBoost * 0.4) {
            onMutate(
              (d) => {
                d.pets = d.pets.filter((p) => p.id !== pet.id);
                d.happiness = clamp(d.happiness - rand(15, 25));
                addLog(d, `You weren't able to find your ${pet.kind}, ${pet.name}, anywhere.`, 'bad');
              },
              [
                {
                  id: uid('pet_e_lost'),
                  kicker: pick(['Looked everywhere', 'No idea', 'No luck', 'What?']),
                  title: 'Never Found',
                  tone: 'bad',
                  body: `You weren't able to find your ${pet.kind}, ${pet.name}, anywhere.`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else {
            const deathPlace = pick(DEATH_PLACES);
            onMutate(
              (d) => {
                const target = d.pets.find((p) => p.id === pet.id);
                if (target) {
                  target.diedAt = d.age;
                  target.deathCause = `Found dead ${deathPlace}`;
                }
                d.happiness = clamp(d.happiness - rand(25, 40));
                addLog(d, `You discovered your ${pet.kind}, ${pet.name}, dead ${deathPlace}!`, 'bad');
              },
              [
                {
                  id: uid('pet_e_dead'),
                  kicker: pick(['A tragedy', `My poor ${pet.kind}!`, `Not my ${pet.kind}!`, "Oh heck no"]),
                  title: `💀 ${pet.name}`,
                  tone: 'bad',
                  body: `You discovered your ${pet.kind}, ${pet.name}, dead ${deathPlace}!`,
                  dismissLabel: 'OK',
                },
              ],
            );
          }
        },
      },
      {
        label: 'Wait for it to come back',
        variant: 'secondary',
        onClick: () => {
          const smartBonus = pet.smartness >= 70 && pet.happiness >= 70 ? 0.14 : 0;
          const returned = Math.random() < 0.38 + smartBonus;
          onMutate(
            (d) => {
              if (returned) {
                d.happiness = clamp(d.happiness + 10);
                addLog(d, `My ${pet.kind}, ${pet.name}, wandered back home safely!`, 'milestone');
              } else {
                d.pets = d.pets.filter((p) => p.id !== pet.id);
                d.happiness = clamp(d.happiness - 20);
                addLog(d, `My ${pet.kind}, ${pet.name}, never came back home.`, 'bad');
              }
            },
            [
              {
                id: uid('pet_e_wait'),
                kicker: returned ? pick(['Phew', 'Thank goodness']) : pick(['No luck', 'Looked everywhere']),
                title: returned ? 'Welcome Back!' : 'Gone',
                tone: returned ? 'good' : 'bad',
                body: returned
                  ? `Your ${pet.kind}, ${pet.name}, wandered safely back home!`
                  : `You waited, but your ${pet.kind}, ${pet.name}, never came back.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
    ],
  };
}

/**
 * 3. Killer (😱 Pet Kills Another Household Pet)
 * Hard-locked to 2+ live pets!
 */
export function rollPetKillerPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const live = s.pets.filter((p) => p.diedAt == null);
  if (live.length < 2) return null;

  // Pick a likely predator & victim pair
  let killer: Pet | undefined;
  let victim: Pet | undefined;
  for (const a of live) {
    for (const b of live) {
      if (a.id !== b.id && isPredatorPreyPair(a, b)) {
        killer = a;
        victim = b;
        break;
      }
    }
    if (killer) break;
  }

  if (!killer || !victim) {
    if (Math.random() > 0.035) return null;
    const shuffled = [...live].sort(() => Math.random() - 0.5);
    killer = shuffled[0];
    victim = shuffled[1];
  } else {
    const gapOdds = 0.16 + (petCrazinessOf(killer) - 40) * 0.0025;
    if (Math.random() > gapOdds) return null;
  }

  const k = killer;
  const v = victim;
  const method = pick(KILL_METHODS);
  const argue = pick(ARGUE_VERBS);
  const treat = PET_TREATS[k.kind];

  // Victim dies immediately
  v.diedAt = s.age;
  v.deathCause = `Killed by ${k.name}`;
  s.happiness = clamp(s.happiness - rand(15, 22));
  addLog(s, `My ${k.kind}, ${k.name}, killed my ${v.kind}, ${v.name}. It ${method}.`, 'bad');

  return {
    id: uid('pet_kill'),
    kicker: 'Killer',
    title: '😱 Killer Pet',
    body: `You come home to find your ${k.kind}, ${k.name}, killed your ${v.kind}, ${v.name}. It ${method}.\nWhat will you do?`,
    buttons: [
      {
        label: 'Get rid of it',
        variant: 'danger',
        onClick: () =>
          onMutate((d) => {
            d.pets = d.pets.filter((p) => p.id !== k.id);
            d.happiness = clamp(d.happiness - 15);
            d.karma = clamp(d.karma - 5);
          }),
      },
      {
        label: 'Train it not to do that',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const target = d.pets.find((p) => p.id === k.id);
            if (target) target.craziness = clamp(petCrazinessOf(target) - rand(10, 15));
            addLog(d, `I worked with my ${k.kind}, ${k.name}, on its behavior.`);
          }),
      },
      {
        label: 'Yell at it',
        variant: 'secondary',
        onClick: () => {
          const bit = Math.random() < 0.12;
          const dmg = rand(15, 28);
          if (bit) sfx.damage(s.gender, s.muted);
          onMutate(
            (d) => {
              const target = d.pets.find((p) => p.id === k.id);
              if (target) target.happiness = clamp(target.happiness - rand(30, 50));
              if (bit) d.health = clamp(d.health - dmg);
              addLog(d, `I ${argue} my ${k.kind}, ${k.name}.${bit ? ` It attacked me too! (-${dmg} Health)` : ''}`, 'bad');
            },
            [
              {
                id: uid('pet_k_yl'),
                kicker: pick(['Take that', `Stupid ${k.kind}`]),
                title: bit ? 'It Attacked!' : 'Scolded',
                tone: 'bad',
                body: `You ${argue} your ${k.kind}, ${k.name}.${bit ? `\n\nIt turned on you! (-${dmg} Health)` : ''}`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Reward it',
        variant: 'secondary',
        onClick: () =>
          onMutate(
            (d) => {
              const target = d.pets.find((p) => p.id === k.id);
              if (target) {
                target.happiness = clamp(target.happiness + 20);
                target.craziness = clamp(petCrazinessOf(target) + rand(20, 30));
              }
              d.karma = clamp(d.karma - 15);
              addLog(d, `I rewarded my ${k.kind}, ${k.name}, with ${treat}.`);
            },
            [
              {
                id: uid('pet_k_rw'),
                kicker: `That's my ${k.kind}`,
                title: 'Rewarded',
                tone: 'default',
                body: `You rewarded your ${k.kind}, ${k.name}, with ${treat}.`,
                dismissLabel: 'OK',
              },
            ],
          ),
      },
      {
        label: 'Do nothing',
        variant: 'secondary',
        onClick: () => {},
      },
    ],
  };
}

/**
 * 4. Ransom (Pet Kidnapping Event)
 */
export function rollPetRansomPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const live = s.pets.filter((p) => p.diedAt == null);
  if (!live.length || s.age < 18) return null;
  const wealthyOrFamous = s.fame >= 40 || calcNetWorth(s) >= 1_000_000;
  const odds = wealthyOrFamous ? 0.1 : 0.03;
  if (Math.random() > odds) return null;

  const pet = pick(live);
  const base = Math.max(2_000, Math.round(Math.max(s.cash, 15_000) * (rand(6, 18) / 100)));
  const ransom = Math.min(250_000, Math.round(base / 500) * 500);
  const priceStr = formatRansom(ransom, s.country);

  return {
    id: uid('pet_ran'),
    kicker: 'Ransom',
    title: `🚨 ${pet.name} Kidnapped!`,
    body: `Kidnappers have taken your ${pet.kind}, ${pet.name}, and are holding it for ransom! They are demanding ${priceStr} in cash for its safe return.\nWhat will you do?`,
    buttons: [
      {
        label: `Pay the ${priceStr} ransom`,
        variant: 'primary',
        onClick: () => {
          if (s.cash < ransom) {
            onMutate(
              (d) => {
                const target = d.pets.find((p) => p.id === pet.id);
                if (target) {
                  target.diedAt = d.age;
                  target.deathCause = 'Presumed Dead (Kidnapped)';
                }
                d.happiness = clamp(d.happiness - 25);
                addLog(d, `I couldn't afford the ${priceStr} ransom for ${pet.name}. The kidnappers disappeared with it.`, 'bad');
              },
              [
                {
                  id: uid('ran_broke'),
                  kicker: 'Insufficient Funds',
                  title: 'Gone',
                  tone: 'bad',
                  body: `You didn't have ${priceStr} in cash, and the kidnappers vanished with ${pet.name}.`,
                  dismissLabel: 'OK',
                },
              ],
            );
            return;
          }

          const safe = Math.random() < 0.85 + (s.karma >= 65 ? 0.05 : 0);
          onMutate(
            (d) => {
              d.cash -= ransom;
              if (safe) {
                d.happiness = clamp(d.happiness + rand(10, 15));
                addLog(d, `I successfully exchanged a briefcase containing ${priceStr} in cash for my ${pet.kind}, ${pet.name}'s safe return.`, 'milestone');
              } else {
                const target = d.pets.find((p) => p.id === pet.id);
                if (target) {
                  target.diedAt = d.age;
                  target.deathCause = 'Presumed Dead (Kidnapped)';
                }
                d.happiness = clamp(d.happiness - 25);
                addLog(d, `I paid the ${priceStr} ransom, but the kidnappers kept ${pet.name} anyway!`, 'bad');
              }
            },
            [
              {
                id: uid('ran_pay'),
                kicker: safe ? 'Safe Return' : 'Double-Crossed',
                title: safe ? 'Rescued!' : 'Betrayed!',
                tone: safe ? 'good' : 'bad',
                body: safe
                  ? `You successfully exchanged a briefcase containing ${priceStr} in cash for your ${pet.kind}, ${pet.name}'s safe return.`
                  : `They took your ${priceStr} and kept ${pet.name} anyway!`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Involve the police',
        variant: 'secondary',
        onClick: () => {
          const safe = Math.random() < 0.65 + (s.karma - 50) / 300;
          if (safe) sfx.cops(s.muted);
          onMutate(
            (d) => {
              if (safe) {
                d.happiness = clamp(d.happiness + rand(15, 20));
                d.karma = clamp(d.karma + 10);
                addLog(d, `The cops managed to secure ${pet.name} and arrest its kidnappers.`, 'milestone');
              } else {
                const target = d.pets.find((p) => p.id === pet.id);
                if (target) {
                  target.diedAt = d.age;
                  target.deathCause = 'Presumed Dead (Kidnapped)';
                }
                d.happiness = clamp(d.happiness - rand(30, 40));
                addLog(d, `The police failed to rescue ${pet.name} from its kidnappers.`, 'bad');
              }
            },
            [
              {
                id: uid('ran_cop'),
                kicker: safe ? pick(['Close one', 'Arrest them officers', 'Law enforcement FTW']) : 'Failed Rescue',
                title: safe ? 'Saved!' : 'Lost',
                tone: safe ? 'good' : 'bad',
                body: safe
                  ? `The cops managed to secure ${pet.name} and arrest its kidnappers.`
                  : `The police couldn't track them down in time. ${pet.name} is gone.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Do nothing',
        variant: 'danger',
        onClick: () => {
          const miracle = Math.random() < 0.08;
          onMutate(
            (d) => {
              if (miracle) {
                d.happiness = clamp(d.happiness + 10);
                addLog(d, `Surprisingly, the kidnappers dumped ${pet.name} back on my doorstep unharmed!`, 'milestone');
              } else {
                const target = d.pets.find((p) => p.id === pet.id);
                if (target) {
                  target.diedAt = d.age;
                  target.deathCause = 'Presumed Dead (Kidnapped)';
                }
                d.happiness = clamp(d.happiness - 25);
                d.karma = clamp(d.karma - 10);
                addLog(d, `I did nothing about ${pet.name}'s kidnapping and never saw it again.`, 'bad');
              }
            },
            [
              {
                id: uid('ran_no'),
                kicker: miracle ? 'Lucky!' : 'Never Returned',
                title: miracle ? 'Back Home!' : 'Gone',
                tone: miracle ? 'good' : 'bad',
                body: miracle
                  ? `The kidnappers inexplicably dropped ${pet.name} back on your porch unharmed!`
                  : `Your ${pet.kind}, ${pet.name}, was never returned.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
    ],
  };
}

/**
 * Combined annual pet event roll (picks at most one pet event per year to prevent spam).
 */
export function rollYearlyPetEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const live = s.pets.filter((p) => p.diedAt == null);
  if (!live.length) return null;
  return (
    rollPetKillerPopup(s, onMutate) ??
    rollPetRansomPopup(s, onMutate) ??
    rollPetEscapePopup(s, onMutate) ??
    rollPetBehaviorPopup(s, onMutate)
  );
}
