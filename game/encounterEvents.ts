import { sfx } from './audio';
import { contractDirectIllness } from './diseaseSystem';
import { addLog } from './engine';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

function currSym(country: string): string {
  if (country === 'United Kingdom') return '£';
  if (country === 'France' || country === 'Ireland' || country === 'Spain') return '€';
  return '$';
}

const WEAPONS = ['a switchblade', 'a baseball bat', 'a rusty knife', 'a handgun', 'a metal pipe'] as const;

const RESCUE_SCENARIOS = [
  {
    prompt: 'While jogging past a frozen pond, you spot a stranger thrashing in the icy water screaming for help!',
    savedLog: "I jumped into an icy pond and saved a drowning stranger's life!",
    diedCause: 'Drowned saving a stranger',
    diedLog: 'I drowned while trying to rescue a stranger from an icy pond.',
    failLabel: 'suffered hypothermia trying to reach them',
  },
  {
    prompt: 'Walking past an apartment block, you hear a frantic voice crying for help from a smoke-filled ground-floor window!',
    savedLog: 'I rushed into a burning apartment and pulled a stranger to safety!',
    diedCause: 'Died saving a stranger from a fire',
    diedLog: 'I perished in a fire while trying to rescue a trapped stranger.',
    failLabel: 'suffered nasty burns in the smoke',
  },
  {
    prompt: 'In an alleyway, you see two thugs aggressively assaulting a helpless stranger!',
    savedLog: 'I stepped in and rescued a stranger from an assault!',
    diedCause: 'Killed defending a stranger',
    diedLog: 'I was killed while stepping in to defend a stranger from attackers.',
    failLabel: 'took a heavy beating stepping in',
  },
];

const ANIMALS_BY_COUNTRY: Record<string, Array<{ name: string; slow?: boolean; rabies?: boolean }>> = {
  'United Kingdom': [
    { name: 'Angry Badger', slow: true, rabies: true },
    { name: 'Rabid Fox', rabies: true },
    { name: 'Wild Boar' },
  ],
  France: [
    { name: 'Wild Boar' },
    { name: 'Red Fox', rabies: true },
    { name: 'Viper', slow: true },
  ],
  Ireland: [
    { name: 'Angry Badger', slow: true, rabies: true },
    { name: 'Wild Stag' },
    { name: 'Fox', rabies: true },
  ],
  Spain: [
    { name: 'Wild Boar' },
    { name: 'Iberian Wolf', rabies: true },
    { name: 'Viper', slow: true },
  ],
  Australia: [
    { name: 'Saltwater Crocodile', slow: true },
    { name: 'Eastern Brown Snake', slow: true },
    { name: 'Aggressive Kangaroo' },
  ],
  Japan: [
    { name: 'Asian Black Bear', rabies: true },
    { name: 'Wild Boar' },
    { name: 'Mamushi Viper', slow: true },
  ],
  Canada: [
    { name: 'Grizzly Bear', rabies: true },
    { name: 'Timber Wolf', rabies: true },
    { name: 'Moose' },
  ],
  'United States': [
    { name: 'Grizzly Bear', rabies: true },
    { name: 'Mountain Lion' },
    { name: 'Rattlesnake', slow: true },
    { name: 'Alligator', slow: true },
  ],
};

const CELEBRITIES = [
  'Keanu Reeves',
  'Beyoncé',
  'Gordon Ramsay',
  'Taylor Swift',
  'Dwayne Johnson',
  'Zendaya',
  'Pedro Pascal',
  'Elon Musk',
];

/**
 * 1. Street Crime & Mugging Encounters (ages 14+)
 */
