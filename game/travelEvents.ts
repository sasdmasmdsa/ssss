import { addLog } from './engine';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

function currSym(country: string): string {
  if (country === 'United Kingdom') return '£';
  if (country === 'France' || country === 'Ireland' || country === 'Spain') return '€';
  return '$';
}

const DESTINATIONS = [
  'Rome',
  'Paris',
  'Tokyo',
  'Barcelona',
  'Cairo',
  'Athens',
  'Bali',
  'Bangkok',
  'London',
  'Lisbon',
  'Reykjavik',
  'Rio de Janeiro',
  'Sydney',
  'Amsterdam',
  'Dublin',
  'Mexico City',
];

const INSULTS = ['a buffoon', 'an idiot', 'a jerk', 'a fool', 'a moron', 'a clown'];

const VACATION_TAGLINES = [
  'What a trip!',
  'Wanderlust',
  'Out of office',
  'Souvenir vibes',
  'Passport stamped',
];

const vacKicker = () => pick(VACATION_TAGLINES);

/**
 * Travel Events System:
 * - Hard-capped at 1 travel event per calendar year (didThisYear.travelEvent).
 * - Diminishing returns based on lifetime totalTripsTaken (~48% low -> ~20% after 10+ trips).
 * - Pure stat & cash swings only (no permanent diseases/criminal records).
 * - Includes Cruise events, Airport/Sightseeing events, and all 20 Vacation Travel Events.
 */
