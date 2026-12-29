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

const MAGAZINES = [
  'Vogue',
  'GQ',
  'Rolling Stone',
  'Sports Illustrated',
  'Playboy',
  'Vanity Fair',
  'Cosmopolitan',
  'People',
  'Maxim',
  'Esquire',
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHOOT_GENRES: Array<{ label: string; payMult: number; controversial?: boolean; nude?: boolean }> = [
  { label: 'clothed', payMult: 1.0 },
  { label: 'shirtless', payMult: 1.35 },
  { label: 'in a swimsuit', payMult: 1.55, controversial: true },
  { label: 'nude', payMult: 2.25, controversial: true, nude: true },
];

const COMMERCIAL_COMPANIES: Array<{ company: string; type: string; prestigious: boolean }> = [
  { company: 'Nike', type: 'athletic apparel', prestigious: true },
  { company: 'Rolex', type: 'luxury watches', prestigious: true },
  { company: 'Chanel', type: 'luxury fragrance', prestigious: true },
  { company: 'Porsche', type: 'sports cars', prestigious: true },
  { company: 'Apple', type: 'consumer tech', prestigious: true },
  { company: 'Coca-Cola', type: 'soft drinks', prestigious: true },
  { company: 'Burberry', type: 'designer fashion', prestigious: true },
  { company: 'McBurger', type: 'fast food', prestigious: true },
  { company: 'SmoothRelief', type: 'hemorrhoid cream', prestigious: false },
  { company: 'EverDry', type: 'adult diapers', prestigious: false },
  { company: 'VigorMax', type: 'erectile dysfunction meds', prestigious: false },
  { company: 'SilkRoll', type: 'toilet paper', prestigious: false },
  { company: 'GasBegone', type: 'anti-gas tablets', prestigious: false },
];

const COMMERCIAL_TYPES = ['TV', 'radio', 'online'];

const CELEB_TYPES = [
  'actor',
  'musician',
  'rapper',
  'supermodel',
  'pop star',
  'reality star',
  'socialite',
  'athlete',
];

const CELEB_NAMES = [
  'Leonardo DiCaprio',
  'Kanye West',
  'Taylor Swift',
  'Rihanna',
  'Justin Bieber',
  'Cardi B',
  'Drake',
  'Ariana Grande',
  'Gordon Ramsay',
  'Tom Cruise',
  'Chrissy Teigen',
  'Dwayne Johnson',
  'Kim Kardashian',
  'Miley Cyrus',
];

const CELEB_EVENTS = [
  'the Oscars',
  'the Met Gala',
  'the Grammys',
  'the Emmy Awards',
  'a red carpet premiere',
  'the Cannes Film Festival',
  'a charity gala',
  'a live talk show',
];

const RANDOM_TALK = ['called you', 'referred to you as', 'labeled you', 'mocked you as'];

const INSULTS = [
  'a has-been',
  'an assclown',
  'a total fraud',
  'a talentless hack',
  'a wannabe',
  'a clout chaser',
  'a washed-up sellout',
  'a clown',
];

const STALKER_DESCS = [
  'An obsessed fan has been camping outside your home all week and follows you down the street shouting your name.',
  'You step out of your hotel lobby and spot the same frantic stranger snapping photos from behind a pillar.',
  'Your security alerts you that a stranger wearing a shirt printed with your face has been loitering outside your favorite restaurant.',
  'You catch a hooded figure peering through your window holding a stack of handwritten love letters.',
];

function moneyStr(country: string, amount: number): string {
  const sym =
    country === 'United Kingdom'
      ? '£'
      : country === 'France' || country === 'Ireland' || country === 'Spain'
        ? '€'
        : '$';
  return `${sym}${Math.round(amount).toLocaleString('en-US')}`;
}

export function getFamousType(s: CharacterState): string {
  if (s.filmCredits.length > 0 || s.activeFilm || s.oscars > 0 || s.goldenGlobes > 0) return 'actor';
  const jt = (s.work?.title ?? '').toLowerCase();
  if (jt.includes('singer') || jt.includes('musician') || jt.includes('rapper')) return 'musician';
  if (jt.includes('athlete') || jt.includes('player') || jt.includes('coach')) return 'athlete';
  if (jt.includes('author') || jt.includes('writer')) return 'author';
  if (jt.includes('chef')) return 'chef';
  if (jt.includes('model')) return 'model';
  const topSocial = [...s.socials].sort((a, b) => b.followers - a.followers)[0];
  if (topSocial && topSocial.followers >= 100_000) return 'social media influencer';
  return 'celebrity';
}

/**
 * 1. 🌟 Famous (One-time Fame Unlock Milestone Banner)
 * Fires automatically on age-up the first year a player crosses the Fame threshold.
 */
export function checkFamousUnlockPopup(
  s: CharacterState,
  _onMutate: MutateFn,
): PopupRequest | null {
  if (s.fameUnlocked || s.dead) return null;
  const topSocial = [...s.socials].sort((a, b) => b.followers - a.followers)[0];
  const socialHit = Boolean(topSocial && topSocial.followers >= 100_000);
  const actorHit = s.filmCredits.length > 0 && s.fame >= 25;
  if (!socialHit && !actorHit && s.fame < 30) return null;

  s.fameUnlocked = true;
  if (s.fame < 35) s.fame = rand(35, 60);
  const hapGain = rand(20, 30);
  s.happiness = clamp(s.happiness + hapGain);
  const famousType = getFamousType(s);
  addLog(s, 'I am officially famous.', 'award');

  return {
    id: uid('famous_unlock'),
    kicker: 'Milestone',
    title: '🌟 Famous',
    tone: 'award',
    body: `You are officially a famous ${famousType}!\n\nThe Fame tab under Activities is now active for Talk Shows, Magazine Photo Shoots, Commercials, and Memoirs. (+${hapGain}% Happiness)`,
    dismissLabel: 'OK',
  };
}

/**
 * 2. 📸 Photo Shoot (Magazine Cover Offer with live Reception bar)
 */
export function buildPhotoShootPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest {
  const mag = pick(MAGAZINES);
  const genre = pick(SHOOT_GENRES);
  const month = pick(MONTHS);
  const basePay = 25_000 + s.fame * 9_000 + s.looks * 4_500;
  const offer = Math.round((basePay * genre.payMult * (0.85 + Math.random() * 0.45)) / 500) * 500;
  const formattedOffer = moneyStr(s.country, offer);
  const spouse = s.people.find((p) => p.role === 'Partner' && p.married);

  return {
    id: uid('fame_photo'),
    kicker: 'Photo Shoot',
    title: '📸 Photo Shoot',
    body: `${mag} magazine has offered you a deal to appear ${genre.label} in its ${month} issue.\n\nMagazine: ${mag}\nType: ${genre.label}\nOffer: ${formattedOffer}\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Sign me up',
        variant: 'primary',
        onClick: () => {
          const goodOdds =
            genre.controversial && (s.looks < 55 || s.karma < 40) ? 0.55 : 0.72;
          const isGood = Math.random() < goodOdds;
          const reception = isGood ? rand(62, 98) : rand(14, 39);
          const fameDelta = isGood ? rand(5, 15) : -rand(5, 15);
          const hapDelta = isGood ? rand(10, 15) : -5;
          const spouseAngry = Boolean(genre.nude && spouse && Math.random() < 0.35);

          onMutate(
            (d) => {
              d.cash += offer;
              d.fame = clamp(d.fame + fameDelta);
              d.happiness = clamp(d.happiness + hapDelta);
              addLog(
                d,
                `I earned ${formattedOffer} by appearing ${genre.label} in the ${month} issue of ${mag} magazine. (Reception: ${reception}%)`,
                isGood ? 'milestone' : 'bad',
              );
              if (spouseAngry && spouse) {
                const sp = d.people.find((x) => x.id === spouse.id);
                if (sp) sp.rel = clamp(sp.rel - rand(12, 22));
                addLog(
                  d,
                  `My spouse, ${spouse.name}, confronted me angrily about posing nude for ${mag}.`,
                  'bad',
                );
              }
            },
            [
              {
                id: uid('fame_photo_res'),
                kicker: 'Photo Shoot',
                title: '📸 Photo Shoot',
                tone: isGood ? 'good' : 'bad',
                body: `You earned ${formattedOffer} by appearing ${genre.label} in the ${month} issue of ${mag} magazine.\n\n(${fameDelta >= 0 ? '+' : ''}${fameDelta}% Fame, ${hapDelta >= 0 ? '+' : ''}${hapDelta}% Happiness)${spouseAngry && spouse ? `\n\n${spouse.name} is furious about the nude spread!` : ''}`,
                meters: [
                  {
                    label: 'Reception',
                    value: reception,
                    tone: reception >= 60 ? 'good' : reception >= 40 ? 'warn' : 'bad',
                  },
                ],
                dismissLabel: 'OK',
              },
            ],
            isGood,
          );
        },
      },
      {
        label: "I can't do that",
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            addLog(d, `I turned down a ${genre.label} photo shoot offer from ${mag} magazine.`);
          }),
      },
    ],
  };
}

/**
 * 3. 📺 Commercial (Brand Endorsement Offer with live Reception bar)
 */
export function buildCommercialPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest {
  const brand = pick(COMMERCIAL_COMPANIES);
  const cType = pick(COMMERCIAL_TYPES);
  const basePay = 50_000 + s.fame * 13_500;
  const mult = brand.prestigious ? 1.1 : 0.75;
  const offer = Math.round((basePay * mult * (0.85 + Math.random() * 0.45)) / 1000) * 1000;
  const formattedOffer = moneyStr(s.country, offer);

  return {
    id: uid('fame_comm'),
    kicker: 'Endorsement Offer',
    title: '📺 Commercial',
    body: `${brand.company} has offered to pay you to appear in ${cType === 'online' ? 'an' : 'a'} ${cType} commercial.\n\nCompany: ${brand.company}\nCompany Type: ${brand.type}\nCommercial Type: ${cType}\nOffer: ${formattedOffer}\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Agree to do it',
        variant: 'primary',
        onClick: () => {
          const goodOdds = brand.prestigious ? 0.78 : 0.52;
          const isGood = Math.random() < goodOdds;
          const reception = isGood ? rand(62, 98) : rand(15, 39);
          const fameDelta = isGood ? rand(5, 12) : -rand(5, 10);
          const hapDelta = isGood ? 10 : -5;

          onMutate(
            (d) => {
              d.cash += offer;
              d.fame = clamp(d.fame + fameDelta);
              d.happiness = clamp(d.happiness + hapDelta);
              addLog(
                d,
                `I earned ${formattedOffer} by appearing in ${cType === 'online' ? 'an' : 'a'} ${cType} commercial for ${brand.type} (${brand.company}). (Reception: ${reception}%)`,
                isGood ? 'milestone' : 'bad',
              );
            },
            [
              {
                id: uid('fame_comm_res'),
                kicker: 'Endorsement Deal',
                title: '📺 Commercial',
                tone: isGood ? 'good' : 'bad',
                body: `You earned ${formattedOffer} by appearing in ${cType === 'online' ? 'an' : 'a'} ${cType} commercial for ${brand.type}.\n\n(${fameDelta >= 0 ? '+' : ''}${fameDelta}% Fame, ${hapDelta >= 0 ? '+' : ''}${hapDelta}% Happiness)`,
                meters: [
                  {
                    label: 'Reception',
                    value: reception,
                    tone: reception >= 60 ? 'good' : reception >= 40 ? 'warn' : 'bad',
                  },
                ],
                dismissLabel: 'OK',
              },
            ],
            isGood,
          );
        },
      },
      {
        label: 'Turn it down',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            addLog(d, `I turned down a ${cType} commercial offer from ${brand.company}.`);
          }),
      },
    ],
  };
}

