import { addLog } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, npcAgeOf, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const SAME_SEX_MARRIAGE_BANNED = new Set([
  'Russia',
  'Nigeria',
  'Saudi Arabia',
  'China',
  'India',
  'Japan',
  'South Korea',
  'Philippines',
]);

export function isSameSexMarriageLegal(
  country: string,
  playerGender: Gender,
  partnerGender: Gender,
): boolean {
  if (playerGender !== partnerGender) return true;
  return !SAME_SEX_MARRIAGE_BANNED.has(country);
}

export type LoverArgumentReason =
  | 'cheating'
  | 'accuse_cheating'
  | 'baby_outside'
  | 'birth_control'
  | 'sperm_donation'
  | 'surrogacy'
  | 'std'
  | 'fake_ring'
  | 'prenup_refusal'
  | 'threesome_refusal'
  | 'counseling_refusal'
  | 'gambling'
  | 'giving_cash'
  | 'fired'
  | 'sold_house'
  | 'exotic_pet'
  | 'sell_pet'
  | 'pet_attack'
  | 'ex_contact'
  | 'restraining_order'
  | 'surname_dispute'
  | 'put_up_adoption'
  | 'random_crazy';

const ARGUMENT_COPY: Record<LoverArgumentReason, string> = {
  cheating: 'found out you hooked up with someone else behind their back!',
  accuse_cheating: 'is furious that you accused them of cheating without proof!',
  baby_outside: 'discovered you had a baby with someone else!',
  birth_control: 'is upset about your birth control decision!',
  sperm_donation: 'found out you donated sperm without discussing it first!',
  surrogacy: 'is outraged over an unauthorized surrogacy arrangement!',
  std: 'blames you for giving them an STD!',
  fake_ring: 'realized the ring you proposed with was a cheap fake!',
  prenup_refusal: 'feels insulted by your demand for a prenuptial agreement!',
  threesome_refusal: 'is bitter after the threesome disagreement!',
  counseling_refusal: 'is hurt that you refused to go to couples counseling!',
  gambling: 'is furious about how much money you lost gambling!',
  giving_cash: 'is upset that you gave away a large sum of money to relatives!',
  fired: 'is stressed and angry that you got fired from your job!',
  sold_house: 'is furious that you sold the house without asking!',
  exotic_pet: 'is terrified and furious that you bought a dangerous exotic pet!',
  sell_pet: 'is heartbroken and angry that you got rid of your pet!',
  pet_attack: 'is furious after your pet attacked them!',
  ex_contact: 'is jealous and angry about your contact with an ex!',
  restraining_order: 'is shaken up after a restraining order drama with an ex!',
  surname_dispute: 'wanted the baby to take their last name instead of yours!',
  put_up_adoption: 'is devastated that you put a child up for adoption!',
  random_crazy: 'started a huge fight out of nowhere over something trivial!',
};

/**
 * Reusable Partner Argument Trigger System (Step 3).
 * Player chooses Apologize (mitigates loss) or Argue Back (sharp drop + breakup risk).
 */
export function triggerLoverArgument(
  s: CharacterState,
  reason: LoverArgumentReason,
  onMutate: MutateFn,
): PopupRequest | null {
  const partner = s.people.find((p) => p.role === 'Partner');
  if (!partner) return null;
  const line = ARGUMENT_COPY[reason] ?? ARGUMENT_COPY.random_crazy;

  return {
    id: uid('arg'),
    kicker: 'Argument',
    title: `😠 Fight with ${partner.name}`,
    tone: 'bad',
    body: `Your ${partner.married ? 'spouse' : 'partner'}, ${partner.name}, ${line}\n\nHow will you respond?`,
    buttons: [
      {
        label: 'Apologize',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const p = d.people.find((x) => x.id === partner.id);
            if (!p) return;
            const loss = rand(4, 10);
            p.rel = clamp(p.rel - loss);
            p.interactedThisYear = true;
            d.happiness = clamp(d.happiness - 4);
            addLog(d, `I apologized to ${p.name} after an argument (${reason.replace(/_/g, ' ')}). (-${loss}% Relationship)`);
          }),
      },
      {
        label: 'Argue Back',
        variant: 'danger',
        onClick: () => {
          const breakupOdds = partner.stats.Craziness >= 70 ? 0.42 : reason === 'cheating' || reason === 'baby_outside' ? 0.45 : 0.22;
          const brokeUp = Math.random() < breakupOdds;
          onMutate(
            (d) => {
              const p = d.people.find((x) => x.id === partner.id);
              if (!p) return;
              const loss = rand(16, 30);
              p.rel = clamp(p.rel - loss);
              p.interactedThisYear = true;
              d.happiness = clamp(d.happiness - 14);
              if (brokeUp) {
                if (p.married && !p.hasPrenup && d.cash > 0) {
                  d.cash = Math.round(d.cash * 0.67);
                }
                p.role = 'Ex';
                p.married = false;
                p.engaged = false;
                addLog(d, `💔 My fight with ${p.name} got so heated that we broke up!`, 'bad');
              } else {
                addLog(d, `I argued back with ${p.name} (${reason.replace(/_/g, ' ')}). (-${loss}% Relationship)`, 'bad');
              }
            },
            brokeUp
              ? [
                  {
                    id: uid('arg_bk'),
                    kicker: 'Breakup',
                    title: '💔 Relationship Ended',
                    tone: 'bad',
                    body: `${partner.name} ended the relationship after the explosive argument.`,
                  },
                ]
              : undefined,
          );
        },
      },
    ],
  };
}

