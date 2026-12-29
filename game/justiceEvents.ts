import { sfx } from './audio';
import { addLog } from './engine';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const HIGH_CORRUPTION_COUNTRIES = new Set(['Mexico', 'Brazil', 'Nigeria', 'India', 'Russia', 'Philippines']);
const DEATH_PENALTY_COUNTRIES = new Set(['United States', 'China', 'Japan', 'Saudi Arabia', 'India']);

const LAW_FIRM_NAMES = [
  'Sterling, Vance & Hart',
  'Blackwood Legal Group',
  'Hargrove & Associates',
  'Morrison Defense LLP',
  'Caldwell Trial Attorneys',
  'Whitaker & Sons',
];

const EXECUTION_METHODS = [
  'lethal injection',
  'electrocution',
  'firing squad',
  'hanging',
];

export interface ArrestOptions {
  isSevere?: boolean;
  canBeLife?: boolean;
  canBeDeath?: boolean;
}

function formatMoneyLocal(country: string, amt: number): string {
  const sym = country === 'United Kingdom' ? '£' : country === 'France' || country === 'Ireland' || country === 'Spain' ? '€' : '$';
  return `${sym}${Math.round(amt).toLocaleString('en-US')}`;
}

/**
 * Full 4-stage Justice & Courtroom Pipeline:
 * 1. 👮🏻 Police (Arrest Encounter)
 * 2. ⚖️ Criminal Charges (Law Firm Selection)
 * 3. ⚖️ Plea (Guilty / Not Guilty / No Contest)
 * 4. Guilty (Adult Prison / Life / Death Penalty OR Juvenile Detention -> Adult Transfer)
 */