export function rollStreetCrimePopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 14 || s.jailYears > 0) return null;
  const odds = s.karma < 35 ? 0.14 : 0.095;
  if (Math.random() > odds) return null;

  const weapon = pick(WEAPONS);
  const muggerCrazy = rand(40, 98);
  const demand = Math.min(Math.max(0, s.cash), rand(50, 2_000));
  const sym = currSym(s.country);
  const demandStr = `${sym}${demand.toLocaleString('en-US')}`;

  return {
    id: uid('enc_mug'),
    kicker: 'Street Crime',
    title: '🦹 Mugger!',
    body: `While walking down the street at night, a masked mugger pulls out ${weapon} and demands your wallet! What will you do?`,
    buttons: [
      {
        label: 'Hand over your money',
        variant: 'primary',
        onClick: () => {
          const hitAnyway = muggerCrazy > 85 && Math.random() < 0.35;
          const dmg = rand(10, 25);
          if (hitAnyway) sfx.damage(s.gender, s.muted);
          onMutate(
            (d) => {
              d.cash = Math.max(0, d.cash - demand);
              d.happiness = clamp(d.happiness - rand(5, 10));
              if (hitAnyway) d.health = clamp(d.health - dmg);
              addLog(
                d,
                hitAnyway
                  ? `A mugger demanded my wallet. I handed over ${demandStr}, and they hit me anyway! (-${dmg} Health)`
                  : `A mugger demanded my wallet on the street, so I handed over ${demandStr} and walked away unharmed.`,
                'bad',
              );
            },
            [
              {
                id: uid('mug_pay'),
                kicker: hitAnyway ? 'Cheap Shot' : 'Complied',
                title: hitAnyway ? 'Assaulted Anyway!' : 'Walked Away',
                tone: 'bad',
                body: hitAnyway
                  ? `You handed over ${demandStr}, but the crazed mugger hit you anyway (-${dmg} Health)!`
                  : `You handed over ${demandStr} and walked away unharmed.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Fight back',
        variant: 'danger',
        onClick: () => {
          const roll = Math.random();
          const winCutoff = 0.56 + (s.health >= 70 ? 0.1 : -0.06);
          if (roll < winCutoff) {
            onMutate(
              (d) => {
                d.happiness = clamp(d.happiness + rand(10, 15));
                d.fame = clamp(d.fame + 2);
                addLog(d, 'I fought off a mugger with a spinning back kick and sent him running!', 'milestone');
              },
              [
                {
                  id: uid('mug_win'),
                  kicker: 'Victory',
                  title: 'Sent Packing!',
                  tone: 'good',
                  body: 'You fought off the mugger and kept every penny!',
                  dismissLabel: 'Nice!',
                },
              ],
            );
          } else if (roll < 0.92) {
            const dmg = rand(30, 68);
            sfx.damage(s.gender, s.muted);
            onMutate(
              (d) => {
                d.health = clamp(d.health - dmg);
                d.cash = Math.max(0, d.cash - demand);
                d.happiness = clamp(d.happiness - 14);
                addLog(d, `I tried to fight a mugger wielding ${weapon} and ended up in the hospital (-${dmg} Health).`, 'bad');
                if (d.health <= 0) {
                  d.dead = true;
                  d.deathCause = `Killed by a mugger with ${weapon}`;
                }
              },
              [
                {
                  id: uid('mug_hurt'),
                  kicker: 'Severely Injured',
                  title: 'Hospitalized!',
                  tone: 'bad',
                  body: `The mugger struck you with ${weapon} (-${dmg} Health) and took ${demandStr}!`,
                  dismissLabel: 'Ouch',
                },
              ],
            );
          } else {
            const killedMugger = Math.random() < 0.5;
            if (killedMugger) {
              const arrested = Math.random() < 0.4;
              if (arrested) sfx.cops(s.muted);
              onMutate(
                (d) => {
                  d.karma = clamp(d.karma - 12);
                  if (arrested) {
                    d.jailYears = rand(2, 5);
                    d.criminalRecord += 1;
                    d.work = null;
                    d.activeFilm = null;
                    addLog(d, `I killed a mugger in self-defense, and police arrested me for manslaughter (${d.jailYears} yrs).`, 'bad');
                  } else {
                    d.happiness = clamp(d.happiness - 10);
                    addLog(d, 'I accidentally killed a mugger in self-defense. The court cleared me.', 'bad');
                  }
                },
                [
                  {
                    id: uid('mug_ms'),
                    kicker: arrested ? 'Arrested' : 'Self-Defense',
                    title: arrested ? 'Manslaughter Charge' : 'Cleared',
                    tone: 'bad',
                    body: arrested
                      ? 'You killed the mugger defending yourself, and the police arrested you for manslaughter!'
                      : 'You killed the mugger in self-defense, and authorities ruled it justified.',
                    dismissLabel: 'OK',
                  },
                ],
              );
            } else {
              onMutate((d) => {
                d.health = 0;
                d.dead = true;
                d.deathCause = `Killed by a mugger with ${weapon}`;
                addLog(d, `I was fatally wounded fighting a mugger armed with ${weapon}.`, 'bad');
              });
            }
          }
        },
      },
      {
        label: 'Run away',
        variant: 'secondary',
        onClick: () => {
          const escaped = Math.random() < (s.health >= 65 ? 0.72 : 0.58);
          onMutate(
            (d) => {
              if (escaped) {
                addLog(d, 'I sprinted away from a mugger and escaped unharmed.');
              } else {
                d.cash = Math.max(0, d.cash - demand);
                d.health = clamp(d.health - rand(5, 10));
                addLog(d, `I tripped trying to run from a mugger and lost ${demandStr}.`, 'bad');
              }
            },
            [
              {
                id: uid('mug_run'),
                kicker: escaped ? 'Escaped!' : 'Tripped!',
                title: escaped ? 'Clean Getaway' : 'Caught',
                tone: escaped ? 'good' : 'bad',
                body: escaped
                  ? 'You outran the mugger and kept your money!'
                  : `You tripped while running—lost ${demandStr} and scraped yourself up.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Call the police',
        variant: 'secondary',
        onClick: () => {
          const caught = Math.random() < 0.45;
          if (caught) sfx.cops(s.muted);
          const dmg = rand(10, 22);
          onMutate(
            (d) => {
              if (caught) {
                d.karma = clamp(d.karma + 5);
                addLog(d, 'Police arrived just in time to arrest a mugger!', 'milestone');
              } else {
                d.cash = Math.max(0, d.cash - demand);
                d.health = clamp(d.health - dmg);
                addLog(d, `The mugger attacked while I dialed the police and took ${demandStr} (-${dmg} Health).`, 'bad');
              }
            },
            [
              {
                id: uid('mug_pol'),
                kicker: caught ? 'Arrested' : 'Too Slow',
                title: caught ? 'Saved by Police!' : 'Thief Escaped',
                tone: caught ? 'good' : 'bad',
                body: caught
                  ? 'Police arrived just in time and arrested the mugger!'
                  : `The mugger struck while you dialed (-${dmg} Health) and stole ${demandStr}.`,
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
 * 2. Bystander Rescue / Heroism Encounters (ages 14+)
 */
export function rollBystanderRescuePopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 14 || s.jailYears > 0 || Math.random() > 0.065) return null;
  const sc = pick(RESCUE_SCENARIOS);

  return {
    id: uid('enc_hero'),
    kicker: 'Rescue',
    title: '🆘 Stranger in Danger!',
    body: `${sc.prompt} What will you do?`,
    buttons: [
      {
        label: 'Try to save them',
        variant: 'primary',
        onClick: () => {
          const roll = Math.random();
          if (roll < 0.65) {
            onMutate(
              (d) => {
                d.karma = clamp(d.karma + rand(20, 30));
                d.happiness = clamp(d.happiness + rand(15, 25));
                d.fame = clamp(d.fame + 3);
                addLog(d, sc.savedLog, 'milestone');
              },
              [
                {
                  id: uid('hero_ok'),
                  kicker: 'Hero!',
                  title: 'Life Saved!',
                  tone: 'award',
                  body: sc.savedLog,
                  dismissLabel: 'OK',
                },
              ],
              true,
            );
          } else if (roll < 0.92 || s.health >= 45) {
            const dmg = rand(20, 48);
            sfx.damage(s.gender, s.muted);
            onMutate(
              (d) => {
                d.health = clamp(d.health - dmg);
                d.karma = clamp(d.karma + 10);
                addLog(d, `I tried to rescue a stranger and ${sc.failLabel} (-${dmg} Health).`, 'bad');
              },
              [
                {
                  id: uid('hero_hurt'),
                  kicker: 'Injured',
                  title: 'Close Call',
                  tone: 'bad',
                  body: `You ${sc.failLabel} (-${dmg} Health).`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else {
            onMutate((d) => {
              d.health = 0;
              d.dead = true;
              d.deathCause = `${sc.diedCause} (Hero)`;
              addLog(d, `${sc.diedLog} (Age ${d.age})`, 'bad');
            });
          }
        },
      },
      {
        label: 'Call emergency services',
        variant: 'secondary',
        onClick: () =>
          onMutate(
            (d) => {
              d.karma = clamp(d.karma + rand(5, 10));
              addLog(d, 'I called emergency services right away to help a stranger in danger.');
            },
            [
              {
                id: uid('hero_ems'),
                kicker: 'Safe Assist',
                title: 'Help Arrived',
                tone: 'good',
                body: 'Paramedics and police rushed in safely to handle the emergency.',
                dismissLabel: 'OK',
              },
            ],
          ),
      },
      {
        label: 'Walk away',
        variant: 'danger',
        onClick: () =>
          onMutate((d) => {
            d.karma = clamp(d.karma - rand(15, 20));
            d.happiness = clamp(d.happiness - rand(5, 10));
            addLog(d, 'I walked away and ignored a stranger crying for help.', 'bad');
          }),
      },
    ],
  };
}

/**
 * 3. Wild Animal Encounters (Hiking, Walking, or passive age-up)
 */
export function rollWildAnimalEncounterPopup(
  s: CharacterState,
  onMutate: MutateFn,
  fromWalk = false,
): PopupRequest | null {
  if (s.jailYears > 0) return null;
  const odds = fromWalk ? 0.12 : 0.05;
  if (Math.random() > odds) return null;

  const list = ANIMALS_BY_COUNTRY[s.country] ?? ANIMALS_BY_COUNTRY['United States'];
  const animal = pick(list);

  return {
    id: uid('enc_animal'),
    kicker: 'Wild Animal',
    title: `🐾 ${animal.name}!`,
    body: `While out on a morning hike, a wild ${animal.name} steps onto the trail 20 feet ahead of you! What will you do?`,
    buttons: [
      {
        label: 'Back away slowly',
        variant: 'primary',
        onClick: () => {
          const safe = Math.random() < 0.75;
          const dmg = rand(20, 48);
          if (!safe) sfx.damage(s.gender, s.muted);
          onMutate(
            (d) => {
              if (safe) {
                d.smarts = clamp(d.smarts + 4);
                d.happiness = clamp(d.happiness + 4);
                addLog(d, `I encountered a ${animal.name} on a hike, backed away slowly, and escaped unharmed.`);
              } else {
                d.health = clamp(d.health - dmg);
                addLog(d, `I backed away from a ${animal.name}, but it charged anyway! (-${dmg} Health)`, 'bad');
              }
            },
            [
              {
                id: uid('an_back'),
                kicker: safe ? 'Escaped' : 'Charged!',
                title: safe ? 'Unharmed' : 'Attacked!',
                tone: safe ? 'good' : 'bad',
                body: safe
                  ? `The ${animal.name} lost interest and wandered off.`
                  : `The ${animal.name} charged anyway (-${dmg} Health)!`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Run away',
        variant: 'secondary',
        onClick: () => {
          const ok = Math.random() < (animal.slow ? 0.72 : 0.42);
          const dmg = rand(30, 68);
          if (!ok) sfx.damage(s.gender, s.muted);
          const getsRabies = !ok && Boolean(animal.rabies) && Math.random() < 0.14;
          const rabiesPop = getsRabies ? contractDirectIllness(structuredClone(s), 'Rabies') : null;
          onMutate(
            (d) => {
              if (ok) {
                addLog(d, `I ran like crazy and outran a ${animal.name}!`);
              } else {
                d.health = clamp(d.health - dmg);
                addLog(d, `I tried to outrun a ${animal.name} and it mauled me (-${dmg} Health)!`, 'bad');
                if (getsRabies) contractDirectIllness(d, 'Rabies');
              }
            },
            [
              {
                id: uid('an_run'),
                kicker: ok ? 'Close Call' : 'Mauled!',
                title: ok ? 'Outran It!' : 'Caught!',
                tone: ok ? 'good' : 'bad',
                body: ok
                  ? `You outran the ${animal.name} safely!`
                  : `The ${animal.name} chased you down (-${dmg} Health)!`,
                dismissLabel: 'OK',
              },
              ...(rabiesPop ? [rabiesPop] : []),
            ],
          );
        },
      },
      {
        label: 'Fight it',
        variant: 'danger',
        onClick: () => {
          const roll = Math.random();
          if (roll < 0.15) {
            onMutate(
              (d) => {
                d.happiness = clamp(d.happiness + 18);
                d.fame = clamp(d.fame + 5);
                addLog(d, `Somehow I fought off a wild ${animal.name} with my bare hands!`, 'milestone');
              },
              [
                {
                  id: uid('an_win'),
                  kicker: 'Miracle Knockout',
                  title: 'Legend!',
                  tone: 'award',
                  body: `You actually fought off a wild ${animal.name}!`,
                  dismissLabel: 'Whoa!',
                },
              ],
            );
          } else if (roll < 0.8) {
            const dmg = rand(40, 82);
            sfx.damage(s.gender, s.muted);
            onMutate(
              (d) => {
                d.health = clamp(d.health - dmg);
                addLog(d, `A ${animal.name} severely mauled me after I tried to fight it (-${dmg} Health)!`, 'bad');
                if (d.health <= 0) {
                  d.dead = true;
                  d.deathCause = `Mauled to death by a ${animal.name}`;
                }
              },
              [
                {
                  id: uid('an_maul'),
                  kicker: 'Severe Mauling',
                  title: 'Mauled!',
                  tone: 'bad',
                  body: `The ${animal.name} mauled you badly (-${dmg} Health)!`,
                  dismissLabel: 'Ouch',
                },
              ],
            );
          } else {
            onMutate((d) => {
              d.health = 0;
              d.dead = true;
              d.deathCause = `Mauled to death by a ${animal.name}`;
              addLog(d, `I was mauled to death by a ${animal.name}.`, 'bad');
            });
          }
        },
      },
      {
        label: 'Try to pet it',
        variant: 'secondary',
        onClick: () => {
          const tame = Math.random() < 0.08;
          const dmg = rand(25, 58);
          if (!tame) sfx.damage(s.gender, s.muted);
          const getsRabies = !tame && Boolean(animal.rabies) && Math.random() < 0.25;
          const rabiesPop = getsRabies ? contractDirectIllness(structuredClone(s), 'Rabies') : null;
          onMutate(
            (d) => {
              if (tame) {
                d.happiness = clamp(d.happiness + 20);
                d.fame = clamp(d.fame + 4);
                addLog(d, `I petted a wild ${animal.name} and someone filmed it!`, 'milestone');
              } else {
                d.health = clamp(d.health - dmg);
                addLog(d, `I tried to pet a wild ${animal.name} and it bit me badly (-${dmg} Health)!`, 'bad');
                if (getsRabies) contractDirectIllness(d, 'Rabies');
              }
            },
            [
              {
                id: uid('an_pet'),
                kicker: tame ? 'Viral Moment' : 'Bad Idea',
                title: tame ? 'New Best Friend!' : 'Bitten!',
                tone: tame ? 'good' : 'bad',
                body: tame
                  ? `Miraculously, the ${animal.name} let you pet it!`
                  : `The ${animal.name} bit you fiercely (-${dmg} Health)!`,
                dismissLabel: 'OK',
              },
              ...(rabiesPop ? [rabiesPop] : []),
            ],
          );
        },
      },
    ],
  };
}

/**
 * 4. Celebrity & Strange Pedestrian Encounters (ages 18+)
 */
export function rollCelebrityOrPedestrianPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 18 || s.jailYears > 0) return null;
  const odds = s.fame >= 30 ? 0.24 : 0.1;
  if (Math.random() > odds) return null;

  if (Math.random() < 0.55) {
    const celeb = pick(CELEBRITIES);
    return {
      id: uid('enc_celeb'),
      kicker: 'Celebrity',
      title: `✨ ${celeb}!`,
      body: `While waiting in line at a coffee shop, you realize the person standing right in front of you is ${celeb}! What will you do?`,
      buttons: [
        {
          label: 'Ask for a selfie',
          variant: 'primary',
          onClick: () => {
            const nice = Math.random() < 0.7;
            onMutate(
              (d) => {
                if (nice) {
                  d.happiness = clamp(d.happiness + rand(15, 22));
                  addLog(d, `I bumped into ${celeb} at a coffee shop and they happily took a selfie with me!`, 'milestone');
                } else {
                  d.happiness = clamp(d.happiness - rand(8, 14));
                  addLog(d, `I asked ${celeb} for a selfie and they told me to get lost.`, 'bad');
                }
              },
              [
                {
                  id: uid('cel_res'),
                  kicker: nice ? 'Friendly!' : 'Rude!',
                  title: celeb,
                  tone: nice ? 'good' : 'bad',
                  body: nice
                    ? `${celeb} smiled warmly and took a selfie with you!`
                    : `${celeb} snapped at you and walked off.`,
                  dismissLabel: 'OK',
                },
              ],
            );
          },
        },
        {
          label: 'Respect their privacy',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 4);
              addLog(d, `I spotted ${celeb} and politely left them alone.`);
            }),
        },
      ],
    };
  }

  const gift = rand(10, 80);
  const sym = currSym(s.country);
  return {
    id: uid('enc_pan'),
    kicker: 'Stranger',
    title: '🙏 Panhandler',
    body: `A tired-looking stranger outside the subway politely asks if you can spare ${sym}${gift} for a hot meal. What will you do?`,
    buttons: [
      {
        label: `Give them ${sym}${gift}`,
        variant: 'primary',
        onClick: () => {
          if (s.cash < gift) return;
          const twist = Math.random() < 0.12;
          const tip = rand(500, 3_500);
          onMutate(
            (d) => {
              d.cash -= gift;
              d.karma = clamp(d.karma + rand(10, 15));
              d.happiness = clamp(d.happiness + 6);
              if (twist) {
                d.cash += tip;
                addLog(d, `I gave a stranger ${sym}${gift} — they turned out to be a secret millionaire and handed me ${sym}${tip.toLocaleString('en-US')}!`, 'milestone');
              } else {
                addLog(d, `I gave a panhandler ${sym}${gift} for a hot meal.`);
              }
            },
            [
              {
                id: uid('pan_res'),
                kicker: twist ? 'Plot Twist!' : 'Good Deed',
                title: twist ? 'Secret Millionaire!' : 'Thank You',
                tone: 'good',
                body: twist
                  ? `They revealed they were testing strangers' kindness and rewarded you with ${sym}${tip.toLocaleString('en-US')}!`
                  : `They thanked you sincerely. (+Karma)`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            d.karma = clamp(d.karma - 3);
            addLog(d, 'I walked past a panhandler without making eye contact.');
          }),
      },
    ],
  };
}

/**
 * Combined annual encounter event roll (at most 1 per year).
 */
export function rollYearlyEncounterPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  return (
    rollStreetCrimePopup(s, onMutate) ??
    rollBystanderRescuePopup(s, onMutate) ??
    rollWildAnimalEncounterPopup(s, onMutate, false) ??
    rollCelebrityOrPedestrianPopup(s, onMutate)
  );
}
