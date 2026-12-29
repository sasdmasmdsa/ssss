import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, npcAgeOf, pick, rand, uid } from './utils';

interface BullyAction {
  /** Use {who} for "you"/"your younger sibling", {poss} for "your"/"their", {subj} for "you"/"they", {contr} for "you're"/"they're" */
  text: string;
  minAge: number;
  maxAge: number;
  /** Some actions only make sense if player is target */
  playerOnly?: boolean;
}

const BULLY_ACTIONS: BullyAction[] = [
  { text: 'tries to turn {poss} friends against {who}', minAge: 6, maxAge: 18 },
  { text: 'won’t let {who} play with them', minAge: 6, maxAge: 11 },
  { text: 'teases {who} about {poss} socioeconomic status', minAge: 7, maxAge: 18 },
  { text: 'tells everyone that {subj} slept with everyone on the diving team', minAge: 13, maxAge: 18 },
  { text: 'tells everyone {subj} has a small penis', minAge: 12, maxAge: 18 },
  { text: 'spreads untrue rumors about {who}', minAge: 6, maxAge: 18 },
  { text: 'farts in class and blames it on {who}', minAge: 6, maxAge: 14 },
  { text: 'vandalizes school property with graffiti and blames it on {who}', minAge: 8, maxAge: 18 },
  { text: 'takes {poss} lunch money', minAge: 6, maxAge: 15 },
  { text: 'tells {poss} classmates that {subj} smell like shrimp scampi', minAge: 6, maxAge: 16 },
  { text: 'tells {who} that {contr} stupid and ugly every day', minAge: 6, maxAge: 18 },
  { text: 'insults {poss} accent', minAge: 6, maxAge: 18 },
  { text: 'makes fun of {poss} lisp', minAge: 6, maxAge: 18 },
  { text: 'cuts bits of {poss} hair', minAge: 6, maxAge: 16 },
  { text: 'tells everyone {poss} mother is a prostitute', minAge: 11, maxAge: 18 },
  { text: 'calls you racial slurs every day in the bathroom', minAge: 11, maxAge: 18, playerOnly: true },
  { text: 'gives you a wedgie in the school bathroom every morning', minAge: 6, maxAge: 16, playerOnly: true },
];

const ATTACK_MOVES = [
  'Uppercut',
  'Roundhouse kick',
  'Headbutt',
  'Haymaker',
  'Bite',
  'Two-hand shove',
  'Slap',
  'Knee strike',
];

const BODY_TARGETS = [
  'nose',
  'jaw',
  'stomach',
  'groin',
  'shin',
  'cheek',
  'shoulder',
  'ear',
];

function formatBullyAction(template: string, targetIsSibling: boolean, sibName?: string): string {
  const who = targetIsSibling ? sibName ?? 'your younger sibling' : 'you';
  const poss = targetIsSibling ? 'their' : 'your';
  const subj = targetIsSibling ? 'they' : 'you';
  const contr = targetIsSibling ? 'they’re' : 'you’re';
  return template
    .replace(/\{who\}/g, who)
    .replace(/\{poss\}/g, poss)
    .replace(/\{subj\}/g, subj)
    .replace(/\{contr\}/g, contr);
}

/**
 * Rolls the recurring School Bully interactive scenario (~30% per school year, ages 6–18).
 * Branches into Player-targeted (up to 5 choices) or Younger-Sibling-targeted (3 choices).
 */