/**
 * Newborn Choices (Step 3): First child vaccination & male circumcision choices.
 */
export function buildNewbornChoicesPopup(
  s: CharacterState,
  child: NPC,
  onMutate: MutateFn,
): PopupRequest {
  const isFirstChild = s.people.filter((p) => p.role === 'Child').length <= 1;
  const isBoy = child.gender === 'M';

  return {
    id: uid('nb_choice'),
    kicker: 'Parenting Decision',
    title: `👶 ${child.name}`,
    body: isFirstChild
      ? `The pediatrician asks whether you want to vaccinate ${child.name}${isBoy ? ' and whether to circumcise him' : ''}.`
      : `The hospital asks whether you would like to circumcise ${child.name}.`,
    buttons: [
      {
        label: isFirstChild ? 'Vaccinate' : 'Circumcise',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const c = d.people.find((x) => x.id === child.id);
            if (c) c.rel = clamp(c.rel + 5);
            d.karma = clamp(d.karma + 4);
            addLog(d, `I chose to ${isFirstChild ? 'vaccinate' : 'circumcise'} my baby, ${child.name}.`);
          }),
      },
      {
        label: isFirstChild ? 'Skip vaccines' : 'Leave intact',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const c = d.people.find((x) => x.id === child.id);
            if (c && isFirstChild) c.stats.Health = clamp(c.stats.Health - 15);
            addLog(d, `I declined ${isFirstChild ? 'vaccinations' : 'circumcision'} for ${child.name}.`);
          }),
      },
    ],
  };
}

/**
 * Critical Parenting Scenarios (Step 3):
 * - Misbehavior Events (Yell, Ground, Have a Talk, Do Nothing)
 * - Choking Emergency (Call Ambulance, Perform Heimlich, Sit and Watch)
 */
