import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc, createPet } from './engine';
import { CharacterState, Gender, NPC, Pet, PopupRequest } from './types';
import { clamp, npcAgeOf, pick, pronounOf, rand, uid } from './utils';

function getPopularity(s: CharacterState): number {
  return s.schoolPopularity ?? clamp(s.looks * 0.4 + s.happiness * 0.35 + 15, 15, 85);
}

/* ============================================================================
 * 1. CLASS CLOWN (Elementary–High School, ages 6–18, ~20% / enrolled year)
 * ============================================================================ */

const CLASS_CLOWN_PROMPTS = [
  'calls on you during math class to solve the problem on the board, and a killer joke pops into your head',
  'asks you to summarize last night’s history reading, and a hilarious comeback crosses your mind',
  'picks you to explain photosynthesis in front of everyone, right as you think of a goofy punchline',
  'asks why you were staring out the window during English, and a witty one-liner jumps straight to your tongue',
  'calls on you to define an obscure vocabulary word, and you immediately think of a ridiculous fake definition',
  'asks the class to name a famous world leader in geography, and a cheeky joke hits you',
  'turns to you during a dead-silent chemistry lecture and asks for an example of a reaction',
  'asks you to read the next paragraph aloud during literature class, tempting you to do a dramatic parody voice',
  'points at you during review time and asks what the most important lesson of the chapter is',
  'catches you daydreaming during music theory and asks what you think makes a great rhythm',
];

const CLOWN_LANDED_LOGS = [
  'I cracked a joke in class and everyone laughed, including {teacher}.',
  'My joke in front of the class killed! Even {teacher} had to hide a smirk.',
  'I delivered my punchline with perfect timing and had the whole room roaring with laughter.',
  'The class erupted over my joke—I instantly felt like a legend for the rest of the day.',
  'My wisecrack landed so well that kids in the hallway were still quoting it at lunch.',
];

const CLOWN_PUNISHED_LOGS = [
  'I made a joke in class and got sent to the principal’s office for disrupting the lesson.',
  'Everyone cracked up at my joke, but {teacher} was not amused and slapped me with detention.',
  'My smart-aleck answer got big laughs, right before {teacher} kicked me out into the hallway.',
  '{teacher} cut off the laughter and wrote me up for being disruptive in front of the whole class.',
  'I couldn’t resist the punchline, and {teacher} gave me a stern lecture and extra homework.',
];

const CLOWN_BOMBED_LOGS = [
  'I tried to tell a joke in class, but nobody laughed and it was painfully awkward.',
  'My punchline landed with total crickets. Someone actually coughed in the silence.',
  'I delivered my big joke, stumbled over the ending, and turned bright red while everyone stared.',
  'Not a single person cracked a smile at my joke. I wanted to sink through the floorboards.',
  'I went for the laugh and completely bombed. Even my best friend looked embarrassed for me.',
];

const SERIOUS_RIGHT_LOGS = [
  'I answered {teacher}’s question seriously and nailed it.',
  'I skipped the joke, gave a thoughtful answer, and earned a nod of respect from {teacher}.',
  'I impressed {teacher} with a spot-on answer right off the top of my head.',
  'I played it straight and got the question right on the first try.',
];

const SERIOUS_WRONG_LOGS = [
  'I answered {teacher}’s question seriously, and got it completely wrong.',
  'I tried to play it safe with a serious answer, only to embarrass myself in front of the class.',
  'My serious answer was way off base, and a couple of kids snickered behind me.',
  'I gave my best honest guess, and {teacher} gently corrected me while everyone watched.',
];

const NEVERMIND_NEUTRAL_LOGS = [
  'I mumbled “never mind” when called on, and {teacher} awkwardly moved to someone else.',
  'I lost my nerve and said “never mind.” Nobody made a big deal out of it.',
  'I shook my head and said “never mind,” letting the moment fade quietly.',
];

