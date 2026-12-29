import { sfx } from './audio';
import { addLog } from './engine';
import { buildArrestPipelinePopup } from './justiceEvents';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const CHOCOLATES = ['Snickers', 'KitKat', 'Twix', "Reese's Cup", 'Hershey bar', 'Mars bar'];
const INSULTS = ['buffoon', 'idiot', 'moron', 'clown', 'loser', 'jerk'];
const ACTIONS = [
  'While walking down the street',
  'While grabbing coffee',
  'While waiting for the bus',
  'While browsing the bookstore',
  'While strolling through the park',
];

export const CAR_BREAKDOWN_LINES: Array<{ text: string; part: string; cost: [number, number] }> = [
  { text: 'A bird flew into your fender and dented it.', part: 'fender', cost: [200, 550] },
  { text: 'Someone dropped your key fob in a glass of water.', part: 'key fob', cost: [180, 420] },
  { text: 'Someone slashed your tire.', part: 'tire', cost: [150, 350] },
  { text: 'You left your lights on all night and drained your battery.', part: 'battery', cost: [150, 300] },
  { text: 'You lost a key while swimming.', part: 'car key', cost: [180, 400] },
  { text: 'You used the windshield wipers without any fluid and broke a wiper.', part: 'wiper blade', cost: [60, 150] },
  { text: 'You went off-roading and broke a shock absorber.', part: 'shock absorber', cost: [380, 850] },
  { text: 'Your car has a bad spark plug.', part: 'spark plug', cost: [150, 320] },
  { text: 'Your car has a broken catalytic converter.', part: 'catalytic converter', cost: [900, 2_200] },
  { text: 'Your car has a broken engine fan.', part: 'engine fan', cost: [320, 700] },
  { text: 'Your car has a broken fuel pump.', part: 'fuel pump', cost: [450, 1_100] },
  { text: 'Your car has a broken fuel injector.', part: 'fuel injector', cost: [420, 950] },
  { text: 'Your car has a broken power steering pump.', part: 'power steering pump', cost: [400, 900] },
  { text: 'Your car has a broken thermostat.', part: 'thermostat', cost: [220, 500] },
  { text: 'Your car has a broken timing belt.', part: 'timing belt', cost: [650, 1_600] },
  { text: 'Your car has a broken windshield.', part: 'windshield', cost: [300, 750] },
  { text: 'Your car has a clogged fuel filter.', part: 'fuel filter', cost: [160, 360] },
  { text: 'Your car has a detached serpentine belt.', part: 'serpentine belt', cost: [200, 480] },
  { text: 'Your car has a failing power steering pump.', part: 'power steering pump', cost: [380, 850] },
  { text: 'Your car has a failing spark plug.', part: 'spark plug', cost: [140, 290] },
  { text: 'Your car has a failing ball joint.', part: 'ball joint', cost: [320, 720] },
];

function currSym(country: string): string {
  if (country === 'United Kingdom') return '£';
  if (country === 'France' || country === 'Ireland' || country === 'Spain') return '€';
  return '$';
}

/**
 * Vehicle Maintenance Loop: Broken Car (21 lines) & Beyond-Repair Car.
 */
export function rollVehicleMaintenancePopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const cars = s.assets.filter((a) => a.category === 'vehicle');
  if (!cars.length) return null;

  for (const car of cars) {
    if (car.condition <= 0 || car.age >= 32) {
      return {
        id: uid('car_scrap'),
        kicker: 'Vehicle',
        title: '🚗 Beyond-Repair Car',
        tone: 'bad',
        body: `Your ${car.name} will no longer start and is beyond repair.`,
        buttons: [
          {
            label: 'Scrap it',
            variant: 'danger',
            onClick: () =>
              onMutate((d) => {
                d.assets = d.assets.filter((x) => x.id !== car.id);
                d.happiness = clamp(d.happiness - 6);
                addLog(d, `I had to scrap my ${car.name}.`, 'bad');
              }),
          },
        ],
      };
    }

    if (car.outOfOrder) continue;
    const breakdownOdds = car.condition > 70 ? 0.08 : car.condition > 35 ? 0.22 : 0.44;
    if (Math.random() < breakdownOdds) {
      const issue = pick(CAR_BREAKDOWN_LINES);
      const mult = car.basePrice > 80_000 ? 1.8 : car.basePrice > 35_000 ? 1.25 : 1;
      const cost = Math.round(rand(issue.cost[0], issue.cost[1]) * mult);
      const sym = currSym(s.country);
      return {
        id: uid('car_brk'),
        kicker: 'Broken Car',
        title: `🚗 ${car.name}`,
        tone: 'bad',
        body: issue.text,
        buttons: [
          {
            label: `Repair it (${sym}${cost.toLocaleString('en-US')})`,
            variant: 'primary',
            onClick: () => {
              const repairedKicker = pick([
                'Mmm, that repaired car smell',
                'Need a little more elbow grease',
                'Nicely detailed',
              ]);
              onMutate(
                (d) => {
                  const target = d.assets.find((x) => x.id === car.id);
                  if (!target) return;
                  d.cash = Math.max(0, d.cash - cost);
                  target.condition = clamp(target.condition + rand(15, 25));
                  target.outOfOrder = false;
                  target.brokenPart = undefined;
                  addLog(d, `I repaired the ${issue.part} on my ${car.name}.`);
                },
                [
                  {
                    id: uid('car_rep_ok'),
                    kicker: repairedKicker,
                    title: 'Back on the Road!',
                    tone: 'good',
                    body: `Your ${car.name} is back in service.`,
                    dismissLabel: 'OK',
                  },
                ],
              );
            },
          },
          {
            label: 'I might fix it later',
            variant: 'secondary',
            onClick: () => {
              const laterKicker = pick([
                'Gotta need a Lyft',
                'Learn the bus routes',
                'Out of order',
                'Parked until further notice',
              ]);
              onMutate(
                (d) => {
                  const target = d.assets.find((x) => x.id === car.id);
                  if (!target) return;
                  target.outOfOrder = true;
                  target.brokenPart = issue.part;
                  addLog(d, 'I decided not to repair it.', 'bad');
                },
                [
                  {
                    id: uid('car_lat'),
                    kicker: laterKicker,
                    title: 'Out of Service',
                    tone: 'bad',
                    body: `Your ${car.name} is out of commission until you fix it.`,
                    dismissLabel: 'OK',
                  },
                ],
              );
            },
          },
        ],
      };
    }
  }
  return null;
}

/**
 * 13 Age-Gated Misc. Events
 */
