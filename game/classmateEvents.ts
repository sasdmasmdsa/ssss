import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, npcAgeOf, pick, pronounOf, rand, uid } from './utils';

interface ClassmateAntic {
  text: string;
  minAge: number;
  maxAge: number;
}

const CLASSMATE_ANTICS: ClassmateAntic[] = [
  { text: 'is throwing paper airplanes at the whiteboard', minAge: 6, maxAge: 18 },
  { text: 'is making loud fart noises during a quiet lesson', minAge: 6, maxAge: 16 },
  { text: 'is snoring dramatically with their head on the desk', minAge: 6, maxAge: 18 },
  { text: 'is mocking the teacher’s voice behind their back', minAge: 6, maxAge: 18 },
  { text: 'is flicking spitballs across the room', minAge: 6, maxAge: 17 },
  { text: 'is watching loud videos on their phone under the desk', minAge: 11, maxAge: 18 },
  { text: 'drew inappropriate doodles all over the chalkboard', minAge: 8, maxAge: 18 },
  { text: 'is doing exaggerated impressions of the principal mid-lecture', minAge: 7, maxAge: 18 },
  { text: 'is blasting music out of a speaker in their backpack', minAge: 11, maxAge: 18 },
  { text: 'is launching gummy bears across the room with a ruler', minAge: 6, maxAge: 16 },
  { text: 'knocked a stack of books off their desk and blamed a ghost', minAge: 6, maxAge: 15 },
  { text: 'climbed onto their chair to give an unprompted speech', minAge: 6, maxAge: 18 },
  { text: 'keeps flipping a water bottle loudly during silent reading', minAge: 7, maxAge: 18 },
  { text: 'makes fake crying noises whenever someone answers a question', minAge: 6, maxAge: 16 },
  { text: 'is passing insulting notes about the teacher around class', minAge: 8, maxAge: 18 },
  { text: 'pretended to faint right in the middle of a math problem', minAge: 6, maxAge: 18 },
];

interface AttackMove {
  label: string;
  power: 'high' | 'low';
}

const ATTACK_MOVES: AttackMove[] = [
  { label: 'Spinning back kick', power: 'high' },
  { label: 'Uppercut', power: 'high' },
  { label: 'Roundhouse kick', power: 'high' },
  { label: 'Headbutt', power: 'high' },
  { label: 'Haymaker', power: 'high' },
  { label: 'Flying knee', power: 'high' },
  { label: 'Punch', power: 'low' },
  { label: 'Two-hand shove', power: 'low' },
  { label: 'Slap', power: 'low' },
  { label: 'Pinch', power: 'low' },
  { label: 'Hair pull', power: 'low' },
];

interface BodyTarget {
  label: string;
  vital: boolean;
}

const BODY_TARGETS: BodyTarget[] = [
  { label: 'throat', vital: true },
  { label: 'skull', vital: true },
  { label: 'temple', vital: true },
  { label: 'groin', vital: true },
  { label: 'stomach', vital: false },
  { label: 'nose', vital: false },
  { label: 'jaw', vital: false },
  { label: 'cheek', vital: false },
  { label: 'shoulder', vital: false },
  { label: 'shin', vital: false },
];

const MINOR_INJURIES = [
  'a bruised nose',
  'a black eye',
  'a split lip',
  'a sore jaw',
  'a nasty welt on the cheek',
];

function getPopularity(s: CharacterState): number {
  return s.schoolPopularity ?? clamp(s.looks * 0.4 + s.happiness * 0.35 + 15, 15, 85);
}

/**
 * School-age interactive scenario (~28% per enrolled school year, ages 6–18).
 * Pulls a classmate from the roster (or spawns one) acting up in class.
 * Choices: Ignore, Laugh at antics, Report, Have a talk ("Their Receptiveness" meter), Assault (fatal risk).
 */
