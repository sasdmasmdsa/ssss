import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

function getPopularity(s: CharacterState): number {
  return s.schoolPopularity ?? clamp(s.looks * 0.4 + s.happiness * 0.35 + 15, 15, 85);
}

function markSeen(draft: CharacterState, key: string) {
  if (!draft.seenEvents) draft.seenEvents = [];
  if (!draft.seenEvents.includes(key)) draft.seenEvents.push(key);
}

function schoolName(s: CharacterState): string {
  if (s.education?.stage === 'primary') return 'elementary school';
  if (s.education?.stage === 'secondary') return 'high school';
  if (s.education?.stage === 'university') return 'university';
  if (s.education?.stage === 'grad') return 'graduate school';
  return 'school';
}

const SNITCH_TAGLINES = [
  'Out of my hands now',
  'Report: Filed',
  'Snitch',
  'Someone’s getting in trouble',
];

const PLAY_RENDITIONS = [
  'The Nutcracker Prince',
  'Romeo and Juliet',
  'The Wizard of Oz',
  'Alice in Wonderland',
  'A Midsummer Night’s Dream',
  'Peter Pan',
  'The Lion King Jr.',
  'Annie',
];

const JUUL_FLAVORS = [
  'grape',
  'mango',
  'cool mint',
  'cucumber',
  'blue razz',
  'cotton candy',
  'watermelon ice',
];

const EXAM_SUBJECTS = [
  'Biology',
  'Algebra',
  'World History',
  'Chemistry',
  'Physics',
  'English Literature',
  'Geography',
  'Calculus',
];

const LOCKER_ROOM_DESCRIPTORS = [
  'I’m amazingly average!',
  'I’m surprisingly impressive!',
  'I’m delightfully modest.',
  'I’m practically microscopic...',
  'I’m built like a thoroughbred!',
  'I’m comfortably middle-of-the-pack.',
];

/* ============================================================================
 * 1. CLUB / TEAM LEADERSHIP PROMOTION (Year 2+ in club/sport, ages 12–18)
 * ============================================================================ */
