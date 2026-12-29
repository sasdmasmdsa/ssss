import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog } from './engine';
import { CharacterState, PopupRequest } from './types';
import { clamp, formatMoney, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const INSULTS = ['moron', 'clown', 'creep', 'jerk', 'bozo', 'menace'];
const COMPLIMENTS = ['a real team player', 'a rockstar', 'indispensable', 'a legend', 'the MVP'];
const OUTINGS = ['bowling', 'to an escape room', 'karaoke', 'to mini golf', 'axe throwing', 'for trivia night'];
const RUMORS = [
  'stealing lunches from the office fridge',
  'secretly applying to a rival company',
  'running a pyramid scheme out of your cubicle',
  'sleeping through Zoom meetings',
];

function bossName(s: CharacterState): string {
  const cw = s.people.find((p) => p.role === 'Coworker');
  return cw ? cw.name : `${pick(FIRST_NAMES[Math.random() < 0.5 ? 'F' : 'M'])} ${pick(LAST_NAMES)}`;
}

function currencySym(country: string): string {
  if (country === 'United Kingdom') return '£';
  if (country === 'France' || country === 'Ireland' || country === 'Spain') return '€';
  return '$';
}

function firePlayer(d: CharacterState, reason: string) {
  const title = d.work?.title ?? 'job';
  const company = d.work?.company ?? 'the company';
  d.work = null;
  d.people = d.people.filter((p) => p.role !== 'Coworker');
  d.happiness = clamp(d.happiness - 14);
  addLog(d, `I was fired from my position as ${title} at ${company}. (${reason})`, 'bad');
}

export function buildTerminationPopup(
  s: CharacterState,
  reason: string,
  onMutate: MutateFn,
): PopupRequest {
  const title = s.work?.title ?? 'Employee';
  const company = s.work?.company ?? 'your employer';

  return {
    id: uid('wk_fire'),
    kicker: 'Termination',
    title: '🔥 Fired!',
    tone: 'bad',
    body: `You have been let go from your position as ${title} from ${company}.\n${reason}`,
    buttons: [
      {
        label: 'Wish my supervisor well',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            firePlayer(d, reason);
            d.karma = clamp(d.karma + 5);
            addLog(d, 'I wished my supervisor well and left with my head held high.');
          }),
      },
      {
        label: 'Beg my supervisor to stay',
        variant: 'secondary',
        onClick: () => {
          const spared = Math.random() < 0.2;
          onMutate(
            (d) => {
              if (spared && d.work) {
                d.work.performance = clamp(d.work.performance + 15);
                addLog(d, 'I begged my supervisor for another chance and they agreed to keep me!', 'milestone');
              } else {
                firePlayer(d, reason);
                d.happiness = clamp(d.happiness - 8);
                addLog(d, 'I begged to keep my job, but they still showed me the door.', 'bad');
              }
            },
            [
              {
                id: uid('fire_beg'),
                kicker: spared ? 'Mercy!' : 'No Luck',
                title: spared ? 'Job Saved!' : 'Still Fired',
                tone: spared ? 'good' : 'bad',
                body: spared
                  ? 'Your supervisor took pity on you and let you keep your job!'
                  : 'They refused to reconsider. Pack up your desk.',
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Insult my supervisor',
        variant: 'danger',
        onClick: () => {
          const insult = pick(INSULTS);
          onMutate((d) => {
            firePlayer(d, reason);
            d.karma = clamp(d.karma - 10);
            d.happiness = clamp(d.happiness + 5);
            addLog(d, `On the way out, I called my supervisor a ${insult}!`, 'bad');
          });
        },
      },
    ],
  };
}

export function buildRetirementPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const w = s.work;
  if (!w || s.age < 65) return null;
  const pension = Math.round(w.salary * 0.5);
  const sym = currencySym(s.country);
  const salStr = `${sym}${w.salary.toLocaleString('en-US')}`;
  const penStr = `${sym}${pension.toLocaleString('en-US')}`;

  return {
    id: uid('wk_ret'),
    kicker: 'Retirement',
    title: '⛳ Retirement',
    body: `You are eligible to retire and take a pension from your employer, ${w.company}.\nCurrent Salary: ${salStr}\nPension: ${penStr}/yr\nYears at Company: ${w.yearsWorked}`,
    buttons: [
      {
        label: 'Retire and take pension',
        variant: 'primary',
        onClick: () =>
          onMutate(
            (d) => {
              if (!d.work) return;
              const role = d.work.title;
              const comp = d.work.company;
              d.pension = pension;
              d.retired = true;
              d.work = null;
              d.people = d.people.filter((p) => p.role !== 'Coworker');
              d.happiness = clamp(d.happiness + rand(15, 25));
              addLog(d, `I retired from my job as ${role} for ${comp} and began collecting a pension of ${penStr} per year.`, 'milestone');
            },
            [
              {
                id: uid('ret_ok'),
                kicker: pick(['Clocked out for life', "Does this mean I'm old?", 'Finally', 'Job well done']),
                title: 'Retired!',
                tone: 'good',
                body: `Your retirement from ${w.company} is official.\nIt's time to begin the rest of your life.`,
                dismissLabel: 'OK',
              },
            ],
            true,
          ),
      },
      {
        label: 'Keep working',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            addLog(d, `I turned down an opportunity to retire and collect a pension from ${w.company}.`);
          }),
      },
    ],
  };
}

