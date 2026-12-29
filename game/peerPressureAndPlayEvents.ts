import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, pick, pronounOf, rand, uid } from './utils';

function getPopularity(s: CharacterState): number {
  return s.schoolPopularity ?? clamp(s.looks * 0.4 + s.happiness * 0.35 + 15, 15, 85);
}

/* ============================================================================
 * 1. DRUGS / ALCOHOL / VAPES (Teen peer-pressure offers, ages 14–17)
 * ============================================================================ */

interface SubstanceSpec {
  item: string;
  addictionName: string;
  tier: 'mild' | 'hard';
  addictChance: number;
  fatalChance: number;
  highVerb: string;
  odVerb: string;
}

const SUBSTANCES: SubstanceSpec[] = [
  { item: 'a Juul', addictionName: 'Nicotine', tier: 'mild', addictChance: 0.28, fatalChance: 0, highVerb: 'took a hit off', odVerb: '' },
  { item: 'a fruity vape', addictionName: 'Nicotine', tier: 'mild', addictChance: 0.26, fatalChance: 0, highVerb: 'puffed on', odVerb: '' },
  { item: 'a can of beer', addictionName: 'Alcohol', tier: 'mild', addictChance: 0.14, fatalChance: 0, highVerb: 'chugged', odVerb: '' },
  { item: 'a cup of cheap vodka', addictionName: 'Alcohol', tier: 'mild', addictChance: 0.17, fatalChance: 0.005, highVerb: 'downed', odVerb: 'got alcohol poisoning from' },
  { item: 'a shared joint', addictionName: 'Weed', tier: 'mild', addictChance: 0.14, fatalChance: 0, highVerb: 'smoked', odVerb: '' },
  { item: 'some weed brownies', addictionName: 'Weed', tier: 'mild', addictChance: 0.12, fatalChance: 0, highVerb: 'ate', odVerb: '' },
  { item: 'some cocaine', addictionName: 'Cocaine', tier: 'hard', addictChance: 0.32, fatalChance: 0.04, highVerb: 'snorted', odVerb: 'overdosed on' },
  { item: 'an ecstasy pill', addictionName: 'Ecstasy', tier: 'hard', addictChance: 0.25, fatalChance: 0.035, highVerb: 'popped', odVerb: 'overdosed on' },
  { item: 'some heroin', addictionName: 'Heroin', tier: 'hard', addictChance: 0.38, fatalChance: 0.06, highVerb: 'tried', odVerb: 'overdosed on' },
  { item: 'some mystery pills', addictionName: 'Opioids', tier: 'hard', addictChance: 0.34, fatalChance: 0.045, highVerb: 'swallowed', odVerb: 'overdosed on' },
  { item: 'some meth', addictionName: 'Meth', tier: 'hard', addictChance: 0.36, fatalChance: 0.04, highVerb: 'tried', odVerb: 'overdosed on' },
];

const OFFER_SPOTS = [
  'behind the school bleachers',
  'in the school bathroom between classes',
  'at a wild high school house party',
  'in the back of a parked car after school',
  'behind the corner gas station',
  'near the edge of the skate park',
];