const NEVERMIND_SCOLD_LOGS = [
  'I told {teacher} “never mind” and got scolded for wasting the class’s time.',
  '{teacher} snapped at me for not paying attention after I muttered “never mind.”',
  'Saying “never mind” earned me an irritated sigh and a warning from {teacher}.',
];

export function rollClassClownPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSchool =
    s.education?.stage === 'primary' || s.education?.stage === 'secondary';
  if (!inSchool || s.age < 6 || s.age > 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.2) return null;

  const existingTeacher =
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty' && /teacher/i.test(p.jobTitle ?? '')) ??
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ??
    null;
  const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
  const teacher: NPC =
    existingTeacher ??
    createNpc({
      name: `${g === 'F' ? 'Ms.' : 'Mr.'} ${pick(LAST_NAMES)}`,
      role: 'Faculty',
      gender: g,
      rel: rand(45, 78),
      fixedAge: rand(28, 60),
      jobTitle: 'Class Teacher',
    });
  const isNewTeacher = !existingTeacher;
  const prompt = pick(CLASS_CLOWN_PROMPTS);

  const ensureTeacher = (draft: CharacterState): NPC => {
    let found = draft.people.find((p) => p.id === teacher.id);
    if (!found && isNewTeacher) {
      found = structuredClone(teacher);
      draft.people.push(found);
    }
    return found ?? teacher;
  };

  return {
    id: uid('clown'),
    kicker: 'Class Clown',
    title: teacher.name,
    body: `Your teacher, ${teacher.name}, ${prompt}.\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Crack the joke',
        variant: 'primary',
        onClick: () => {
          // ~50% lands, ~30% punished, ~20% bombs (nudged by karma, smarts, teacher craziness)
          const roll = Math.random();
          const landChance = clamp(
            48 + (s.smarts - 50) * 0.16 + (teacher.stats.Craziness - 50) * 0.12 + (s.karma - 50) * 0.08,
            38,
            60,
          ) / 100;
          const punishChance = clamp(
            30 - (teacher.stats.Craziness - 50) * 0.1 + (50 - s.karma) * 0.1,
            22,
            38,
          ) / 100;

          const outcome: 'land' | 'punish' | 'bomb' =
            roll < landChance ? 'land' : roll < landChance + punishChance ? 'punish' : 'bomb';
          const popGain = rand(5, 15);
          const happyGain = rand(8, 16);
          const tchDropSmall = rand(5, 10);
          const tchDropBig = rand(15, 30);
          const gradeDrop = rand(4, 10);
          const popDrop = rand(5, 10);
          const happyDrop = rand(8, 12);

          const logLine =
            outcome === 'land'
              ? pick(CLOWN_LANDED_LOGS).replace(/\{teacher\}/g, teacher.name)
              : outcome === 'punish'
                ? pick(CLOWN_PUNISHED_LOGS).replace(/\{teacher\}/g, teacher.name)
                : pick(CLOWN_BOMBED_LOGS).replace(/\{teacher\}/g, teacher.name);

          onMutate(
            (draft) => {
              const tch = ensureTeacher(draft);
              if (outcome === 'land') {
                draft.schoolPopularity = clamp(getPopularity(draft) + popGain);
                draft.happiness = clamp(draft.happiness + happyGain);
                tch.rel = clamp(tch.rel - tchDropSmall);
                addLog(draft, logLine, 'milestone');
              } else if (outcome === 'punish') {
                tch.rel = clamp(tch.rel - tchDropBig);
                draft.grades = clamp(draft.grades - gradeDrop);
                draft.karma = clamp(draft.karma - rand(4, 9));
                draft.schoolStrikes = (draft.schoolStrikes ?? 0) + 1;
                draft.happiness = clamp(draft.happiness - rand(4, 8));
                addLog(draft, logLine, 'bad');
              } else {
                draft.schoolPopularity = clamp(getPopularity(draft) - popDrop);
                draft.happiness = clamp(draft.happiness - happyDrop);
                addLog(draft, logLine, 'bad');
              }
            },
            [
              {
                id: uid('clown_res'),
                kicker: outcome === 'land' ? 'Big Laughs' : outcome === 'punish' ? 'Busted' : 'Awkward',
                title:
                  outcome === 'land'
                    ? 'The Joke Landed!'
                    : outcome === 'punish'
                      ? 'Sent to the Principal!'
                      : 'Total Crickets',
                tone: outcome === 'land' ? 'good' : 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Answer the question seriously',
        variant: 'primary',
        onClick: () => {
          const rightOdds = clamp(56 + s.smarts * 0.34, 48, 86) / 100;
          const correct = Math.random() < rightOdds;
          const smartsGain = rand(4, 8);
          const tchGain = rand(10, 20);
          const popDrop = rand(2, 5);
          const happyDrop = rand(4, 8);
          const logLine = (correct ? pick(SERIOUS_RIGHT_LOGS) : pick(SERIOUS_WRONG_LOGS)).replace(
            /\{teacher\}/g,
            teacher.name,
          );

          onMutate(
            (draft) => {
              const tch = ensureTeacher(draft);
              if (correct) {
                draft.smarts = clamp(draft.smarts + smartsGain);
                draft.grades = clamp(draft.grades + rand(4, 8));
                tch.rel = clamp(tch.rel + tchGain);
                draft.schoolPopularity = clamp(getPopularity(draft) - popDrop);
                addLog(draft, logLine);
              } else {
                draft.happiness = clamp(draft.happiness - happyDrop);
                draft.schoolPopularity = clamp(getPopularity(draft) - 5);
                addLog(draft, logLine, 'bad');
              }
            },
            [
              {
                id: uid('clown_ser'),
                kicker: correct ? 'Correct!' : 'Wrong Answer',
                title: correct ? 'Nailed It' : 'Oof!',
                tone: correct ? 'good' : 'bad',
                body: correct
                  ? `${logLine} (+${smartsGain} Smarts)`
                  : logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Say “never mind”',
        variant: 'secondary',
        onClick: () => {
          const scolded = Math.random() < 0.12;
          const tchDrop = rand(5, 10);
          const minorDip = rand(2, 4);
          const logLine = (scolded ? pick(NEVERMIND_SCOLD_LOGS) : pick(NEVERMIND_NEUTRAL_LOGS)).replace(
            /\{teacher\}/g,
            teacher.name,
          );

          onMutate(
            (draft) => {
              const tch = ensureTeacher(draft);
              if (scolded) {
                tch.rel = clamp(tch.rel - tchDrop);
                draft.happiness = clamp(draft.happiness - minorDip);
                addLog(draft, logLine, 'bad');
              } else {
                draft.happiness = clamp(draft.happiness - minorDip);
                addLog(draft, logLine);
              }
            },
            [
              {
                id: uid('clown_nm'),
                kicker: scolded ? 'Scolded' : 'Moved On',
                title: scolded ? 'Pay Attention!' : 'Never Mind',
                tone: scolded ? 'bad' : 'default',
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
 * 2. INSTRUCTOR CONDUCT (Higher Education ONLY, ages 18+, ~20% / enrolled year)
 * ============================================================================ */

const CONDUCT_SCENARIOS = [
  'asks you to stay behind after your lecture and makes overly familiar remarks about your appearance',
  'pulls up a chair uncomfortably close during office hours and hints that “friendly” students get better curves',
  'sends you a late-night email complimenting your smile and inviting you for “private exam prep” over drinks',
  'holds onto your handshake a beat too long after class and jokes about meeting off-campus sometime',
  'calls you out after your seminar to ask if you’re single before changing the subject to your midterm grade',
  'slips a flattering personal note onto the back of your graded essay with their private phone number',
  'invites you to grab dinner “just the two of you” to discuss boosting your participation score',
  'makes a flirtatious joke about your outfit during a one-on-one lab review',
];

const CONDUCT_IGNORE_OK_LOGS = [
  'I ignored {prof}’s unprofessional behavior and kept my focus on my coursework.',
  'I brushed off {prof}’s awkward comments and walked straight out of the classroom.',
  'I kept things strictly polite and academic with {prof}, and the moment passed.',
  'I pretended not to notice {prof} crossing the line and sat farther back for the rest of the term.',
];

const CONDUCT_IGNORE_SLIGHT_LOGS = [
  'I ignored {prof}’s flirtatious hint, and they seemed mildly irritated with me afterward.',
  'After I brushed off {prof}, their tone toward me cooled noticeably during lecture.',
];

const CONDUCT_REPORT_WIN_LOGS = [
  'I reported {prof} to the dean for unprofessional conduct, and they were removed from teaching the class.',
  'The university administration took my complaint against {prof} seriously and placed them on leave.',
  'After reviewing my report, the dean reprimanded {prof} and transferred me to another section.',
  'Administration sided with me and issued a formal sanction against {prof} for crossing boundaries.',
];

const CONDUCT_REPORT_LOSE_LOGS = [
  'I reported {prof} to the dean, but the administration dismissed my complaint due to lack of proof.',
  'The department brushed aside my report about {prof}, and my course grade mysteriously dipped.',
  'Administration took no action against {prof}, leaving things icy in class for the rest of the semester.',
];

const CONDUCT_ALONG_GOOD_LOGS = [
  'I played along with {prof}’s attitude, and my class standing noticeably improved.',
  'I kept charming {prof} after lectures, and they bumped up my participation grade.',
  'My friendly banter with {prof} earned me glowing feedback and top marks on my next paper.',
];

const CONDUCT_ALONG_AWK_LOGS = [
  'I tried going along with {prof}’s flirting, but it got super awkward fast and backfired.',
  '{prof} suddenly got cold feet when I responded warmly, making the rest of the term miserable.',
  'Playing along with {prof} left me feeling uneasy and hurt my standing in the class.',
];

const CONDUCT_ALONG_POLICY_LOGS = [
  'Another student spotted my inappropriate dynamic with {prof} and reported it, putting me on academic probation.',
  'Administration flagged my boundary-crossing relationship with {prof} as an academic policy violation.',
  'Rumors reached the dean’s office about me and {prof}, resulting in a formal ethics warning.',
];

export function rollInstructorConductPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inHigherEd =
    s.education?.stage === 'university' || s.education?.stage === 'grad';
  if (!inHigherEd || s.age < 18 || s.jailYears > 0) return null;
  if (Math.random() > 0.2) return null;

  const existingProf =
    s.people.find((p) => p.diedAt == null && p.role === 'Faculty') ?? null;
  const g: Gender = Math.random() < 0.5 ? 'M' : 'F';
  const prof: NPC =
    existingProf ??
    createNpc({
      name: `${Math.random() < 0.65 ? 'Dr.' : 'Prof.'} ${pick(LAST_NAMES)}`,
      role: 'Faculty',
      gender: g,
      rel: rand(42, 72),
      fixedAge: rand(34, 64),
      jobTitle: s.education?.stage === 'grad' ? 'Faculty Advisor' : 'Professor',
    });
  const isNewProf = !existingProf;
  const scenario = pick(CONDUCT_SCENARIOS);
  const pr = pronounOf(prof.gender);

  const ensureProf = (draft: CharacterState): NPC => {
    let found = draft.people.find((p) => p.id === prof.id);
    if (!found && isNewProf) {
      found = structuredClone(prof);
      draft.people.push(found);
    }
    return found ?? prof;
  };

  return {
    id: uid('conduct'),
    kicker: 'Campus Conduct',
    title: prof.name,
    body: `Your ${s.education?.stage === 'grad' ? 'advisor' : 'professor'}, ${prof.name}, ${scenario}.\n\nHow will you respond?`,
    buttons: [
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () => {
          const slighted = Math.random() < 0.08;
          const drop = rand(5, 10);
          const logLine = (
            slighted ? pick(CONDUCT_IGNORE_SLIGHT_LOGS) : pick(CONDUCT_IGNORE_OK_LOGS)
          ).replace(/\{prof\}/g, prof.name);
          onMutate(
            (draft) => {
              const p = ensureProf(draft);
              if (slighted) {
                p.rel = clamp(p.rel - drop);
                addLog(draft, logLine, 'bad');
              } else {
                addLog(draft, logLine);
              }
            },
            [
              {
                id: uid('cond_ign'),
                kicker: slighted ? 'Cool Reception' : 'Moved On',
                title: slighted ? 'Slightly Awkward' : 'Kept It Professional',
                tone: slighted ? 'bad' : 'default',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Report them to the Dean',
        variant: 'primary',
        onClick: () => {
          const winOdds = clamp(
            62 + (s.karma - 50) * 0.22 + (s.grades - 50) * 0.16,
            60,
            78,
          ) / 100;
          const sidedWithYou = Math.random() < winOdds;
          const happyGain = rand(8, 12);
          const karmaGain = rand(8, 14);
          const logLine = (
            sidedWithYou ? pick(CONDUCT_REPORT_WIN_LOGS) : pick(CONDUCT_REPORT_LOSE_LOGS)
          ).replace(/\{prof\}/g, prof.name);

          onMutate(
            (draft) => {
              const p = ensureProf(draft);
              if (sidedWithYou) {
                draft.karma = clamp(draft.karma + karmaGain);
                draft.happiness = clamp(draft.happiness + happyGain);
                p.rel = 0;
                p.formerRole = 'Faculty';
                p.role = 'Ex';
                addLog(draft, logLine, 'milestone');
              } else {
                p.rel = clamp(p.rel - rand(18, 30));
                draft.grades = clamp(draft.grades - rand(6, 12));
                draft.happiness = clamp(draft.happiness - rand(5, 10));
                addLog(draft, logLine, 'bad');
              }
            },
            [
              {
                id: uid('cond_rep'),
                kicker: sidedWithYou ? 'Action Taken' : 'Dismissed',
                title: sidedWithYou ? 'Dean Sided With You' : 'Report Dismissed',
                tone: sidedWithYou ? 'good' : 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Go along with it',
        variant: 'danger',
        onClick: () => {
          const roll = Math.random();
          const goodCut = clamp(54 + (prof.rel - 50) * 0.18, 52, 66) / 100;
          const awkCut = goodCut + 0.26;
          const outcome: 'good' | 'awkward' | 'policy' =
            roll < goodCut ? 'good' : roll < awkCut ? 'awkward' : 'policy';
          const expelled = outcome === 'policy' && Math.random() < 0.28;
          const relGain = rand(30, 50);
          const relLoss = rand(15, 25);
          const happyLoss = rand(8, 15);
          const logLine = (
            outcome === 'good'
              ? pick(CONDUCT_ALONG_GOOD_LOGS)
              : outcome === 'awkward'
                ? pick(CONDUCT_ALONG_AWK_LOGS)
                : expelled
                  ? `The university expelled me after investigating my inappropriate conduct with ${prof.name}.`
                  : pick(CONDUCT_ALONG_POLICY_LOGS)
          ).replace(/\{prof\}/g, prof.name);

          onMutate(
            (draft) => {
              const p = ensureProf(draft);
              if (outcome === 'good') {
                p.rel = clamp(p.rel + relGain);
                draft.grades = clamp(draft.grades + rand(8, 14));
                draft.karma = clamp(draft.karma - 5);
                addLog(draft, logLine, 'milestone');
              } else if (outcome === 'awkward') {
                p.rel = clamp(p.rel - relLoss);
                draft.happiness = clamp(draft.happiness - happyLoss);
                addLog(draft, logLine, 'bad');
              } else {
                p.rel = clamp(p.rel - 25);
                draft.karma = clamp(draft.karma - 12);
                draft.happiness = clamp(draft.happiness - (expelled ? 24 : 14));
                draft.grades = clamp(draft.grades - 10);
                if (expelled) {
                  draft.education = null;
                  draft.droppedOut = true;
                }
                addLog(draft, logLine, 'bad');
              }
            },
            [
              {
                id: uid('cond_flirt'),
                kicker:
                  outcome === 'good'
                    ? 'Favorable Treatment'
                    : outcome === 'awkward'
                      ? 'Backfired'
                      : expelled
                        ? 'Expelled!'
                        : 'Academic Probation',
                title:
                  outcome === 'good'
                    ? 'Grade Boosted'
                    : outcome === 'awkward'
                      ? 'Super Awkward'
                      : expelled
                        ? 'Policy Violation'
                        : 'Ethics Review',
                tone: outcome === 'good' ? 'good' : 'bad',
                body: `${logLine}${outcome === 'good' ? ` (${pr.Sub} clearly favors you now.)` : ''}`,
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
 * 3. PARENTS OFFERING A FAMILY PET (Ages 5–17, ~13% / yr if < 3 living pets)
 * ============================================================================ */

interface PetOfferSpec {
  kind: Pet['kind'];
  breedLabel: string;
  names: string[];
}

const PET_OFFERS: PetOfferSpec[] = [
  { kind: 'Dog', breedLabel: 'Golden Retriever puppy', names: ['Barnaby', 'Sunny', 'Cooper', 'Daisy', 'Maple'] },
  { kind: 'Dog', breedLabel: 'Corgi puppy', names: ['Biscuit', 'Waffles', 'Mochi', 'Peanut', 'Teddy'] },
  { kind: 'Dog', breedLabel: 'French Bulldog puppy', names: ['Winston', 'Lola', 'Gus', 'Frankie', 'Rocco'] },
  { kind: 'Dog', breedLabel: 'rescue mutt', names: ['Pepper', 'Banjo', 'Buddy', 'Clover', 'Scout'] },
  { kind: 'Cat', breedLabel: 'fluffy Ragdoll kitten', names: ['Mittens', 'Cloud', 'Oliver', 'Luna', 'Willow'] },
  { kind: 'Cat', breedLabel: 'orange tabby kitten', names: ['Marmalade', 'Cheddar', 'Pumpkin', 'Ginger', 'Leo'] },
  { kind: 'Cat', breedLabel: 'tuxedo shelter cat', names: ['Salem', 'Domino', 'Oreo', 'Olive', 'Attila'] },
  { kind: 'Rabbit', breedLabel: 'Holland Lop bunny', names: ['Thumper', 'Pickle', 'Marshmallow', 'Hazel', 'Pip'] },
  { kind: 'Bird', breedLabel: 'chatty parakeet', names: ['Kiwi', 'Echo', 'Mango', 'Sky', 'Chirpy'] },
  { kind: 'Hamster', breedLabel: 'Syrian hamster', names: ['Nugget', 'Nibbles', 'Dumpling', 'Bean', 'Gizmo'] },
];

const PET_OFFER_SOURCES = [
  'at the local animal shelter',
  'from a neighbor whose pet just had babies',
  'through a weekend rescue event downtown',
  'from a family friend moving overseas',
  'at the pet shop down the street',
];

const SIBLING_INSULTS = [
  'a total buzzkill',
  'a selfish loser',
  'the worst sibling ever',
  'a heartless weirdo',
  'a boring nerd',
  'a miserable party-pooper',
  'a complete jerk',
  'a big crybaby',
];

const PET_REFUSE_COMPLAIN_LOGS = [
  'My {sibRole}, {sibName}, complained for days after I told our parents we shouldn’t get a {breed}.',
  '{sibName} gave me the silent treatment all week because I turned down the {breed}.',
  'My {sibRole}, {sibName}, whined nonstop about missing out on a {breed} named {petName}.',
  '{sibName} kept drawing sad pictures of a {breed} and taping them to my bedroom door.',
];

const PET_REFUSE_INSULT_LOGS = [
  'My {sibRole}, {sibName}, called me {insult} after I refused to let our parents get a {breed}.',
  '{sibName} screamed that I was {insult} for saying no to adopting a {breed}.',
  'I got called {insult} at the dinner table by {sibName} over turning down the {breed}.',
];

const PET_REFUSE_SCUFFLE_LOGS = [
  'My {sibRole}, {sibName}, shoved me hard in frustration because I refused to let our parents get a {breed}.',
  '{sibName} snapped over the {breed} and whacked me with a pillow-turned-book (-{dmg} Health)!',
  'My furious {sibRole}, {sibName}, tackled me on the stairs after I turned down the {breed} (-{dmg} Health).',
];

export function rollFamilyPetOfferPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 5 || s.age > 17 || s.inOrphanage || s.jailYears > 0) return null;
  const livingParents = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Mother' || p.role === 'Father'),
  );
  if (!livingParents.length) return null;
  const livingPets = s.pets.filter((p) => p.diedAt == null);
  if (livingPets.length >= 3) return null;
  if (Math.random() > 0.13) return null;

  const offer = pick(PET_OFFERS);
  const petName = pick(offer.names);
  const source = pick(PET_OFFER_SOURCES);
  const livingSibs = s.people.filter((p) => p.diedAt == null && p.role === 'Sibling');
  const sib = livingSibs.length > 0 ? pick(livingSibs) : null;
  const sibRole = sib ? (sib.gender === 'F' ? 'sister' : 'brother') : '';
  const sibIsAtHome = sib ? npcAgeOf(sib, s.age) <= 20 : false;
  const homeSib = sibIsAtHome ? sib : null;
  const parentLabel = livingParents.length > 1 ? 'Your parents' : `Your ${livingParents[0].role.toLowerCase()}`;

  const body = homeSib
    ? `${parentLabel} found a ${offer.breedLabel} ${source} and are thinking about adopting it for you and your ${sibRole}, ${homeSib.name}, to share.\n\nWhat do you say?`
    : `${parentLabel} found a ${offer.breedLabel} ${source} and are thinking about adopting it for you.\n\nWhat do you say?`;

  return {
    id: uid('pet_offer'),
    kicker: 'Family Pet',
    title: `Adopt a ${offer.kind}?`,
    tone: 'default',
    body,
    buttons: [
      {
        label: 'Accept the pet!',
        variant: 'primary',
        onClick: () => {
          sfx.pet(offer.kind, s.muted);
          const happyGain = rand(10, 20);
          const parentGain = rand(5, 15);
          const sibGain = rand(5, 15);
          const acceptLines = [
            `My family adopted a ${offer.breedLabel} named ${petName}!`,
            `We brought home ${petName}, a sweet ${offer.breedLabel} we found ${source}!`,
            `I said yes to the ${offer.breedLabel}—meet our newest family member, ${petName}!`,
          ];
          const logLine = pick(acceptLines);

          onMutate(
            (draft) => {
              const newPet = createPet(offer.kind, petName, {
                breed: offer.breedLabel,
                ownership: homeSib ? 'Family' : 'Personal',
              });
              newPet.sinceAge = draft.age;
              draft.pets.push(newPet);
              draft.happiness = clamp(draft.happiness + happyGain);
              draft.people.forEach((p) => {
                if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                  p.rel = clamp(p.rel + parentGain);
                }
                if (homeSib && p.id === homeSib.id) {
                  p.rel = clamp(p.rel + sibGain);
                }
              });
              addLog(draft, logLine, 'milestone');
            },
            [
              {
                id: uid('pet_yes'),
                kicker: 'New Pet!',
                title: `Welcome, ${petName}!`,
                tone: 'good',
                body: `${logLine} Your parents are covering all purchase and vet costs while you’re under 18.`,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Refuse the pet',
        variant: 'secondary',
        onClick: () => {
          if (!homeSib) {
            const mildDip = Math.random() < 0.5 ? rand(2, 5) : 0;
            const onlyChildLogs = [
              `I told my family I didn’t want a ${offer.breedLabel}, and they respected my decision.`,
              `I turned down the chance to adopt a ${offer.breedLabel}. Maybe another year.`,
              `I passed on the ${offer.breedLabel} because I didn’t feel ready for the responsibility.`,
            ];
            const logLine = pick(onlyChildLogs);
            onMutate(
              (draft) => {
                if (mildDip > 0) {
                  draft.people.forEach((p) => {
                    if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                      p.rel = clamp(p.rel - mildDip);
                    }
                  });
                }
                addLog(draft, logLine);
              },
              [
                {
                  id: uid('pet_no_solo'),
                  kicker: 'No Pet',
                  title: 'Decision Respected',
                  tone: 'default',
                  body: logLine,
                  dismissibleBackdrop: true,
                },
              ],
            );
            return;
          }

          // Sibling Petulance / Craziness roll (~45% complain, ~35% insult, ~20% scuffle)
          const craziness = homeSib.stats.Craziness ?? 50;
          const scuffleCut = craziness >= 80 ? 0.34 : craziness >= 65 ? 0.2 : 0.1;
          const insultCut = scuffleCut + (craziness >= 70 ? 0.4 : 0.32);
          const roll = Math.random();
          const reaction: 'scuffle' | 'insult' | 'complain' =
            roll < scuffleCut ? 'scuffle' : roll < insultCut ? 'insult' : 'complain';

          const dmg = rand(5, 15);
          const insult = pick(SIBLING_INSULTS);
          const sibDrop =
            reaction === 'scuffle'
              ? rand(40, 60)
              : reaction === 'insult'
                ? rand(25, 40)
                : rand(15, 30);
          const happyDrop =
            reaction === 'scuffle'
              ? rand(10, 16)
              : reaction === 'insult'
                ? rand(8, 15)
                : rand(5, 10);

          const template =
            reaction === 'scuffle'
              ? pick(PET_REFUSE_SCUFFLE_LOGS)
              : reaction === 'insult'
                ? pick(PET_REFUSE_INSULT_LOGS)
                : pick(PET_REFUSE_COMPLAIN_LOGS);
          const logLine = template
            .replace(/\{sibRole\}/g, sibRole)
            .replace(/\{sibName\}/g, homeSib.name)
            .replace(/\{breed\}/g, offer.breedLabel)
            .replace(/\{petName\}/g, petName)
            .replace(/\{insult\}/g, insult)
            .replace(/\{dmg\}/g, String(dmg));

          if (reaction === 'scuffle') sfx.damage(s.gender, s.muted);

          onMutate(
            (draft) => {
              const targetSib = draft.people.find((p) => p.id === homeSib.id);
              if (targetSib) targetSib.rel = clamp(targetSib.rel - sibDrop);
              draft.happiness = clamp(draft.happiness - happyDrop);
              if (reaction === 'scuffle') {
                draft.health = clamp(draft.health - dmg);
              }
              addLog(draft, logLine, 'bad');
            },
            [
              {
                id: uid('pet_no_sib'),
                kicker:
                  reaction === 'scuffle'
                    ? 'Sibling Scuffle!'
                    : reaction === 'insult'
                      ? 'Insulted!'
                      : 'Sulking Sibling',
                title: `${homeSib.name} Is Furious`,
                tone: 'bad',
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
