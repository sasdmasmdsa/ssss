import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, pick, pronounOf, rand, uid } from './utils';

function getPopularity(s: CharacterState): number {
  return s.schoolPopularity ?? clamp(s.looks * 0.4 + s.happiness * 0.35 + 15, 15, 85);
}

function markSeen(draft: CharacterState, key: string) {
  if (!draft.seenEvents) draft.seenEvents = [];
  if (!draft.seenEvents.includes(key)) draft.seenEvents.push(key);
}

/* ============================================================================
 * 1. FIRST KISS (One-time milestone, ages 10–17, ~25–35% / yr)
 * ============================================================================ */

const KISS_SPOTS = [
  'behind the school bleachers after class',
  'under the weeping willow at the edge of the field',
  'by the empty lockers after everyone went home',
  'on the swings at the neighborhood park',
  'walking home from the corner store together',
  'behind the gymnasium doors during lunch break',
  'sitting on the curb waiting for the bus',
];

const GOOD_TASTES = [
  'peppermint',
  'strawberry Lip Smackers',
  'cherry chapstick',
  'watermelon Jolly Rancher',
  'cotton candy',
  'cinnamon gum',
  'blue raspberry slushie',
  'vanilla soda',
  'bubblegum',
];

const BAD_TASTES = [
  'stale Doritos',
  'raw onions',
  'tuna salad',
  'garlic bread',
  'sour milk',
  'salt & vinegar chips',
  'cold coffee',
  'Cheetos dust',
  'pickles',
  'morning breath',
];

const AWKWARD_SAFE_KISS = [
  'we accidentally bumped noses and started giggling',
  'our teeth clacked together, which somehow made it even funnier',
  'my glasses got squished sideways right as we leaned in',
];