export function rollClubPromotionPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'secondary' || s.education?.stage === 'university';
  if (!inSchool || !s.education?.clubs?.length || s.age < 12 || s.jailYears > 0) return null;

  const eligible = s.education.clubs.filter(
    (c) => !s.seenEvents?.includes(`club_lead:${c}`),
  );
  if (!eligible.length) return null;

  const odds = clamp(25 + (s.grades >= 70 ? 8 : 0) + (getPopularity(s) >= 65 ? 8 : 0), 25, 42) / 100;
  if (Math.random() > odds) return null;

  const club = pick(eligible);
  const isSport = /team|track|cross country|wrestling|swimming|tennis|soccer|basketball|baseball|volleyball|lacrosse|gymnastics/i.test(club);
  const status = isSport ? 'Captain' : 'President';
  const sch = schoolName(s);
  const nominator = isSport
    ? `Your teammates on the ${club} at your ${sch} have nominated you`
    : `Your fellow members of the ${club} at your ${sch} have nominated you`;

  return {
    id: uid('club_promo'),
    kicker: club,
    title: `Become ${status}?`,
    tone: 'good',
    body: `${nominator} to become ${status} of the ${isSport ? 'team' : 'club'}.\n\nWhat will you do?`,
    buttons: [
      {
        label: `Agree to become ${status}`,
        variant: 'primary',
        onClick: () => {
          const logLine = `I have become ${status} of the ${club} at my ${sch}.`;
          onMutate(
            (draft) => {
              markSeen(draft, `club_lead:${club}`);
              draft.schoolPopularity = clamp(getPopularity(draft) + rand(10, 20));
              draft.happiness = clamp(draft.happiness + rand(10, 15));
              addLog(draft, `🏅 ${logLine}`, 'milestone');
            },
            [
              {
                id: uid('cp_yes'),
                kicker: 'Promoted!',
                title: `${club} ${status}`,
                tone: 'award',
                body: logLine,
                dismissLabel: 'Trying something new',
              },
            ],
          );
        },
      },
      {
        label: 'Turn it down',
        variant: 'secondary',
        onClick: () => {
          const logLine = `I turned down an opportunity to become ${status} of the ${club} at my ${sch}.`;
          onMutate(
            (draft) => {
              markSeen(draft, `club_lead:${club}`);
              draft.schoolPopularity = clamp(getPopularity(draft) - rand(2, 5));
              addLog(draft, logLine);
            },
            [
              {
                id: uid('cp_no'),
                kicker: 'Declined',
                title: 'Regular Member',
                tone: 'default',
                body: logLine,
                dismissLabel: 'Oh, okay, cool',
              },
            ],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 2. CASTING CALL 🎭 (School play audition, ages 6–15)
 * ============================================================================ */
export function rollCastingCallPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'primary' || s.education?.stage === 'secondary';
  if (!inSchool || s.age < 6 || s.age > 15 || s.jailYears > 0) return null;
  if (Math.random() > 0.13) return null;

  const play = pick(PLAY_RENDITIONS);
  const sch = schoolName(s);
  const actingBonus = s.specialTalent === 'Acting' ? 18 : 0;

  return {
    id: uid('cast_call'),
    kicker: 'Casting Call 🎭',
    title: play,
    body: `Your ${sch} is putting on a rendition of “${play}” and there is an open casting call for the production.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Audition for the lead role',
        variant: 'primary',
        onClick: () => {
          const odds = clamp(36 + s.talent * 0.25 + s.looks * 0.12 + actingBonus, 35, 82) / 100;
          const won = Math.random() < odds;
          const logLine = won
            ? `I auditioned and was given the lead role in my school’s performance of “${play}”.`
            : `I auditioned for the lead role in “${play}”, but was cut and given a tiny background part.`;
          onMutate(
            (draft) => {
              if (won) {
                draft.smarts = clamp(draft.smarts + 4);
                draft.talent = clamp(draft.talent + rand(4, 8));
                draft.happiness = clamp(draft.happiness + rand(10, 15));
                draft.schoolPopularity = clamp(getPopularity(draft) + rand(5, 10));
                addLog(draft, `🎭 ${logLine}`, 'milestone');
              } else {
                draft.happiness = clamp(draft.happiness - rand(5, 10));
                addLog(draft, logLine, 'bad');
              }
            },
            [
              {
                id: uid('cc_lead'),
                kicker: won ? 'Star of the Show!' : 'Not Cast',
                title: won ? 'Lead Role!' : 'Tough Audition',
                tone: won ? 'good' : 'bad',
                body: logLine,
                dismissLabel: won ? 'Dream come true' : 'Whatever',
              },
            ],
          );
        },
      },
      {
        label: 'Audition for a supporting role',
        variant: 'primary',
        onClick: () => {
          const won = Math.random() < 0.78;
          const logLine = won
            ? `I auditioned and landed a supporting role in “${play}”.`
            : `I tried out for a supporting role in “${play}”, but didn’t get cast.`;
          onMutate(
            (draft) => {
              if (won) {
                draft.happiness = clamp(draft.happiness + rand(5, 8));
                draft.smarts = clamp(draft.smarts + 2);
                draft.talent = clamp(draft.talent + 3);
                addLog(draft, `🎭 ${logLine}`);
              } else {
                draft.happiness = clamp(draft.happiness - 4);
                addLog(draft, logLine);
              }
            },
            [
              {
                id: uid('cc_sup'),
                kicker: won ? 'Cast!' : 'Passed Over',
                title: won ? 'Supporting Role' : 'No Part',
                tone: won ? 'good' : 'default',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Audition for stage crew',
        variant: 'secondary',
        onClick: () => {
          const logLine = `I joined the stage crew for my school’s production of “${play}”.`;
          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness + 4);
              addLog(draft, logLine);
            },
            [
              {
                id: uid('cc_crew'),
                kicker: 'Backstage',
                title: 'Stage Crew',
                tone: 'good',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'I’m not interested',
        variant: 'secondary',
        onClick: () => {
          onMutate((draft) => {
            addLog(draft, `I showed no interest in my school’s production of “${play}”.`);
          });
        },
      },
    ],
  };
}

/* ============================================================================
 * 3. SNEEZE 🤧 (Group project presentation, ages 7–17)
 * ============================================================================ */
export function rollSneezePopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'primary' || s.education?.stage === 'secondary';
  if (!inSchool || s.age < 7 || s.age > 17 || s.jailYears > 0) return null;
  if (Math.random() > 0.13) return null;

  const classmates = s.people.filter((p) => p.diedAt == null && p.role === 'Classmate');
  const mate = classmates.length > 0 ? pick(classmates) : null;
  const mateName = mate?.name ?? 'a groupmate';

  return {
    id: uid('sneeze'),
    kicker: 'Presentation 🤧',
    title: 'Hand Full of Snot!',
    body: 'While presenting your portion of a group project, you sneezed and covered it with your hand. Now your hand is full of snot.\n\nWhat will you do?',
    buttons: [
      {
        label: 'Stop presenting and look for tissues',
        variant: 'primary',
        onClick: () => {
          const logLine = 'I sneezed during a school presentation and stopped to grab tissues.';
          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness - rand(2, 4));
              addLog(draft, logLine);
            },
            [
              {
                id: uid('snz_tis'),
                kicker: 'Polite',
                title: 'Bless You!',
                tone: 'default',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Wipe it on a groupmate’s back',
        variant: 'danger',
        onClick: () => {
          const caught = Math.random() < 0.55;
          const slapped = caught && Math.random() < 0.45;
          const dmg = rand(6, 12);
          if (slapped) sfx.damage(s.gender, s.muted);
          const logLine = caught
            ? `I wiped a handful of snot on ${mateName}’s back during a presentation, and they caught me${slapped ? ` and slapped me (-${dmg} Health)!` : '!'}`
            : `I secretly wiped a handful of snot onto ${mateName}’s back during our presentation and got away with it!`;
          onMutate(
            (draft) => {
              if (caught) {
                draft.schoolPopularity = clamp(getPopularity(draft) - 15);
                draft.happiness = clamp(draft.happiness - 10);
                if (slapped) draft.health = clamp(draft.health - dmg);
                if (mate) {
                  const m = draft.people.find((p) => p.id === mate.id);
                  if (m) m.rel = clamp(m.rel - rand(40, 60));
                }
                addLog(draft, logLine, 'bad');
              } else {
                draft.happiness = clamp(draft.happiness + 5);
                draft.karma = clamp(draft.karma - 10);
                addLog(draft, logLine);
              }
            },
            [
              {
                id: uid('snz_wipe'),
                kicker: caught ? 'Caught Red-Handed!' : 'Gross Genius',
                title: caught ? 'So Embarrassing!' : 'Got Away With It',
                tone: caught ? 'bad' : 'default',
                body: logLine,
                dismissLabel: caught ? 'Humiliated' : 'Good times',
              },
            ],
          );
        },
      },
      {
        label: 'Excuse myself to the bathroom',
        variant: 'primary',
        onClick: () => {
          const logLine = 'I excused myself to the bathroom after sneezing during a school presentation.';
          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness - 2);
              addLog(draft, logLine);
            },
            [
              {
                id: uid('snz_bath'),
                kicker: 'Handled',
                title: 'All Clean',
                tone: 'default',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Leave it in my hand, for now',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I kept holding a handful of snot through the rest of my school presentation. Everyone noticed.';
          onMutate(
            (draft) => {
              draft.schoolPopularity = clamp(getPopularity(draft) - rand(5, 10));
              draft.looks = clamp(draft.looks - 4);
              draft.happiness = clamp(draft.happiness - 6);
              addLog(draft, logLine, 'bad');
            },
            [
              {
                id: uid('snz_hold'),
                kicker: 'Ew!',
                title: 'Grossed Everyone Out',
                tone: 'bad',
                body: logLine,
                dismissLabel: 'Humiliated',
              },
            ],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 4. INSTRUMENTS 🎶 (Music class tryout, ages 6–13)
 * ============================================================================ */
export function rollInstrumentsPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'primary' || s.education?.stage === 'secondary';
  if (!inSchool || s.age < 6 || s.age > 13 || s.jailYears > 0) return null;
  if (Math.random() > 0.14) return null;

  const pickInst = (label: string, logLine: string, happy: number, smarts: number, tone: 'good' | 'default') => ({
    label,
    variant: 'primary' as const,
    onClick: () => {
      onMutate(
        (draft) => {
          draft.happiness = clamp(draft.happiness + happy);
          if (smarts > 0) draft.smarts = clamp(draft.smarts + smarts);
          if (draft.specialTalent === 'Music') draft.talent = clamp(draft.talent + 2);
          addLog(draft, `🎶 ${logLine}`);
        },
        [
          {
            id: uid('inst_res'),
            kicker: 'Music Class',
            title: label,
            tone,
            body: logLine,
            dismissibleBackdrop: true,
          },
        ],
      );
    },
  });

  return {
    id: uid('instruments'),
    kicker: 'Music Class 🎶',
    title: 'Pick an Instrument',
    body: 'You are in music class at school and have an opportunity to try a new instrument.\n\nWhich will you choose?',
    buttons: [
      pickInst('Saxophone', 'I got funky when I played the saxophone in music class.', rand(6, 10), 2, 'good'),
      pickInst('Violin', 'I went pizzicato when I played a violin in music class.', rand(5, 9), 4, 'good'),
      pickInst('Drums', 'I rocked out when I played the drums in music class.', rand(7, 10), 2, 'good'),
      pickInst('Triangle', 'I learned just how boring the triangle is when I played it in music class.', -rand(2, 4), 0, 'default'),
    ],
  };
}

/* ============================================================================
 * 5. DISTRACTION 💬 (Chatty friend during essay instructions, ages 11–18)
 * ============================================================================ */
export function rollDistractionPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'secondary' || (s.education?.stage === 'primary' && s.age >= 11);
  if (!inSchool || s.age < 11 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.16) return null;

  const pct = pick([15, 20, 25, 30, 35, 40]);
  const peers = s.people.filter((p) => p.diedAt == null && (p.role === 'Friend' || p.role === 'Classmate'));
  const existing = peers.length > 0 ? pick(peers) : null;
  const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
  const friend: NPC =
    existing ??
    createNpc({
      name: `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`,
      role: 'Friend',
      gender: g,
      rel: rand(45, 72),
      ageOffset: rand(-1, 1),
    });
  const isNew = !existing;
  const ensureFriend = (draft: CharacterState): NPC => {
    let found = draft.people.find((p) => p.id === friend.id);
    if (!found && isNew) {
      found = structuredClone(friend);
      draft.people.push(found);
    }
    return found ?? friend;
  };

  return {
    id: uid('distract'),
    kicker: 'Classroom 💬',
    title: 'Chatty Friend',
    body: `Your teacher is giving instructions for a big essay worth ${pct}% of your final grade, but your friend, ${friend.name}, keeps running their mouth to you.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Move desks',
        variant: 'primary',
        onClick: () => {
          const logLine = `I moved desks to get away from my chatty friend, ${friend.name}.`;
          onMutate(
            (draft) => {
              draft.grades = clamp(draft.grades + rand(2, 5));
              ensureFriend(draft).rel = clamp(ensureFriend(draft).rel - rand(5, 10));
              addLog(draft, logLine);
            },
            [{ id: uid('dst_mv'), kicker: 'Focused', title: 'Heard Everything', tone: 'good', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Tune them out',
        variant: 'primary',
        onClick: () => {
          const logLine = `I tuned out ${friend.name} and caught all the instructions for the ${pct}% essay.`;
          onMutate(
            (draft) => {
              draft.grades = clamp(draft.grades + rand(2, 4));
              ensureFriend(draft).rel = clamp(ensureFriend(draft).rel - rand(3, 6));
              addLog(draft, logLine);
            },
            [{ id: uid('dst_to'), kicker: 'Focused', title: 'Grade Protected', tone: 'good', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Listen to their stories',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I screwed up an assignment at school after missing the instructions.';
          onMutate(
            (draft) => {
              ensureFriend(draft).rel = clamp(ensureFriend(draft).rel + rand(15, 25));
              draft.happiness = clamp(draft.happiness + 5);
              draft.grades = clamp(draft.grades - rand(10, 15));
              addLog(draft, logLine, 'bad');
            },
            [{ id: uid('dst_ls'), kicker: 'Uh Oh', title: 'Missed Instructions', tone: 'bad', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Ask them to shut up',
        variant: 'danger',
        onClick: () => {
          const agreed = Math.random() < 0.55;
          const logLine = `I begged my chatty friend, ${friend.name}, to shut up. They ${agreed ? 'agreed' : 'refused'} to stop talking!`;
          onMutate(
            (draft) => {
              const f = ensureFriend(draft);
              f.rel = clamp(f.rel - (agreed ? rand(5, 10) : rand(15, 25)));
              if (!agreed) draft.happiness = clamp(draft.happiness - 5);
              addLog(draft, logLine, agreed ? 'normal' : 'bad');
            },
            [{ id: uid('dst_su'), kicker: agreed ? 'Quiet!' : 'Snapped Back', title: agreed ? 'Peace & Quiet' : 'No Luck', tone: agreed ? 'default' : 'bad', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 6. POTTY FLAVORS 🚻 (Bathroom JUUL offer, ages 12–17)
 * ============================================================================ */
export function rollPottyFlavorsPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'secondary' || (s.education?.stage === 'primary' && s.age >= 12);
  if (!inSchool || s.age < 12 || s.age > 17 || s.jailYears > 0) return null;
  if (Math.random() > 0.14) return null;

  const flavor = pick(JUUL_FLAVORS);
  const teacher = s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ?? null;

  return {
    id: uid('potty_juul'),
    kicker: 'Potty Flavors 🚻',
    title: 'Bathroom JUUL',
    tone: 'bad',
    body: `While using the restroom between classes, a group of kids offers you a hit from a ${flavor}-flavored JUUL pod.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'JUUL it up',
        variant: 'danger',
        onClick: () => {
          const r = Math.random();
          const addicted = r < 0.28;
          const caught = !addicted && r < 0.36;
          const logLine = addicted
            ? `I hit a ${flavor} JUUL in the school bathroom and immediately got addicted to nicotine!`
            : caught
              ? `A teacher walked in while I hit a ${flavor} JUUL in the bathroom and sent me to detention.`
              : `I tried hitting a JUUL pen in the bathroom at school. I didn’t feel well afterwards.`;

          onMutate(
            (draft) => {
              draft.smarts = clamp(draft.smarts - 4);
              draft.health = clamp(draft.health - rand(4, 8));
              if (addicted) {
                if (!draft.illnesses.some((x) => x.name === 'Nicotine Addiction')) {
                  draft.illnesses.push({ name: 'Nicotine Addiction', severity: 3 });
                }
              } else if (caught) {
                draft.grades = clamp(draft.grades - 8);
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
                if (teacher) {
                  const tch = draft.people.find((p) => p.id === teacher.id);
                  if (tch) tch.rel = clamp(tch.rel - 15);
                }
              }
              addLog(draft, logLine, 'bad');
            },
            [{ id: uid('pj_hit'), kicker: addicted ? 'Addicted!' : caught ? 'Busted!' : 'Sick', title: addicted ? 'Nicotine Addiction' : caught ? 'Detention' : 'Felt Awful', tone: 'bad', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Decline the offer',
        variant: 'primary',
        onClick: () => {
          const logLine = 'I went about my business in the school bathroom while other kids hit a JUUL pen.';
          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma + 2);
              addLog(draft, logLine);
            },
            [{ id: uid('pj_no'), kicker: 'Healthy Choice', title: 'Passed', tone: 'good', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Tell a teacher',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I told a teacher about a group of kids who were using a JUUL pod in the bathroom. They were busted!';
          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma + 10);
              draft.schoolPopularity = clamp(getPopularity(draft) - rand(10, 15));
              if (teacher) {
                const tch = draft.people.find((p) => p.id === teacher.id);
                if (tch) tch.rel = clamp(tch.rel + 10);
              }
              addLog(draft, logLine);
            },
            [{ id: uid('pj_tell'), kicker: 'Reported', title: 'Kids Busted!', tone: 'default', body: logLine, dismissLabel: pick(SNITCH_TAGLINES) }],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 7. PRANKSTERS 🧻 (TP teacher's house, ages 12–18)
 * ============================================================================ */
export function rollPrankstersPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'secondary' || (s.education?.stage === 'primary' && s.age >= 12);
  if (!inSchool || s.age < 12 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.12) return null;

  const teacher = s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ?? null;
  const rolls = pick([24, 36, 50, 60]);

  return {
    id: uid('prank_tp'),
    kicker: 'Pranksters 🧻',
    title: 'TP the Teacher’s House?',
    body: `Your friends are going to toilet paper the house of ${teacher ? teacher.name : 'a teacher at your school'}.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'I’m in!',
        variant: 'danger',
        onClick: () => {
          const caught = Math.random() < 0.3;
          const logLine = caught
            ? `I got caught helping my friends toilet paper ${teacher ? teacher.name + '’s' : 'a teacher’s'} house and was suspended from school!`
            : `I helped my friends cover ${teacher ? teacher.name + '’s' : 'a teacher’s'} house with ${rolls} rolls of toilet paper.`;
          onMutate(
            (draft) => {
              draft.smarts = clamp(draft.smarts - 4);
              draft.karma = clamp(draft.karma - 10);
              if (caught) {
                draft.happiness = clamp(draft.happiness - 14);
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 2;
                if (teacher) {
                  const tch = draft.people.find((p) => p.id === teacher.id);
                  if (tch) tch.rel = clamp(tch.rel - 40);
                }
                addLog(draft, logLine, 'bad');
              } else {
                draft.happiness = clamp(draft.happiness + rand(10, 15));
                draft.people.forEach((p) => {
                  if (p.diedAt == null && p.role === 'Friend') p.rel = clamp(p.rel + rand(15, 25));
                });
                addLog(draft, `🧻 ${logLine}`);
              }
            },
            [{ id: uid('tp_in'), kicker: caught ? 'Busted!' : 'TP Master', title: caught ? 'Suspended!' : 'Got Away With It', tone: caught ? 'bad' : 'default', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Go and watch only',
        variant: 'secondary',
        onClick: () => {
          const caughtByAssoc = Math.random() < 0.14;
          const logLine = caughtByAssoc
            ? 'I only went to watch my friends toilet paper a teacher’s house, but I got caught with them anyway!'
            : 'I watched my friends toilet paper a teacher’s house, but I didn’t join in myself.';
          onMutate(
            (draft) => {
              if (caughtByAssoc) {
                draft.happiness = clamp(draft.happiness - 8);
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
                addLog(draft, logLine, 'bad');
              } else {
                draft.people.forEach((p) => {
                  if (p.diedAt == null && p.role === 'Friend') p.rel = clamp(p.rel + 5);
                });
                addLog(draft, logLine);
              }
            },
            [{ id: uid('tp_w'), kicker: caughtByAssoc ? 'Bad Luck' : 'Bystander', title: caughtByAssoc ? 'Caught Watching' : 'Just Watched', tone: caughtByAssoc ? 'bad' : 'default', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'I’m not interested',
        variant: 'primary',
        onClick: () => {
          const logLine = 'I decided not to join my friends as they toilet papered a teacher’s house.';
          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma + 4);
              draft.people.forEach((p) => {
                if (p.diedAt == null && p.role === 'Friend') p.rel = clamp(p.rel - rand(5, 10));
              });
              addLog(draft, logLine);
            },
            [{ id: uid('tp_no'), kicker: 'Smart Choice', title: 'Stayed Home', tone: 'good', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 8. BLEACHER BULLY 👊 (Older student hazing freshman, ages 14–18)
 * ============================================================================ */
export function rollBleacherBullyPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.education?.stage !== 'secondary' || s.age < 14 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.14) return null;

  return {
    id: uid('bleacher_bully'),
    kicker: 'Gym Class 👊',
    title: 'Bleacher Bully',
    tone: 'bad',
    body: 'During gym class, you notice a junior who is bullying a freshman by the bleachers. Things are getting rough and seem to be escalating quickly.\n\nWhat will you do?',
    buttons: [
      {
        label: 'Intervene',
        variant: 'primary',
        onClick: () => {
          const winOdds = clamp(48 + s.health * 0.25 + (s.specialTalent === 'Sports' ? 12 : 0), 40, 82) / 100;
          const stopped = Math.random() < winOdds;
          const dmg = rand(10, 25);
          if (!stopped) sfx.damage(s.gender, s.muted);
          const logLine = stopped
            ? 'I stopped a loser from bullying a new freshman in gym class.'
            : `I stepped in to help a freshman by the bleachers, and the junior attacked me (-${dmg} Health)!`;

          onMutate(
            (draft) => {
              if (stopped) {
                draft.karma = clamp(draft.karma + rand(15, 20));
                draft.happiness = clamp(draft.happiness + 10);
                draft.schoolPopularity = clamp(getPopularity(draft) + rand(5, 10));
                addLog(draft, `👊 ${logLine}`, 'milestone');
              } else {
                draft.health = clamp(draft.health - dmg);
                draft.karma = clamp(draft.karma + 10);
                draft.happiness = clamp(draft.happiness - 6);
                addLog(draft, logLine, 'bad');
              }
            },
            [{ id: uid('bb_int'), kicker: stopped ? 'Hero!' : 'OUCH!', title: stopped ? 'Stopped the Bully' : 'Attacked!', tone: stopped ? 'good' : 'bad', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Do nothing',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I witnessed a freshman getting hazed by an older student in gym class but did nothing to stop it.';
          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma - 10);
              draft.happiness = clamp(draft.happiness - 5);
              addLog(draft, logLine);
            },
            [{ id: uid('bb_no'), kicker: 'Walked Away', title: 'Looked Away', tone: 'default', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 9. LOCKER ROOM TALK 🍆 (Male only, secondary school ages 12–18)
 * ============================================================================ */
export function rollLockerRoomTalkPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.gender !== 'M' || s.education?.stage !== 'secondary' || s.age < 12 || s.age > 18 || s.jailYears > 0) {
    return null;
  }
  if (Math.random() > 0.14) return null;

  const teacher = s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ?? null;

  return {
    id: uid('locker_talk'),
    kicker: 'Locker Room 🍆',
    title: 'Locker Room Talk',
    body: 'During gym class, a group of rowdy boys start comparing the size of their unmentionables. They turn to you and ask what you’re packing.\n\nWhat will you do?',
    buttons: [
      {
        label: 'Leave',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I left the locker room after a group of boys started being weird.';
          onMutate((draft) => {
            addLog(draft, logLine);
          });
        },
      },
      {
        label: 'Measure the goods',
        variant: 'primary',
        onClick: () => {
          const good = Math.random() < 0.7;
          const desc = pick(LOCKER_ROOM_DESCRIPTORS);
          const logLine = good
            ? `I compared my privates with some other boys in the locker room. ${desc}`
            : 'I joined in measuring in the locker room, and the gym teacher busted everyone with detention!';
          onMutate(
            (draft) => {
              if (good) {
                draft.happiness = clamp(draft.happiness + rand(5, 10));
                draft.schoolPopularity = clamp(getPopularity(draft) + 5);
                addLog(draft, logLine);
              } else {
                draft.happiness = clamp(draft.happiness - 10);
                draft.schoolPopularity = clamp(getPopularity(draft) - 8);
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
                addLog(draft, logLine, 'bad');
              }
            },
            [{ id: uid('lr_m'), kicker: good ? 'Bragging Rights' : 'Busted!', title: good ? 'Measured Up' : 'Detention!', tone: good ? 'good' : 'bad', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Tell on them',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I told the gym teacher about the nasty things some boys in the locker room were doing. They got in trouble.';
          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma + 10);
              draft.schoolPopularity = clamp(getPopularity(draft) - rand(15, 20));
              if (teacher) {
                const tch = draft.people.find((p) => p.id === teacher.id);
                if (tch) tch.rel = clamp(tch.rel + 10);
              }
              addLog(draft, logLine);
            },
            [{ id: uid('lr_tell'), kicker: 'Reported', title: 'Boys Punished', tone: 'default', body: logLine, dismissLabel: pick(SNITCH_TAGLINES) }],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 10. ANSWER KEY 🗝️ (Stolen exam answer key, ages 12–22)
 * ============================================================================ */
export function rollAnswerKeyPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchoolOrUni =
    s.education?.stage === 'secondary' ||
    s.education?.stage === 'university' ||
    s.education?.stage === 'grad';
  if (!inSchoolOrUni || s.age < 12 || s.age > 22 || s.jailYears > 0) return null;
  if (Math.random() > 0.16) return null;

  const subject = pick(EXAM_SUBJECTS);
  const teacher = s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ?? null;
  const teacherName = teacher?.name ?? `Mr. ${pick(LAST_NAMES)}`;
  const peers = s.people.filter((p) => p.diedAt == null && p.role === 'Classmate');
  const mate = peers.length > 0 ? pick(peers) : null;
  const mateName = mate?.name ?? `${pick(FIRST_NAMES[Math.random() < 0.5 ? 'M' : 'F'])} ${pick(LAST_NAMES)}`;
  const bossTitle = s.education?.stage === 'university' || s.education?.stage === 'grad' ? 'dean' : 'principal';

  return {
    id: uid('ans_key'),
    kicker: 'Answer Key 🗝️',
    title: 'Stolen Exam Key',
    body: `You’re studying for a difficult exam in your ${subject} teacher, ${teacherName}’s class and are nervous about passing it. You know that your classmate, ${mateName}, has stolen the answer key to the test.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Ask them for the answer key',
        variant: 'danger',
        onClick: () => {
          const uncaught = Math.random() < clamp(56 + s.smarts * 0.14, 55, 72) / 100;
          const logLine = uncaught
            ? `I used ${mateName}’s stolen ${subject} answer key and aced the exam without getting caught!`
            : `I got caught using ${mateName}’s stolen ${subject} answer key and failed the exam!`;
          onMutate(
            (draft) => {
              if (uncaught) {
                draft.grades = clamp(draft.grades + rand(15, 25));
                draft.karma = clamp(draft.karma - 10);
                if (mate) {
                  const m = draft.people.find((p) => p.id === mate.id);
                  if (m) m.rel = clamp(m.rel + 15);
                }
                addLog(draft, logLine);
              } else {
                draft.grades = clamp(draft.grades - rand(20, 30));
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 2;
                draft.happiness = clamp(draft.happiness - 14);
                if (teacher) {
                  const tch = draft.people.find((p) => p.id === teacher.id);
                  if (tch) tch.rel = clamp(tch.rel - 40);
                }
                addLog(draft, logLine, 'bad');
              }
            },
            [{ id: uid('ak_ask'), kicker: uncaught ? 'Aced It!' : 'Busted!', title: uncaught ? 'Top Score' : 'Caught Cheating!', tone: uncaught ? 'good' : 'bad', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Study and do my best',
        variant: 'primary',
        onClick: () => {
          const passed = Math.random() < clamp(54 + s.smarts * 0.36, 48, 86) / 100;
          const logLine = passed
            ? `I studied honestly for my ${subject} exam and passed on my own!`
            : `I skipped the stolen ${subject} answer key, studied hard, and still struggled on the exam.`;
          onMutate(
            (draft) => {
              if (passed) {
                draft.smarts = clamp(draft.smarts + 4);
                draft.grades = clamp(draft.grades + rand(10, 15));
                draft.karma = clamp(draft.karma + 6);
                addLog(draft, logLine, 'milestone');
              } else {
                draft.grades = clamp(draft.grades - 5);
                addLog(draft, logLine);
              }
            },
            [{ id: uid('ak_st'), kicker: passed ? 'Legit Pass!' : 'Tough Test', title: passed ? 'Honest Work' : 'Low Grade', tone: passed ? 'good' : 'default', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: `Report them to the ${bossTitle}`,
        variant: 'secondary',
        onClick: () => {
          const logLine = `I visited the ${bossTitle}’s office and reported my classmate ${mateName} for stealing the answer key.`;
          onMutate(
            (draft) => {
              draft.karma = clamp(draft.karma + 15);
              draft.schoolPopularity = clamp(getPopularity(draft) - rand(10, 15));
              if (teacher) {
                const tch = draft.people.find((p) => p.id === teacher.id);
                if (tch) tch.rel = clamp(tch.rel + rand(15, 25));
              }
              if (mate) {
                const m = draft.people.find((p) => p.id === mate.id);
                if (m) m.rel = clamp(m.rel - rand(60, 80));
              }
              addLog(draft, logLine);
            },
            [{ id: uid('ak_rep'), kicker: 'Reported', title: 'Answer Key Seized', tone: 'default', body: logLine, dismissLabel: pick(SNITCH_TAGLINES) }],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 11. PEP RALLY 📰 (School spirit assembly, ages 11–18)
 * ============================================================================ */
export function rollPepRallyPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'secondary' || (s.education?.stage === 'primary' && s.age >= 11);
  if (!inSchool || s.age < 11 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.14) return null;

  const teacher = s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ?? null;

  return {
    id: uid('pep_rally'),
    kicker: 'Pep Rally 📰',
    title: 'Show Some Spirit!',
    body: 'Your school is holding a pep rally and your classmates are cheering and stomping to prove their school spirit. One classmate looks to see what you’re doing.\n\nWhat will you do?',
    buttons: [
      {
        label: 'Start cheering',
        variant: 'primary',
        onClick: () => {
          const logLine = 'I shouted school cheers alongside my classmates at a pep rally.';
          onMutate(
            (draft) => {
              draft.schoolPopularity = clamp(getPopularity(draft) + rand(5, 10));
              draft.happiness = clamp(draft.happiness + rand(5, 10));
              draft.people.forEach((p) => {
                if (p.diedAt == null && p.role === 'Classmate') p.rel = clamp(p.rel + 5);
              });
              addLog(draft, `📰 ${logLine}`);
            },
            [{ id: uid('pr_ch'), kicker: 'School Spirit', title: 'Go Team!', tone: 'good', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Blow an air horn',
        variant: 'danger',
        onClick: () => {
          const punished = Math.random() < 0.65;
          const logLine = punished
            ? 'I blew an air horn during the pep rally! The crowd went wild, right before the principal gave me detention.'
            : 'I blew an air horn during the pep rally and got the whole bleachers losing their minds!';
          onMutate(
            (draft) => {
              draft.schoolPopularity = clamp(getPopularity(draft) + rand(15, 20));
              draft.happiness = clamp(draft.happiness + 10);
              if (punished) {
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
                if (teacher) {
                  const tch = draft.people.find((p) => p.id === teacher.id);
                  if (tch) tch.rel = clamp(tch.rel - 15);
                }
                addLog(draft, logLine, 'bad');
              } else {
                addLog(draft, `📣 ${logLine}`, 'milestone');
              }
            },
            [{ id: uid('pr_ah'), kicker: punished ? 'Crowd Loved It / Busted' : 'Legendary!', title: 'HONNNK!', tone: punished ? 'bad' : 'good', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
      {
        label: 'Stay silent',
        variant: 'secondary',
        onClick: () => {
          const logLine = 'I sat silently with my arms crossed through the entire school pep rally.';
          onMutate(
            (draft) => {
              draft.schoolPopularity = clamp(getPopularity(draft) - rand(2, 5));
              addLog(draft, logLine);
            },
            [{ id: uid('pr_si'), kicker: 'Meh', title: 'Zero Spirit', tone: 'default', body: logLine, dismissLabel: 'Wallflower' }],
          );
        },
      },
      {
        label: 'Leave the gym',
        variant: 'secondary',
        onClick: () => {
          const caught = Math.random() < 0.35;
          const logLine = caught
            ? 'I tried sneaking out of the pep rally, but a teacher caught me and assigned detention.'
            : 'I quietly slipped out of the gym during the pep rally and chilled outside.';
          onMutate(
            (draft) => {
              if (caught) {
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
                if (teacher) {
                  const tch = draft.people.find((p) => p.id === teacher.id);
                  if (tch) tch.rel = clamp(tch.rel - 10);
                }
                addLog(draft, logLine, 'bad');
              } else {
                draft.happiness = clamp(draft.happiness + 2);
                addLog(draft, logLine);
              }
            },
            [{ id: uid('pr_lv'), kicker: caught ? 'Caught!' : 'Sneaky', title: caught ? 'Detention' : 'Escaped', tone: caught ? 'bad' : 'default', body: logLine, dismissibleBackdrop: true }],
          );
        },
      },
    ],
  };
}