/**
 * 4. 🤬 Celebrity Feud
 */
export function buildCelebrityFeudPopup(
  _s: CharacterState,
  onMutate: MutateFn,
): PopupRequest {
  const fType = pick(CELEB_TYPES);
  const fName = pick(CELEB_NAMES);
  const talk = pick(RANDOM_TALK);
  const theirInsult = pick(INSULTS);
  const event = pick(CELEB_EVENTS);
  const yourInsult = pick(INSULTS.filter((i) => i !== theirInsult));
  const tagline = pick(['Please', 'Ha!', 'Oh Yeah?']);

  return {
    id: uid('fame_feud'),
    kicker: 'Celebrity Drama',
    title: '🤬 Celebrity Feud',
    tone: 'bad',
    body: `The famous ${fType}, ${fName}, ${talk} ${theirInsult} at ${event}.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () => {
          const karmaGain = rand(5, 10);
          onMutate((d) => {
            d.karma = clamp(d.karma + karmaGain);
            addLog(
              d,
              `The famous ${fType}, ${fName}, ${talk} ${theirInsult} at ${event}. I ignored them.`,
            );
          });
        },
      },
      {
        label: 'Return the insult',
        variant: 'danger',
        onClick: () => {
          const won = Math.random() < 0.7;
          const fameDelta = won ? rand(5, 10) : -rand(5, 10);
          const hapDelta = won ? 5 : -8;
          const karmaLoss = rand(5, 10);

          onMutate(
            (d) => {
              d.fame = clamp(d.fame + fameDelta);
              d.happiness = clamp(d.happiness + hapDelta);
              d.karma = clamp(d.karma - karmaLoss);
              addLog(
                d,
                `The famous ${fType}, ${fName}, ${talk} ${theirInsult} at ${event}. I called them ${yourInsult} at ${event}.`,
                won ? 'milestone' : 'bad',
              );
            },
            [
              {
                id: uid('fame_feud_res'),
                kicker: tagline,
                title: '🤬 Celebrity Feud',
                tone: won ? 'good' : 'bad',
                body: won
                  ? `You called them ${yourInsult} at ${event}! Fans loved the clapback and your name trended overnight. (+${fameDelta}% Fame, +${hapDelta}% Happiness)`
                  : `You called them ${yourInsult} at ${event}, but the press sided with ${fName}. (${fameDelta}% Fame, ${hapDelta}% Happiness)`,
                dismissLabel: 'OK',
              },
            ],
            won,
          );
        },
      },
    ],
  };
}

/**
 * 5. 🔭 Stalker (4-branch verbal RNG, Call the police, Assault them)
 */
export function buildStalkerPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest {
  const desc = pick(STALKER_DESCS);
  const verb = pick(['asked', 'begged', 'pleaded with', 'told']);

  return {
    id: uid('fame_stalker'),
    kicker: 'Obsessed Fan',
    title: '🔭 Stalker',
    tone: 'bad',
    body: `${desc}\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Ask them to leave you alone',
        variant: 'secondary',
        onClick: () => {
          const r = Math.random();
          // Weight slightly by karma
          const c1Cut = s.karma >= 60 ? 0.44 : 0.36;
          const c2Cut = c1Cut + 0.34;
          const c3Cut = c2Cut + 0.16;

          if (r < c1Cut) {
            const tag = pick(['What a relief', 'Wow it worked', 'Hell hath frozen over']);
            onMutate(
              (d) => {
                d.stalkerActive = false;
                d.happiness = clamp(d.happiness + 10);
                addLog(d, `I ${verb} my stalker to leave me alone, and they agreed to stop bothering me!`, 'milestone');
              },
              [
                {
                  id: uid('stalker_c1'),
                  kicker: tag,
                  title: '🔭 Stalker',
                  tone: 'good',
                  body: `You ${verb} your stalker to leave you alone. They agreed to stop bothering you! (+10% Happiness)`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else if (r < c2Cut) {
            const tag = pick(['So pathetic', 'So frustrating', 'Waste of time']);
            onMutate(
              (d) => {
                d.stalkerActive = true;
                d.happiness = clamp(d.happiness - 10);
                addLog(d, `I ${verb} my stalker to leave me alone, but they refused to stop bothering me.`, 'bad');
              },
              [
                {
                  id: uid('stalker_c2'),
                  kicker: tag,
                  title: '🔭 Stalker',
                  tone: 'bad',
                  body: `You ${verb} your stalker to leave you alone. They were not receptive to your request and refused to stop bothering you! (-10% Happiness)`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else if (r < c3Cut) {
            const insult = pick(INSULTS);
            onMutate(
              (d) => {
                d.stalkerActive = true;
                d.happiness = clamp(d.happiness - 12);
                addLog(d, `I ${verb} my stalker to leave me alone, and they called me ${insult}!`, 'bad');
              },
              [
                {
                  id: uid('stalker_c3'),
                  kicker: 'Harassment',
                  title: '🔭 Stalker',
                  tone: 'bad',
                  body: `You ${verb} your stalker to leave you alone. They called you ${insult}! (-12% Happiness)`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else {
            const dmg = rand(15, 35);
            sfx.damage(s.gender, s.muted);
            onMutate(
              (d) => {
                d.stalkerActive = true;
                d.health = clamp(d.health - dmg);
                d.happiness = clamp(d.happiness - 20);
                addLog(d, `I ${verb} my stalker to leave me alone, and they assaulted me! (-${dmg}% Health)`, 'bad');
              },
              [
                {
                  id: uid('stalker_c4'),
                  kicker: 'Attacked!',
                  title: '🔭 Stalker',
                  tone: 'bad',
                  body: `You ${verb} your stalker to leave you alone. They snapped and assaulted you! (-${dmg}% Health, -20% Happiness)`,
                  dismissLabel: 'OK',
                },
              ],
            );
          }
        },
      },
      {
        label: 'Call the police',
        variant: 'primary',
        onClick: () => {
          sfx.cops(s.muted);
          const arrested = Math.random() < 0.7;
          onMutate(
            (d) => {
              if (arrested) {
                d.stalkerActive = false;
                d.happiness = clamp(d.happiness + 15);
                d.karma = clamp(d.karma + 5);
                addLog(d, 'The police arrested my stalker.', 'milestone');
              } else {
                d.stalkerActive = true;
                d.happiness = clamp(d.happiness - 8);
                addLog(d, 'My stalker evaded the police.', 'bad');
              }
            },
            [
              {
                id: uid('stalker_cop'),
                kicker: arrested ? 'Arrested' : 'Escaped',
                title: '🔭 Stalker',
                tone: arrested ? 'good' : 'bad',
                body: arrested
                  ? 'The police arrested your stalker. (+15% Happiness)'
                  : 'Your stalker evaded the police. (-8% Happiness)',
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Assault them',
        variant: 'danger',
        onClick: () => {
          const gotAway = Math.random() < 0.6;
          if (gotAway) {
            onMutate(
              (d) => {
                d.stalkerActive = false;
                d.happiness = clamp(d.happiness + 10);
                d.karma = clamp(d.karma - 10);
                addLog(d, 'I assaulted my stalker and scared them off for good.', 'bad');
              },
              [
                {
                  id: uid('stalker_beat'),
                  kicker: 'Vigilante',
                  title: '🔭 Stalker',
                  tone: 'default',
                  body: 'You beat up your stalker and sent them running. (+10% Happiness, -10% Karma)',
                  dismissLabel: 'OK',
                },
              ],
            );
          } else {
            const fameLoss = rand(15, 25);
            const preview = structuredClone(s);
            preview.fame = clamp(preview.fame - fameLoss);
            const arrestPop = buildArrestPipelinePopup(preview, 'Assault', 3, onMutate, {
              isSevere: false,
            });
            onMutate(
              (d) => {
                d.fame = clamp(d.fame - fameLoss);
                d.happiness = clamp(d.happiness - 15);
                addLog(
                  d,
                  `I assaulted my stalker, paparazzi leaked the footage, and the police arrested me! (-${fameLoss}% Fame)`,
                  'bad',
                );
              },
              [arrestPop],
            );
          }
        },
      },
    ],
  };
}

/**
 * Yearly Fame Event Roller (Photo Shoot, Commercial, Celebrity Feud, Stalker).
 * Single capped trigger gate (~38–44%/yr) so Fame doesn't starve other life systems.
 */
export function rollYearlyFameEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if ((!s.fameUnlocked && s.fame < 25) || s.jailYears > 0 || s.dead) return null;

  const triggerOdds = s.stalkerActive ? 0.44 : s.fame >= 60 && s.looks >= 70 ? 0.42 : 0.36;
  if (Math.random() > triggerOdds) return null;

  const weighted: Array<{ weight: number; build: () => PopupRequest }> = [
    { weight: s.looks >= 70 ? 36 : 30, build: () => buildPhotoShootPopup(s, onMutate) },
    { weight: 30, build: () => buildCommercialPopup(s, onMutate) },
  ];
  if (s.fame >= 30) {
    weighted.push({ weight: 22, build: () => buildCelebrityFeudPopup(s, onMutate) });
  }
  if (s.fame >= 60 || s.stalkerActive) {
    weighted.push({ weight: s.stalkerActive ? 28 : 16, build: () => buildStalkerPopup(s, onMutate) });
  }

  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * total;
  for (const item of weighted) {
    r -= item.weight;
    if (r <= 0) return item.build();
  }
  return weighted[0].build();
}