function rollCareerSpecificPopup(s: CharacterState, onMutate: MutateFn): PopupRequest | null {
  const w = s.work;
  if (!w) return null;
  const titleLower = w.title.toLowerCase();

  const buildThreeChoice = (
    kicker: string,
    title: string,
    body: string,
    ethical: { label: string; log: string; perf: number; karma: number },
    corrupt: { label: string; logWin: string; logFail: string; cash?: number; fireOdds?: number },
    neutral: { label: string; log: string; perf?: number; hp?: number; karma?: number },
  ): PopupRequest => ({
    id: uid('wk_spec'),
    kicker,
    title,
    body,
    buttons: [
      {
        label: ethical.label,
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            if (d.work) d.work.performance = clamp(d.work.performance + ethical.perf);
            d.karma = clamp(d.karma + ethical.karma);
            addLog(d, ethical.log);
          }),
      },
      {
        label: corrupt.label,
        variant: 'danger',
        onClick: () => {
          const caught = Math.random() < (corrupt.fireOdds ?? 0.42);
          onMutate(
            (d) => {
              d.karma = clamp(d.karma - 15);
              if (caught) {
                firePlayer(d, 'Workplace misconduct');
                addLog(d, corrupt.logFail, 'bad');
              } else {
                if (corrupt.cash) d.cash += corrupt.cash;
                d.happiness = clamp(d.happiness + 8);
                addLog(d, corrupt.logWin);
              }
            },
            [
              {
                id: uid('spec_cor'),
                kicker: caught ? 'Caught!' : 'Got Away',
                title: caught ? 'Fired!' : 'Risky Move',
                tone: caught ? 'bad' : 'default',
                body: caught ? corrupt.logFail : corrupt.logWin,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: neutral.label,
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            if (d.work && neutral.perf) d.work.performance = clamp(d.work.performance + neutral.perf);
            if (neutral.hp) d.health = clamp(d.health + neutral.hp);
            if (neutral.karma) d.karma = clamp(d.karma + neutral.karma);
            addLog(d, neutral.log);
          }),
      },
    ],
  });

  if (/accountant|finance|analyst/.test(titleLower)) {
    return buildThreeChoice(
      'Accountant',
      '📒 Shady Client',
      'One of your work clients has asked you to manipulate their financial records in order to minimize their taxes.\nWhat will you do?',
      { label: 'Drop the client altogether', log: 'I refused to cook the books and dropped a shady client.', perf: 14, karma: 12 },
      { label: 'Do what the client asks', logWin: 'I cooked a client’s books and pocketed a $5,000 bonus.', logFail: 'I got caught cooking the books and was fired!', cash: 5_000, fireOdds: 0.45 },
      { label: 'Say I can’t help with that', log: 'I told the client I could not help manipulate their records.', perf: 6, karma: 6 },
    );
  }
  if (/police|officer|detective/.test(titleLower)) {
    return buildThreeChoice(
      'Police',
      '🚓 Fleeing Criminal',
      'While arriving at the scene of a burglary, a suspect flees the scene with a gun in hand.\nWhat will you do?',
      { label: 'Tase him', log: 'I tased a suspect who was fleeing a crime scene.', perf: 16, karma: 12 },
      { label: 'Shoot to kill', logWin: 'I shot a fleeing armed suspect and made headlines.', logFail: 'Internal affairs fired me for excessive force!', fireOdds: 0.45 },
      { label: 'Shoot to disable', log: 'I disabled a burglary suspect by shooting him in the leg.', perf: 8, karma: 2 },
    );
  }
  if (/nurse|doctor|medic|surgeon/.test(titleLower)) {
    return buildThreeChoice(
      'Hospital',
      '🏥 Bottoms Up',
      'A new patient arrives at your workplace with a very odd object stuck in his butt.\nWhat will you do?',
      { label: 'Protect the patient', log: 'I protected a patient’s privacy and handled the ER visit professionally.', perf: 15, karma: 12 },
      { label: 'Post the x-rays on social media', logWin: 'The x-ray went viral (+$2,000 sponsor tip).', logFail: 'I was fired for violating patient privacy!', cash: 2_000, fireOdds: 0.5 },
      { label: 'Show my co-workers the x-rays', log: 'I quietly showed my co-workers the wild x-ray.', perf: -6, karma: -5 },
    );
  }
  if (/lawyer|attorney/.test(titleLower)) {
    return buildThreeChoice(
      'Law Firm',
      '⚖️ Guilty Client',
      'You have been assigned by your law firm to defend a client who privately admits to you that he is guilty.\nWhat will you do?',
      { label: 'Defend the client as well as I can', log: 'I upheld attorney duty and defended my client zealously.', perf: 16, karma: 6 },
      { label: 'Don’t defend the client', logWin: 'I dumped the case and stayed clear of drama.', logFail: 'My law firm fired me for abandoning a client!', fireOdds: 0.4 },
      { label: 'Defend, but don’t give it my all', log: 'I phoned in a half-hearted defense for a guilty client.', perf: -8, karma: -4 },
    );
  }
  if (/cashier|retail|barista/.test(titleLower)) {
    return buildThreeChoice(
      'Cashier',
      '💳 Cash Back',
      'A customer gives you a large bill although he thinks he handed you a small bill.\nWhat will you do?',
      { label: 'Politely point out the mistake', log: 'I pointed out a customer’s mistaken large bill and gave exact change.', perf: 14, karma: 12 },
      { label: 'Keep the change', logWin: 'I pocketed an extra $80 from the register.', logFail: 'My manager caught me pocketing register cash and fired me!', cash: 80, fireOdds: 0.45 },
      { label: 'Ring him up right', log: 'I rang up the customer honestly and moved the line along.', perf: 8, karma: 6 },
    );
  }
  if (/developer|engineer|software|database|data/.test(titleLower)) {
    return {
      id: uid('wk_dev'),
      kicker: 'App Developer',
      title: '📲 Revenue Source',
      body: 'You have to decide how to generate revenue for an app your team is working on.\nWhat will you do?',
      buttons: [
        {
          label: 'Charge for the app',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              if (d.work) d.work.performance = clamp(d.work.performance + 12);
              addLog(d, "I suggested my team charge for an app we are making because it's a great app and we have to make money somehow.");
            }),
        },
        {
          label: 'Offer in-app purchases',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              if (d.work) d.work.performance = clamp(d.work.performance + 15);
              addLog(d, 'I suggested my team offer in-app purchases to monetize our new app.');
            }),
        },
        {
          label: 'Make all aspects free',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              if (d.work) d.work.performance = clamp(d.work.performance - 5);
              d.karma = clamp(d.karma + 10);
              addLog(d, 'I pitched keeping our entire app 100% free for everyone.');
            }),
        },
      ],
    };
  }
  if (/blacksmith|smith|artist/.test(titleLower)) {
    return {
      id: uid('wk_bs'),
      kicker: 'Appealing Steel',
      title: '🔨 Pharrell DM!',
      body: 'Just after posting a picture on social media of some iron artwork you forged, you get a DM from Pharrell asking if you will create an original piece for him.\nHow will you respond?',
      buttons: [
        {
          label: 'For a million dollars',
          variant: 'primary',
          onClick: () => {
            const paid = Math.random() < 0.35;
            onMutate((d) => {
              if (paid) {
                d.cash += 1_000_000;
                d.fame = clamp(d.fame + 10);
                addLog(d, 'Pharrell paid me $1,000,000 for an original iron sculpture!', 'award');
              } else {
                addLog(d, 'Pharrell left me on read after I quoted him $1,000,000.');
              }
            });
          },
        },
        {
          label: "I'll do it for free",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.fame = clamp(d.fame + 12);
              d.happiness = clamp(d.happiness + 15);
              addLog(d, 'I created an original piece of iron artwork for Pharrell and gave it to him for free.', 'milestone');
            }),
        },
        {
          label: "I'm not for hire",
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, 'I turned down a commission from Pharrell.')),
        },
      ],
    };
  }

  return null;
}

