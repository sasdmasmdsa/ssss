import { sfx } from './audio';
import { rollAddictionExposure } from './addictionSystem';
import { addLog } from './engine';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

export interface DrinkDef {
  name: string;
  potency: 'light' | 'standard' | 'strong';
}

// ~42 drinks starting with "Bahama Mama"
export const ALCOHOL_LIST: DrinkDef[] = [
  { name: 'Bahama Mama', potency: 'standard' },
  { name: 'Appletini', potency: 'standard' },
  { name: 'Absinthe', potency: 'strong' },
  { name: 'Bloody Mary', potency: 'standard' },
  { name: 'Blue Lagoon', potency: 'standard' },
  { name: 'Bourbon on the Rocks', potency: 'strong' },
  { name: 'Champagne Flute', potency: 'light' },
  { name: 'Cosmopolitan', potency: 'standard' },
  { name: 'Craft IPA', potency: 'light' },
  { name: 'Cuba Libre', potency: 'standard' },
  { name: 'Daiquiri', potency: 'standard' },
  { name: 'Dark and Stormy', potency: 'standard' },
  { name: 'Espresso Martini', potency: 'strong' },
  { name: 'Gin and Tonic', potency: 'standard' },
  { name: 'Hard Cider', potency: 'light' },
  { name: 'Irish Car Bomb', potency: 'strong' },
  { name: 'Jägerbomb', potency: 'strong' },
  { name: 'Light Beer', potency: 'light' },
  { name: 'Long Island Iced Tea', potency: 'strong' },
  { name: 'Mai Tai', potency: 'standard' },
  { name: 'Manhattan', potency: 'strong' },
  { name: 'Margarita', potency: 'standard' },
  { name: 'Mimosa', potency: 'light' },
  { name: 'Mojito', potency: 'standard' },
  { name: 'Moscow Mule', potency: 'standard' },
  { name: 'Negroni', potency: 'strong' },
  { name: 'Old Fashioned', potency: 'strong' },
  { name: 'Piña Colada', potency: 'standard' },
  { name: 'Pint of Beer', potency: 'light' },
  { name: 'Pinot Noir', potency: 'light' },
  { name: 'Rum and Coke', potency: 'standard' },
  { name: 'Sangria', potency: 'light' },
  { name: 'Scotch Neat', potency: 'strong' },
  { name: 'Screwdriver', potency: 'standard' },
  { name: 'Sex on the Beach', potency: 'standard' },
  { name: 'Tequila Shot', potency: 'strong' },
  { name: 'Tequila Sunrise', potency: 'standard' },
  { name: 'Vodka Cranberry', potency: 'standard' },
  { name: 'Vodka Red Bull', potency: 'strong' },
  { name: 'Whiskey Sour', potency: 'standard' },
  { name: 'White Claw', potency: 'light' },
  { name: 'Wine Cooler', potency: 'light' },
];

export interface DrugDef {
  name: string;
  tier: 1 | 2 | 3;
  addictionKey: string;
  verb: string;
}