export function buildArrestPipelinePopup(
  s: CharacterState,
  crime: string,
  baseYears: number,
  onMutate: MutateFn,
  options: ArrestOptions = {},
): PopupRequest {
  const isAdult = s.age >= 18;
  const allowFlirt = isAdult && s.looks >= 75;
  const bribeAmount = Math.max(1_000, Math.round(baseYears * 1_200));
  const allowBribe = isAdult && s.cash >= bribeAmount;
  const bribeOdds = HIGH_CORRUPTION_COUNTRIES.has(s.country) ? 0.6 : 0.15;
  const escapeOdds = clamp(Math.round(22 + (s.health - 50) * 0.25), 18, 36) / 100;

  const openSentencing = (
    effectiveCrime: string,
    years: number,
    isLife: boolean,
    isDeath: boolean,
  ) => {
    const deathMethod = pick(EXECUTION_METHODS);
    if (s.age < 18) {
      const juviePortion = Math.min(years, Math.max(1, 18 - s.age));
      const adultTransfer = Math.max(0, years - juviePortion);
      const body =
        adultTransfer > 0
          ? `You have been convicted of ${effectiveCrime} and sentenced to ${juviePortion} year${juviePortion === 1 ? '' : 's'} at a juvenile detention center (and then ${adultTransfer} more year${adultTransfer === 1 ? '' : 's'} in prison)!`
          : `You have been convicted of ${effectiveCrime} and sentenced to ${juviePortion} year${juviePortion === 1 ? '' : 's'} at a juvenile detention center!`;

      onMutate(
        (d) => {
          d.criminalRecord += 1;
          d.juvieYears = (d.juvieYears ?? 0) + juviePortion;
          d.jailYears = Math.max(d.jailYears, juviePortion);
          d.pendingAdultPrisonYears = (d.pendingAdultPrisonYears ?? 0) + adultTransfer;
          d.happiness = clamp(d.happiness - 18);
          addLog(
            d,
            adultTransfer > 0
              ? `I was convicted of ${effectiveCrime} and sentenced to ${juviePortion} years in juvie followed by ${adultTransfer} years in adult prison.`
              : `I was convicted of ${effectiveCrime} and sentenced to ${juviePortion} years in a juvenile detention center.`,
            'bad',
          );
        },
        [
          {
            id: uid('sent_juv'),
            kicker: 'Sentenced',
            title: '⚖️ Guilty',
            tone: 'bad',
            body,
            dismissLabel: 'OK',
          },
        ],
      );
      return;
    }

    let body = `You have been convicted of ${effectiveCrime} and sentenced to ${years} year${years === 1 ? '' : 's'} in prison!`;
    if (isDeath) {
      body = `You have been convicted of ${effectiveCrime} and sentenced to death by ${deathMethod}!`;
    } else if (isLife) {
      body = `You have been convicted of ${effectiveCrime} and sentenced to life in prison!`;
    }

    onMutate(
      (d) => {
        d.criminalRecord += 1;
        d.work = null;
        d.activeFilm = null;
        d.happiness = clamp(d.happiness - (isLife || isDeath ? 35 : 22));
        if (isDeath) {
          d.jailYears = 3;
          d.deathSentenceYearsLeft = rand(2, 4);
          d.deathSentenceMethod = deathMethod;
          addLog(d, `I was convicted of ${effectiveCrime} and sentenced to death by ${deathMethod}!`, 'bad');
        } else if (isLife) {
          d.jailYears = 99;
          addLog(d, `I was convicted of ${effectiveCrime} and sentenced to life in prison!`, 'bad');
        } else {
          d.jailYears = Math.max(d.jailYears, years);
          addLog(d, `I was convicted of ${effectiveCrime} and sentenced to ${years} year${years === 1 ? '' : 's'} in prison.`, 'bad');
        }
      },
      [
        {
          id: uid('sent_ad'),
          kicker: 'Sentenced',
          title: '⚖️ Guilty',
          tone: 'bad',
          body,
          dismissLabel: 'OK',
        },
      ],
    );
  };

  const openPlea = (
    effectiveCrime: string,
    years: number,
    isLife: boolean,
    isDeath: boolean,
    acquitOdds: number,
    lawyerLabel: string,
  ): PopupRequest => ({
    id: uid('court_plea'),
    kicker: 'Plea Hearing',
    title: '⚖️ Plea',
    body: `The judge has asked you to make a plea surrounding your charge for ${effectiveCrime}. If you plead guilty, you may receive a shorter sentence than if you are convicted in a trial.\n\nRepresentation: ${lawyerLabel}\nHow will you plea?`,
    buttons: [
      {
        label: 'Guilty',
        variant: 'secondary',
        onClick: () => {
          const reducedYears = Math.max(1, Math.round(years * (0.6 + Math.random() * 0.15)));
          openSentencing(effectiveCrime, reducedYears, isLife && Math.random() < 0.5, false);
        },
      },
      {
        label: 'Not guilty',
        variant: 'primary',
        onClick: () => {
          if (Math.random() < acquitOdds) {
            onMutate(
              (d) => {
                d.happiness = clamp(d.happiness + 18);
                d.karma = clamp(d.karma + 4);
                addLog(d, `My ${lawyerLabel} got me acquitted of ${effectiveCrime}!`, 'milestone');
              },
              [
                {
                  id: uid('court_ng'),
                  kicker: 'Verdict',
                  title: '⚖️ Not Guilty!',
                  tone: 'good',
                  body: `You were found NOT GUILTY of ${effectiveCrime}! You walk free.`,
                  dismissLabel: 'Phew!',
                },
              ],
              true,
            );
          } else {
            openSentencing(effectiveCrime, years, isLife, isDeath);
          }
        },
      },
      {
        label: 'No contest',
        variant: 'secondary',
        onClick: () => {
          const reducedYears = Math.max(1, Math.round(years * (0.75 + Math.random() * 0.1)));
          openSentencing(effectiveCrime, reducedYears, isLife && Math.random() < 0.65, false);
        },
      },
    ],
  });

  const openCharges = (extraCharge?: string) => {
    const effectiveCrime = extraCharge ? `${crime} and ${extraCharge}` : crime;
    const totalYears = extraCharge ? baseYears + rand(1, 3) : baseYears;
    const isDeath =
      isAdult &&
      Boolean(options.canBeDeath) &&
      DEATH_PENALTY_COUNTRIES.has(s.country) &&
      Math.random() < 0.4;
    const isLife = !isDeath && isAdult && Boolean(options.canBeLife);

    const firm1 = pick(LAW_FIRM_NAMES);
    let firm2 = pick(LAW_FIRM_NAMES);
    if (firm2 === firm1) firm2 = 'Vanguard Defense LLP';

    const fee1 = options.isSevere ? 45_000 : 12_000;
    const fee2 = options.isSevere ? 16_000 : 4_500;
    const karmaBonus = (s.karma - 50) / 500;
    const odds1 = clamp(Math.round(((options.isSevere ? 0.42 : 0.72) + karmaBonus) * 100), 25, 85) / 100;
    const odds2 = clamp(Math.round(((options.isSevere ? 0.3 : 0.48) + karmaBonus) * 100), 18, 65) / 100;
    const oddsPub = clamp(Math.round(((options.isSevere ? 0.12 : 0.2) + karmaBonus) * 100), 8, 32) / 100;

    const penaltyText = isDeath
      ? 'the death penalty'
      : isLife
        ? 'a life sentence'
        : `${totalYears} year${totalYears === 1 ? '' : 's'} in prison`;

    return {
      id: uid('court_chg'),
      kicker: 'Criminal Court',
      title: '⚖️ Criminal Charges',
      body: `You've been charged with ${effectiveCrime} and are facing ${penaltyText}!\nWhich local law firm will you hire to defend you in court?`,
      buttons: [
        {
          label: `${firm1} (${formatMoneyLocal(s.country, fee1)})`,
          variant: 'primary' as const,
          onClick: () => {
            if (s.cash < fee1) {
              onMutate(
                () => {},
                [openPlea(effectiveCrime, totalYears, isLife, isDeath, oddsPub, 'Public Defender')],
              );
              return;
            }
            onMutate(
              (d) => {
                d.cash -= fee1;
                addLog(d, `I hired ${firm1} (${formatMoneyLocal(d.country, fee1)}) to defend me against ${effectiveCrime}.`);
              },
              [openPlea(effectiveCrime, totalYears, isLife, isDeath, odds1, firm1)],
            );
          },
        },
        {
          label: `${firm2} (${formatMoneyLocal(s.country, fee2)})`,
          variant: 'secondary' as const,
          onClick: () => {
            if (s.cash < fee2) {
              onMutate(
                () => {},
                [openPlea(effectiveCrime, totalYears, isLife, isDeath, oddsPub, 'Public Defender')],
              );
              return;
            }
            onMutate(
              (d) => {
                d.cash -= fee2;
                addLog(d, `I hired ${firm2} (${formatMoneyLocal(d.country, fee2)}) to defend me against ${effectiveCrime}.`);
              },
              [openPlea(effectiveCrime, totalYears, isLife, isDeath, odds2, firm2)],
            );
          },
        },
        {
          label: 'Public Defender (Free)',
          variant: 'secondary' as const,
          onClick: () => {
            onMutate(
              (d) => {
                addLog(d, `I was assigned a public defender for my ${effectiveCrime} charge.`);
              },
              [openPlea(effectiveCrime, totalYears, isLife, isDeath, oddsPub, 'Public Defender')],
            );
          },
        },
      ],
    } satisfies PopupRequest;
  };

  const buttons: PopupRequest['buttons'] = [
    {
      label: 'Cooperate with them',
      variant: 'primary',
      onClick: () => {
        onMutate(
          (d) => addLog(d, `I cooperated with police when they arrested me for ${crime}.`, 'bad'),
          [openCharges()],
        );
      },
    },
    ...(allowFlirt
      ? [
          {
            label: 'Flirt with them',
            variant: 'secondary' as const,
            onClick: () => {
              const warning = s.looks >= 80 && Math.random() < 0.22;
              if (warning) {
                onMutate(
                  (d) => {
                    d.happiness = clamp(d.happiness + 10);
                    addLog(d, `I flirted with the arresting officer and they let me off with a warning!`, 'milestone');
                  },
                  [
                    {
                      id: uid('pol_flirt_ok'),
                      kicker: 'Charmed!',
                      title: 'Let Off With a Warning',
                      tone: 'good',
                      body: 'The officer blushed and told you to get out of here!',
                      dismissLabel: 'Nice!',
                    },
                  ],
                );
              } else {
                onMutate(
                  (d) => addLog(d, 'I tried to flirt with the arresting officer, and they arrested me anyway.', 'bad'),
                  [openCharges()],
                );
              }
            },
          },
        ]
      : []),
    {
      label: 'Run for it',
      variant: 'danger',
      onClick: () => {
        const escaped = Math.random() < escapeOdds;
        if (escaped) {
          onMutate(
            (d) => {
              d.happiness = clamp(d.happiness + 12);
              addLog(d, `I ran from the police after getting caught for ${crime} and escaped!`, 'milestone');
            },
            [
              {
                id: uid('pol_esc'),
                kicker: 'Escaped!',
                title: 'Got Away',
                tone: 'good',
                body: 'You outran the police and vanished into an alley!',
                dismissLabel: 'Phew!',
              },
            ],
          );
        } else {
          sfx.cops(s.muted);
          onMutate(
            (d) => {
              d.karma = clamp(d.karma - 10);
              addLog(d, 'I tried to run from the police and got tackled—Resisting Arrest added to my charges!', 'bad');
            },
            [openCharges('Resisting Arrest')],
          );
        }
      },
    },
    ...(allowBribe
      ? [
          {
            label: `Try to bribe them (${formatMoneyLocal(s.country, bribeAmount)})`,
            variant: 'secondary' as const,
            onClick: () => {
              const accepted = Math.random() < bribeOdds;
              if (accepted) {
                onMutate(
                  (d) => {
                    d.cash = Math.max(0, d.cash - bribeAmount);
                    d.karma = clamp(d.karma - 10);
                    addLog(d, `I bribed the officer with ${formatMoneyLocal(d.country, bribeAmount)} and walked away free.`, 'bad');
                  },
                  [
                    {
                      id: uid('pol_br_ok'),
                      kicker: 'Bribe Accepted',
                      title: 'Case Dropped',
                      tone: 'good',
                      body: `The officer pocketed your ${formatMoneyLocal(s.country, bribeAmount)} and looked the other way.`,
                      dismissLabel: 'OK',
                    },
                  ],
                );
              } else {
                sfx.cops(s.muted);
                onMutate(
                  (d) => {
                    d.karma = clamp(d.karma - 12);
                    addLog(d, 'The officer rejected my bribe and added Bribery to my charges!', 'bad');
                  },
                  [openCharges('Bribery')],
                );
              }
            },
          },
        ]
      : []),
  ];

  sfx.cops(s.muted);
  return {
    id: uid('pol_arr'),
    kicker: 'Arrested',
    title: '👮🏻 Police',
    tone: 'bad',
    body: `You are being arrested by the police for ${crime}!\nHow will you behave?`,
    buttons,
  };
}