export function rollChildCriticalEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.jailYears > 0 || s.dead) return null;
  const kids = s.people.filter((p) => p.role === 'Child' && !p.abandoned && npcAgeOf(p, s.age) >= 2 && npcAgeOf(p, s.age) <= 17);
  if (!kids.length) return null;

  const child = pick(kids);
  const cAge = npcAgeOf(child, s.age);

  // Small dramatic chance (~4%) for Choking Emergency
  if (cAge <= 10 && Math.random() < 0.04) {
    const ambulanceWorks = Math.random() < 0.55;
    const heimlichWorks = !ambulanceWorks || Math.random() < 0.6;
    const resolveRescue = (method: 'ambulance' | 'heimlich', ok: boolean) => {
      onMutate(
        (d) => {
          const c = d.people.find((x) => x.id === child.id);
          if (!c) return;
          if (ok) {
            c.rel = clamp(c.rel + 15);
            d.happiness = clamp(d.happiness + 12);
            addLog(d, `I saved ${c.name} from choking by ${method === 'ambulance' ? 'calling an ambulance in time' : 'performing the Heimlich maneuver'}!`, 'milestone');
          } else {
            c.formerRole = 'Child';
            c.role = 'Late';
            c.diedAt = d.age;
            c.diedAge = cAge;
            c.deathCause = 'Choking';
            d.happiness = clamp(d.happiness - 45);
            addLog(d, `🕯️ Tragically, ${c.name} choked to death despite my efforts to ${method === 'ambulance' ? 'call an ambulance' : 'perform the Heimlich maneuver'}.`, 'bad');
          }
        },
        [
          {
            id: uid('choke_res'),
            kicker: ok ? 'Saved!' : 'Tragedy',
            title: ok ? `${child.name} Survived!` : `${child.name} Died`,
            tone: ok ? 'good' : 'bad',
            body: ok
              ? `Your quick thinking saved ${child.name}'s life!`
              : `Despite everything, ${child.name} could not be saved and passed away from choking.`,
          },
        ],
        ok,
      );
    };

    return {
      id: uid('choke'),
      kicker: 'Emergency!',
      title: `🚨 ${child.name} is Choking!`,
      tone: 'bad',
      body: `Your ${cAge}-year-old child, ${child.name}, is turning blue and choking on a piece of food!\n\nWhat will you do?`,
      buttons: [
        { label: 'Call Ambulance', variant: 'primary', onClick: () => resolveRescue('ambulance', ambulanceWorks) },
        { label: 'Perform Heimlich', variant: 'primary', onClick: () => resolveRescue('heimlich', heimlichWorks) },
        {
          label: 'Sit and Watch',
          variant: 'danger',
          onClick: () =>
            onMutate(
              (d) => {
                const c = d.people.find((x) => x.id === child.id);
                if (c) {
                  c.formerRole = 'Child';
                  c.role = 'Late';
                  c.diedAt = d.age;
                  c.diedAge = cAge;
                  c.deathCause = 'Choking (neglect)';
                }
                d.people.forEach((relP) => {
                  if (['Partner', 'Mother', 'Father', 'Sibling', 'Child'].includes(relP.role)) {
                    relP.rel = clamp(relP.rel - 40);
                  }
                });
                d.karma = clamp(d.karma - 45);
                d.happiness = clamp(d.happiness - 35);
                addLog(d, `🕯️ I sat and watched while ${child.name} choked to death. My entire family is horrified.`, 'bad');
              },
              [
                {
                  id: uid('choke_watch'),
                  kicker: 'Tragedy',
                  title: `${child.name} Died`,
                  tone: 'bad',
                  body: `You sat and watched while ${child.name} choked to death. Severe relationship penalties were applied across your family.`,
                },
              ],
            ),
        },
      ],
    };
  }

  // Standard Misbehavior (~18%)
  if (Math.random() > 0.18) return null;
  const acts = [
    'drew on the living room walls with permanent marker',
    'refused to do their homework and threw their notebook',
    'broke a neighbor’s window playing ball',
    'talked back rudely at the dinner table',
  ];
  const act = pick(acts);

  return {
    id: uid('misbeh'),
    kicker: 'Parenting',
    title: `😧 ${child.name} Misbehaved`,
    body: `Your ${cAge}-year-old child, ${child.name}, ${act}.\n\nHow will you handle it?`,
    buttons: [
      {
        label: 'Have a Talk',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const c = d.people.find((x) => x.id === child.id);
            if (!c) return;
            c.rel = clamp(c.rel + 4);
            c.discipline = clamp((c.discipline ?? 50) + 10);
            addLog(d, `I had a calm talk with ${c.name} after they ${act}.`);
          }),
      },
      {
        label: 'Ground',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const c = d.people.find((x) => x.id === child.id);
            if (!c) return;
            c.rel = clamp(c.rel - 6);
            c.discipline = clamp((c.discipline ?? 50) + 14);
            addLog(d, `I grounded ${c.name} after they ${act}.`);
          }),
      },
      {
        label: 'Yell',
        variant: 'danger',
        onClick: () =>
          onMutate((d) => {
            const c = d.people.find((x) => x.id === child.id);
            if (!c) return;
            c.rel = clamp(c.rel - 14);
            c.discipline = clamp((c.discipline ?? 50) + 6);
            addLog(d, `I yelled at ${c.name} after they ${act}.`, 'bad');
          }),
      },
      {
        label: 'Do Nothing',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const c = d.people.find((x) => x.id === child.id);
            if (!c) return;
            c.discipline = clamp((c.discipline ?? 50) - 10);
            addLog(d, `I did nothing when ${c.name} ${act}.`);
          }),
      },
    ],
  };
}