// ~30 drugs split into 3 potency tiers
export const DRUG_LIST: DrugDef[] = [
  // Tier 1 — Mild / Soft Substances
  { name: 'Marijuana', tier: 1, addictionKey: 'Marijuana', verb: 'smoke' },
  { name: 'Edibles', tier: 1, addictionKey: 'Marijuana', verb: 'eat' },
  { name: 'Shrooms', tier: 1, addictionKey: 'Marijuana', verb: 'try' },
  { name: 'Magic Mushrooms', tier: 1, addictionKey: 'Marijuana', verb: 'try' },
  { name: 'Salvia', tier: 1, addictionKey: 'Marijuana', verb: 'try' },
  { name: 'Nicotine Vape', tier: 1, addictionKey: 'Nicotine', verb: 'hit' },
  { name: 'Hashish', tier: 1, addictionKey: 'Marijuana', verb: 'smoke' },
  { name: 'Hookah', tier: 1, addictionKey: 'Nicotine', verb: 'smoke' },
  { name: 'Snus', tier: 1, addictionKey: 'Nicotine', verb: 'try' },

  // Tier 2 — Club / Party Stimulants & Hallucinogens
  { name: 'Ecstasy', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'take' },
  { name: 'MDMA', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'take' },
  { name: 'LSD', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'take' },
  { name: 'Acid', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'drop' },
  { name: 'Ketamine', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'try' },
  { name: 'Adderall', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'pop' },
  { name: 'Xanax', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'pop' },
  { name: 'Lean', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'sip' },
  { name: 'Codeine', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'sip' },
  { name: 'Whip-its', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'inhale' },
  { name: 'GHB', tier: 2, addictionKey: 'Prescription Painkiller', verb: 'try' },

  // Tier 3 — Hard / Lethal Street Drugs
  { name: 'Cocaine', tier: 3, addictionKey: 'Cocaine', verb: 'do a line of' },
  { name: 'Crack Cocaine', tier: 3, addictionKey: 'Cocaine', verb: 'smoke' },
  { name: 'Heroin', tier: 3, addictionKey: 'Heroin', verb: 'shoot' },
  { name: 'Methamphetamine', tier: 3, addictionKey: 'Meth', verb: 'smoke' },
  { name: 'Fentanyl', tier: 3, addictionKey: 'Heroin', verb: 'take' },
  { name: 'Bath Salts', tier: 3, addictionKey: 'Meth', verb: 'try' },
  { name: 'PCP', tier: 3, addictionKey: 'Meth', verb: 'try' },
  { name: 'Speed', tier: 3, addictionKey: 'Meth', verb: 'snort' },
  { name: 'Opium', tier: 3, addictionKey: 'Heroin', verb: 'smoke' },
  { name: 'Crystal Meth', tier: 3, addictionKey: 'Meth', verb: 'smoke' },
];

export function getLegalDrinkingAge(country: string): number {
  if (country === 'United States') return 21;
  if (country === 'Japan') return 20;
  return 18;
}

export function buildAlcoholOfferPopup(
  s: CharacterState,
  onMutate: MutateFn,
  context: 'nightclub' | 'party' = 'nightclub',
): PopupRequest {
  const drink = pick(ALCOHOL_LIST);
  const friend = s.people.find((p) => p.role === 'Friend' || p.role === 'Classmate');
  const peerName = friend ? friend.name.split(' ')[0] : 'a friend';
  const hpDrop = drink.potency === 'strong' ? rand(3, 6) : drink.potency === 'light' ? rand(1, 2) : rand(2, 4);
  const hasCar = s.assets.some((a) => a.category === 'vehicle');

  const body =
    context === 'party'
      ? `At a party, your friend, ${peerName}, hands you a ${drink.name} and dares you to chug it. What will you do?`
      : `While dancing at a nightclub, a stranger buys you a ${drink.name} and hands it to you. What will you do?`;

  return {
    id: uid('alc_off'),
    kicker: drink.potency === 'strong' ? 'Strong Drink' : 'Alcohol',
    title: `🍹 ${drink.name}`,
    body,
    buttons: [
      {
        label: context === 'party' ? 'Chug it' : 'Accept & drink it',
        variant: 'primary',
        onClick: () => {
          const mishap = Math.random() < (drink.potency === 'strong' ? 0.18 : 0.12);
          const dui =
            context === 'nightclub' &&
            hasCar &&
            s.age >= getLegalDrinkingAge(s.country) &&
            Math.random() < (drink.potency === 'strong' ? 0.04 : 0.02);

          const preview = structuredClone(s);
          const beforeCount = preview.illnesses.length;
          const addPop = rollAddictionExposure(
            preview,
            'Alcohol',
            context === 'party' ? `drinking a ${drink.name} at a party` : `drinking a ${drink.name} at the nightclub`,
          );
          const newAddiction =
            preview.illnesses.length > beforeCount
              ? preview.illnesses[preview.illnesses.length - 1]
              : null;

          onMutate(
            (d) => {
              if (mishap) {
                d.health = clamp(d.health - rand(5, 10));
                d.happiness = clamp(d.happiness - 5);
                addLog(d, `I drank a ${drink.name} and ended up sick with a brutal hangover.`, 'bad');
              } else {
                d.happiness = clamp(d.happiness + rand(10, 18));
                d.health = clamp(d.health - hpDrop);
                if (context === 'party' && friend) {
                  const f = d.people.find((p) => p.id === friend.id);
                  if (f) f.rel = clamp(f.rel + rand(10, 15));
                }
                addLog(
                  d,
                  context === 'party'
                    ? `I chugged a ${drink.name} at a party and got completely wasted.`
                    : `I drank a ${drink.name} that a stranger bought me at the nightclub and had a great time.`,
                );
              }

              if (newAddiction && !d.illnesses.some((i) => i.name === newAddiction.name)) {
                d.illnesses.push({ ...newAddiction });
                addLog(d, `I became addicted to alcohol after drinking a ${drink.name}.`, 'bad');
              }

              if (dui) {
                d.criminalRecord += 1;
                d.cash = Math.max(0, d.cash - 1_500);
                d.happiness = clamp(d.happiness - 14);
                sfx.cops(d.muted);
                addLog(d, `I was arrested for drunk driving after drinking a ${drink.name}! ($1,500 fine)`, 'bad');
              }
            },
            [
              ...(addPop ? [addPop] : []),
              ...(dui
                ? [
                    {
                      id: uid('alc_dui'),
                      kicker: 'DUI Arrest',
                      title: '🚓 Drunk Driving!',
                      tone: 'bad' as const,
                      body: `Police pulled you over after drinking a ${drink.name}. You were fined $1,500 for drunk driving!`,
                      dismissLabel: 'OK',
                    },
                  ]
                : []),
            ],
          );
        },
      },
      {
        label: 'Refuse / pour it out',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            d.karma = clamp(d.karma + 2);
            addLog(
              d,
              context === 'party'
                ? `${peerName} handed me a ${drink.name} at a party, but I turned it down.`
                : `A stranger bought me a ${drink.name} at the nightclub, but I turned it down.`,
            );
          }),
      },
    ],
  };
}