export function rollClassmateActingUpPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'primary' || s.education?.stage === 'secondary';
  if (!inSchool || s.age < 6 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.28) return null;

  const eligibleAntics = CLASSMATE_ANTICS.filter(
    (a) => s.age >= a.minAge && s.age <= a.maxAge,
  );
  if (!eligibleAntics.length) return null;

  const livingClassmates = s.people.filter((p) => p.diedAt == null && p.role === 'Classmate');
  const existingTarget = livingClassmates.length > 0 ? pick(livingClassmates) : null;
  const spawnedGender: Gender = Math.random() < 0.5 ? 'M' : 'F';
  const target: NPC =
    existingTarget ??
    createNpc({
      name: `${pick(FIRST_NAMES[spawnedGender])} ${pick(LAST_NAMES)}`,
      role: 'Classmate',
      gender: spawnedGender,
      rel: rand(35, 65),
      ageOffset: rand(-1, 1),
    });
  const isNewNpc = !existingTarget;
  const pr = pronounOf(target.gender);

  const teacher =
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty' && /teacher/i.test(p.jobTitle ?? '')) ??
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ??
    null;

  const antic = pick(eligibleAntics).text;

  // Ensure the spawned classmate exists in roster only if the player interacts meaningfully
  const ensureTargetInDraft = (draft: CharacterState): NPC => {
    let found = draft.people.find((p) => p.id === target.id);
    if (!found && isNewNpc) {
      found = structuredClone(target);
      draft.people.push(found);
    }
    return found ?? target;
  };

  const getTeacherInDraft = (draft: CharacterState): NPC | undefined =>
    teacher ? draft.people.find((p) => p.id === teacher.id) : undefined;

  const launchAssault = () => {
    const assaultPopup: PopupRequest = {
      id: uid('cm_atk'),
      kicker: 'Attack!',
      title: `Assault ${target.name}`,
      tone: 'bad',
      body: 'Choose your attack move and target area.',
      select: {
        label: 'Attack move',
        defaultValue: ATTACK_MOVES[0].label,
        options: ATTACK_MOVES.map((m) => ({ value: m.label, label: m.label })),
        extraSelect: {
          label: 'Target',
          defaultValue: BODY_TARGETS[0].label,
          options: BODY_TARGETS.map((t) => ({ value: t.label, label: t.label })),
        },
        actionLabel: 'Strike!',
        onConfirm: (moveLabel, targetLabel) => {
          const move = ATTACK_MOVES.find((m) => m.label === moveLabel) ?? ATTACK_MOVES[0];
          const spot = BODY_TARGETS.find((t) => t.label === targetLabel) ?? BODY_TARGETS[0];

          // Fatal assault roll: high-power move + vital target => ~12-15% lethal chance
          const fatalOdds =
            move.power === 'high' && spot.vital
              ? 0.14
              : spot.vital
                ? 0.04
                : 0;
          const isFatal = Math.random() < fatalOdds;

          if (isFatal) {
            const parentsWealthy = s.people.some(
              (p) => (p.role === 'Mother' || p.role === 'Father') && p.diedAt == null && p.stats.Money >= 75,
            );
            const acquitOdds = clamp(
              (parentsWealthy ? 9 : 4) + (s.karma >= 70 ? 4 : 0),
              5,
              12,
            ) / 100;
            const acquitted = Math.random() < acquitOdds;
            const sentence = rand(3, 10);
            const targetAge = npcAgeOf(target, s.age);

            sfx.cops(s.muted);

            const nextPops: PopupRequest[] = acquitted
              ? [
                  {
                    id: uid('cm_fatal_acq'),
                    kicker: 'Fatal Assault',
                    title: 'Juvenile Court Verdict',
                    tone: 'bad',
                    body: `Your ${move.label.toLowerCase()} to ${target.name}’s ${spot.label} was fatal.\n\nPolice arrested you for manslaughter, but thanks to strong legal representation you were acquitted in juvenile court. You were expelled from school.`,
                  },
                ]
              : [
                  {
                    id: uid('cm_fatal_jail'),
                    kicker: 'Arrested!',
                    title: s.age < 18 ? 'Sent to Juvenile Detention' : 'Sent to Prison',
                    tone: 'bad',
                    body: `Your ${move.label.toLowerCase()} to ${target.name}’s ${spot.label} killed ${pr.obj}!\n\nYou were arrested for manslaughter and sentenced to ${sentence} years${s.age < 18 ? ' in juvenile detention' : ' in prison'}.`,
                  },
                ];

            onMutate((draft) => {
              const t = ensureTargetInDraft(draft);
              t.formerRole = 'Classmate';
              t.role = 'Late';
              t.diedAt = draft.age;
              t.diedAge = targetAge;
              draft.karma = clamp(draft.karma - (acquitted ? 20 : 30));
              draft.happiness = clamp(draft.happiness - (acquitted ? 18 : 35));
              draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 3;
              if (draft.education?.stage === 'secondary' || !acquitted) {
                draft.education = null;
                if (draft.age >= 12) draft.droppedOut = true;
              }
              if (acquitted) {
                addLog(
                  draft,
                  `I killed my classmate ${target.name} with a ${move.label.toLowerCase()} to the ${spot.label} after ${pr.sub} acted up in class. I was acquitted in court, but expelled from school.`,
                  'bad',
                );
              } else {
                draft.criminalRecord += 1;
                draft.jailYears = sentence;
                addLog(
                  draft,
                  `A fatal assault on my classmate ${target.name} (${move.label.toLowerCase()} to the ${spot.label}) killed ${pr.obj}! I was arrested for manslaughter and sentenced to ${sentence} years.`,
                  'bad',
                );
              }
            }, nextPops);
            return;
          }

          // Non-lethal fight resolution
          const missedOrCountered = Math.random() < 0.13;
          const playerDmg = rand(10, 25);
          const damageDealt =
            move.power === 'high'
              ? spot.vital
                ? rand(45, 62)
                : rand(32, 50)
              : spot.vital
                ? rand(28, 44)
                : rand(20, 36);

          const postRoll = Math.random();
          const lowKarmaBonus = s.karma < 35 ? 0.1 : 0;
          const strikeBonus = Math.min(0.18, (s.schoolStrikes ?? 0) * 0.06);
          const suspendExpelCutoff = clamp((0.25 + lowKarmaBonus + strikeBonus) * 100, 20, 50) / 100;
          const gotAway = postRoll < 0.2;
          const suspendedOrExpelled = !gotAway && postRoll >= 1 - suspendExpelCutoff;
          const isExpelled =
            suspendedOrExpelled &&
            s.age >= 12 &&
            Math.random() < (s.karma < 35 || (s.schoolStrikes ?? 0) >= 2 ? 0.55 : 0.28);
          const suspendDays = rand(2, 5);
          const teacherPenalty = rand(10, 18);

          const nextPops: PopupRequest[] = [
            missedOrCountered
              ? {
                  id: uid('cm_miss'),
                  kicker: 'Counter-Attack',
                  title: 'You Missed!',
                  tone: 'bad',
                  body: `You swung a ${move.label.toLowerCase()} at ${target.name}, but ${pr.sub} dodged and hit you back (-${playerDmg} Health).`,
                  dismissibleBackdrop: true,
                }
              : {
                  id: uid('cm_hit'),
                  kicker: 'Assault',
                  title: `Hit ${target.name}!`,
                  tone: 'bad',
                  body: `You landed a ${move.label.toLowerCase()} on ${target.name}’s ${spot.label}, dealing ${damageDealt}% damage.`,
                  meters: [{ label: 'Damage Dealt', value: damageDealt, tone: 'bad' }],
                  dismissibleBackdrop: true,
                },
          ];

          if (!gotAway) {
            if (isExpelled) {
              nextPops.push({
                id: uid('cm_exp'),
                kicker: 'Principal’s Office',
                title: 'Expelled!',
                tone: 'bad',
                body: `The principal expelled you from school for assaulting ${target.name} in class.`,
              });
            } else if (suspendedOrExpelled) {
              nextPops.push({
                id: uid('cm_sus'),
                kicker: 'Principal’s Office',
                title: `Suspended (${suspendDays} days)`,
                tone: 'bad',
                body: `The principal suspended you for ${suspendDays} days after fighting ${target.name}.`,
              });
            } else {
              nextPops.push({
                id: uid('cm_det'),
                kicker: 'Principal’s Office',
                title: 'Detention',
                tone: 'bad',
                body: `You were sent to the principal’s office and given detention for fighting ${target.name}.`,
              });
            }
          }

          if (missedOrCountered) sfx.damage(s.gender, s.muted);

          onMutate((draft) => {
            const t = ensureTargetInDraft(draft);
            t.rel = clamp(t.rel - rand(25, 45));
            draft.karma = clamp(draft.karma - 6);
            if (missedOrCountered) {
              draft.health = clamp(draft.health - playerDmg);
              draft.happiness = clamp(draft.happiness - rand(6, 12));
              addLog(
                draft,
                `I tried to assault my classmate ${target.name} for acting up, but ${pr.sub} fought back (-${playerDmg} Health).`,
                'bad',
              );
            } else {
              draft.happiness = clamp(draft.happiness + rand(2, 6));
              addLog(
                draft,
                `I assaulted my classmate ${target.name} with a ${move.label.toLowerCase()} to the ${spot.label} (${damageDealt}% damage).`,
                'bad',
              );
            }

            if (!gotAway) {
              const tch = getTeacherInDraft(draft);
              if (tch) tch.rel = clamp(tch.rel - teacherPenalty);
              draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
              if (isExpelled) {
                draft.happiness = clamp(draft.happiness - 18);
                draft.karma = clamp(draft.karma - 10);
                if (draft.education?.stage === 'secondary') {
                  draft.education = null;
                  draft.droppedOut = true;
                }
                addLog(draft, `I was EXPELLED from school for assaulting ${target.name}!`, 'bad');
              } else if (suspendedOrExpelled) {
                draft.happiness = clamp(draft.happiness - 10);
                addLog(
                  draft,
                  `I was suspended for ${suspendDays} days for fighting ${target.name} in class.`,
                  'bad',
                );
              } else {
                draft.happiness = clamp(draft.happiness - 6);
                addLog(draft, `I got detention for fighting ${target.name} in class.`, 'bad');
              }
            } else {
              addLog(draft, `Somehow no teacher noticed me fighting ${target.name}.`);
            }
          }, nextPops);
        },
      },
    };
    onMutate(() => {}, [assaultPopup]);
  };

  return {
    id: uid('cm_act'),
    kicker: 'Classroom Antics',
    title: target.name,
    tone: 'bad',
    body: `Your classmate, ${target.name}, ${antic}.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () => {
          // 100% neutral — bypasses all stat checks and changes
        },
      },
      {
        label: 'Laugh at their antics',
        variant: 'primary',
        onClick: () => {
          const teacherRel = teacher?.rel ?? 60;
          const caughtBase = 0.28 + (s.karma < 40 ? 0.06 : 0) + (teacherRel < 40 ? 0.06 : 0) - (teacherRel > 75 ? 0.06 : 0);
          const caught = Math.random() < Math.min(0.38, Math.max(0.22, caughtBase));
          const detention = caught && Math.random() < 0.26;
          const relGain = rand(10, 20);
          const popGain = rand(2, 5);
          const tchDrop = detention ? rand(10, 18) : rand(5, 10);

          const nextPops: PopupRequest[] = caught
            ? [
                {
                  id: uid('cm_laugh_bad'),
                  kicker: detention ? 'Detention' : 'Caught!',
                  title: detention ? 'Given Detention' : 'Teacher Warning',
                  tone: 'bad',
                  body: detention
                    ? `The teacher caught you encouraging ${target.name} and gave you detention!`
                    : `The teacher scolded you for encouraging ${target.name}’s disruptive behavior.`,
                  dismissibleBackdrop: true,
                },
              ]
            : [
                {
                  id: uid('cm_laugh_ok'),
                  kicker: 'Class Clown',
                  title: 'Good Laugh',
                  tone: 'good',
                  body: `You cracked up at ${target.name}’s antics without the teacher noticing!`,
                  dismissibleBackdrop: true,
                },
              ];

          onMutate((draft) => {
            const t = ensureTargetInDraft(draft);
            t.rel = clamp(t.rel + relGain);
            draft.schoolPopularity = clamp(getPopularity(draft) + popGain);
            if (caught) {
              const tch = getTeacherInDraft(draft);
              if (tch) tch.rel = clamp(tch.rel - tchDrop);
              draft.karma = clamp(draft.karma - (detention ? 8 : 3));
              if (detention) {
                draft.happiness = clamp(draft.happiness - 6);
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
                addLog(
                  draft,
                  `I laughed at ${target.name} acting up in class and got detention for encouraging ${pr.obj}.`,
                  'bad',
                );
              } else {
                addLog(
                  draft,
                  `I laughed at ${target.name}’s antics and the teacher warned me to quiet down.`,
                  'bad',
                );
              }
            } else {
              draft.happiness = clamp(draft.happiness + rand(4, 8));
              addLog(draft, `I laughed at ${target.name} acting up in class. (+Popularity, +Classmate Relationship)`);
            }
          }, nextPops);
        },
      },
      {
        label: 'Report them',
        variant: 'primary',
        onClick: () => {
          const teacherBacked = Math.random() < 0.75;
          const tchGain = rand(5, 15);
          const karmaGain = rand(5, 10);
          const popLoss = rand(5, 15);
          const cmLoss = rand(30, 60);
          const retaliatePhysically = !teacherBacked && Math.random() < 0.5;
          const dmg = rand(5, 15);
          const happyLoss = rand(5, 12);

          const nextPops: PopupRequest[] = teacherBacked
            ? [
                {
                  id: uid('cm_rep_ok'),
                  kicker: 'Reported',
                  title: 'Classmate Punished',
                  tone: 'good',
                  body: `The teacher sent ${target.name} to the principal’s office. Your teacher appreciated it, though your classmates called you a snitch.`,
                  dismissibleBackdrop: true,
                },
              ]
            : [
                {
                  id: uid('cm_rep_bad'),
                  kicker: retaliatePhysically ? 'Retaliation' : 'Ignored',
                  title: retaliatePhysically ? 'Payback!' : 'Brushed Off',
                  tone: 'bad',
                  body: retaliatePhysically
                    ? `The teacher ignored your report, and ${target.name} shoved you after class (-${dmg} Health).`
                    : `The teacher brushed off your report, and ${target.name} mocked you for trying to snitch.`,
                  dismissibleBackdrop: true,
                },
              ];

          if (retaliatePhysically) sfx.damage(s.gender, s.muted);

          onMutate((draft) => {
            const t = ensureTargetInDraft(draft);
            const tch = getTeacherInDraft(draft);
            if (teacherBacked) {
              if (tch) tch.rel = clamp(tch.rel + tchGain);
              draft.karma = clamp(draft.karma + karmaGain);
              draft.schoolPopularity = clamp(getPopularity(draft) - popLoss);
              t.rel = clamp(t.rel - cmLoss);
              addLog(
                draft,
                `I reported ${target.name} for acting up in class. The teacher punished ${pr.obj}, but my popularity dropped.`,
              );
            } else {
              t.rel = clamp(t.rel - rand(15, 30));
              if (retaliatePhysically) {
                draft.health = clamp(draft.health - dmg);
                draft.happiness = clamp(draft.happiness - 6);
                addLog(
                  draft,
                  `The teacher ignored my report on ${target.name}, and ${pr.sub} retaliated by attacking me (-${dmg} Health).`,
                  'bad',
                );
              } else {
                draft.happiness = clamp(draft.happiness - happyLoss);
                addLog(
                  draft,
                  `The teacher brushed off my report on ${target.name}, and ${pr.sub} insulted me later.`,
                  'bad',
                );
              }
            }
          }, nextPops);
        },
      },
      {
        label: 'Have a talk with them',
        variant: 'primary',
        onClick: () => {
          // Weighted receptiveness roll (0–100) calibrated around ~35% High / ~40% Med / ~25% Low
          const pop = getPopularity(s);
          const base =
            48 +
            (s.looks - 50) * 0.22 +
            (pop - 50) * 0.25 +
            (target.rel - 50) * 0.35 -
            (target.stats.Craziness - 50) * 0.3;
          const receptiveness = clamp(base + rand(-28, 28), 0, 100);
          const tier: 'high' | 'med' | 'low' =
            receptiveness >= 65 ? 'high' : receptiveness >= 30 ? 'med' : 'low';
          const tone: 'good' | 'warn' | 'bad' =
            tier === 'high' ? 'good' : tier === 'med' ? 'warn' : 'bad';

          const intermediatePopup: PopupRequest = {
            id: uid('cm_talk_meter'),
            kicker: 'Have a Talk',
            title: `Talking to ${target.name}`,
            tone: tier === 'high' ? 'good' : tier === 'low' ? 'bad' : 'default',
            body: `You pulled ${target.name} aside to ask ${pr.obj} to stop acting up in class.`,
            meters: [{ label: 'Their Receptiveness', value: receptiveness, tone }],
            buttons: [
              {
                label: 'See reaction',
                variant: 'primary',
                onClick: () => {
                  if (tier === 'high') {
                    const likedYou = Math.random() < 0.4;
                    const smartsGain = rand(4, 8);
                    const relGain = rand(15, 30);
                    const happyGain = rand(5, 9);
                    onMutate(
                      (draft) => {
                        const t = ensureTargetInDraft(draft);
                        draft.smarts = clamp(draft.smarts + smartsGain);
                        draft.karma = clamp(draft.karma + rand(5, 9));
                        draft.happiness = clamp(draft.happiness + happyGain);
                        t.rel = clamp(t.rel + relGain);
                        addLog(
                          draft,
                          likedYou
                            ? `I talked to ${target.name} about acting up, and ${pr.sub} said ${pr.sub} actually likes me! (+Smarts, +Relationship)`
                            : `I talked to ${target.name}, and ${pr.sub} apologized and calmed down. (+Smarts, +Relationship)`,
                          'milestone',
                        );
                      },
                      [
                        {
                          id: uid('cm_talk_hi'),
                          kicker: 'Receptive',
                          title: likedYou ? 'They Like You!' : 'Apology Accepted',
                          tone: 'good',
                          body: likedYou
                            ? `${target.name} smiled, admitted ${pr.sub} likes you, and promised to behave. (+${smartsGain} Smarts)`
                            : `${target.name} apologized for disrupting class and thanked you for being real with ${pr.obj}. (+${smartsGain} Smarts)`,
                          dismissibleBackdrop: true,
                        },
                      ],
                    );
                  } else if (tier === 'med') {
                    const happyLoss = rand(5, 10);
                    const relLoss = rand(10, 20);
                    onMutate(
                      (draft) => {
                        const t = ensureTargetInDraft(draft);
                        draft.happiness = clamp(draft.happiness - happyLoss);
                        t.rel = clamp(t.rel - relLoss);
                        addLog(
                          draft,
                          `I tried talking to ${target.name} about acting up, but ${pr.sub} brushed me off and insulted me.`,
                          'bad',
                        );
                      },
                      [
                        {
                          id: uid('cm_talk_mid'),
                          kicker: 'Brushed Off',
                          title: 'Insulted!',
                          tone: 'bad',
                          body: `${target.name} rolled ${pr.pos} eyes, told you to mind your own business, and insulted you.`,
                          dismissibleBackdrop: true,
                        },
                      ],
                    );
                  } else {
                    const dmg = rand(10, 30);
                    const injury = pick(MINOR_INJURIES);
                    sfx.damage(s.gender, s.muted);
                    onMutate(
                      (draft) => {
                        const t = ensureTargetInDraft(draft);
                        draft.health = clamp(draft.health - dmg);
                        draft.happiness = clamp(draft.happiness - rand(8, 14));
                        t.rel = clamp(t.rel - rand(20, 35));
                        addLog(
                          draft,
                          `I tried talking to ${target.name}, and ${pr.sub} snapped and assaulted me — leaving me with ${injury} (-${dmg} Health)!`,
                          'bad',
                        );
                      },
                      [
                        {
                          id: uid('cm_talk_lo'),
                          kicker: 'Snapped!',
                          title: 'Assaulted!',
                          tone: 'bad',
                          body: `${target.name} lost ${pr.pos} temper and attacked you on the spot, giving you ${injury} (-${dmg} Health).`,
                          dismissibleBackdrop: true,
                        },
                      ],
                    );
                  }
                },
              },
            ],
          };

          onMutate(() => {}, [intermediatePopup]);
        },
      },
      {
        label: 'Assault them',
        variant: 'danger',
        onClick: launchAssault,
      },
    ],
  };
}