export function rollFirstKissPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 10 || s.age > 17 || s.jailYears > 0) return null;
  if (s.seenEvents?.includes('first_kiss')) return null;

  const pop = getPopularity(s);
  const odds = s.looks >= 50 && pop >= 50 ? 0.34 : 0.24;
  if (Math.random() > odds) return null;

  const peers = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Classmate' || p.role === 'Friend'),
  );
  // Weight slightly toward higher looks + relationship
  const sorted = [...peers].sort(
    (a, b) => b.rel * 0.6 + b.stats.Looks * 0.4 - (a.rel * 0.6 + a.stats.Looks * 0.4),
  );
  const existingPeer = sorted.length > 0 ? pick(sorted.slice(0, Math.min(3, sorted.length))) : null;
  const g: Gender = Math.random() < 0.5 ? 'M' : 'F';
  const partner: NPC =
    existingPeer ??
    createNpc({
      name: `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`,
      role: 'Classmate',
      gender: g,
      rel: rand(42, 74),
      ageOffset: rand(-1, 1),
    });
  const isNew = !existingPeer;
  const pr = pronounOf(partner.gender);
  const spot = pick(KISS_SPOTS);
  const alreadyDating = s.people.some((p) => p.role === 'Partner' && p.diedAt == null);

  const ensurePartner = (draft: CharacterState): NPC => {
    let found = draft.people.find((p) => p.id === partner.id);
    if (!found && isNew) {
      found = structuredClone(partner);
      draft.people.push(found);
    }
    return found ?? partner;
  };

  const makeAskOutPopup = (logLine: string): PopupRequest => ({
    id: uid('fk_date'),
    kicker: 'First Kiss 💕',
    title: `Date ${partner.name}?`,
    tone: 'good',
    body: `${logLine}\n\nBlushing, ${partner.name} asks if you want to be official!`,
    buttons: [
      {
        label: 'Yes, let’s date!',
        variant: 'primary',
        onClick: () => {
          onMutate((draft) => {
            const p = ensurePartner(draft);
            p.role = 'Partner';
            p.sinceAge = draft.age;
            p.rel = clamp(p.rel + 12);
            draft.happiness = clamp(draft.happiness + 12);
            addLog(draft, `💕 ${partner.name} and I started dating after our first kiss!`, 'love');
          });
        },
      },
      {
        label: 'Keep it casual',
        variant: 'secondary',
        onClick: () => {
          onMutate((draft) => {
            addLog(draft, `I told ${partner.name} I’d rather not rush into dating yet.`);
          });
        },
      },
    ],
  });

  return {
    id: uid('first_kiss'),
    kicker: 'First Kiss 💋',
    title: partner.name,
    body: `While hanging out ${spot}, your ${partner.role.toLowerCase()}, ${partner.name}, leans in to kiss you.\n\nHow do you react?`,
    buttons: [
      {
        label: 'Kiss with tongue',
        variant: 'primary',
        onClick: () => {
          const goodOdds = clamp(54 + (s.looks - 50) * 0.2, 50, 68) / 100;
          const liked = Math.random() < goodOdds;
          const relDelta = liked ? rand(25, 45) : rand(5, 15);
          const happyDelta = liked ? rand(15, 25) : -5;
          const askOut = liked && !alreadyDating && Math.random() < 0.3;
          const taste = liked ? pick(GOOD_TASTES) : pick(BAD_TASTES);
          const logLine = liked
            ? `I had my first kiss with ${partner.name}! We used tongue and ${pr.sub} tasted like ${taste}.`
            : `I kissed ${partner.name} with tongue for my first kiss. ${pr.Sub} told me my mouth tasted like ${taste}.`;

          onMutate(
            (draft) => {
              markSeen(draft, 'first_kiss');
              const p = ensurePartner(draft);
              p.rel = clamp(p.rel + relDelta);
              draft.happiness = clamp(draft.happiness + happyDelta);
              addLog(draft, `💋 ${logLine}`, liked ? 'love' : 'normal');
            },
            [
              askOut
                ? makeAskOutPopup(logLine)
                : {
                    id: uid('fk_tongue'),
                    kicker: liked ? 'First Kiss!' : 'Yikes',
                    title: liked ? 'Sweet Taste!' : 'Bad Review',
                    tone: liked ? 'good' : 'bad',
                    body: logLine,
                    dismissibleBackdrop: true,
                  },
            ],
          );
        },
      },
      {
        label: 'Kiss (no tongue)',
        variant: 'primary',
        onClick: () => {
          const awkward = Math.random() < 0.08;
          const relDelta = awkward ? 5 : rand(15, 30);
          const happyDelta = awkward ? rand(2, 6) : rand(10, 20);
          const askOut = !awkward && !alreadyDating && Math.random() < 0.2;
          const logLine = awkward
            ? `I had my first kiss with ${partner.name} (no tongue), though ${pick(AWKWARD_SAFE_KISS)}.`
            : `I had my first kiss with ${partner.name}. I made sure not to use any tongue.`;

          onMutate(
            (draft) => {
              markSeen(draft, 'first_kiss');
              const p = ensurePartner(draft);
              p.rel = clamp(p.rel + relDelta);
              draft.happiness = clamp(draft.happiness + happyDelta);
              addLog(draft, `💋 ${logLine}`, 'love');
            },
            [
              askOut
                ? makeAskOutPopup(logLine)
                : {
                    id: uid('fk_safe'),
                    kicker: awkward ? 'Cute & Goofy' : 'First Kiss!',
                    title: awkward ? 'Mildly Awkward' : 'Sweet Success',
                    tone: 'good',
                    body: logLine,
                    dismissibleBackdrop: true,
                  },
            ],
          );
        },
      },
      {
        label: 'Run away',
        variant: 'secondary',
        onClick: () => {
          const relLoss = rand(25, 45);
          const happyLoss = rand(10, 15);
          const logLine = `My ${partner.role.toLowerCase()}, ${partner.name}, tried to kiss me, so I panicked and ran away.`;

          onMutate(
            (draft) => {
              // Do NOT set first_kiss so it can happen later with someone else!
              const p = ensurePartner(draft);
              p.rel = clamp(p.rel - relLoss);
              draft.happiness = clamp(draft.happiness - happyLoss);
              draft.schoolPopularity = clamp(getPopularity(draft) - 5);
              addLog(draft, logLine, 'bad');
            },
            [
              {
                id: uid('fk_run'),
                kicker: 'Panicked!',
                title: 'Total Escape',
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

/* ============================================================================
 * 2. MOVIES (Neighborhood kids invite, ages 6–13, ~17% / yr)
 * ============================================================================ */

const NEIGHBOR_MOVIES = [
  'a new animated talking-animals movie',
  'a goofy superhero blockbuster',
  'a spooky-but-funny mystery movie',
  'a chaotic slapstick comedy sequel',
  'a giant-dinosaur island adventure',
  'a space-hamster sci-fi flick',
  'a hyped-up musical fairy tale',
  'a cartoon dog detective movie',
];

const MOVIE_GO_LOGS = [
  'I went to the movie theater with the kids next door to see {movie} and had a blast!',
  'The kids next door and I split a giant bucket of popcorn watching {movie}.',
  'I tagged along with the neighborhood kids to watch {movie} and laughed the whole way home.',
];

const MOVIE_SKIP_LOGS = [
  'The kids next door invited me to see {movie}, but I turned them down.',
  'I passed on watching {movie} with the neighborhood kids and stayed home instead.',
];

export function rollNeighborsMoviePopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 6 || s.age > 13 || s.inOrphanage || s.jailYears > 0) return null;
  if (Math.random() > 0.17) return null;

  const movie = pick(NEIGHBOR_MOVIES);

  return {
    id: uid('nb_movie'),
    kicker: 'Neighborhood Hangout',
    title: 'Movie Invite 🍿',
    body: `The kids next door are heading to the cinema to watch ${movie} and invited you to tag along!\n\nWhat will you do?`,
    buttons: [
      {
        label: 'Go with them',
        variant: 'primary',
        onClick: () => {
          const happyGain = rand(15, 25);
          const metNewFriend = Math.random() < 0.25;
          const fg: Gender = Math.random() < 0.5 ? 'F' : 'M';
          const newFriendName = `${pick(FIRST_NAMES[fg])} ${pick(LAST_NAMES)}`;
          const baseLog = pick(MOVIE_GO_LOGS).replace(/\{movie\}/g, movie);
          const logLine = metNewFriend
            ? `${baseLog} I even became friends with ${newFriendName}!`
            : baseLog;

          onMutate(
            (draft) => {
              draft.happiness = clamp(draft.happiness + happyGain);
              if (metNewFriend) {
                draft.people.push(
                  createNpc({
                    name: newFriendName,
                    role: 'Friend',
                    gender: fg,
                    rel: rand(55, 78),
                    ageOffset: rand(-1, 1),
                  }),
                );
              }
              addLog(draft, `🍿 ${logLine}`, metNewFriend ? 'milestone' : 'normal');
            },
            [
              {
                id: uid('nb_mov_yes'),
                kicker: metNewFriend ? 'New Friend!' : 'Fun Night',
                title: 'Great Movie!',
                tone: 'good',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Stay home',
        variant: 'secondary',
        onClick: () => {
          const dip = Math.random() < 0.5 ? rand(2, 5) : 0;
          const logLine = pick(MOVIE_SKIP_LOGS).replace(/\{movie\}/g, movie);
          onMutate(
            (draft) => {
              if (dip > 0) draft.happiness = clamp(draft.happiness - dip);
              addLog(draft, logLine);
            },
            [
              {
                id: uid('nb_mov_no'),
                kicker: 'Skipped',
                title: 'Maybe Next Time',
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
 * 3. SCHOOL CLUBS & SPORTS TRYOUTS (Ages 11–18, ~32–40% / yr)
 * ============================================================================ */

interface ClubDef {
  name: string;
  bonus?: 'smarts' | 'talent' | 'looks';
}

const SCHOOL_CLUBS: ClubDef[] = [
  { name: 'Drama Club', bonus: 'talent' },
  { name: 'Improv Troupe', bonus: 'talent' },
  { name: 'Film Club', bonus: 'talent' },
  { name: 'Choir', bonus: 'talent' },
  { name: 'School Band', bonus: 'talent' },
  { name: 'Chess Club', bonus: 'smarts' },
  { name: 'Debate Team', bonus: 'smarts' },
  { name: 'Robotics Club', bonus: 'smarts' },
  { name: 'Astronomy Club', bonus: 'smarts' },
  { name: 'Yearbook Committee' },
  { name: 'Anime Club' },
  { name: 'Student Council', bonus: 'looks' },
  { name: 'Photography Club' },
  { name: 'Environmental Club' },
];

const SCHOOL_SPORTS = [
  'Basketball Team',
  'Soccer Team',
  'Track & Field Team',
  'Baseball Team',
  'Swimming Team',
  'Volleyball Team',
  'Tennis Team',
  'Wrestling Team',
  'Cross Country Team',
  'Lacrosse Team',
  'Gymnastics Team',
];

export function rollClubOrTryoutPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  const inSecOrLate =
    s.education?.stage === 'secondary' || (s.education?.stage === 'primary' && s.age >= 11);
  if (!inSecOrLate || !s.education || s.age < 11 || s.age > 18 || s.jailYears > 0) return null;

  const existingClubs = s.education.clubs ?? [];
  const odds = existingClubs.length === 0 ? 0.38 : 0.28;
  if (Math.random() > odds) return null;

  const availClubs = SCHOOL_CLUBS.filter((c) => !existingClubs.includes(c.name));
  const availSports = SCHOOL_SPORTS.filter((sp) => !existingClubs.includes(sp));
  if (!availClubs.length && !availSports.length) return null;

  const isSport =
    availSports.length > 0 && (!availClubs.length || Math.random() < 0.5);

  if (isSport) {
    const sport = pick(availSports);
    return {
      id: uid('tryout'),
      kicker: 'Sports Tryouts',
      title: `Try Out for ${sport}?`,
      body: `You’ve been thinking about trying out for the school ${sport} this year.\n\nWill you give it a shot?`,
      buttons: [
        {
          label: 'Try out!',
          variant: 'primary',
          onClick: () => {
            const sportsBonus = s.specialTalent === 'Sports' ? 20 : 0;
            const makeOdds =
              clamp(
                44 + s.health * 0.35 + sportsBonus + (s.looks - 50) * 0.1,
                30,
                92,
              ) / 100;
            const madeTeam = Math.random() < makeOdds;

            if (madeTeam) {
              const popGain = rand(10, 20);
              const healthGain = rand(5, 10);
              const logLine = `I tried out for the school ${sport} and made the roster!`;
              onMutate(
                (draft) => {
                  if (draft.education && !draft.education.clubs.includes(sport)) {
                    draft.education.clubs.push(sport);
                  }
                  draft.health = clamp(draft.health + healthGain);
                  draft.looks = clamp(draft.looks + 5);
                  draft.schoolPopularity = clamp(getPopularity(draft) + popGain);
                  draft.happiness = clamp(draft.happiness + rand(10, 16));
                  addLog(draft, `🏅 ${logLine}`, 'milestone');
                },
                [
                  {
                    id: uid('tryout_ok'),
                    kicker: 'Made the Team!',
                    title: sport,
                    tone: 'good',
                    body: `${logLine} (+Health, +Looks, +Popularity)`,
                    dismissibleBackdrop: true,
                  },
                ],
              );
            } else {
              const logLine = `I tried out for the school ${sport}, but the coach cut me from the roster.`;
              onMutate(
                (draft) => {
                  draft.happiness = clamp(draft.happiness - rand(10, 15));
                  draft.schoolPopularity = clamp(getPopularity(draft) - 5);
                  addLog(draft, logLine, 'bad');
                },
                [
                  {
                    id: uid('tryout_no'),
                    kicker: 'Cut From Team',
                    title: 'Didn’t Make It',
                    tone: 'bad',
                    body: logLine,
                    dismissibleBackdrop: true,
                  },
                ],
              );
            }
          },
        },
        {
          label: 'Skip tryouts',
          variant: 'secondary',
          onClick: () => {
            onMutate((draft) => {
              addLog(draft, `I decided not to try out for the school ${sport} this year.`);
            });
          },
        },
      ],
    };
  }

  const club = pick(availClubs);
  return {
    id: uid('club_inv'),
    kicker: 'School Club',
    title: `Join ${club.name}?`,
    body: `A group of your friends at school are signing up for the ${club.name} and want you to join with them.\n\nWhat will you do?`,
    buttons: [
      {
        label: `Join the ${club.name}`,
        variant: 'primary',
        onClick: () => {
          const accepted = s.grades < 25 && getPopularity(s) < 25 ? Math.random() < 0.72 : Math.random() < 0.92;
          if (accepted) {
            const popGain = rand(5, 15);
            const relGain = rand(10, 20);
            const logLine = `I joined the ${club.name} at school along with my friends.`;
            onMutate(
              (draft) => {
                if (draft.education && !draft.education.clubs.includes(club.name)) {
                  draft.education.clubs.push(club.name);
                }
                draft.schoolPopularity = clamp(getPopularity(draft) + popGain);
                draft.happiness = clamp(draft.happiness + rand(6, 12));
                if (club.bonus === 'talent') draft.talent = clamp(draft.talent + rand(4, 8));
                if (club.bonus === 'smarts') draft.smarts = clamp(draft.smarts + rand(3, 6));
                draft.people.forEach((p) => {
                  if (p.diedAt == null && (p.role === 'Friend' || p.role === 'Classmate')) {
                    p.rel = clamp(p.rel + Math.round(relGain * 0.5));
                  }
                });
                addLog(draft, `🎭 ${logLine}`, 'milestone');
              },
              [
                {
                  id: uid('club_ok'),
                  kicker: 'Joined!',
                  title: club.name,
                  tone: 'good',
                  body: `${logLine}${club.bonus === 'talent' ? ' (+Acting Talent)' : club.bonus === 'smarts' ? ' (+Smarts)' : ''}`,
                  dismissibleBackdrop: true,
                },
              ],
            );
          } else {
            const logLine = `I tried joining the ${club.name}, but the club was full and turned me away.`;
            onMutate(
              (draft) => {
                draft.happiness = clamp(draft.happiness - 5);
                addLog(draft, logLine, 'bad');
              },
              [
                {
                  id: uid('club_no'),
                  kicker: 'Full',
                  title: 'Waitlisted',
                  tone: 'bad',
                  body: logLine,
                  dismissibleBackdrop: true,
                },
              ],
            );
          }
        },
      },
      {
        label: 'Decline',
        variant: 'secondary',
        onClick: () => {
          const annoyed = Math.random() < 0.16;
          const relLoss = rand(5, 10);
          onMutate(
            (draft) => {
              if (annoyed) {
                draft.people.forEach((p) => {
                  if (p.diedAt == null && p.role === 'Friend') {
                    p.rel = clamp(p.rel - relLoss);
                  }
                });
              }
              addLog(draft, `I turned down my friends’ invite to join the ${club.name}.`);
            },
            [
              {
                id: uid('club_dec'),
                kicker: 'Passed',
                title: 'Maybe Next Year',
                tone: 'default',
                body: annoyed
                  ? `Your friends seemed a little disappointed you skipped the ${club.name}.`
                  : `You politely passed on joining the ${club.name}.`,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
    ],
  };
}
