import { addLog } from './engine';
import { buildArrestPipelinePopup } from './justiceEvents';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

/**
 * Strict real-world calendar lock: October 20 through October 31 inclusive.
 */
export function isHalloweenWindow(now: Date = new Date()): boolean {
  return now.getMonth() === 9 && now.getDate() >= 20 && now.getDate() <= 31;
}

function currSym(country: string): string {
  if (country === 'United Kingdom') return '£';
  if (country === 'France' || country === 'Ireland' || country === 'Spain') return '€';
  return '$';
}

/**
 * Seasonal Halloween Events (6 scenarios, Oct 20 – Oct 31 only).
 * Trigger rate during active window: ~38% per age-up year.
 */
export function rollHalloweenEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (!isHalloweenWindow() || s.jailYears > 0) return null;
  if (Math.random() > 0.38) return null;

  const friends = s.people.filter((p) => p.role === 'Friend');
  const bestFriend = friends.find((f) => f.isBestFriend) ?? friends[0] ?? null;
  const pool: Array<() => PopupRequest> = [];

  // 1. 🏚️ Haunted Gingerbread House (ages 8+)
  if (s.age >= 8) {
    pool.push(() => {
      const choice = (label: string) => ({
        label,
        variant: 'primary' as const,
        onClick: () =>
          onMutate((d) => {
            d.happiness = clamp(d.happiness + rand(8, 12));
            d.people
              .filter((p) => p.role === 'Friend')
              .forEach((f) => (f.rel = clamp(f.rel + rand(5, 10))));
            addLog(d, `I decorated the attic of a haunted gingerbread house after ${label} with my friends on Halloween.`);
          }),
      });
      return {
        id: uid('hallow_gbh'),
        kicker: 'Halloween',
        title: '🏚️ Haunted Gingerbread House',
        body: "You and some friends decide to make a haunted gingerbread house on Halloween, with each person decorating a room based on their favorite spooky character. You're assigned the attic to decorate however you want.\nWhat will you choose?",
        buttons: [
          choice('Dracula'),
          choice('Jigsaw'),
          choice('The Invisible Man'),
          choice('Pennywise'),
        ],
      };
    });
  }

  // 2. 🎃 Smashing Pumpkins (ages 10–25, requires Friend/Best Friend)
  if (s.age >= 10 && s.age <= 25 && bestFriend) {
    const bf = bestFriend;
    const bfFirst = bf.name.split(' ')[0];
    pool.push(() => ({
      id: uid('hallow_pump'),
      kicker: 'Halloween',
      title: '🎃 Smashing Pumpkins',
      body: `On Halloween night, your ${bf.isBestFriend ? 'best friend' : 'friend'}, ${bfFirst}, says, "let's go out and bash some jack-o-lanterns!".\nWhat will you do?`,
      buttons: [
        {
          label: 'No thanks',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 5);
              const t = d.people.find((p) => p.id === bf.id);
              if (t) t.rel = clamp(t.rel - rand(10, 15));
              addLog(d, `I told ${bfFirst} I didn't want to smash jack-o-lanterns on Halloween.`);
            }),
        },
        {
          label: "Bash 'em up",
          variant: 'danger',
          onClick: () => {
            const caught = Math.random() < 0.3;
            if (caught) {
              if (s.age < 18) {
                onMutate((d) => {
                  d.karma = clamp(d.karma - 10);
                  d.smarts = clamp(d.smarts - 4);
                  d.happiness = clamp(d.happiness - 10);
                  d.people
                    .filter((p) => p.role === 'Mother' || p.role === 'Father')
                    .forEach((p) => (p.rel = clamp(p.rel - 15)));
                  addLog(d, 'A homeowner caught us smashing jack-o-lanterns and my parents grounded me!', 'bad');
                });
              } else {
                onMutate(
                  (d) => {
                    d.karma = clamp(d.karma - 10);
                    d.smarts = clamp(d.smarts - 4);
                    addLog(d, 'Police caught me smashing jack-o-lanterns on Halloween!', 'bad');
                  },
                  [buildArrestPipelinePopup(s, 'Vandalism', 1, onMutate)],
                );
              }
            } else {
              onMutate((d) => {
                const t = d.people.find((p) => p.id === bf.id);
                if (t) t.rel = clamp(t.rel + rand(20, 30));
                d.happiness = clamp(d.happiness + rand(10, 15));
                d.karma = clamp(d.karma - 10);
                d.smarts = clamp(d.smarts - 4);
                addLog(d, 'I went out with my best friend on Halloween night and smashed a bunch of jack-o-lanterns!');
              });
            }
          },
        },
        {
          label: 'Observe without participating',
          variant: 'secondary',
          onClick: () => {
            const caught = Math.random() < 0.15;
            onMutate((d) => {
              const t = d.people.find((p) => p.id === bf.id);
              if (t) t.rel = clamp(t.rel + 5);
              if (caught) {
                d.happiness = clamp(d.happiness - 8);
                addLog(d, `I only watched ${bfFirst} smash jack-o-lanterns, but I still got blamed by association.`, 'bad');
              } else {
                addLog(d, `I stood back and watched ${bfFirst} smash jack-o-lanterns on Halloween.`);
              }
            });
          },
        },
        {
          label: "Rat 'em out",
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 15);
              const t = d.people.find((p) => p.id === bf.id);
              if (t) {
                t.rel = clamp(t.rel - rand(60, 90));
                t.isBestFriend = false;
              }
              addLog(d, `I ratted ${bfFirst} out for smashing jack-o-lanterns on Halloween.`, 'bad');
            }),
        },
      ],
    }));
  }

  // 3. 🎃 Treating Tricksters (ages 18+)
  if (s.age >= 18) {
    const sym = currSym(s.country);
    pool.push(() => ({
      id: uid('hallow_trick'),
      kicker: 'Halloween',
      title: '🎃 Treating Tricksters',
      body: 'All Hallows Eve is drawing near! Decide now how you will participate in the holiday traditions.\nWhat will you do?',
      buttons: [
        {
          label: 'One piece of candy each',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + rand(5, 8));
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I handed out one piece of candy to each trick-or-treater on Halloween.');
            }),
        },
        {
          label: 'Pass out toothbrushes',
          variant: 'secondary',
          onClick: () => {
            const egged = Math.random() < 0.25;
            onMutate((d) => {
              d.karma = clamp(d.karma - 5);
              d.happiness = clamp(d.happiness - (egged ? 12 : 4));
              addLog(
                d,
                egged
                  ? 'I handed out toothbrushes on Halloween, and the neighborhood kids egged my house!'
                  : 'I passed out toothbrushes on Halloween and got plenty of groans from the kids.',
                egged ? 'bad' : 'normal',
              );
            });
          },
        },
        {
          label: 'Go all out!',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const cost = rand(20, 60);
              d.cash = Math.max(0, d.cash - cost);
              d.karma = clamp(d.karma + rand(15, 20));
              d.happiness = clamp(d.happiness + rand(10, 15));
              addLog(d, `I went all out on Halloween and handed out full-sized candy bars to trick-or-treaters! (-${sym}${cost})`, 'milestone');
            }),
        },
        {
          label: 'None for you',
          variant: 'secondary',
          onClick: () => {
            const tped = Math.random() < 0.3;
            onMutate((d) => {
              d.karma = clamp(d.karma - 10);
              if (tped) {
                d.happiness = clamp(d.happiness - 10);
                addLog(d, 'I turned off my porch lights on Halloween, and trick-or-treaters toilet-papered my yard!', 'bad');
              } else {
                addLog(d, 'I turned off my porch lights and skipped Halloween trick-or-treaters.');
              }
            });
          },
        },
      ],
    }));
  }

  // 4. 🕷️ Your Worst Nightmare (ages 12+)
  if (s.age >= 12) {
    pool.push(() => {
      const phobiaChoice = (label: string) => ({
        label,
        variant: 'primary' as const,
        onClick: () => {
          const passedOut = Math.random() < 0.35;
          onMutate((d) => {
            const f = d.people.find((p) => p.role === 'Friend');
            if (f) f.rel = clamp(f.rel + 10);
            if (passedOut) {
              d.happiness = clamp(d.happiness - rand(5, 8));
              addLog(d, `I actually passed out in a haunted house when I ran into ${label.toLowerCase()}! My friend laughed the whole way home.`);
            } else {
              d.happiness = clamp(d.happiness + rand(10, 15));
              addLog(d, `I went to a haunted house with my friend and screamed my head off when I encountered ${label.toLowerCase()}!`);
            }
          });
        },
      });
      return {
        id: uid('hallow_night'),
        kicker: 'Halloween',
        title: '🕷️ Your Worst Nightmare',
        body: 'You see an advertisement for a haunted house that promises to make you pass out. You excitedly text your friend and the two of you meet at the attraction. Outside, they ask what will terrify you the most if you encounter it inside.\nWhat will you say?',
        buttons: [
          phobiaChoice('Tight spaces'),
          phobiaChoice('Giant spiders'),
          phobiaChoice('Ghosts'),
          phobiaChoice('Snakes'),
        ],
      };
    });
  }

  // 5. 🐈 One Lucky Cat (ages 10+)
  if (s.age >= 10) {
    pool.push(() => {
      const catChoice = (label: string) => ({
        label,
        variant: 'primary' as const,
        onClick: () =>
          onMutate((d) => {
            d.happiness = clamp(d.happiness + rand(5, 8));
            const f = d.people.find((p) => p.role === 'Friend');
            if (f) f.rel = clamp(f.rel + rand(8, 12));
            addLog(d, `I told my friend that if I were a witch, I'd definitely want ${label} as my black cat.`);
          }),
      });
      return {
        id: uid('hallow_cat'),
        kicker: 'Halloween',
        title: '🐈 One Lucky Cat',
        body: "On Halloween, you and your friend are discussing what it would be like to be a real-life witch. Your friend declares that all iconic witches must own an iconic black cat. They ask you what famous black cat you'd own if you were a witch.\nWhat will you say?",
        buttons: [
          catChoice('Thackery Binx'),
          catChoice('Luna'),
          catChoice('Salem'),
          catChoice('Felix the Cat'),
        ],
      };
    });
  }

  // 6. 🏺 The Ghastly Grab (ages 18+)
  if (s.age >= 18) {
    pool.push(() => ({
      id: uid('hallow_pot'),
      kicker: 'Halloween',
      title: '🏺 The Ghastly Grab',
      body: 'On Halloween, you decide to work on your pottery at a studio downtown. When you start modeling the clay, you feel a ghostly presence lean into your back, gently take your hand, and help you shape your piece.\nWhat will you do?',
      buttons: [
        {
          label: 'Lean into it',
          variant: 'primary',
          onClick: () => {
            const magical = Math.random() < 0.87;
            onMutate((d) => {
              if (magical) {
                d.happiness = clamp(d.happiness + rand(15, 20));
                addLog(d, 'While working on pottery on Halloween, a friendly ghost leaned in and helped me shape my vase!', 'milestone');
              } else {
                d.happiness = clamp(d.happiness - 4);
                addLog(d, 'The ghost vanished right as I leaned in, ruining my clay vase.');
              }
            });
          },
        },
        {
          label: 'Ignore it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I ignored a ghostly presence at the pottery studio and finished my vase.');
            }),
        },
        {
          label: 'Run away',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - rand(8, 12));
              d.looks = clamp(d.looks - 4);
              addLog(d, 'I knocked over my clay and ran out of the pottery studio in front of everyone.', 'bad');
            }),
        },
        {
          label: 'Scream',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - rand(8, 12));
              d.looks = clamp(d.looks - 4);
              addLog(d, 'I screamed at a ghost in the pottery studio and knocked over my clay in embarrassment.', 'bad');
            }),
        },
      ],
    }));
  }

  if (!pool.length) return null;
  return pick(pool)();
}