export function rollSubstanceOfferPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 14 || s.age > 17 || s.jailYears > 0) return null;
  const delinquentBoost = s.karma < 40 || s.seenEvents?.includes('joined_swear_club');
  const odds = delinquentBoost ? 0.26 : 0.19;
  if (Math.random() > odds) return null;

  const isHard = Math.random() < (delinquentBoost ? 0.34 : 0.25);
  const pool = SUBSTANCES.filter((x) => (isHard ? x.tier === 'hard' : x.tier === 'mild'));
  const sub = pick(pool);
  const spot = pick(OFFER_SPOTS);

  const peers = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Classmate' || p.role === 'Friend'),
  );
  const peer = peers.length > 0 && Math.random() < 0.7 ? pick(peers) : null;
  const g: Gender = Math.random() < 0.5 ? 'M' : 'F';
  const strangerName = `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`;
  const offererLabel = peer ? `your ${peer.role.toLowerCase()}, ${peer.name}` : `a kid named ${strangerName}`;

  return {
    id: uid('sub_offer'),
    kicker: sub.tier === 'hard' ? 'Hard Drugs' : 'Peer Pressure',
    title: 'Want a Hit?',
    tone: 'bad',
    body: `While hanging out ${spot}, ${offererLabel} offers you ${sub.item}.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Say yes',
        variant: 'danger',
        onClick: () => {
          const roll = Math.random();
          const fatal = sub.fatalChance > 0 && roll < sub.fatalChance;
          const addicted = !fatal && roll < sub.fatalChance + sub.addictChance;

          if (fatal) {
            sfx.damage(s.gender, s.muted);
            const logLine = `I ${sub.odVerb || 'overdosed on'} ${sub.item.replace(/^(a |an |some )/i, '')} ${spot} and died at age ${s.age}.`;
            onMutate(
              (draft) => {
                draft.health = 0;
                draft.dead = true;
                draft.deathCause = `${sub.addictionName} overdose`;
                addLog(draft, `☠️ ${logLine}`, 'bad');
              },
              [
                {
                  id: uid('sub_od'),
                  kicker: 'Fatal Overdose',
                  title: 'You Died',
                  tone: 'bad',
                  body: logLine,
                },
              ],
            );
            return;
          }

          if (addicted) {
            const logLine = `I ${sub.highVerb} ${sub.item} ${spot} and immediately became addicted to ${sub.addictionName.toLowerCase()}.`;
            onMutate(
              (draft) => {
                draft.health = clamp(draft.health - rand(5, 10));
                draft.happiness = clamp(draft.happiness + rand(4, 10));
                draft.karma = clamp(draft.karma - rand(5, 10));
                const illName = `${sub.addictionName} Addiction`;
                if (!draft.illnesses.some((x) => x.name === illName)) {
                  draft.illnesses.push({
                    name: illName,
                    severity: sub.tier === 'hard' ? 7 : 3,
                  });
                }
                addLog(draft, logLine, 'bad');
              },
              [
                {
                  id: uid('sub_add'),
                  kicker: 'Addicted!',
                  title: `${sub.addictionName} Addiction`,
                  tone: 'bad',
                  body: `${logLine} Visit a doctor to get help before it ruins your health.`,
                  dismissibleBackdrop: true,
                },
              ],
            );
            return;
          }

          const happyGain = rand(10, 20);
          const healthLoss = rand(2, 5);
          const logLine = `I ${sub.highVerb} ${sub.item} ${spot} and got a nice buzz.`;
          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness + happyGain);
              draft.health = clamp(draft.health - healthLoss);
              draft.karma = clamp(draft.karma - 5);
              if (peer) {
                const p = draft.people.find((x) => x.id === peer.id);
                if (p) p.rel = clamp(p.rel + rand(6, 12));
              }
              addLog(draft, logLine);
            },
            [
              {
                id: uid('sub_ok'),
                kicker: 'Buzz',
                title: 'Temporary High',
                tone: 'default',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Say no',
        variant: 'primary',
        onClick: () => {
          const mocked = Math.random() < 0.12;
          const logLine = mocked
            ? `I turned down ${sub.item} ${spot}, and everyone called me boring.`
            : `I was offered ${sub.item} ${spot}, but I turned it down.`;

          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma + rand(5, 10));
              if (mocked) {
                draft.happiness = clamp(draft.happiness - rand(2, 5));
                draft.schoolPopularity = clamp(getPopularity(draft) - rand(2, 5));
              } else if (peer && Math.random() < 0.4) {
                const p = draft.people.find((x) => x.id === peer.id);
                if (p) p.rel = clamp(p.rel - 5);
              }
              addLog(draft, logLine, mocked ? 'bad' : 'normal');
            },
            [
              {
                id: uid('sub_no'),
                kicker: mocked ? 'Mocked' : 'Smart Move',
                title: mocked ? 'Called Boring' : 'Turned It Down',
                tone: mocked ? 'bad' : 'good',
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
 * 2. PLAYGROUND (🎪 Early childhood equipment, ages 4–9, ~17% / yr)
 * ============================================================================ */

export function rollPlaygroundPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 4 || s.age > 9 || s.jailYears > 0) return null;
  if (Math.random() > 0.17) return null;

  const makeEquipmentChoice = (label: string, noun: string, scrapeOdds: number) => ({
    label,
    variant: 'primary' as const,
    onClick: () => {
      const scraped = Math.random() < scrapeOdds;
      const dmg = rand(4, 8);
      const logLine = scraped
        ? `I slipped off ${noun} at the playground and scraped my knee (-${dmg} Health).`
        : `I played on ${noun} at an empty playground and had a blast!`;

      if (scraped) sfx.damage(s.gender, s.muted);

      onMutate(
        (draft) => {
          if (scraped) {
            draft.health = clamp(draft.health - dmg);
            draft.happiness = clamp(draft.happiness - 5);
            addLog(draft, logLine, 'bad');
          } else {
            draft.happiness = clamp(draft.happiness + rand(8, 15));
            draft.health = clamp(draft.health + rand(2, 4));
            addLog(draft, `🎪 ${logLine}`);
          }
        },
        [
          {
            id: uid('pg_res'),
            kicker: scraped ? 'Owie!' : 'Playtime',
            title: scraped ? 'Minor Scrape' : 'So Much Fun!',
            tone: scraped ? 'bad' : 'good',
            body: logLine,
            dismissibleBackdrop: true,
          },
        ],
      );
    },
  });

  return {
    id: uid('playground'),
    kicker: 'Playground 🎪',
    title: 'Empty Playground!',
    body: 'Wow, the playground is completely empty!\n\nWhich piece of equipment will you pick?',
    buttons: [
      makeEquipmentChoice('The swing', 'the swings', 0.11),
      makeEquipmentChoice('The slide', 'the slide', 0.11),
      makeEquipmentChoice('The monkey bars', 'the monkey bars', 0.2),
      {
        label: 'None, they are “too dangerous”',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I refused to get on playground equipment because it’s too dangerous.';
          onMutate(
            (draft) => {
              draft.smarts = clamp(draft.smarts + rand(2, 4));
              draft.happiness = clamp(draft.happiness - 4);
              addLog(draft, logLine);
            },
            [
              {
                id: uid('pg_safe'),
                kicker: 'Playing It Safe',
                title: 'Zero Scrapes',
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
 * 3. DAREDEVIL (🌉 Jumping off a bridge with friends, ages 9–16, ~13% / yr)
 * ============================================================================ */

const BRIDGE_SPOTS = [
  'an old wooden bridge into the river below',
  'a stone footbridge over the deep swimming hole',
  'a rusty railroad trestle above the creek',
  'a covered bridge into the rushing river',
];

const BRIDGE_INJURIES = [
  'bruising my ribs',
  'spraining my ankle on the shallow mud',
  'knocking all the wind out of my lungs',
  'scraping my back across a submerged branch',
];

export function rollDaredevilPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 9 || s.age > 16 || s.jailYears > 0) return null;
  if (Math.random() > 0.13) return null;

  const spot = pick(BRIDGE_SPOTS);

  return {
    id: uid('daredevil'),
    kicker: 'Daredevil 🌉',
    title: 'Jump Off the Bridge?',
    tone: 'bad',
    body: `Two of your friends literally just jumped off ${spot} and are yelling for you to jump too!\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Jump!',
        variant: 'danger',
        onClick: () => {
          const fatalEligible = s.karma < 35 || s.health < 45;
          const roll = Math.random();
          const fatal = fatalEligible && roll < 0.025;
          const injured = !fatal && roll < 0.28;

          if (fatal) {
            sfx.damage(s.gender, s.muted);
            const logLine = `I jumped off ${spot} and hit shallow rocks underneath. I died at age ${s.age}.`;
            onMutate(
              (draft) => {
                draft.health = 0;
                draft.dead = true;
                draft.deathCause = 'Bridge jumping accident';
                addLog(draft, `☠️ ${logLine}`, 'bad');
              },
              [
                {
                  id: uid('dd_fatal'),
                  kicker: 'Fatal Accident',
                  title: 'You Died',
                  tone: 'bad',
                  body: logLine,
                },
              ],
            );
            return;
          }

          if (injured) {
            const dmg = rand(15, 35);
            const injury = pick(BRIDGE_INJURIES);
            const logLine = `I jumped off ${spot} and belly-flopped hard, ${injury} (-${dmg} Health).`;
            sfx.damage(s.gender, s.muted);
            onMutate(
              (draft) => {
                draft.health = clamp(draft.health - dmg);
                draft.happiness = clamp(draft.happiness - 10);
                draft.karma = clamp(draft.karma - 5);
                addLog(draft, logLine, 'bad');
              },
              [
                {
                  id: uid('dd_hurt'),
                  kicker: 'Belly Flop!',
                  title: 'Painful Landing',
                  tone: 'bad',
                  body: logLine,
                  dismissibleBackdrop: true,
                },
              ],
            );
            return;
          }

          const happyGain = rand(15, 25);
          const relGain = rand(15, 25);
          const logLine = `I jumped off ${spot} after seeing my friends do it, and it was exhilarating!`;
          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness + happyGain);
              draft.karma = clamp(draft.karma - 5);
              draft.people.forEach((p) => {
                if (p.diedAt == null && p.role === 'Friend') p.rel = clamp(p.rel + relGain);
              });
              addLog(draft, `🌉 ${logLine}`, 'milestone');
            },
            [
              {
                id: uid('dd_ok'),
                kicker: 'Clean Splash!',
                title: 'Pure Adrenaline',
                tone: 'good',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Climb down and swim',
        variant: 'primary',
        onClick: () => {
          const logLine = `I didn’t have the guts to jump off ${spot}, so I climbed down and swam instead.`;
          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness + rand(4, 8));
              draft.smarts = clamp(draft.smarts + 4);
              addLog(draft, logLine);
            },
            [
              {
                id: uid('dd_climb'),
                kicker: 'Smart Compromise',
                title: 'Played It Cool',
                tone: 'good',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Refuse to jump',
        variant: 'secondary',
        onClick: () => {
          const relLoss = rand(10, 20);
          const logLine = `I refused to jump off ${spot} and walked away while my friends called me a chicken.`;
          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma + rand(5, 10));
              draft.smarts = clamp(draft.smarts + 4);
              draft.people.forEach((p) => {
                if (p.diedAt == null && p.role === 'Friend') p.rel = clamp(p.rel - relLoss);
              });
              addLog(draft, logLine);
            },
            [
              {
                id: uid('dd_no'),
                kicker: 'Walked Away',
                title: 'Safe Choice',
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
 * 4. SCHOOL PEER PRESSURE: DITCHING CLASS & EXAM CHEATING (Ages 11–18, ~25%)
 * ============================================================================ */

const DITCH_PLACES = [
  'to hang out behind the gym',
  'to grab slushies at the convenience store',
  'to go play arcade games downtown',
  'to chill in the park during algebra',
];

const EXAM_SUBJECTS = [
  'history',
  'algebra',
  'biology',
  'chemistry',
  'English literature',
  'geography',
  'geometry',
];

export function rollSchoolPeerPressurePopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'secondary' || (s.education?.stage === 'primary' && s.age >= 11);
  if (!inSchool || s.age < 11 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.25) return null;

  const isCheat = Math.random() < 0.5;
  const peers = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Friend' || p.role === 'Classmate'),
  );
  const existingPeer = peers.length > 0 ? pick(peers) : null;
  const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
  const friend: NPC =
    existingPeer ??
    createNpc({
      name: `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`,
      role: 'Friend',
      gender: g,
      rel: rand(48, 76),
      ageOffset: rand(-1, 1),
    });
  const isNew = !existingPeer;
  const pr = pronounOf(friend.gender);
  const teacher =
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ?? null;

  const ensureFriend = (draft: CharacterState): NPC => {
    let found = draft.people.find((p) => p.id === friend.id);
    if (!found && isNew) {
      found = structuredClone(friend);
      draft.people.push(found);
    }
    return found ?? friend;
  };

  const subject = pick(EXAM_SUBJECTS);
  const ditchSpot = pick(DITCH_PLACES);
  const actionPhrase = isCheat
    ? `cheat on today’s ${subject} exam`
    : `ditch class ${ditchSpot}`;

  // Shared "Report them" snitch handler (100% immunity even if player participated first!)
  const triggerReport = (afterParticipating: boolean) => {
    const teacherBacked = afterParticipating ? true : Math.random() < 0.9;
    const tchGain = rand(10, 20);
    const karmaGain = rand(10, 15);
    const relLoss = teacherBacked ? rand(50, 80) : rand(25, 40);
    const popLoss = rand(10, 20);
    const logLine = teacherBacked
      ? `I reported my ${friend.role.toLowerCase()}, ${friend.name}, to the principal for trying to ${actionPhrase}${afterParticipating ? ' (even after joining in, I wasn’t punished!)' : ''}, and ${pr.sub} never spoke to me again.`
      : `I tried reporting ${friend.name}, but the teacher brushed it off and ${pr.sub} stopped trusting me.`;

    onMutate(
      (draft) => {
        const f = ensureFriend(draft);
        f.rel = clamp(f.rel - relLoss);
        if (teacherBacked) {
          if (teacher) {
            const tch = draft.people.find((p) => p.id === teacher.id);
            if (tch) tch.rel = clamp(tch.rel + tchGain);
          }
          draft.karma = clamp(draft.karma + karmaGain);
          draft.schoolPopularity = clamp(getPopularity(draft) - popLoss);
          if (f.rel <= 12 && f.role === 'Friend') {
            f.role = 'Enemy';
            f.isBestFriend = false;
          }
          addLog(draft, logLine, 'bad');
        } else {
          draft.happiness = clamp(draft.happiness - 6);
          addLog(draft, logLine, 'bad');
        }
      },
      [
        {
          id: uid('pp_rep'),
          kicker: teacherBacked ? 'Reported!' : 'Ignored',
          title: teacherBacked ? 'Friend Punished' : 'Brushed Off',
          tone: teacherBacked ? 'default' : 'bad',
          body: logLine,
          dismissibleBackdrop: true,
        },
      ],
    );
  };

  const buttons: NonNullable<PopupRequest['buttons']> = [
    {
      label: isCheat ? 'Help them cheat' : 'Ditch class with them',
      variant: 'danger',
      onClick: () => {
        const gotAway = Math.random() < 0.62;
        if (gotAway) {
          const relGain = isCheat ? rand(25, 40) : rand(20, 35);
          const logLine = isCheat
            ? `I helped my ${friend.role.toLowerCase()}, ${friend.name}, cheat on our ${subject} exam, and ${pr.sub} passed with flying colors!`
            : `I ditched class with ${friend.name} ${ditchSpot} and got away with it!`;

          onMutate(
            (draft) => {
              const f = ensureFriend(draft);
              f.rel = clamp(f.rel + relGain);
              if (isCheat) {
                draft.karma = clamp(draft.karma - rand(5, 10));
              } else {
                draft.happiness = clamp(draft.happiness + rand(10, 15));
                draft.grades = clamp(draft.grades - 5);
              }
              addLog(draft, logLine);
            },
            [
              {
                id: uid('pp_ok'),
                kicker: 'Got Away With It!',
                title: isCheat ? 'Passed the Exam' : 'Fun Skip Day',
                tone: 'good',
                body: `${logLine}\n\nWant to keep quiet or still snitch on ${friend.name}?`,
                buttons: [
                  {
                    label: 'Keep quiet',
                    variant: 'primary',
                    onClick: () => {},
                  },
                  {
                    label: `Report ${friend.name} anyway`,
                    variant: 'danger',
                    onClick: () => triggerReport(true),
                  },
                ],
              },
            ],
          );
        } else {
          const gradeLoss = rand(10, 20);
          const tchLoss = rand(20, 35);
          const logLine = `I got caught trying to ${actionPhrase} with ${friend.name} and was sent to the principal’s office.`;

          onMutate(
            (draft) => {
              draft.grades = clamp(draft.grades - gradeLoss);
              draft.karma = clamp(draft.karma - 10);
              draft.happiness = clamp(draft.happiness - rand(8, 14));
              draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
              if (teacher) {
                const tch = draft.people.find((p) => p.id === teacher.id);
                if (tch) tch.rel = clamp(tch.rel - tchLoss);
              }
              addLog(draft, logLine, 'bad');
            },
            [
              {
                id: uid('pp_caught'),
                kicker: 'Busted!',
                title: 'Principal’s Office',
                tone: 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        }
      },
    },
  ];

  if (isCheat) {
    buttons.push({
      label: 'Help them study instead',
      variant: 'primary',
      onClick: () => {
        const passOdds = clamp(52 + s.smarts * 0.34, 42, 84) / 100;
        const passed = Math.random() < passOdds;
        const smartsGain = rand(4, 8);
        const relGain = passed ? rand(20, 30) : 5;
        const logLine = passed
          ? `Instead of letting ${friend.name} cheat, I helped ${pr.obj} study—and ${pr.sub} passed the ${subject} exam!`
          : `I helped ${friend.name} study for the ${subject} exam, but ${pr.sub} still failed it.`;

        onMutate(
          (draft) => {
            const f = ensureFriend(draft);
            draft.smarts = clamp(draft.smarts + (passed ? smartsGain : 2));
            draft.karma = clamp(draft.karma + 10);
            f.rel = clamp(f.rel + relGain);
            if (!passed) draft.happiness = clamp(draft.happiness - 5);
            addLog(draft, logLine, passed ? 'milestone' : 'normal');
          },
          [
            {
              id: uid('pp_study'),
              kicker: passed ? 'Great Tutor!' : 'Tough Break',
              title: passed ? 'They Passed!' : 'Still Failed',
              tone: passed ? 'good' : 'default',
              body: logLine,
              dismissibleBackdrop: true,
            },
          ],
        );
      },
    });
  }

  buttons.push(
    {
      label: 'Refuse',
      variant: 'secondary',
      onClick: () => {
        const respected = Math.random() < 0.16;
        const relLoss = respected ? 0 : rand(10, 20);
        const logLine = respected
          ? `I refused to ${actionPhrase} with ${friend.name}, and ${pr.sub} respected my boundary.`
          : `I refused to ${actionPhrase} with ${friend.name}.`;

        onMutate(
          (draft) => {
            const f = ensureFriend(draft);
            if (relLoss > 0) f.rel = clamp(f.rel - relLoss);
            draft.karma = clamp(draft.karma + 5);
            addLog(draft, logLine);
          },
          [
            {
              id: uid('pp_ref'),
              kicker: respected ? 'Respected' : 'Annoyed',
              title: 'Said No',
              tone: 'default',
              body: logLine,
              dismissibleBackdrop: true,
            },
          ],
        );
      },
    },
    {
      label: 'Report them',
      variant: 'secondary',
      onClick: () => triggerReport(false),
    },
  );

  return {
    id: uid('peer_pressure'),
    kicker: isCheat ? 'Exam Cheating' : 'Ditching Class',
    title: friend.name,
    body: isCheat
      ? `Your ${friend.role.toLowerCase()}, ${friend.name}, wants you to help ${pr.obj} cheat on today’s ${subject} exam.\n\nWhat will you do?`
      : `Your ${friend.role.toLowerCase()}, ${friend.name}, is trying to talk you into ditching class ${ditchSpot}.\n\nWhat will you do?`,
    buttons,
  };
}