/**
 * Combined annual Work Event roll for full-time employees (at most 1 popup/yr).
 */
export function rollYearlyWorkEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  const w = s.work;
  if (!w || s.jailYears > 0) return null;

  // Low performance firing check or random downsizing (~3%/yr)
  if (w.performance < 15 || Math.random() < 0.03) {
    const reason = w.performance < 15 ? 'Poor job performance.' : 'Company downsizing.';
    return buildTerminationPopup(s, reason, onMutate);
  }

  // Retirement check at 65+
  if (s.age >= 65 && (w.yearsWorked >= 20 || s.age === 65) && Math.random() < 0.55) {
    return buildRetirementPopup(s, onMutate);
  }

  // Career-locked unique scenario (~25%/yr)
  if (Math.random() < 0.25) {
    const spec = rollCareerSpecificPopup(s, onMutate);
    if (spec) return spec;
  }

  const boss = bossName(s);
  const bossFirst = boss.split(' ')[0];
  const roll = Math.random();

  // Overtime (~22% share)
  if (roll < 0.22) {
    const hrs = rand(5, 18);
    return {
      id: uid('wk_ot'),
      kicker: 'Overtime',
      title: '⏰ Overtime',
      body: `Your supervisor approaches you and tells you that they need you to start putting in ${hrs} more hours a week of unpaid overtime.\nWhat will you do?`,
      buttons: [
        {
          label: 'Agree to put in the extra hours',
          variant: 'primary',
          onClick: () =>
            onMutate(
              (d) => {
                if (d.work) d.work.performance = clamp(d.work.performance + rand(15, 24));
                d.happiness = clamp(d.happiness - 5);
                addLog(d, 'I told them that it would be no problem.');
              },
              [
                {
                  id: uid('ot_yes'),
                  kicker: pick(["Just because I'm nice", 'A slave to my craft', 'Whatever it takes', 'Paid with love']),
                  title: 'Committed',
                  tone: 'good',
                  body: `You committed to start coming in to work ${hrs} extra hours a week. (${bossFirst} called you ${pick(COMPLIMENTS)}.)`,
                  dismissLabel: 'OK',
                },
              ],
            ),
        },
        {
          label: "Explain that I can't do that",
          variant: 'secondary',
          onClick: () =>
            onMutate(
              (d) => {
                if (d.work) d.work.performance = clamp(d.work.performance - 5);
                addLog(d, `I explained to my supervisor that working ${hrs} extra hours a week is not congruent with a healthy work-life balance.`);
              },
              [
                {
                  id: uid('ot_no'),
                  kicker: pick(['Afraid not', 'Time = Money', 'Nothing in life is free', 'Maybe next time']),
                  title: 'Boundary Set',
                  tone: 'default',
                  body: `You explained that working ${hrs} extra unpaid hours isn't healthy.`,
                  dismissLabel: 'OK',
                },
              ],
            ),
        },
        {
          label: 'Refuse and insult them',
          variant: 'danger',
          onClick: () => {
            const insult = pick(INSULTS);
            const fired = Math.random() < 0.7;
            onMutate(
              (d) => {
                if (fired) firePlayer(d, 'Insubordination');
                else if (d.work) d.work.performance = clamp(d.work.performance - 28);
                addLog(d, `I laughed in their face and called them a ${insult}.`, 'bad');
              },
              [
                {
                  id: uid('ot_ins'),
                  kicker: fired ? 'Fired!' : 'How dare you ask me that?',
                  title: fired ? 'Terminated!' : 'Harsh Warning',
                  tone: 'bad',
                  body: fired
                    ? `You called your supervisor a ${insult} and were fired on the spot!`
                    : `You called your supervisor a ${insult}. Your performance tanked.`,
                  dismissLabel: 'OK',
                },
              ],
            );
          },
        },
      ],
    };
  }

  // Team Building (~18% share)
  if (roll < 0.4) {
    const outing = pick(OUTINGS);
    return {
      id: uid('wk_tb'),
      kicker: 'Team Building',
      title: '👥 Team Building',
      body: `${bossFirst}, your supervisor at ${w.company}, is sponsoring a team building activity by taking the team ${outing}.\nWill you go?`,
      buttons: [
        {
          label: "Sure, I'll go",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              if (d.work) d.work.performance = clamp(d.work.performance + rand(10, 15));
              d.happiness = clamp(d.happiness + 6);
              addLog(d, `I went ${outing} with my company on a team building exercise.`);
            }),
        },
        {
          label: 'No, that sounds lame',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              if (d.work) d.work.performance = clamp(d.work.performance - rand(10, 15));
              addLog(d, `I refused to go ${outing} with my company on a team building exercise.`);
            }),
        },
      ],
    };
  }

  // Workplace Romance / Seductress (~10% share)
  if (roll < 0.5) {
    return {
      id: uid('wk_sed'),
      kicker: 'Seductress',
      title: '🖤 Seductress',
      body: `Your supervisor, ${bossFirst}, just complimented you on your work performance, then suggestively asked if you perform well at everything you do.\nWhat will you do?`,
      buttons: [
        {
          label: 'Give it to them',
          variant: 'danger',
          onClick: () => {
            const scandal = Math.random() < 0.25;
            const raise = !scandal && Math.random() < 0.25;
            onMutate(
              (d) => {
                if (scandal) {
                  firePlayer(d, 'Workplace misconduct');
                } else {
                  d.happiness = clamp(d.happiness + rand(14, 20));
                  if (raise && d.work) {
                    d.work.salary = Math.round(d.work.salary * 1.12);
                    addLog(d, `I hooked up with my supervisor, ${bossFirst}, and got a surprise raise!`, 'milestone');
                    return;
                  }
                }
                addLog(d, `I hooked up with my supervisor, ${bossFirst}!`, scandal ? 'bad' : 'love');
              },
              [
                {
                  id: uid('sed_yes'),
                  kicker: scandal ? 'Scandal!' : pick(['Drama fuel', "If we're on company time", "Let's shoot for a promotion soon"]),
                  title: scandal ? 'Fired!' : 'Hooked Up',
                  tone: scandal ? 'bad' : 'default',
                  body: scandal
                    ? 'HR discovered the affair and fired you immediately!'
                    : `You let ${bossFirst} seduce you!${raise ? ' (Plus a 12% raise!)' : ''}`,
                  dismissLabel: 'OK',
                },
              ],
            );
          },
        },
        {
          label: 'Reject their advances',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              if (d.work) d.work.performance = clamp(d.work.performance - 10);
              addLog(d, `I rejected my supervisor ${bossFirst}'s advances. They called me a ${pick(INSULTS)}.`, 'bad');
            }),
        },
        {
          label: 'Report them to HR',
          variant: 'primary',
          onClick: () => {
            const hrWins = Math.random() < 0.7;
            onMutate(
              (d) => {
                if (hrWins) {
                  d.karma = clamp(d.karma + 10);
                  d.happiness = clamp(d.happiness + 10);
                  addLog(d, `I reported my supervisor, ${bossFirst}, to HR and they were disciplined!`, 'milestone');
                } else {
                  firePlayer(d, 'Retaliation after HR report');
                  addLog(d, `I reported ${bossFirst} to HR, and they retaliated by firing me!`, 'bad');
                }
              },
              [
                {
                  id: uid('sed_hr'),
                  kicker: pick(['Out of my hands now', 'Report: Filed', 'Snitch', "Someone's getting in trouble"]),
                  title: hrWins ? 'HR Stepped In' : 'Retaliation!',
                  tone: hrWins ? 'good' : 'bad',
                  body: hrWins
                    ? 'HR took your report seriously and disciplined your supervisor.'
                    : 'HR sided with your supervisor and let you go!',
                  dismissLabel: 'OK',
                },
              ],
            );
          },
        },
      ],
    };
  }

  // Coworker Rumor / Prank (~14% share)
  if (roll < 0.64) {
    const rumor = pick(RUMORS);
    return {
      id: uid('wk_rum'),
      kicker: 'Rumor',
      title: '😧 Workplace Rumor',
      body: `Your co-worker, ${bossFirst}, started a rumor that you are ${rumor}.\nWhat will you do?`,
      buttons: [
        {
          label: 'Have a talk with them',
          variant: 'primary',
          onClick: () => {
            const bad = Math.random() < 0.42;
            onMutate((d) => {
              if (bad) {
                d.happiness = clamp(d.happiness - 16);
                addLog(d, `I confronted ${bossFirst} about the rumor and they insulted me! (-16% Happiness)`, 'bad');
              } else {
                d.karma = clamp(d.karma + 5);
                addLog(d, `I had a talk with ${bossFirst} about spreading false rumors and they apologized.`);
              }
            });
          },
        },
        {
          label: 'Start a rumor about them',
          variant: 'danger',
          onClick: () => {
            const revenge = pick(RUMORS);
            onMutate((d) => {
              d.karma = clamp(d.karma - 10);
              addLog(d, `I started a rumor at work that my co-worker, ${bossFirst}, is ${revenge}.`);
            });
          },
        },
        {
          label: 'Pay no attention',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, 'I paid no attention to them.')),
        },
        {
          label: 'Charge them',
          variant: 'danger',
          onClick: () => {
            sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              firePlayer(d, 'Fighting at work');
              addLog(d, `I charged ${bossFirst} at work and got fired on the spot!`, 'bad');
            });
          },
        },
      ],
    };
  }

  return null;
}

export function formatSalaryShort(salary: number, country: string): string {
  return formatMoney(salary).replace('$', currencySym(country));
}
