import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const CELEB_ADOPTERS = [
  'Angelina Jolie',
  'Madonna',
  'Brad Pitt',
  'Charlize Theron',
  'Sandra Bullock',
  'Nicole Kidman',
  'Hugh Jackman',
];

/**
 * Orphanage Events System (10 scenarios).
 * Unlocks ONLY when s.inOrphanage && s.age >= 1 && s.age <= 17.
 * Also applies the annual orphanage happiness drain (-5% to -15%/yr).
 */
export function rollOrphanageEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (!s.inOrphanage || s.age < 1 || s.age > 17 || s.dead) return null;

  // Annual orphanage morale drain
  const drain = rand(5, 15);
  s.happiness = clamp(s.happiness - drain);
  addLog(s, `Living in the orphanage continues to weigh on me. (-${drain}% Happiness)`, 'bad');

  // ~55% per-year event rate while inside the orphanage
  if (Math.random() > 0.55) return null;

  const pool: Array<() => PopupRequest> = [];

  // 1. 🥘 Special orders (all ages 1–17)
  pool.push(() => ({
    id: uid('orph_food'),
    kicker: 'Orphanage',
    title: '🥘 Special Orders',
    body: 'The orphanage policy states that on your birthday (if known), you can order any food to eat.\n\nWhat will you choose?',
    buttons: [
      {
        label: 'Hot dog',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const g = rand(5, 10);
            d.happiness = clamp(d.happiness + g);
            addLog(d, `I chose for my birthday meal at the orphanage an all-beef foot-long hot dog with grilled onions, ketchup, and brown mustard on a poppy seed bun. (+${g}% Happiness)`);
          }),
      },
      {
        label: "Mac n' cheese",
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const g = rand(5, 10);
            d.happiness = clamp(d.happiness + g);
            addLog(d, `I chose for my birthday meal at the orphanage an oven baked gruyere mac n' cheese with panko crust. (+${g}% Happiness)`);
          }),
      },
      {
        label: 'Pizza slice',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const g = rand(5, 10);
            d.happiness = clamp(d.happiness + g);
            addLog(d, `I chose for my birthday meal at the orphanage a fat slice of New York style pizza with double sausage, mushrooms, onions, and extra cheese. (+${g}% Happiness)`);
          }),
      },
      {
        label: 'Double PB&J',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const g = rand(5, 10);
            d.happiness = clamp(d.happiness + g);
            addLog(d, `I chose for my birthday meal at the orphanage a peanut butter and jelly sandwich with double peanut butter and double jelly. (+${g}% Happiness)`);
          }),
      },
    ],
  }));

  // 2. 😆 Fun and games (young kids 3–9)
  if (s.age >= 3 && s.age <= 9) {
    pool.push(() => ({
      id: uid('orph_games'),
      kicker: 'Orphanage',
      title: '😆 Fun and Games',
      body: 'Some volunteers are visiting the orphanage today and want to play fun games with the youngest kids.\n\nWhat game do you want to play?',
      buttons: [
        {
          label: 'Hide and seek',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const g = rand(8, 12);
              d.happiness = clamp(d.happiness + g);
              d.karma = clamp(d.karma + 4);
              addLog(d, `I played hide and seek with some fun people who volunteered at the orphanage. (+${g}% Happiness)`);
            }),
        },
        {
          label: 'Tag',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const g = rand(8, 12);
              d.happiness = clamp(d.happiness + g);
              d.karma = clamp(d.karma + 4);
              addLog(d, `I played tag with some fun people who volunteered at the orphanage. (+${g}% Happiness)`);
            }),
        },
        {
          label: 'Are you my mother?',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              const loss = rand(8, 12);
              d.happiness = clamp(d.happiness - loss);
              addLog(d, `I played the game "are you my mother" with some fun people who volunteered at the orphanage. (-${loss}% Happiness)`, 'bad');
            }),
        },
        {
          label: 'Doctor',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.happiness = clamp(d.happiness - 4);
              addLog(d, 'I played doctor with some fun people who volunteered at the orphanage. (-4% Smarts)', 'bad');
            }),
        },
      ],
    }));
  }

  // 3. 👤 New Kid on the Block
  pool.push(() => ({
    id: uid('orph_newkid'),
    kicker: 'Orphanage',
    title: '👤 New Kid on the Block',
    body: 'A new orphan just arrived at the orphanage.\n\nHow will you welcome them?',
    buttons: [
      {
        label: 'Befriend them',
        variant: 'primary',
        onClick: () => {
          const makeFriend = Math.random() < 0.25;
          const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
          const fName = `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`;
          onMutate((d) => {
            const gain = rand(8, 12);
            d.happiness = clamp(d.happiness + gain);
            d.karma = clamp(d.karma + 10);
            if (makeFriend) {
              d.people.push(
                createNpc({
                  name: fName,
                  role: 'Friend',
                  gender: g,
                  rel: rand(60, 82),
                  ageOffset: rand(-2, 2),
                }),
              );
              addLog(d, `I befriended a new orphan, ${fName}, who arrived at the orphanage. (+${gain}% Happiness)`, 'milestone');
            } else {
              addLog(d, `I befriended a new orphan who arrived at the orphanage. (+${gain}% Happiness)`);
            }
          });
        },
      },
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const loss = rand(8, 15);
            d.happiness = clamp(d.happiness - loss);
            addLog(d, `I deliberately ignored a new orphan who arrived at the orphanage. (-${loss}% Happiness)`, 'bad');
          }),
      },
      {
        label: 'Haze them',
        variant: 'danger',
        onClick: () => {
          const caught = Math.random() < 0.2;
          onMutate(
            (d) => {
              const loss = rand(8, 15);
              d.happiness = clamp(d.happiness - loss);
              d.karma = clamp(d.karma - 10);
              addLog(
                d,
                caught
                  ? `I gave a new orphan the rookie treatment by pulling several pranks on them. Staff caught me and punished me! (-${loss}% Happiness)`
                  : `I gave a new orphan the rookie treatment by pulling several pranks on them. (-${loss}% Happiness)`,
                'bad',
              );
            },
            caught
              ? [
                  {
                    id: uid('orph_haze_pun'),
                    kicker: 'Punished',
                    title: 'Caught by Staff',
                    tone: 'bad',
                    body: 'The orphanage staff caught you hazing the new kid and put you on extra chores.',
                  },
                ]
              : undefined,
          );
        },
      },
    ],
  }));

  // 4. 🌟 Self Improvement
  pool.push(() => ({
    id: uid('orph_self'),
    kicker: 'Orphanage',
    title: '🌟 Self Improvement',
    body: "You've been brainstorming ideas on how to make yourself more adoptable.\n\nWhich will you choose?",
    buttons: [
      {
        label: 'Be myself',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const g = rand(5, 8);
            d.happiness = clamp(d.happiness + g);
            addLog(d, `I decided to just be myself so the right family would adopt me. (+${g}% Happiness)`);
          }),
      },
      {
        label: 'Study harder',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const g = rand(4, 8);
            d.smarts = clamp(d.smarts + g);
            addLog(d, `I started studying harder at the orphanage to seem more adoptable. (+${g}% Smarts)`);
          }),
      },
      {
        label: 'Follow the rules',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            d.karma = clamp(d.karma + 4);
            d.smarts = clamp(d.smarts + 2);
            addLog(d, 'I followed every single rule at the orphanage hoping it would help me get adopted.');
          }),
      },
      {
        label: 'Be kind',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const k = rand(8, 12);
            d.karma = clamp(d.karma + k);
            d.happiness = clamp(d.happiness + 4);
            addLog(d, 'I made a vow to be extra kind to everyone at the orphanage.');
          }),
      },
    ],
  }));

  // 5. 🖍️ Happy Place (young kids 3–9)
  if (s.age >= 3 && s.age <= 9) {
    pool.push(() => ({
      id: uid('orph_draw'),
      kicker: 'Orphanage',
      title: '🖍️ Happy Place',
      body: 'During creative-time at the orphanage, a volunteer asks you to draw a picture using crayons of something that makes you happy.\n\nWhat will you draw?',
      buttons: [
        {
          label: 'A bicycle',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const g = rand(8, 12);
              d.happiness = clamp(d.happiness + g);
              addLog(d, `A volunteer at the orphanage asked me to draw something that made me happy, so I drew a picture of a shiny red bicycle. (+${g}% Happiness)`);
            }),
        },
        {
          label: 'A family',
          variant: 'secondary',
          onClick: () => {
            const sad = Math.random() < 0.7;
            onMutate((d) => {
              if (sad) {
                const loss = rand(5, 8);
                d.happiness = clamp(d.happiness - loss);
                addLog(d, `I drew a picture of a happy family for a volunteer, which made me feel a bit lonely. (-${loss}% Happiness)`, 'bad');
              } else {
                d.happiness = clamp(d.happiness + 4);
                addLog(d, 'I drew a picture of a happy family and felt hopeful about the future. (+4% Happiness)');
              }
            });
          },
        },
        {
          label: 'A puppy dog',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const g = rand(8, 12);
              d.happiness = clamp(d.happiness + g);
              addLog(d, `A volunteer at the orphanage asked me to draw something that made me happy, so I drew a picture of a fluffy puppy dog. (+${g}% Happiness)`);
            }),
        },
        {
          label: 'The beach',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const g = rand(8, 12);
              d.happiness = clamp(d.happiness + g);
              addLog(d, `A volunteer at the orphanage asked me to draw something that made me happy, so I drew a picture of the beach with sand and waves. (+${g}% Happiness)`);
            }),
        },
      ],
    }));
  }

  // 6. 😤 Abuse of Power (ages 8–17)
  if (s.age >= 8) {
    pool.push(() => ({
      id: uid('orph_abuse'),
      kicker: 'Orphanage',
      title: '😤 Abuse of Power',
      tone: 'bad',
      body: 'While eating in the mess hall, you witness a staff member verbally abusing a fellow orphan.\n\nHow will you react?',
      buttons: [
        {
          label: 'Call them out',
          variant: 'primary',
          onClick: () => {
            const heroic = Math.random() < 0.82;
            onMutate((d) => {
              if (heroic) {
                d.happiness = clamp(d.happiness + 8);
                d.karma = clamp(d.karma + 10);
                addLog(d, 'I called out a staff member who was verbally abusing a fellow orphan. (+8% Happiness)', 'milestone');
              } else {
                d.happiness = clamp(d.happiness - 4);
                addLog(d, 'I called out a staff member who was verbally abusing a fellow orphan, and they scolded me in front of everyone. (-4% Happiness)', 'bad');
              }
            });
          },
        },
        {
          label: 'Start a food fight',
          variant: 'danger',
          onClick: () => {
            const good = Math.random() < 0.7;
            const punished = Math.random() < 0.5;
            onMutate((d) => {
              const g = rand(10, 15);
              if (good) d.happiness = clamp(d.happiness + g);
              if (punished) d.karma = clamp(d.karma - 5);
              addLog(
                d,
                `I started a food fight in the mess hall to distract an abusive staff member.${punished ? ' I got put on chore duty afterwards.' : ''}`,
                good ? 'milestone' : 'bad',
              );
            });
          },
        },
        {
          label: 'Report them to the authorities',
          variant: 'primary',
          onClick: () => {
            const rep = Math.random() < 0.75;
            onMutate((d) => {
              if (rep) {
                d.karma = clamp(d.karma + 15);
                d.happiness = clamp(d.happiness + 5);
                addLog(d, 'I reported an abusive staff member to the authorities and they were reprimanded. (+5% Happiness)');
              } else {
                d.happiness = clamp(d.happiness - 4);
                addLog(d, 'I reported an abusive staff member, but nothing came of it.', 'bad');
              }
            });
          },
        },
        {
          label: 'Ignore it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma - 8);
              d.happiness = clamp(d.happiness - 5);
              addLog(d, 'I ignored a staff member who was verbally abusing a fellow orphan.', 'bad');
            }),
        },
      ],
    }));
  }

  // 7. 😤 Wish List
  pool.push(() => ({
    id: uid('orph_wish'),
    kicker: 'Adoption Interview',
    title: '😤 Wish List',
    body: "While being interviewed for potential adoption, the parents ask what you're hoping for in a new family.\n\nWhat will you say?",
    buttons: [
      {
        label: 'A big sister',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            d.happiness = clamp(d.happiness + 4);
            addLog(d, 'I told a family during an adoption interview that I was hoping for a big sister. (+4% Happiness)');
          }),
      },
      {
        label: 'Love',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            d.karma = clamp(d.karma + 8);
            d.happiness = clamp(d.happiness + 5);
            addLog(d, 'I told a family during an adoption that love was at the top of my list. (+5% Happiness)');
          }),
      },
      {
        label: 'A big brother',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            d.happiness = clamp(d.happiness + 4);
            addLog(d, 'I told a family during an adoption interview that I was hoping for a big brother. (+4% Happiness)');
          }),
      },
      {
        label: 'A huge house',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            d.karma = clamp(d.karma - 4);
            d.happiness = clamp(d.happiness + 4);
            addLog(d, 'I told a family during an adoption interview that I wanted a huge house. (+4% Happiness)');
          }),
      },
    ],
  }));

  // 8. 🥣 Please Sir
  pool.push(() => ({
    id: uid('orph_porridge'),
    kicker: 'Orphanage',
    title: '🥣 Please Sir',
    body: "You've just finished your daily rotation of porridge but are still feeling very hungry.\n\nWhat will you do?",
    buttons: [
      {
        label: 'Be grateful for what I got',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            d.karma = clamp(d.karma + 8);
            d.smarts = clamp(d.smarts + 4);
            addLog(d, 'I stayed hungry after porridge but reminded myself to be grateful for what I got.');
          }),
      },
      {
        label: 'Scavenge table scraps',
        variant: 'danger',
        onClick: () =>
          onMutate((d) => {
            const hl = rand(4, 8);
            d.health = clamp(d.health - hl);
            d.happiness = clamp(d.happiness - 8);
            addLog(d, `I scavenged table scraps in the orphanage mess hall and felt sick afterwards. (-${hl}% Health, -8% Happiness)`, 'bad');
          }),
      },
      {
        label: 'Sneak some more',
        variant: 'primary',
        onClick: () => {
          const ok = Math.random() < 0.75;
          onMutate((d) => {
            if (ok) {
              const hg = rand(8, 12);
              d.happiness = clamp(d.happiness + hg);
              d.health = clamp(d.health + rand(2, 4));
              d.karma = clamp(d.karma - 4);
              addLog(d, `When the staff wasn't looking, I covertly helped myself to a second portion of porridge. (+${hg}% Happiness)`);
            } else {
              d.happiness = clamp(d.happiness - 8);
              addLog(d, 'I tried to sneak a second bowl of porridge but the staff caught and scolded me. (-8% Happiness)', 'bad');
            }
          });
        },
      },
      {
        label: 'Ask for more',
        variant: 'secondary',
        onClick: () => {
          const refused = Math.random() < 0.87;
          onMutate((d) => {
            if (refused) {
              const loss = rand(10, 15);
              d.happiness = clamp(d.happiness - loss);
              addLog(d, `I asked the governor of the orphanage for more porridge, but my request was refused and I was made to feel ridiculous for asking. (-${loss}% Happiness)`, 'bad');
            } else {
              d.happiness = clamp(d.happiness + 8);
              d.karma = clamp(d.karma + 5);
              addLog(d, 'I asked the governor for more porridge, and a sympathetic staff member quietly slipped me an extra bowl. (+8% Happiness)');
            }
          });
        },
      },
    ],
  }));

  // 9. 💪 A Big Bully (ages 7–17)
  if (s.age >= 7) {
    pool.push(() => ({
      id: uid('orph_bully'),
      kicker: 'Orphanage',
      title: '💪 A Big Bully',
      tone: 'bad',
      body: 'You just witnessed an older orphan bullying a young orphan by saying that no one will adopt them.\n\nWhat will you do?',
      buttons: [
        {
          label: 'Stand up for the young orphan',
          variant: 'primary',
          onClick: () => {
            const backedDown = Math.random() < 0.7;
            onMutate((d) => {
              if (backedDown) {
                d.karma = clamp(d.karma + 15);
                d.happiness = clamp(d.happiness + 10);
                addLog(d, 'I stood up for a young orphan and the older bully backed down! (+10% Happiness)', 'milestone');
              } else {
                const dmg = rand(10, 20);
                d.health = clamp(d.health - dmg);
                d.karma = clamp(d.karma + 10);
                addLog(d, `I stood up for a young orphan, and the bully shoved me hard. (-${dmg}% Health)`, 'bad');
              }
            });
          },
        },
        {
          label: 'Insult the bully',
          variant: 'secondary',
          onClick: () => {
            const won = Math.random() < 0.5;
            onMutate((d) => {
              if (won) {
                d.happiness = clamp(d.happiness + 5);
                addLog(d, 'I insulted an older bully and everyone laughed at them. (+5% Happiness)');
              } else {
                d.health = clamp(d.health - 10);
                addLog(d, 'I insulted an older bully and they punched me. (-10% Health)', 'bad');
              }
            });
          },
        },
        {
          label: 'Prank the bully',
          variant: 'secondary',
          onClick: () => {
            const ok = Math.random() < 0.6;
            onMutate((d) => {
              if (ok) {
                d.happiness = clamp(d.happiness + 10);
                d.karma = clamp(d.karma - 5);
                addLog(d, 'I pulled a prank on the orphanage bully and got away with it! (+10% Happiness)');
              } else {
                d.happiness = clamp(d.happiness - 8);
                addLog(d, 'I tried to prank the orphanage bully and got caught by the staff. (-8% Happiness)', 'bad');
              }
            });
          },
        },
        {
          label: 'Report them',
          variant: 'primary',
          onClick: () => {
            const ok = Math.random() < 0.85;
            onMutate((d) => {
              if (ok) {
                d.karma = clamp(d.karma + 10);
                d.happiness = clamp(d.happiness + 5);
                addLog(d, 'I reported a bully to the staff for picking on a fellow orphan. (+5% Happiness)');
              } else {
                addLog(d, 'I reported a bully to the staff, but they brushed it off.');
              }
            });
          },
        },
      ],
    }));
  }

  // 10. 🤩 Starstruck (ages 8–17)
  if (s.age >= 8) {
    const celeb = pick(CELEB_ADOPTERS);
    pool.push(() => ({
      id: uid('orph_star'),
      kicker: 'Orphanage',
      title: '🤩 Starstruck',
      body: `While helping out in the orphanage lobby, you suddenly become starstruck when ${celeb} stops by to adopt another exotic-looking child.\n\nHow will you react?`,
      buttons: [
        {
          label: 'Ask to take a selfie',
          variant: 'primary',
          onClick: () => {
            const yes = Math.random() < 0.8;
            onMutate((d) => {
              if (yes) {
                const g = rand(10, 15);
                d.happiness = clamp(d.happiness + g);
                addLog(d, `${celeb} smiled and took a selfie with me in the orphanage lobby! (+${g}% Happiness)`, 'milestone');
              } else {
                d.happiness = clamp(d.happiness - 5);
                addLog(d, `${celeb} completely ignored me when I asked for a selfie. (-5% Happiness)`, 'bad');
              }
            });
          },
        },
        {
          label: 'Try to look exotic',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const sm = rand(4, 8);
              d.smarts = clamp(d.smarts + sm);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `I did my best to look as exotic as possible, but apparently, it wasn't enough to get adopted by ${celeb}. (+${sm}% Smarts)`);
            }),
        },
        {
          label: 'Ask for an autograph',
          variant: 'secondary',
          onClick: () => {
            const yes = Math.random() < 0.8;
            onMutate((d) => {
              if (yes) {
                const g = rand(10, 15);
                d.happiness = clamp(d.happiness + g);
                addLog(d, `${celeb} gave me an autograph in the orphanage lobby! (+${g}% Happiness)`, 'milestone');
              } else {
                d.happiness = clamp(d.happiness - 5);
                addLog(d, `${celeb} walked right past me without giving an autograph. (-5% Happiness)`, 'bad');
              }
            });
          },
        },
        {
          label: 'Who cares',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, `I didn't bother ${celeb} during their visit to the orphanage.`);
            }),
        },
      ],
    }));
  }

  return pick(pool)();
}