export function buildDrugOfferPopup(
  s: CharacterState,
  onMutate: MutateFn,
  context: 'nightclub' | 'party' | 'prison' = 'nightclub',
): PopupRequest {
  const pool =
    context === 'party' && s.age < 18
      ? DRUG_LIST.filter((d) => d.tier === 1 || d.tier === 2)
      : context === 'nightclub'
        ? DRUG_LIST.filter((d) => d.tier === 2 || d.tier === 3)
        : DRUG_LIST;
  const drug = pick(pool);

  const prompt =
    context === 'prison'
      ? `Your cellmate pulls out some ${drug.name} and asks if you want to ${drug.verb} it. What will you do?`
      : context === 'party'
        ? `At a wild house party, someone pulls out some ${drug.name} and offers you some. What will you do?`
        : `While you're at the nightclub, a stranger with dilated pupils offers you some ${drug.name}. What will you do?`;

  return {
    id: uid('drug_off'),
    kicker: `Tier ${drug.tier} Drug`,
    title: `💊 ${drug.name}`,
    body: prompt,
    buttons: [
      {
        label: 'Take it',
        variant: 'danger',
        onClick: () => {
          const lowHp = s.health < 30;
          const odOdds =
            drug.tier === 3
              ? lowHp ? 0.22 : 0.06
              : drug.tier === 2
                ? lowHp ? 0.1 : 0.02
                : 0;
          const bustedOdds =
            context === 'prison'
              ? 0.25
              : drug.tier === 3
                ? 0.08
                : drug.tier === 2
                  ? 0.06
                  : 0.04;

          const od = Math.random() < odOdds;
          const busted = !od && Math.random() < bustedOdds;
          const preview = structuredClone(s);
          const beforeCount = preview.illnesses.length;
          const addPop = !od
            ? rollAddictionExposure(preview, drug.addictionKey, `trying ${drug.name} at the ${context}`)
            : null;
          const newAddiction =
            !od && preview.illnesses.length > beforeCount
              ? preview.illnesses[preview.illnesses.length - 1]
              : null;

          if (od || busted) sfx.damage(s.gender, s.muted);
          if (busted) sfx.cops(s.muted);

          onMutate(
            (d) => {
              if (od) {
                d.health = 0;
                d.dead = true;
                d.deathCause = `Overdose (${drug.name})`;
                addLog(d, `I overdosed on ${drug.name.toLowerCase()} and died at age ${d.age}.`, 'bad');
                return;
              }

              if (drug.tier === 1) {
                d.happiness = clamp(d.happiness + rand(12, 20));
                d.smarts = clamp(d.smarts - rand(1, 3));
                d.health = clamp(d.health - rand(1, 3));
                addLog(d, `I tried some ${drug.name.toLowerCase()} and had a chill high.`);
              } else if (drug.tier === 2) {
                d.happiness = clamp(d.happiness + rand(20, 30));
                d.health = clamp(d.health - rand(5, 10));
                d.karma = clamp(d.karma - 5);
                addLog(d, `I took some ${drug.name} at the ${context} and danced until sunrise!`);
              } else {
                d.happiness = clamp(d.happiness + rand(25, 35));
                d.health = clamp(d.health - rand(15, 25));
                d.karma = clamp(d.karma - 10);
                addLog(d, `I tried ${drug.name} at the ${context}. My heart raced like crazy!`, 'bad');
              }

              if (newAddiction && !d.illnesses.some((i) => i.name === newAddiction.name)) {
                d.illnesses.push({ ...newAddiction });
                addLog(d, `I developed an addiction to ${drug.addictionKey.toLowerCase()} after trying ${drug.name}.`, 'bad');
              }

              if (busted) {
                if (context === 'prison') {
                  const extra = rand(1, 3);
                  d.jailYears += extra;
                  addLog(d, `Guards caught me with ${drug.name} and added ${extra} year${extra === 1 ? '' : 's'} to my sentence!`, 'bad');
                } else {
                  d.criminalRecord += 1;
                  if (drug.tier === 3) {
                    d.jailYears = rand(1, 3);
                    d.work = null;
                    addLog(d, `Police busted me with ${drug.name}! Sentenced to ${d.jailYears} yr(s).`, 'bad');
                  } else {
                    d.cash = Math.max(0, d.cash - 1_000);
                    addLog(d, `Police fined me $1,000 for possessing ${drug.name}.`, 'bad');
                  }
                }
              }
            },
            [
              ...(addPop ? [addPop] : []),
              ...(busted
                ? [
                    {
                      id: uid('drug_bust'),
                      kicker: 'Busted!',
                      title: '🚓 Caught With Contraband',
                      tone: 'bad' as const,
                      body:
                        context === 'prison'
                          ? `Prison guards raided your cell and caught you with ${drug.name}! Extra time added to your sentence.`
                          : `Police caught you with ${drug.name}!`,
                      dismissLabel: 'OK',
                    },
                  ]
                : []),
            ],
          );
        },
      },
      {
        label: 'Say no',
        variant: 'primary',
        onClick: () => {
          const shoved = Math.random() < 0.08;
          onMutate((d) => {
            if (shoved) {
              d.health = clamp(d.health - 5);
              addLog(d, `I turned down ${drug.name} and an angry stranger shoved me (-5 Health).`, 'bad');
            } else {
              d.karma = clamp(d.karma + rand(5, 10));
              addLog(d, `Someone offered me ${drug.name} at the ${context}, but I turned them down.`);
            }
          });
        },
      },
    ],
  };
}

/**
 * Passive annual alcohol or drug event trigger (used in yearTick).
 */
export function rollYearlySubstancePopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.jailYears > 0) {
    if (Math.random() < 0.3) return buildDrugOfferPopup(s, onMutate, 'prison');
    return null;
  }
  if (s.age >= 14 && s.age <= 17) {
    if (Math.random() < 0.17) {
      return Math.random() < 0.55
        ? buildDrugOfferPopup(s, onMutate, 'party')
        : buildAlcoholOfferPopup(s, onMutate, 'party');
    }
    return null;
  }
  if (s.age >= 18) {
    const roll = Math.random();
    if (roll < 0.12) return buildDrugOfferPopup(s, onMutate, 'nightclub');
    if (roll < 0.22) return buildAlcoholOfferPopup(s, onMutate, 'nightclub');
  }
  return null;
}