export function rollYearlyMiscEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.jailYears > 0 || Math.random() > 0.28) return null;

  const pool: Array<() => PopupRequest> = [];

  // Youth / Teen Misc.
  if (s.age >= 8 && s.age <= 15) {
    pool.push(() => {
      const choco = pick(CHOCOLATES);
      return {
        id: uid('misc_choco'),
        kicker: 'Misc.',
        title: '🍫 Sweet Tooth',
        body: `While at a grocery store with a few friends, one of them slyly slips a ${choco} candy bar into their pocket. They turn to you and say, "it's the five finger discount".\nWhat will you do?`,
        buttons: [
          {
            label: 'Argue with them',
            variant: 'primary',
            onClick: () =>
              onMutate((d) => {
                d.karma = clamp(d.karma + 5);
                const f = d.people.find((p) => p.role === 'Friend');
                if (f) f.rel = clamp(f.rel - 15);
                addLog(d, `A friend and I argued after I called them out for stealing a ${choco} candy bar.`);
              }),
          },
          {
            label: 'Take some candy',
            variant: 'danger',
            onClick: () => {
              const caught = Math.random() < 0.25;
              onMutate((d) => {
                d.smarts = clamp(d.smarts - 4);
                d.karma = clamp(d.karma - 10);
                if (caught) {
                  d.happiness = clamp(d.happiness - 10);
                  d.people
                    .filter((p) => p.role === 'Mother' || p.role === 'Father')
                    .forEach((p) => (p.rel = clamp(p.rel - 15)));
                  addLog(d, `I got caught stealing a ${choco} candy bar! My parents scolded me.`, 'bad');
                } else {
                  d.happiness = clamp(d.happiness + 5);
                  addLog(d, `I stole a ${choco} candy bar from the grocery store after a friend showed me how easy it was.`);
                }
              });
            },
          },
          {
            label: 'Do nothing',
            variant: 'secondary',
            onClick: () =>
              onMutate((d) => {
                addLog(d, `I ignored a friend who stole a ${choco} candy bar from the grocery store.`);
              }),
          },
        ],
      };
    });
  }

  if (s.age >= 8 && s.age <= 18) {
    pool.push(() => ({
      id: uid('misc_game'),
      kicker: 'Misc.',
      title: '🎮 Game Shop',
      body: 'You are at a video game store and have a chance to buy a game for your console.\nWhich will you choose?',
      buttons: [
        {
          label: 'Call of Duty',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I bought "Call of Duty" at a video game store.');
            }),
        },
        {
          label: 'Fortnite',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I bought "Fortnite" at a video game store.');
            }),
        },
        {
          label: 'NBA 2K',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I bought "NBA 2K" at a video game store.');
            }),
        },
        {
          label: 'Minecraft',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              addLog(d, 'I bought "Minecraft" at a video game store.');
            }),
        },
      ],
    }));
  }

  if (s.age >= 14 && s.age <= 22) {
    pool.push(() => ({
      id: uid('misc_pay'),
      kicker: 'Misc.',
      title: '💵 Pay Day',
      body: 'A young lady you know has just received her first paycheck and she asks you what you think she should do with it.\nWhat will you tell her?',
      buttons: [
        {
          label: 'Save all of it',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 16);
              addLog(d, "I told a young lady that she should save all of her first paycheck since she doesn't have any bills or expenses yet.");
            }),
        },
        {
          label: 'Save half, spend half',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I told a young lady to save half and spend half of her first paycheck.');
            }),
        },
        {
          label: 'Spend it all!',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I told a young lady that she should spend all of her first paycheck on things that she enjoys since she has no expenses yet.');
            }),
        },
      ],
    }));
  }

  if (s.age >= 13 && s.age <= 25) {
    pool.push(() => ({
      id: uid('misc_pool'),
      kicker: 'Misc.',
      title: '👙 Pool Party',
      body: 'You have an opportunity to attend a pool party that one of your friends is throwing.\nWhat will you do?',
      buttons: [
        {
          label: 'Stay home and read',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 16);
              addLog(d, 'I was invited to a pool party, but I chose to stay home and read instead.');
            }),
        },
        {
          label: 'Go in a fashionable new swimsuit',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.looks = clamp(d.looks + 4);
              d.happiness = clamp(d.happiness + 8);
              addLog(d, "I went to a pool party and showed off a stylin' new swimsuit.");
            }),
        },
        {
          label: 'Go fully clothed',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, 'I went to a pool party but kept all of my clothes on.');
            }),
        },
      ],
    }));
  }

  // Adult & Universal Misc.
  if (s.age >= 16) {
    pool.push(() => ({
      id: uid('misc_scope'),
      kicker: 'Misc.',
      title: '🔭 In Focus',
      body: 'Your friend lets you borrow his catadioptric telescope.\nWhat will you check out?',
      buttons: [
        {
          label: 'The hotties at the pool',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 8);
              d.happiness = clamp(d.happiness - 5);
              addLog(d, 'I used a catadioptric telescope I borrowed from a friend to check out some hotties at the public pool. Then I was asked to leave immediately.');
            }),
        },
        {
          label: 'Uranus',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I used a catadioptric telescope I borrowed from a friend to check out Uranus.');
            }),
        },
        {
          label: 'A meteor shower',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I used a high-power telescope I borrowed from a friend to check out a meteor shower.');
            }),
        },
        {
          label: 'The lunar eclipse',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I used a high-power telescope I borrowed from a friend to check out a lunar eclipse.');
            }),
        },
      ],
    }));

    pool.push(() => ({
      id: uid('misc_ad'),
      kicker: 'Misc.',
      title: '📸 Ad Trap',
      body: 'While surfing the web, you land on a clickbait website that claims to have 100 of the most perfectly timed photographs ever taken.\nWhat will you do?',
      buttons: [
        {
          label: 'Check out some of them',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I looked through a few pretty cool photos on a clickbait site before getting bored and checking out some other sites.');
            }),
        },
        {
          label: "I'm not falling for that",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 2);
              addLog(d, 'I resisted the temptation to visit a clickbait site as they are just obnoxious scams full of ads.');
            }),
        },
        {
          label: 'Click through all 100',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.happiness = clamp(d.happiness - 4);
              addLog(d, 'I clicked through 100 spectacular images on a clickbait website.');
            }),
        },
      ],
    }));

    pool.push(() => ({
      id: uid('misc_coat'),
      kicker: 'Misc.',
      title: '🧥 Wrong Jacket',
      body: "While at the store, you accidentally try on another shopper's coat while they are trying on a new jacket.\nHow will you respond?",
      buttons: [
        {
          label: 'Apologize and return the coat',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 5);
              addLog(d, "I apologized and returned a shopper's coat after accidentally trying it on.");
            }),
        },
        {
          label: 'Laugh it off',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, "I laughed off accidentally trying on another shopper's coat.")),
        },
        {
          label: 'Leave immediately',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, 'I left the store immediately in embarrassment.')),
        },
        {
          label: 'Steal it',
          variant: 'danger',
          onClick: () => {
            const caught = Math.random() < 0.3;
            if (caught) {
              onMutate(
                (d) => {
                  d.smarts = clamp(d.smarts - 16);
                  d.karma = clamp(d.karma - 10);
                  addLog(d, "I got caught trying to steal another shopper's jacket!", 'bad');
                },
                [buildArrestPipelinePopup(s, 'Shoplifting', rand(1, 2), onMutate)],
              );
            } else {
              onMutate((d) => {
                d.smarts = clamp(d.smarts - 16);
                d.looks = clamp(d.looks + 4);
                d.karma = clamp(d.karma - 10);
                addLog(d, "While out shopping, I stole someone's jacket after falling in love with it.");
              });
            }
          },
        },
      ],
    }));

    pool.push(() => ({
      id: uid('misc_alien'),
      kicker: 'Misc.',
      title: '👽 Aliens',
      body: `${pick(ACTIONS)}, a fanatic, crazy stranger runs up to you and asks if you believe in aliens.\nWhat will you say?`,
      buttons: [
        {
          label: 'Without a doubt',
          variant: 'primary',
          onClick: () => onMutate((d) => addLog(d, 'I told a stranger that I definitely believe in aliens.')),
        },
        {
          label: 'No way',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, 'I told a stranger that I do not believe in aliens.')),
        },
        {
          label: 'Get away from me',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, 'I told a crazy person to get away from me.')),
        },
      ],
    }));

    pool.push(() => ({
      id: uid('misc_god'),
      kicker: 'Misc.',
      title: '👼🏼 God',
      body: `${pick(ACTIONS)}, a loud stranger confronts you and asks if you trust in God.\nWhat will you say?`,
      buttons: [
        {
          label: 'Of course, 100%',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I told someone I met that I trust in God.');
            }),
        },
        {
          label: 'Absolutely not',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I told someone I met that God is untrustworthy.');
            }),
        },
        {
          label: 'Which one?',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 8);
              addLog(d, 'I posed an existential question to someone I met.');
            }),
        },
      ],
    }));

    pool.push(() => ({
      id: uid('misc_rest'),
      kicker: 'Misc.',
      title: '😳 Breastfeeding',
      body: 'While eating at a restaurant, you see a woman breastfeeding a child, who appears to be about five years old.\nWhat will you do?',
      buttons: [
        {
          label: 'Check Please!',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, 'While at a restaurant, I quickly ate my meal and left because I was grossed out by a woman who was breastfeeding her 5-year-old child at a nearby table.');
            }),
        },
        {
          label: 'Watch in amazement',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              addLog(d, 'I watched a woman breastfeed a 5-year-old child in a restaurant as I ate a melon and drank some milk.');
            }),
        },
        {
          label: 'YouTube baby!',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma - 8);
              if (Math.random() < 0.35) d.fame = clamp(d.fame + 2);
              addLog(d, 'I recorded a video of a woman breastfeeding a 5 year old child in a restaurant and then shared it on social media.');
            }),
        },
      ],
    }));

    pool.push(() => ({
      id: uid('misc_sub'),
      kicker: 'Misc.',
      title: '📖 Subscription',
      body: 'A cute young woman comes to your door and asks you if you would like to purchase a magazine subscription.\nWhat will you order?',
      buttons: [
        {
          label: 'Playboy',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              d.karma = clamp(d.karma - 4);
              addLog(d, 'A door-to-door salesperson convinced me to buy a subscription for "Playboy" magazine.');
            }),
        },
        {
          label: 'Good Old Days Magazine',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + (d.age >= 55 ? 8 : 4));
              addLog(d, 'I bought a subscription to "Good Old Days Magazine".');
            }),
        },
        {
          label: 'AARP - The Magazine',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + (d.age >= 55 ? 8 : 4));
              addLog(d, 'I bought a subscription to "AARP - The Magazine".');
            }),
        },
        {
          label: 'Nothing',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, 'I declined a door-to-door magazine subscription.')),
        },
      ],
    }));
  }

  if (s.age >= 55) {
    pool.push(() => ({
      id: uid('misc_tech'),
      kicker: 'Misc.',
      title: '🖥️ Tech Time',
      body: 'A young tech savvy friend comes over to help you with some tech issues.\nWhich will you focus on?',
      buttons: [
        {
          label: 'The Facebook',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I had a tech savvy friend help me learn how to post on "The Facebook".');
            }),
        },
        {
          label: 'AOL issues',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              addLog(d, "I had a tech savvy friend help me sign in to my AOL account. I've got mail!");
            }),
        },
        {
          label: 'The broken internet',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              addLog(d, 'I had a tech savvy friend help me fix the broken internet.');
            }),
        },
      ],
    }));
  }

  // Universal Insulted event
  pool.push(() => {
    const ins = pick(INSULTS);
    const known = s.people.filter((p) => p.role !== 'Late' && p.role !== 'Ex');
    const actor = known.length > 0 && Math.random() < 0.65 ? pick(known) : null;
    const label = actor ? actor.name.split(' ')[0] : 'a stranger';
    return {
      id: uid('misc_ins'),
      kicker: 'Insulted',
      title: `🤬 Insulted`,
      body: `${actor ? `Your ${actor.role.toLowerCase()}, ${label},` : 'A stranger'} called you a ${ins}!\nWhat will you do?`,
      buttons: [
        {
          label: 'Assault them',
          variant: 'danger',
          onClick: () => {
            const arrested = Math.random() < 0.65;
            if (arrested) {
              onMutate(
                (d) => {
                  if (actor) {
                    const t = d.people.find((p) => p.id === actor.id);
                    if (t) t.rel = clamp(t.rel - 45);
                  }
                  addLog(d, `I assaulted ${label} after they called me a ${ins}!`, 'bad');
                },
                [buildArrestPipelinePopup(s, 'Assault', rand(1, 3), onMutate)],
              );
            } else {
              sfx.damage(s.gender, s.muted);
              onMutate((d) => {
                if (actor) {
                  const t = d.people.find((p) => p.id === actor.id);
                  if (t) t.rel = clamp(t.rel - 35);
                }
                d.happiness = clamp(d.happiness + 4);
                addLog(d, `I smacked ${label} for calling me a ${ins}.`, 'bad');
              });
            }
          },
        },
        {
          label: 'Forgive them',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 10);
              if (actor) {
                const t = d.people.find((p) => p.id === actor.id);
                if (t) t.rel = clamp(t.rel + 8);
              }
              addLog(d, `I forgave ${label} for calling me a ${ins}.`);
            }),
        },
        {
          label: 'Insult them',
          variant: 'secondary',
          onClick: () => {
            const retIns = pick(INSULTS);
            const attacked = Math.random() < 0.3;
            const dmg = rand(10, 20);
            if (attacked) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              if (actor) {
                const t = d.people.find((p) => p.id === actor.id);
                if (t) t.rel = clamp(t.rel - 15);
              }
              if (attacked) {
                d.health = clamp(d.health - dmg);
                addLog(d, `I called ${label} a ${retIns}, and they attacked me! (-${dmg} Health)`, 'bad');
              } else {
                addLog(d, `I called ${label} a ${retIns} right back!`);
              }
            });
          },
        },
      ],
    };
  });

  if (!pool.length) return null;
  return pick(pool)();
}