export function rollTravelEventPopup(
  s: CharacterState,
  kind: 'cruise' | 'vacation',
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.didThisYear.travelEvent) return null;

  const trips = s.totalTripsTaken ?? 0;
  const odds = trips >= 10 ? 0.2 : Math.max(0.22, 0.48 - trips * 0.025);
  if (Math.random() > odds) return null;

  const sym = currSym(s.country);
  const dest = pick(DESTINATIONS);

  if (kind === 'cruise') {
    if (Math.random() < 0.55) {
      return {
        id: uid('trv_shrimp'),
        kicker: 'Cruise Event',
        title: '🚢 Midnight Buffet',
        body: "While dining at the cruise ship's midnight buffet, you spot a tray of questionable shrimp cocktail that's been sitting out for hours. What will you do?",
        buttons: [
          {
            label: 'Eat it',
            variant: 'danger',
            onClick: () => {
              const sick = Math.random() < 0.55;
              onMutate(
                (d) => {
                  d.didThisYear.travelEvent = 1;
                  if (sick) {
                    d.health = clamp(d.health - rand(10, 20));
                    d.happiness = clamp(d.happiness - 10);
                    addLog(d, 'I got terrible food poisoning from eating questionable shrimp on my cruise.', 'bad');
                  } else {
                    d.happiness = clamp(d.happiness + rand(10, 15));
                    addLog(d, "I ate a mountain of shrimp at the cruise ship's midnight buffet and loved every bite.");
                  }
                },
                [
                  {
                    id: uid('trv_sh_res'),
                    kicker: sick ? 'Seasick!' : 'Delicious!',
                    title: sick ? 'Bad Shrimp' : 'Worth It!',
                    tone: sick ? 'bad' : 'good',
                    body: sick
                      ? 'You spent the rest of the cruise clinging to the cabin bathroom.'
                      : 'The shrimp was somehow delicious!',
                    dismissLabel: 'OK',
                  },
                ],
              );
            },
          },
          {
            label: 'Skip it',
            variant: 'primary',
            onClick: () =>
              onMutate((d) => {
                d.didThisYear.travelEvent = 1;
                d.smarts = clamp(d.smarts + 2);
                addLog(d, 'I skipped the sketchy midnight buffet shrimp on my cruise.');
              }),
          },
        ],
      };
    }

    return {
      id: uid('trv_capt'),
      kicker: 'Cruise Event',
      title: "🚢 Captain's Dinner",
      body: 'The ship captain invites you to dine at the exclusive formal table tonight. What will you do?',
      buttons: [
        {
          label: 'Attend in style',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 12);
              d.karma = clamp(d.karma + 4);
              addLog(d, "I dined at the Captain's table on my cruise and swapped travel stories.");
            }),
        },
        {
          label: 'Stay in my cabin',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.health = clamp(d.health + 4);
              addLog(d, 'I ordered room service and skipped the formal dinner.');
            }),
        },
      ],
    };
  }

  // Vacation Pool: 22 events (Overbooked Flight + Street Vendor + all 20 Vacation Travel Events)
  const builders: Array<() => PopupRequest> = [
    // Overbooked Flight
    () => {
      const comp = rand(300, 1_000);
      return {
        id: uid('trv_bump'),
        kicker: vacKicker(),
        title: '✈️ Overbooked Flight',
        body: `The airline announces that your flight is overbooked and offers ${sym}${comp} in cash plus a seat on the next flight if you give up your seat. What will you do?`,
        buttons: [
          {
            label: `Accept ${sym}${comp}`,
            variant: 'primary',
            onClick: () =>
              onMutate((d) => {
                d.didThisYear.travelEvent = 1;
                d.cash += comp;
                d.karma = clamp(d.karma + 5);
                d.happiness = clamp(d.happiness - 4);
                addLog(d, `I gave up my seat on an overbooked flight and pocketed ${sym}${comp} in compensation.`, 'milestone');
              }),
          },
          {
            label: 'Keep your seat',
            variant: 'secondary',
            onClick: () =>
              onMutate((d) => {
                d.didThisYear.travelEvent = 1;
                d.happiness = clamp(d.happiness + 8);
                addLog(d, 'I kept my seat on the flight and arrived right on schedule.');
              }),
          },
        ],
      };
    },
    // Street Vendor
    () => {
      const price = rand(100, 300);
      return {
        id: uid('trv_souv'),
        kicker: vacKicker(),
        title: '🏺 Street Vendor',
        body: `While sightseeing near a famous monument in ${dest}, a local vendor offers to sell you a "genuine antique" statue for ${sym}${price}. What will you do?`,
        buttons: [
          {
            label: `Buy the souvenir (${sym}${price})`,
            variant: 'primary',
            onClick: () => {
              const scammed = Math.random() < 0.3;
              onMutate(
                (d) => {
                  d.didThisYear.travelEvent = 1;
                  if (scammed) {
                    const lost = Math.min(d.cash, rand(price, 800));
                    d.cash -= lost;
                    d.happiness = clamp(d.happiness - 8);
                    addLog(d, `I got ripped off buying a fake antique statue in ${dest} (-${sym}${lost}).`, 'bad');
                  } else {
                    d.cash = Math.max(0, d.cash - price);
                    d.happiness = clamp(d.happiness + rand(10, 15));
                    d.karma = clamp(d.karma + 5);
                    addLog(d, `I bought a charming souvenir from a street vendor while on vacation in ${dest}.`);
                  }
                },
                [
                  {
                    id: uid('trv_s_res'),
                    kicker: scammed ? 'Tourist Trap!' : 'Great Memory',
                    title: scammed ? 'Ripped Off' : 'Souvenir!',
                    tone: scammed ? 'bad' : 'good',
                    body: scammed
                      ? 'It turned out to be cheap plastic, and you got overcharged!'
                      : `A charming keepsake from ${dest}!`,
                    dismissLabel: 'OK',
                  },
                ],
              );
            },
          },
          {
            label: 'Take a guided tour instead',
            variant: 'secondary',
            onClick: () =>
              onMutate((d) => {
                d.didThisYear.travelEvent = 1;
                d.smarts = clamp(d.smarts + rand(4, 8));
                d.happiness = clamp(d.happiness + 10);
                addLog(d, `I took a guided historical tour while on vacation in ${dest} and learned a ton.`);
              }),
          },
          {
            label: 'Walk away',
            variant: 'secondary',
            onClick: () =>
              onMutate((d) => {
                d.didThisYear.travelEvent = 1;
                addLog(d, `I declined a souvenir vendor in ${dest} and kept sightseeing.`);
              }),
          },
        ],
      };
    },
    // 1. 🗣️ What Accent?
    () => ({
      id: uid('trv_accent'),
      kicker: vacKicker(),
      title: '🗣️ What Accent?',
      body: `While on your trip to ${dest}, you are being mocked by a local man for a "funny accent". What will you do?`,
      buttons: [
        {
          label: 'Mock his accent',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 4);
              d.karma = clamp(d.karma - 4);
              addLog(d, `While visiting ${dest}, I mocked a man for his accent after he made fun of mine.`);
            }),
        },
        {
          label: 'Ignore him',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 4);
              addLog(d, `While visiting ${dest}, I decided to ignore a man who was mocking my accent.`);
            }),
        },
        {
          label: 'Insult him',
          variant: 'danger',
          onClick: () => {
            const ins = pick(INSULTS);
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.karma = clamp(d.karma - 6);
              d.happiness = clamp(d.happiness - 2);
              addLog(d, `While visiting ${dest}, I called a man ${ins} after he made fun of my accent.`);
            });
          },
        },
      ],
    }),
    // 2. 📺 Disconnected
    () => ({
      id: uid('trv_disc'),
      kicker: vacKicker(),
      title: '📺 Disconnected',
      body: `While visiting ${dest}, you discover your hotel room has no TV and you can't get a cell signal. What do you do?`,
      buttons: [
        {
          label: 'Play Big Break',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 16);
              d.happiness = clamp(d.happiness + 6);
              addLog(d, `While visiting ${dest}, there was no TV and poor cell service in my hotel room, so I played Big Break.`);
            }),
        },
        {
          label: 'Listen to music',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 6);
              addLog(d, `While visiting ${dest}, there was no TV and poor cell service in my hotel room, so I listened to music.`);
            }),
        },
        {
          label: 'Take selfies',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness - 4);
              d.smarts = clamp(d.smarts - 4);
              addLog(d, `While visiting ${dest}, there was no TV and poor cell service in my hotel room, so I spent the time taking selfies.`);
            }),
        },
        {
          label: 'Use a meditation app',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 4);
              d.health = clamp(d.health + 2);
              addLog(d, `While visiting ${dest}, there was no TV and poor cell service in my hotel room, so I used a meditation app.`);
            }),
        },
      ],
    }),
    // 3. 🖼️ Object of Art
    () => ({
      id: uid('trv_art'),
      kicker: vacKicker(),
      title: '🖼️ Object of Art',
      body: `While visiting ${dest}, you visit a museum that holds a very famous work of art. What will you do?`,
      buttons: [
        {
          label: 'Take a selfie',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness - 4);
              d.smarts = clamp(d.smarts - 4);
              addLog(d, `While visiting ${dest}, I took a selfie with a very famous work of art, so I could brag about my experience to the entire world on social media.`);
            }),
        },
        {
          label: 'Mindfully enjoy it',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `I enjoyed a world-renowned work of art in a state of mindfulness while on my trip to ${dest}.`);
            }),
        },
        {
          label: 'Take a picture of the art',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `While visiting ${dest}, I took a blurry picture of a famous work of art that everyone is already familiar with.`);
            }),
        },
        {
          label: 'Film the experience',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `While visiting ${dest}, I recorded a video of myself in front of a very famous work of art, so I could brag about my experience to the entire world on social media.`);
            }),
        },
      ],
    }),
    // 4. 🎶 Kazoo Time
    () => ({
      id: uid('trv_kazoo'),
      kicker: vacKicker(),
      title: '🎶 Kazoo Time',
      body: `While roaming around on your trip to ${dest}, you are approached by a drunk homeless guy who wants to play you a song on his kazoo.\nWhat will you do?`,
      buttons: [
        {
          label: 'Listen & give him money',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.cash = Math.max(0, d.cash - 15);
              d.karma = clamp(d.karma + 6);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `While visiting ${dest}, I gave some money to a drunk homeless man after he played me a song on his kazoo.`);
            }),
        },
        {
          label: 'Listen & give feedback',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 2);
              addLog(d, `While visiting ${dest}, I suggested ways for a kazoo-playing homeless man to improve the sonic qualities of timbre and texture in his playing.`);
            }),
        },
        {
          label: 'Listen & encourage him',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.karma = clamp(d.karma + 4);
              addLog(d, `While visiting ${dest}, I complimented a drunk homeless man after he played me a song on his kazoo.`);
            }),
        },
        {
          label: 'Ignore him',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `While visiting ${dest}, I ignored a drunk homeless man who wanted to play me a song on his kazoo.`);
            }),
        },
      ],
    }),
    // 5. 👹 Mean Mugger
    () => ({
      id: uid('trv_mmug'),
      kicker: vacKicker(),
      title: '👹 Mean Mugger',
      body: `While visiting ${dest}, a man tries to steal your wallet straight out of your pocket.\nWhat will you do?`,
      buttons: [
        {
          label: 'Give him the wallet',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              const lost = Math.min(d.cash, rand(40, 250));
              d.cash -= lost;
              d.happiness = clamp(d.happiness - 6);
              addLog(d, `While visiting ${dest}, I gave my wallet to a man who was trying to steal it so that I wouldn't get hurt.`);
            }),
        },
        {
          label: 'Kick him & run',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `While visiting ${dest}, I kicked a man who tried to steal my wallet and then I ran off.`);
            }),
        },
        {
          label: 'Tase him & run',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 6);
              addLog(d, `While visiting ${dest}, I tased a man who tried to steal my wallet and then I ran off.`);
            }),
        },
        {
          label: 'Take him down',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              const won = Math.random() < 0.72;
              if (won) {
                d.karma = clamp(d.karma + 6);
                d.happiness = clamp(d.happiness + 8);
                addLog(d, `While visiting ${dest}, I took down a man who tried to steal my wallet and then I held him in a rear naked choke until police arrived.`);
              } else {
                d.health = clamp(d.health - rand(8, 16));
                addLog(d, `While visiting ${dest}, I tried to take down a pickpocket and took a few bruises.`, 'bad');
              }
            }),
        },
      ],
    }),
    // 6. ✈️ Canceled Flight
    () => ({
      id: uid('trv_cancel'),
      kicker: vacKicker(),
      title: '✈️ Canceled Flight',
      body: `On your way home from ${dest}, your return flight gets canceled.\nWhat will you do?`,
      buttons: [
        {
          label: 'Buy a ticket with another airline',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts - 4);
              d.cash = Math.max(0, d.cash - rand(180, 450));
              addLog(d, `I bought a ticket home with another airline after my return flight from ${dest} was canceled.`);
            }),
        },
        {
          label: 'Get on the next flight',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `I took the next available return flight home after my original flight from ${dest} was canceled.`);
            }),
        },
        {
          label: 'Stay an extra day',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 16);
              addLog(d, `I extended my vacation to ${dest} by an extra day after my return flight was canceled.`);
            }),
        },
      ],
    }),
    // 7. 💳 Lost Card
    () => ({
      id: uid('trv_card'),
      kicker: vacKicker(),
      title: '💳 Lost Card',
      body: `One morning on your trip to ${dest}, you wake up and realize you lost your credit card.`,
      buttons: [
        {
          label: 'Look for it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `I retraced my steps and found my lost credit card after misplacing it during my trip to ${dest}.`);
            }),
        },
        {
          label: 'Put a hold on it',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 4);
              addLog(d, `I put a hold on a credit card I lost during my trip to ${dest}.`);
            }),
        },
        {
          label: 'Forget about it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts - 4);
              addLog(d, `I lost my credit card during my trip to ${dest} but it didn't bother me in the slightest.`);
            }),
        },
      ],
    }),
    // 8. 👖 Pickpocket
    () => ({
      id: uid('trv_pick'),
      kicker: vacKicker(),
      title: '👖 Pickpocket',
      body: `While exploring ${dest}, you suddenly witness a man pickpocket a woman in a crowded area.\nWhat will you do?`,
      buttons: [
        {
          label: 'Confront the pickpocketer',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts - 4);
              addLog(d, `While visiting ${dest}, I confronted a man who was pickpocketing another person.`);
            }),
        },
        {
          label: 'Call the police',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.karma = clamp(d.karma + 16);
              addLog(d, `I called the police to report a crime I witnessed on my trip to ${dest}.`);
            }),
        },
        {
          label: 'Ignore it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.karma = clamp(d.karma - 4);
              addLog(d, `I did nothing after I witnessed a pickpocketing on my trip to ${dest}.`);
            }),
        },
      ],
    }),
    // 9. 📱 Get Lost
    () => ({
      id: uid('trv_lost'),
      kicker: vacKicker(),
      title: '📱 Get Lost',
      body: `On your trip to ${dest}, you become lost while out sightseeing and you don't have a cell phone on you.\nWhat will you do?`,
      buttons: [
        {
          label: 'Ask for directions',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `While visiting ${dest}, I stopped and asked a local for directions after I became lost.`);
            }),
        },
        {
          label: 'Figure it out without help',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 2);
              addLog(d, `While visiting ${dest}, I was able to find my way back to the hotel after becoming lost.`);
            }),
        },
        {
          label: 'Buy a map',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.cash = Math.max(0, d.cash - 10);
              addLog(d, `While visiting ${dest}, I bought a map for directions after becoming lost.`);
            }),
        },
      ],
    }),
    // 10. 📸 Cheese!
    () => ({
      id: uid('trv_cheese'),
      kicker: vacKicker(),
      title: '📸 Cheese!',
      body: `While exploring ${dest}, a group of tourists approaches you and asks you to take their picture.\nWhat will you do?`,
      buttons: [
        {
          label: 'Take their photo',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 4);
              d.karma = clamp(d.karma + 4);
              addLog(d, `I took a photo for a group of tourists who were visiting ${dest} at the same time as me.`);
            }),
        },
        {
          label: "Pretend to take it, but don't",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.karma = clamp(d.karma - 6);
              addLog(d, `I tricked a group of tourists who asked me to take their photo while I was exploring ${dest}.`);
            }),
        },
        {
          label: 'Ignore them',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `I ignored a group of tourists who asked me to take their photo.`);
            }),
        },
      ],
    }),
    // 11. 🛬 Jet Lag
    () => ({
      id: uid('trv_jet'),
      kicker: vacKicker(),
      title: '🛬 Jet Lag',
      body: `On the first night of your trip to ${dest}, you are unable to fall asleep due to the time change.\nWhat will you do?`,
      buttons: [
        {
          label: 'Drink some herbal tea',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.health = clamp(d.health + 2);
              addLog(d, `I drank some herbal tea to help combat jet lag on my trip to ${dest}.`);
            }),
        },
        {
          label: 'Count sheep',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 4);
              addLog(d, `I tried counting sheep to help combat jet lag on my trip to ${dest}.`);
            }),
        },
        {
          label: 'Take some sleeping meds',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `I took some sleeping medication to help combat jet lag on my trip to ${dest}.`);
            }),
        },
      ],
    }),
    // 12. 🥳 Hotel Party
    () => ({
      id: uid('trv_hparty'),
      kicker: vacKicker(),
      title: '🥳 Hotel Party',
      body: `While on your trip to ${dest}, you are having a hard time getting to sleep because the hotel room next door is full of partying college kids.\nWhat will you do?`,
      buttons: [
        {
          label: 'Join them',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 8);
              d.smarts = clamp(d.smarts + 4);
              addLog(d, `While visiting ${dest}, I joined the college party that was happening next door because the noise was keeping me from sleeping.`);
            }),
        },
        {
          label: 'Ask them to be quiet',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness - 4);
              addLog(d, `While visiting ${dest}, I had to ask the college kids partying in the hotel room next door to be more quiet.`);
            }),
        },
        {
          label: 'Call the lobby',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness - 4);
              addLog(d, `While visiting ${dest}, I called the hotel lobby to report a late-night party that kept me awake.`);
            }),
        },
      ],
    }),
    // 13. ⏳ Tough Choice
    () => ({
      id: uid('trv_tough'),
      kicker: vacKicker(),
      title: '⏳ Tough Choice',
      body: `On the last day of your trip to ${dest}, you realize that you are running out of time and will only be able to do one more thing on the vacation.\nWhat will you do?`,
      buttons: [
        {
          label: 'Go to a museum',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 4);
              addLog(d, `On the last day of my trip to ${dest}, I toured a museum full of amazing exhibits.`);
            }),
        },
        {
          label: 'Go to a strip club',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts - 8);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `I spent the last day of my trip to ${dest} at a strip club.`);
            }),
        },
        {
          label: 'Watch a soccer match',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 6);
              addLog(d, `While visiting ${dest}, I attended an exciting soccer match between two rival teams.`);
            }),
        },
      ],
    }),
    // 14. 👮‍♂️ Security Check
    () => ({
      id: uid('trv_sec'),
      kicker: vacKicker(),
      title: '👮‍♂️ Security Check',
      body: `While visiting ${dest}, you get your crotch grabbed by a security guard during a security check.\nWhat will you do?`,
      buttons: [
        {
          label: 'Report him',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.karma = clamp(d.karma + 4);
              addLog(d, `I reported a security guard for grabbing my crotch when I passed through a security checkpoint.`);
            }),
        },
        {
          label: 'Ask him to buy me dinner',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 8);
              addLog(d, `I asked a security guard to buy me dinner after he copped a feel during a security check on my trip to ${dest}.`);
            }),
        },
        {
          label: 'Ignore it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness - 4);
              addLog(d, `I didn't do anything after a security guard grabbed my crotch during a security check.`);
            }),
        },
      ],
    }),
    // 15. 🐒 Monkey Business
    () => ({
      id: uid('trv_monkey'),
      kicker: vacKicker(),
      title: '🐒 Monkey Business',
      body: `While visiting ${dest}, a monkey steals your bag of nuts, runs up a tree, stares you down while he finishes them off, and then throws the empty bag down at you.\nWhat will you do?`,
      buttons: [
        {
          label: 'Taunt him',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `While visiting ${dest}, I taunted a monkey by eating a banana in front of him after he stole and ate my bag of nuts.`);
            }),
        },
        {
          label: 'Insult the monkey',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `While visiting ${dest}, I called a monkey a prick after he stole and ate my bag of nuts.`);
            }),
        },
        {
          label: 'Laugh it off',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 8);
              addLog(d, `While visiting ${dest}, I watched and laughed as a monkey stole and ate my bag of nuts.`);
            }),
        },
      ],
    }),
    // 16. 🚻 Mile High Club
    () => ({
      id: uid('trv_mhc'),
      kicker: vacKicker(),
      title: '🚻 Mile High Club',
      body: `On your flight to ${dest}, you're thinking about joining the Mile High Club solo.\nWhat will you do?`,
      buttons: [
        {
          label: 'Join the club',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 8);
              addLog(d, `While on my flight to ${dest}, I joined the Mile High Club all by myself.`);
            }),
        },
        {
          label: 'No way!',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, `While on my flight to ${dest}, I considered joining the Mile High Club but changed my mind.`);
            }),
        },
      ],
    }),
    // 17. 🔋 Dead Phone
    () => ({
      id: uid('trv_dead'),
      kicker: vacKicker(),
      title: '🔋 Dead Phone',
      body: `While visiting ${dest}, your cell phone battery dies during a road trip and you don't have a charger.\nWhat will you do?`,
      buttons: [
        {
          label: 'Go without it',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 4);
              addLog(d, `While on the road during my ${dest} trip, I chose to be mindful and enjoy the ride after my cell phone battery died.`);
            }),
        },
        {
          label: "Use someone else's phone",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.smarts = clamp(d.smarts + 4);
              addLog(d, `While on the road during my ${dest} trip, I borrowed someone else's cell phone after my cell phone battery died.`);
            }),
        },
        {
          label: 'Stop to buy a charger',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.cash = Math.max(0, d.cash - 25);
              addLog(d, `While on the road during my ${dest} trip, I stopped to buy a charger after my cell phone battery died.`);
            }),
        },
      ],
    }),
    // 18. 🧳 Baggage
    () => ({
      id: uid('trv_bag'),
      kicker: vacKicker(),
      title: '🧳 Baggage',
      body: `On the way to ${dest}, you discover that the airline has lost your bags.\nWhat will you do?`,
      buttons: [
        {
          label: "Who needs 'em?",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 4);
              addLog(d, `While visiting ${dest}, I was able to enjoy my vacation even though the airline lost my baggage.`);
            }),
        },
        {
          label: 'Ask for a refund',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              if (Math.random() < 0.45) {
                const refund = rand(150, 500);
                d.cash += refund;
                addLog(d, `I asked for a refund on my plane ticket after the airline lost my baggage and got ${sym}${refund}!`);
              } else {
                addLog(d, 'I asked for a refund on my plane ticket after the airline lost my baggage, but they refused.');
              }
            }),
        },
        {
          label: 'Wait for the bags',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness - 2);
              addLog(d, `My bags were lost on the way to ${dest}. I waited for them at the airport until they arrived.`);
            }),
        },
      ],
    }),
    // 19. 👙 Undergarments
    () => ({
      id: uid('trv_under'),
      kicker: vacKicker(),
      title: '👙 Undergarments',
      body: `While visiting ${dest}, you realize that you forgot to pack underwear.\nWhat will you do?`,
      buttons: [
        {
          label: 'Go commando',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + 2);
              addLog(d, 'I went commando for my entire vacation because I forgot to pack underwear.');
            }),
        },
        {
          label: 'Buy some',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.cash = Math.max(0, d.cash - 30);
              addLog(d, `I bought some new underwear after I discovered that I didn't pack any for my trip to ${dest}.`);
            }),
        },
        {
          label: 'Wear the same pair',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness - 2);
              addLog(d, `I forgot to pack underwear on my trip to ${dest} so I wore the same pair every day.`);
            }),
        },
      ],
    }),
    // 20. 👻 Haunted Hotel
    () => ({
      id: uid('trv_haunt'),
      kicker: vacKicker(),
      title: '👻 Haunted Hotel',
      body: `Upon arrival on your trip to ${dest}, the clerk at your hotel tells you that the hotel is haunted and asks if you want to stay in a room that is purported to have paranormal activity.\nWhat will you do?`,
      buttons: [
        {
          label: 'Find another hotel',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.cash = Math.max(0, d.cash - 120);
              addLog(d, `While visiting ${dest}, I switched hotels after discovering my original hotel was haunted.`);
            }),
        },
        {
          label: 'Ask for a spirit-free room',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              addLog(d, 'I stayed at a haunted hotel but requested a room free of paranormal activity.');
            }),
        },
        {
          label: 'Get a haunted room',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.didThisYear.travelEvent = 1;
              d.happiness = clamp(d.happiness + (Math.random() < 0.65 ? 8 : -6));
              addLog(d, 'I decided to stay in a haunted room at my hotel.');
            }),
        },
      ],
    }),
  ];

  return pick(builders)();
}