export function rollBullyPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'primary' || s.education?.stage === 'secondary';
  if (!inSchool || s.age < 6 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.3) return null;

  const livingSibs = s.people.filter((p) => p.diedAt == null && p.role === 'Sibling');
  const youngerSib = livingSibs.find((p) => {
    const a = npcAgeOf(p, s.age);
    return a >= 5 && a < s.age;
  });
  const olderSib = livingSibs.find((p) => npcAgeOf(p, s.age) > s.age);

  const targetSibling = !!youngerSib && Math.random() < 0.32;
  const targetAge = targetSibling && youngerSib ? npcAgeOf(youngerSib, s.age) : s.age;
  const eligibleActions = BULLY_ACTIONS.filter(
    (a) =>
      targetAge >= a.minAge &&
      targetAge <= a.maxAge &&
      (!targetSibling || !a.playerOnly),
  );
  if (!eligibleActions.length) return null;

  const bullyGender: Gender = Math.random() < 0.55 ? 'M' : 'F';
  const bullyName = `${pick(FIRST_NAMES[bullyGender])} ${pick(LAST_NAMES)}`;
  const action = formatBullyAction(
    pick(eligibleActions).text,
    targetSibling,
    youngerSib?.name,
  );

  const launchAssaultMinigame = () => {
    const assaultPopup: PopupRequest = {
      id: uid('bully_atk'),
      kicker: 'Attack!',
      title: `Confront ${bullyName}`,
      tone: 'bad',
      body: 'Choose your move and target spot.',
      select: {
        label: 'Attack move',
        defaultValue: ATTACK_MOVES[0],
        options: ATTACK_MOVES.map((m) => ({ value: m, label: m })),
        extraSelect: {
          label: 'Target',
          defaultValue: BODY_TARGETS[0],
          options: BODY_TARGETS.map((t) => ({ value: t, label: t })),
        },
        actionLabel: 'Strike!',
        onConfirm: (move, spot) => {
          const winOdds = clamp(42 + s.health * 0.28 + s.looks * 0.1 - s.karma * 0.05, 18, 92);
          const won = Math.random() * 100 < winOdds;
          const happyGain = rand(8, 16);
          const dmg = rand(8, 22);
          const happyLoss = rand(8, 14);
          const punished = Math.random() < 0.5;
          const expelChance = s.karma < 35 ? 0.35 : 0.14;
          const isExpelled = punished && s.age >= 12 && Math.random() < expelChance;
          const days = rand(1, 5);

          const nextPops: PopupRequest[] = [
            {
              id: uid('bully_res'),
              kicker: won ? 'Fight Won' : 'Fight Lost',
              title: won ? 'You Won the Fight!' : 'Ouch!',
              body: won
                ? `Your ${move.toLowerCase()} to ${bullyName}’s ${spot} stopped the bullying cold.`
                : `${bullyName} fought back and bruised you badly (-${dmg} Health).`,
              tone: won ? 'good' : 'bad',
              dismissibleBackdrop: true,
            },
          ];

          if (punished) {
            if (isExpelled) {
              nextPops.push({
                id: uid('bully_exp'),
                kicker: 'Principal’s Office',
                title: 'Expelled!',
                tone: 'bad',
                body: `The principal had zero tolerance for fighting ${bullyName} and expelled you from school.`,
              });
            } else {
              nextPops.push({
                id: uid('bully_sus'),
                kicker: 'Principal’s Office',
                title: `Suspended (${days} day${days === 1 ? '' : 's'})`,
                tone: 'bad',
                body: `The principal punished you for fighting ${bullyName}.`,
              });
            }
          }

          if (!won) sfx.damage(s.gender, s.muted);

          onMutate((draft) => {
            if (won) {
              draft.happiness = clamp(draft.happiness + happyGain);
              draft.karma = clamp(draft.karma - 4);
              if (targetSibling && youngerSib) {
                const sib = draft.people.find((p) => p.id === youngerSib.id);
                if (sib) sib.rel = clamp(sib.rel + 14);
              }
              addLog(
                draft,
                `I landed a ${move.toLowerCase()} right on ${bullyName}’s ${spot} and sent them running!`,
                'milestone',
              );
            } else {
              draft.health = clamp(draft.health - dmg);
              draft.happiness = clamp(draft.happiness - happyLoss);
              addLog(
                draft,
                `I tried to hit ${bullyName} with a ${move.toLowerCase()}, but they got the upper hand and hurt me (-${dmg} Health).`,
                'bad',
              );
            }

            if (punished) {
              if (isExpelled) {
                draft.happiness = clamp(draft.happiness - 18);
                draft.karma = clamp(draft.karma - 12);
                if (draft.education?.stage === 'secondary') {
                  draft.education = null;
                  draft.droppedOut = true;
                }
                addLog(
                  draft,
                  `I was EXPELLED from school for fighting ${bullyName}!`,
                  'bad',
                );
              } else {
                draft.happiness = clamp(draft.happiness - 8);
                draft.karma = clamp(draft.karma - 5);
                addLog(
                  draft,
                  `I was sent to the principal’s office and suspended for ${days} day${days === 1 ? '' : 's'} after fighting ${bullyName}.`,
                  'bad',
                );
              }
            }
          }, nextPops);
        },
      },
    };
    onMutate(() => {}, [assaultPopup]);
  };

  const buttons: NonNullable<PopupRequest['buttons']> = [
    {
      label: 'Do nothing',
      variant: 'secondary',
      onClick: () => {
        const drop = rand(10, 20);
        onMutate((draft) => {
          draft.happiness = clamp(draft.happiness - drop);
          if (targetSibling && youngerSib) {
            const sib = draft.people.find((p) => p.id === youngerSib.id);
            if (sib) sib.rel = clamp(sib.rel - 10);
            addLog(draft, `I did nothing while ${bullyName} bullied my younger sibling ${youngerSib.name}. (-${drop} Happiness)`);
          } else {
            addLog(draft, `I ignored ${bullyName} while they bullied me. (-${drop} Happiness)`);
          }
        });
      },
    },
    {
      label: 'Assault them',
      variant: 'danger',
      onClick: launchAssaultMinigame,
    },
    {
      label: 'Report them',
      variant: 'primary',
      onClick: () => {
        const worked = Math.random() < 0.52;
        const happyGain = rand(4, 9);
        const dmg = rand(6, 15);
        const happyLoss = rand(8, 14);
        const nextPops: PopupRequest[] = [
          worked
            ? {
                id: uid('rep_ok'),
                kicker: 'Reported',
                title: 'Problem Handled',
                tone: 'good',
                body: `The principal warned ${bullyName} to leave ${targetSibling ? youngerSib?.name : 'you'} alone.`,
                dismissibleBackdrop: true,
              }
            : {
                id: uid('rep_bad'),
                kicker: 'Retaliation',
                title: 'Ignored!',
                tone: 'bad',
                body: `Faculty called you a snitch, and ${bullyName} attacked you anyway (-${dmg} Health).`,
                dismissibleBackdrop: true,
              },
        ];

        if (!worked) sfx.damage(s.gender, s.muted);

        onMutate((draft) => {
          if (worked) {
            draft.happiness = clamp(draft.happiness + happyGain);
            draft.karma = clamp(draft.karma + 6);
            if (targetSibling && youngerSib) {
              const sib = draft.people.find((p) => p.id === youngerSib.id);
              if (sib) sib.rel = clamp(sib.rel + 8);
              addLog(draft, `I reported ${bullyName} for bullying ${youngerSib.name}, and the principal stepped in!`);
            } else {
              addLog(draft, `I reported ${bullyName} to the principal, and they backed off!`);
            }
          } else {
            draft.health = clamp(draft.health - dmg);
            draft.happiness = clamp(draft.happiness - happyLoss);
            addLog(
              draft,
              `The school brushed off my report, and ${bullyName} retaliated by attacking me (-${dmg} Health).`,
              'bad',
            );
          }
        }, nextPops);
      },
    },
  ];

  // Player-only choices: "Have a talk with them" + conditional "Ask older sibling for help"
  if (!targetSibling) {
    buttons.push({
      label: 'Have a talk with them',
      variant: 'primary',
      onClick: () => {
        const talkOdds = 28 + s.smarts * 0.25 + s.looks * 0.1;
        const worked = Math.random() * 100 < talkOdds;
        const becameFriend = worked && Math.random() < 0.35;
        const friendRel = rand(52, 74);
        const dmg = rand(4, 12);

        const nextPops: PopupRequest[] = [
          worked
            ? {
                id: uid('talk_ok'),
                kicker: becameFriend ? 'New Friend' : 'Diffused',
                title: becameFriend ? 'Unexpected Friendship!' : 'Talk Worked',
                tone: 'good',
                body: becameFriend
                  ? `${bullyName} apologized and asked to hang out!`
                  : `${bullyName} respected your honesty and backed off.`,
                dismissibleBackdrop: true,
              }
            : {
                id: uid('talk_bad'),
                kicker: 'Failed',
                title: 'No Luck',
                tone: 'bad',
                body: `${bullyName} mocked your attempt to talk and shoved you (-${dmg} Health).`,
                dismissibleBackdrop: true,
              },
        ];

        if (!worked) sfx.damage(s.gender, s.muted);

        onMutate((draft) => {
          if (worked) {
            draft.happiness = clamp(draft.happiness + 10);
            draft.karma = clamp(draft.karma + 6);
            if (becameFriend) {
              const newFriend: NPC = createNpc({
                name: bullyName,
                role: 'Friend',
                gender: bullyGender,
                rel: friendRel,
                ageOffset: 0,
              });
              draft.people.push(newFriend);
              addLog(draft, `I had a mature talk with ${bullyName}, and we ended up becoming friends!`, 'milestone');
            } else {
              addLog(draft, `I talked things out with ${bullyName}, and they agreed to leave me alone.`);
            }
          } else {
            draft.health = clamp(draft.health - dmg);
            draft.happiness = clamp(draft.happiness - 10);
            addLog(draft, `I tried talking to ${bullyName}, but they laughed and shoved me (-${dmg} Health).`, 'bad');
          }
        }, nextPops);
      },
    });

    if (olderSib) {
      buttons.push({
        label: `Ask ${olderSib.name} for help`,
        variant: 'secondary',
        onClick: () => {
          const relScore = olderSib.rel ?? 50;
          const genScore = olderSib.stats.Generosity ?? 50;
          const helpOdds = clamp(40 + relScore * 0.35 + genScore * 0.2, 20, 92);
          const helped = Math.random() * 100 < helpOdds;

          const nextPops: PopupRequest[] = [
            helped
              ? {
                  id: uid('sib_ok'),
                  kicker: 'Backup Arrived',
                  title: `${olderSib.name} Handled It`,
                  tone: 'good',
                  body: `${olderSib.name} intimidated ${bullyName} and made sure you stayed out of trouble with the principal.`,
                  dismissibleBackdrop: true,
                }
              : {
                  id: uid('sib_bad'),
                  kicker: 'Refused',
                  title: 'On Your Own',
                  tone: 'bad',
                  body: `${olderSib.name} told you to handle ${bullyName} yourself.`,
                  dismissibleBackdrop: true,
                },
          ];

          onMutate((draft) => {
            const sib = draft.people.find((p) => p.id === olderSib.id);
            if (helped) {
              draft.happiness = clamp(draft.happiness + 10);
              if (sib) sib.rel = clamp(sib.rel + 8);
              addLog(draft, `My older sibling ${olderSib.name} stood up to ${bullyName} for me! (+Sibling Relationship)`, 'milestone');
            } else {
              if (sib) sib.rel = clamp(sib.rel - 4);
              draft.happiness = clamp(draft.happiness - 6);
              addLog(draft, `I asked my older sibling ${olderSib.name} to help with ${bullyName}, but they refused to get involved.`, 'bad');
            }
          }, nextPops);
        },
      });
    }
  }

  return {
    id: uid('bully'),
    kicker: targetSibling ? 'Sibling Bullied' : 'School Bully',
    title: bullyName,
    tone: 'bad',
    body: `${bullyName}, a classmate, ${action}.\n\nWhat will you do?`,
    buttons,
  };
}
