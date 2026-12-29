import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { rollStiExposure } from './diseaseSystem';
import { buildIncomingPrankPopup, maybeEscalateFriendToEnemy } from './friendsAndExes';
import { addLog, createNpc } from './engine';
import { buildAlcoholOfferPopup, buildDrugOfferPopup } from './substanceEvents';
import { CharacterState, Gender, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const RUMORS = [
  'you never tip waiters',
  'you got kicked out of a buffet',
  'you still sleep with a nightlight',
  'you secretly eat paste',
  'you cheated on your last exam',
];
const WEAPONS = ['a baseball bat', 'a pipe wrench', 'a switchblade', 'a crowbar', 'a handgun'];
const CONCERTS = ['pop', 'rock', 'hip-hop', 'indie', 'electronic'];
const INSULTS = ['idiot', 'loser', 'jerk', 'snake', 'clown'];

function firstOf(name: string): string {
  return name.split(' ')[0] || name;
}

function currencySym(country: string): string {
  if (country === 'United Kingdom') return '£';
  if (country === 'France' || country === 'Ireland' || country === 'Spain') return '€';
  return '$';
}

export function rollYearlyFriendEnemyPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.jailYears > 0) return null;

  const friends = s.people.filter((p) => p.role === 'Friend');
  const enemies = s.people.filter((p) => p.role === 'Enemy');

  // Infancy & toddler childhood friend offer (ages 0–5)
  if (s.age < 6) {
    if (friends.length < 3 && Math.random() < 0.2) {
      const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
      const newName = `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`;
      return {
        id: uid('fr_baby'),
        kicker: 'New Friend',
        title: '🤗 Playdate Friend',
        body: `Your parents introduced you to another little kid named ${newName}. Want to become friends?`,
        buttons: [
          {
            label: 'Become friends',
            variant: 'primary',
            onClick: () =>
              onMutate((d) => {
                d.people.push(
                  createNpc({
                    name: newName,
                    role: 'Friend',
                    gender: g,
                    rel: rand(55, 78),
                    ageOffset: rand(0, 1),
                  }),
                );
                d.happiness = clamp(d.happiness + 6);
                addLog(d, `I made a childhood friend named ${newName}!`, 'milestone');
              }),
          },
          {
            label: 'Not now',
            variant: 'secondary',
            onClick: () => {},
          },
        ],
      };
    }
    return null;
  }

  // 1. Enemy Encounters (25–35%/yr when player has 1+ enemies)
  if (enemies.length > 0 && Math.random() < 0.3) {
    const enemy = pick(enemies);
    const fn = firstOf(enemy.name);
    if (Math.random() < 0.45) {
      // 🌻 Deflowered
      return {
        id: uid('en_garden'),
        kicker: 'Enemy',
        title: '🌻 Deflowered',
        body: `You hear a ruckus in your front yard and go outside to witness your enemy, ${fn}, trampling your gardenias.\nWhat will you do?`,
        buttons: [
          {
            label: 'Spray them with the garden hose',
            variant: 'primary',
            onClick: () => {
              const assaulted = Math.random() < 0.25;
              const dmg = rand(10, 20);
              if (assaulted) sfx.damage(s.gender, s.muted);
              onMutate((d) => {
                if (assaulted) {
                  d.health = clamp(d.health - dmg);
                  addLog(d, `I sprayed ${fn} with a garden hose, and they rushed me! (-${dmg} Health)`, 'bad');
                } else {
                  d.happiness = clamp(d.happiness + 10);
                  addLog(d, `I sprayed my enemy with a garden hose after witnessing them trample my gardenias.`);
                }
              });
            },
          },
          {
            label: 'Call the police',
            variant: 'secondary',
            onClick: () => {
              const caught = Math.random() < 0.7;
              if (caught) sfx.cops(s.muted);
              onMutate((d) => {
                d.karma = clamp(d.karma + 5);
                addLog(
                  d,
                  caught
                    ? `Police arrested ${fn} for trespassing and ruining my gardenias.`
                    : `${fn} fled before the police arrived.`,
                );
              });
            },
          },
          {
            label: 'Ignore it',
            variant: 'secondary',
            onClick: () => onMutate((d) => addLog(d, `I ignored ${fn} trampling my gardenias.`)),
          },
        ],
      };
    }

    // Encounter with weapon
    const weapon = pick(WEAPONS);
    return {
      id: uid('en_wpn'),
      kicker: 'Enemy Encounter',
      title: `⚠️ ${fn}`,
      body: `You see your enemy, ${fn}, standing there with ${weapon}.\nWhat will you do?`,
      buttons: [
        {
          label: 'Run away from them',
          variant: 'primary',
          onClick: () => {
            const safe = Math.random() < (s.health >= 65 ? 0.74 : 0.6);
            const dmg = rand(20, 48);
            if (!safe) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              if (safe) addLog(d, `I spotted ${fn} with ${weapon} and ran away safely!`);
              else {
                d.health = clamp(d.health - dmg);
                addLog(d, `${fn} caught me and hit me with ${weapon}! (-${dmg} Health)`, 'bad');
              }
            });
          },
        },
        {
          label: 'Reason with them',
          variant: 'secondary',
          onClick: () => {
            const ok = Math.random() < 0.4;
            const dmg = rand(28, 65);
            if (!ok) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              if (ok) addLog(d, `I tried to reason with ${fn}, and they actually walked away.`);
              else {
                d.health = clamp(d.health - dmg);
                addLog(d, `I tried to reason with ${fn}, but they attacked me with ${weapon}! (-${dmg} Health)`, 'bad');
                if (d.health <= 0) {
                  d.dead = true;
                  d.deathCause = `Killed by enemy ${enemy.name} with ${weapon}`;
                }
              }
            });
          },
        },
        {
          label: 'Beg them for forgiveness',
          variant: 'secondary',
          onClick: () => {
            const spared = Math.random() < 0.42;
            const dmg = rand(25, 60);
            if (!spared) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              if (spared) addLog(d, `I begged ${fn} for forgiveness and they lowered ${weapon}.`);
              else {
                d.health = clamp(d.health - dmg);
                addLog(d, `I begged ${fn} for forgiveness, but they struck me with ${weapon}! (-${dmg} Health)`, 'bad');
                if (d.health <= 0) {
                  d.dead = true;
                  d.deathCause = `Killed by enemy ${enemy.name} with ${weapon}`;
                }
              }
            });
          },
        },
        {
          label: 'Argue with them',
          variant: 'danger',
          onClick: () => {
            const dmg = rand(38, 80);
            sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              d.health = clamp(d.health - dmg);
              addLog(d, `I argued with ${fn} while they held ${weapon} and got badly hurt (-${dmg} Health)!`, 'bad');
              if (d.health <= 0) {
                d.dead = true;
                d.deathCause = `Killed by enemy ${enemy.name} with ${weapon}`;
              }
            });
          },
        },
      ],
    };
  }

  // 2. Unfriended check when a friend's relationship sits <20%
  const neglected = friends.find((f) => f.rel < 20);
  if (neglected && Math.random() < 0.5) {
    const fn = firstOf(neglected.name);
    return {
      id: uid('fr_unf'),
      kicker: 'Unfriended',
      title: `😧 ${fn}`,
      body: `Your friend, ${fn}, has unfriended you.\nWhat will you do?`,
      buttons: [
        {
          label: 'Try to salvage our friendship',
          variant: 'primary',
          onClick: () => {
            const saved = Math.random() < 0.42;
            onMutate((d) => {
              const target = d.people.find((p) => p.id === neglected.id);
              if (!target) return;
              if (saved) {
                target.rel = 42;
                addLog(d, `I patched things up and salvaged my friendship with ${fn}!`);
              } else {
                d.people = d.people.filter((p) => p.id !== neglected.id);
                d.happiness = clamp(d.happiness - 10);
                addLog(d, `I tried to salvage things, but ${fn} unfriended me anyway.`, 'bad');
              }
            });
          },
        },
        {
          label: 'Let them go',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.people = d.people.filter((p) => p.id !== neglected.id);
              d.happiness = clamp(d.happiness - 8);
              addLog(d, `I let ${fn} walk out of my life.`);
            }),
        },
        {
          label: 'Insult them one last time',
          variant: 'danger',
          onClick: () =>
            onMutate(
              (d) => {
                const target = d.people.find((p) => p.id === neglected.id);
                if (target) target.role = 'Enemy';
                d.happiness = clamp(d.happiness - 6);
                addLog(d, `I insulted ${fn} on the way out. We are enemies now!`, 'bad');
              },
              [
                {
                  id: uid('unf_ins'),
                  kicker: 'Done for good',
                  title: 'Enemy Made',
                  tone: 'bad',
                  body: `${fn} is now your enemy.`,
                  dismissLabel: 'OK',
                },
              ],
            ),
        },
      ],
    };
  }

  // 3. Best Friends upgrade check
  const bfCandidate = friends.find((f) => f.rel >= 90 && !f.isBestFriend);
  if (bfCandidate && Math.random() < 0.25) {
    const fn = firstOf(bfCandidate.name);
    const oldBf = friends.find((f) => f.isBestFriend);
    return {
      id: uid('fr_bf'),
      kicker: 'Best Friends',
      title: `💛 Best Friends`,
      body: `Your friend, ${fn}, wants to become best friends with you.${oldBf ? `\n(You are already best friends with ${firstOf(oldBf.name)})` : ''}\nWhat will you do?`,
      buttons: [
        {
          label: 'Agree to become best friends',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              if (oldBf) {
                const prev = d.people.find((p) => p.id === oldBf.id);
                if (prev) {
                  prev.isBestFriend = false;
                  prev.rel = clamp(prev.rel - rand(25, 40));
                }
              }
              const next = d.people.find((p) => p.id === bfCandidate.id);
              if (next) {
                next.isBestFriend = true;
                next.rel = clamp(next.rel + 15);
              }
              d.happiness = clamp(d.happiness + 10);
              addLog(d, `My friend, ${fn}, and I became best friends.`, 'milestone');
            }),
        },
        {
          label: 'Stay as friends only',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              const target = d.people.find((p) => p.id === bfCandidate.id);
              if (target) target.rel = clamp(target.rel - rand(20, 32));
              addLog(d, `I told ${fn} I wanted to stay regular friends.`);
            }),
        },
      ],
    };
  }

  // 4. New Friend offer (when <6 friends)
  if (friends.length < 6 && Math.random() < 0.22) {
    const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
    const newName = `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`;
    return {
      id: uid('fr_new'),
      kicker: 'New Friend',
      title: '🤗 New Friend',
      body: `A person named ${newName} wants to become your friend.\nWhat will you do?`,
      buttons: [
        {
          label: 'Become friends with them',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const f = createNpc({
                name: newName,
                role: 'Friend',
                gender: g,
                rel: rand(55, 78),
                ageOffset: rand(-3, 3),
              });
              d.people.push(f);
              d.happiness = clamp(d.happiness + 8);
              addLog(d, `I became friends with ${newName}.`, 'milestone');
            }),
        },
        {
          label: 'Reject them',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 8);
            }),
        },
      ],
    };
  }

  if (!friends.length || Math.random() > 0.26) return null;

  const friend = pick(friends);
  const fn = firstOf(friend.name);
  const roll = Math.random();

  // Incoming Prank from a Friend (ages 10+)
  if (s.age >= 10 && roll < 0.16) {
    return buildIncomingPrankPopup(s, friend, onMutate);
  }

  // Everyday loyalty events
  if (roll < 0.26) {
    return {
      id: uid('fr_conc'),
      kicker: 'Concert',
      title: '🎤 Concert',
      body: `Your friend, ${fn}, has tickets to a ${pick(CONCERTS)} concert and invites you to go with them.\nWhat will you do?`,
      buttons: [
        {
          label: "Let's go!",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const t = d.people.find((p) => p.id === friend.id);
              if (t) t.rel = clamp(t.rel + rand(15, 22));
              d.happiness = clamp(d.happiness + 12);
              addLog(d, `I went to a concert with my friend, ${fn}!`);
            }),
        },
        {
          label: "I don't feel like it",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              const t = d.people.find((p) => p.id === friend.id);
              if (t) t.rel = clamp(t.rel - 12);
              addLog(d, `I turned down ${fn}'s concert invite.`);
            }),
        },
      ],
    };
  }

  if (roll < 0.26) {
    return {
      id: uid('fr_tire'),
      kicker: 'Deflated',
      title: '🚗 Deflated',
      body: `Your friend, ${fn}, calls while you are sleeping and says they are on the side of the road with a flat tire and need your help.\nWhat will you do?`,
      buttons: [
        {
          label: 'Help them change the tire',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const t = d.people.find((p) => p.id === friend.id);
              if (t) t.rel = clamp(t.rel + rand(18, 25));
              d.karma = clamp(d.karma + 8);
              addLog(d, `I went to help my friend change a flat tire in the middle of the night, even though they called me while I was sleeping.`);
            }),
        },
        {
          label: 'Arrange a ride',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.cash = Math.max(0, d.cash - 35);
              addLog(d, `I arranged a ride for ${fn} instead of going out myself.`);
            }),
        },
        {
          label: "I can't be bothered",
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              const t = d.people.find((p) => p.id === friend.id);
              if (t) t.rel = clamp(t.rel - 22);
              d.karma = clamp(d.karma - 5);
              addLog(d, `I ignored ${fn}'s flat tire call and went back to sleep.`);
            }),
        },
      ],
    };
  }

  if (roll < 0.36 && s.age >= 18) {
    return {
      id: uid('fr_booze'),
      kicker: 'Free Booze',
      title: '🥃 Free Booze',
      body: `While on a group tour at a whiskey distillery, you encounter a table of free samples stating "one per person", but you see ${fn} doing shots.\nWhat will you do?`,
      buttons: [
        {
          label: 'Stop that!',
          variant: 'primary',
          onClick: () =>
            onMutate(
              (d) => {
                const t = d.people.find((p) => p.id === friend.id);
                if (t) t.rel = clamp(t.rel - 10);
                d.karma = clamp(d.karma + 5);
                addLog(d, `I insisted my friend ${fn} discontinue doing free shots of whiskey at a distillery tour because the sign explicitly said one per person.`);
              },
              [
                {
                  id: uid('fb_stop'),
                  kicker: "Don't you dare!",
                  title: 'Stopped',
                  tone: 'good',
                  body: `You told ${fn} to respect the one-per-person sign.`,
                  dismissLabel: 'OK',
                },
              ],
            ),
        },
        {
          label: 'Shot! Shot! Shot!',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              const t = d.people.find((p) => p.id === friend.id);
              if (t) t.rel = clamp(t.rel + 12);
              addLog(d, `I encouraged my friend to continue doing free shots of whiskey at a distillery tour even though the sign explicitly said one per person.`);
            }),
        },
        {
          label: "Let's go shot for shot!",
          variant: 'danger',
          onClick: () =>
            onMutate(() => {}, [buildAlcoholOfferPopup(s, onMutate, 'party')]),
        },
      ],
    };
  }

  if (roll < 0.48 && s.age >= 18) {
    // 😈 Rumor
    const rumor = pick(RUMORS);
    return {
      id: uid('fr_rum'),
      kicker: 'Rumor',
      title: '😈 Rumor',
      body: `Your friend, ${fn}, started a rumor that ${rumor}.\nWhat will you do?`,
      buttons: [
        {
          label: 'Deny it',
          variant: 'primary',
          onClick: () => {
            const assaulted = Math.random() < 0.55;
            if (assaulted) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              const t = d.people.find((p) => p.id === friend.id);
              if (t) t.rel = clamp(t.rel - 18);
              if (assaulted) {
                d.happiness = clamp(d.happiness - 16);
                d.health = clamp(d.health - rand(8, 16));
                addLog(d, `I denied the rumor to everyone I know, and ${fn} argued and assaulted me!`, 'bad');
              } else {
                addLog(d, 'I denied it to everyone I know.');
              }
            });
          },
        },
        {
          label: 'Start a rumor about them',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              const t = d.people.find((p) => p.id === friend.id);
              if (t) {
                t.rel = clamp(t.rel - 40);
                maybeEscalateFriendToEnemy(t);
              }
              d.karma = clamp(d.karma - 10);
              addLog(d, `I started a rumor that ${fn} ${pick(RUMORS)}.`);
            }),
        },
        {
          label: "It doesn't bother me",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, `I brushed off a silly rumor started by ${fn}.`);
            }),
        },
      ],
    };
  }

  if (roll < 0.58 && s.age >= 16) {
    // 🔥 Up in Flames (arson insurance scam)
    return {
      id: uid('fr_fire'),
      kicker: 'Up in Flames',
      title: '🔥 Up in Flames',
      body: `Your friend, ${fn}, is looking to get some easy insurance money and asks if you'll double-set their car in a field.\nWhat will you do?`,
      buttons: [
        {
          label: 'Double set it',
          variant: 'danger',
          onClick: () => {
            const caught = Math.random() < 0.45;
            if (caught) sfx.cops(s.muted);
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 8);
              d.karma = clamp(d.karma - 15);
              if (caught) {
                d.criminalRecord += 1;
                d.jailYears = rand(1, 3);
                d.work = null;
                addLog(d, 'Police arrested me for helping torch a car for insurance fraud!', 'bad');
              } else {
                const t = d.people.find((p) => p.id === friend.id);
                if (t) t.rel = clamp(t.rel + 30);
                addLog(d, 'I helped my friend make a bogus insurance claim by torching their car in a field.');
              }
            });
          },
        },
        {
          label: 'No way',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              d.karma = clamp(d.karma + 8);
              addLog(d, "I refused to torch my friend's car for a bogus insurance claim.");
            }),
        },
        {
          label: 'Insult them',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              const t = d.people.find((p) => p.id === friend.id);
              if (t) t.rel = clamp(t.rel - 25);
              addLog(d, `I called ${fn} a ${pick(INSULTS)} for suggesting arson.`);
            }),
        },
      ],
    };
  }

  if (roll < 0.68 && s.age >= 8 && s.age <= 15) {
    // 📝 False Claim
    const sym = currencySym(s.country);
    return {
      id: uid('fr_claim'),
      kicker: 'False Claim',
      title: '📝 False Claim',
      body: `While playing in the neighborhood, ${fn} tells you to fake a fall on your neighbor's driveway so you can sue them.\nWhat will you do?`,
      buttons: [
        {
          label: "That's a bad idea",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              addLog(d, "I told my friend that faking a fall on the neighbor's driveway to sue them for cash sounded like a bad idea.");
            }),
        },
        {
          label: "That's a great idea",
          variant: 'danger',
          onClick: () => {
            const won = Math.random() < 0.18;
            const payout = rand(500, 3_500);
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              if (won) {
                d.cash += payout;
                addLog(d, `I faked a fall on the driveway and got a ${sym}${payout} settlement!`);
              } else {
                d.health = clamp(d.health - rand(10, 18));
                addLog(d, "I faked a fall on my friend's neighbor's driveway, but it only hurt a lot, and I didn't get any money.", 'bad');
              }
            });
          },
        },
      ],
    };
  }

  if (roll < 0.78 && s.age >= 18) {
    // 😈 Threesome
    const thirdName = `${pick(FIRST_NAMES[Math.random() < 0.5 ? 'F' : 'M'])} ${pick(LAST_NAMES)}`;
    return {
      id: uid('fr_3'),
      kicker: 'Kinky',
      title: '😈 Threesome',
      body: `You and your friend, ${fn}, have an opportunity to have a threesome with ${thirdName}.\nWhat will you do?`,
      buttons: [
        {
          label: "I'm in",
          variant: 'danger',
          onClick: () => {
            const preview = structuredClone(s);
            const beforeCount = preview.illnesses.length;
            const stiPop = Math.random() < 0.25 ? rollStiExposure(preview) : null;
            const stiName =
              preview.illnesses.length > beforeCount
                ? preview.illnesses[preview.illnesses.length - 1].name
                : null;
            onMutate(
              (d) => {
                const t = d.people.find((p) => p.id === friend.id);
                if (t) t.rel = clamp(t.rel + 25);
                d.happiness = clamp(d.happiness + rand(20, 28));
                addLog(d, `My friend, ${fn}, and I had a threesome with ${thirdName}.`, 'love');
                if (stiName && !d.illnesses.some((i) => i.name === stiName)) {
                  d.illnesses.push({ name: stiName, severity: 4, yearsActive: 0 });
                  addLog(d, `I have been diagnosed with ${stiName}.`, 'bad');
                }
              },
              stiPop ? [stiPop] : undefined,
            );
          },
        },
        {
          label: 'No way!',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, `I turned down a threesome with ${fn} and ${thirdName}.`)),
        },
      ],
    };
  }

  if (roll < 0.88 && s.age >= 16) {
    // Party Time / Drug friend invite
    return Math.random() < 0.5
      ? buildDrugOfferPopup(s, onMutate, 'party')
      : buildAlcoholOfferPopup(s, onMutate, 'party');
  }

  // Fallback: 👂 Advice
  return {
    id: uid('fr_adv'),
    kicker: 'Advice',
    title: '👂 Advice',
    body: `Your friend, ${fn}, asks for your advice about a tough personal decision.\nWhat will you do?`,
    buttons: [
      {
        label: 'Give them good advice',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const t = d.people.find((p) => p.id === friend.id);
            if (t) t.rel = clamp(t.rel + 14);
            d.karma = clamp(d.karma + 6);
            addLog(d, 'I gave them the best advice I could.');
          }),
      },
      {
        label: 'Give them bad advice',
        variant: 'danger',
        onClick: () =>
          onMutate((d) => {
            const t = d.people.find((p) => p.id === friend.id);
            if (t) t.rel = clamp(t.rel - 18);
            d.karma = clamp(d.karma - 6);
            addLog(d, 'I intentionally misled them by giving them bad advice.');
          }),
      },
      {
        label: "I can't help them with that",
        variant: 'secondary',
        onClick: () => onMutate((d) => addLog(d, "I told them that I couldn't help with that.")),
      },
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const t = d.people.find((p) => p.id === friend.id);
            if (t) t.rel = clamp(t.rel - 10);
            addLog(d, 'I ignored them.');
          }),
      },
    ],
  };
}
