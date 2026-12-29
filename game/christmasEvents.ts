import { sfx } from './audio';
import { addLog, createNpc } from './engine';
import { buildArrestPipelinePopup } from './justiceEvents';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

/**
 * Strict real-world calendar lock: December 14 through December 28 inclusive.
 */
export function isChristmasWindow(now: Date = new Date()): boolean {
  return now.getMonth() === 11 && now.getDate() >= 14 && now.getDate() <= 28;
}

function adjustFamily(d: CharacterState, delta: number, zeroOut = false) {
  d.people.forEach((p) => {
    if (
      p.role === 'Mother' ||
      p.role === 'Father' ||
      p.role === 'Sibling' ||
      p.role === 'Child' ||
      p.role === 'Nephew'
    ) {
      p.rel = zeroOut ? 0 : clamp(p.rel + delta);
    }
  });
}

function adjustParents(d: CharacterState, delta: number) {
  d.people.forEach((p) => {
    if (p.role === 'Mother' || p.role === 'Father') {
      p.rel = clamp(p.rel + delta);
    }
  });
}

/**
 * Seasonal Christmas Events (30 scenarios, Dec 14 – Dec 28 only).
 * Trigger rate during active window: ~42% per age-up year.
 */
export function rollChristmasEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (!isChristmasWindow() || s.jailYears > 0) return null;
  if (Math.random() > 0.42) return null;

  const pool: Array<() => PopupRequest> = [];

  // --- Childhood / Pre-Teen (Ages 4–12) ---
  if (s.age >= 4 && s.age <= 12) {
    // 🍪 Yummy Cookies
    pool.push(() => ({
      id: uid('xmas_cook'),
      kicker: 'Christmas',
      title: '🍪 Yummy Cookies',
      body: 'A plate full of colorful Christmas cookies sits before you. Your father says that you get to pick one to eat all by yourself.\nWhich cookie will you choose?',
      buttons: [
        {
          label: 'The candy cane',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I ate a yummy cookie that looked like a big candy cane.');
            }),
        },
        {
          label: 'The Christmas tree',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I ate a yummy cookie that looked like a Christmas tree.');
            }),
        },
        {
          label: 'The holiday wreath',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I ate a yummy cookie that looked like a holiday wreath.');
            }),
        },
        {
          label: 'The Reindeer',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I ate a yummy cookie that looked like Rudolf the Red-Nosed Reindeer.');
            }),
        },
      ],
    }));

    // 🎅 Stinky Santa
    pool.push(() => ({
      id: uid('xmas_fart'),
      kicker: 'Christmas',
      title: '🎅 Stinky Santa',
      body: 'You are unpacking your Christmas stocking to discover that Santa has left you a bag of farts.\nHow will you react?',
      buttons: [
        {
          label: 'Proclaim a vow of vengeance',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I vowed to avenge the rage bestowed upon me when Santa left a bag of farts in my stocking.');
            }),
        },
        {
          label: 'Share it',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              adjustParents(d, 5);
              addLog(d, "In the spirit of Christmas, I cheerfully shared Santa's gift bag of farts with my parents.");
            }),
        },
        {
          label: 'Cry the blues',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 6);
              addLog(d, 'I cried like a baby when Santa Claus trolled me by leaving a bag of farts in my stocking.');
            }),
        },
        {
          label: 'Save it for a rainy day',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, "I added Santa's bag of farts to my prank toolbox for future use.");
            }),
        },
      ],
    }));

    // 🙌 Most Wanted
    pool.push(() => ({
      id: uid('xmas_want'),
      kicker: 'Christmas',
      title: '🙌 Most Wanted',
      body: 'Your parents are asking what gift you most want for Christmas this year.\nWhat will you choose?',
      buttons: [
        {
          label: 'EZ Bake Oven',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              adjustParents(d, 6);
              addLog(d, 'I asked for an EZ Bake Oven for Christmas because I might want to be a chef someday.');
            }),
        },
        {
          label: 'KidiZoom Camera',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              adjustParents(d, 6);
              addLog(d, 'I asked for a KidiZoom camera for Christmas because I might want to be a photographer someday.');
            }),
        },
        {
          label: 'RC Robot Toy',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I asked for a programmable robot toy for Christmas because I might want to be a developer someday.');
            }),
        },
        {
          label: 'Legos',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              d.smarts = clamp(d.smarts + 4);
              addLog(d, 'I asked for Legos for Christmas because I might want to be an engineer someday.');
            }),
        },
      ],
    }));
  }

  // 🎅 Santa Claus (Childhood Belief Check, Ages 5–10)
  if (s.age >= 5 && s.age <= 10) {
    pool.push(() => ({
      id: uid('xmas_bel'),
      kicker: 'Christmas',
      title: '🎅 Santa Claus',
      body: 'A young child asks you if Santa Claus is real.\nWhat will you say?',
      buttons: [
        {
          label: 'Lie and say he is real',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I reaffirmed a young child that Santa Claus is in fact real.');
            }),
        },
        {
          label: "Wait, Santa isn't real?",
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 50);
              addLog(d, 'I pondered the existence of Santa Claus.', 'bad');
            }),
        },
        {
          label: "Santa isn't real",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma - 8);
              d.happiness = clamp(d.happiness - 8);
              addLog(d, "I ruined a young child's Christmas by telling him that Santa Claus isn't real.", 'bad');
            }),
        },
      ],
    }));
  }

  // 🧦 Simple Gifts (Ages 6–17)
  if (s.age >= 6 && s.age <= 17) {
    pool.push(() => ({
      id: uid('xmas_socks'),
      kicker: 'Christmas',
      title: '🧦 Simple Gifts',
      body: "You're unwrapping the last gift, on an already disappointing Christmas morning, when you realize your parents gave you a pack of plain white socks.\nHow will you react?",
      buttons: [
        {
          label: 'Be grateful',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 10);
              d.karma = clamp(d.karma + 8);
              adjustParents(d, 12);
              addLog(d, 'I thanked my parents for a wonderful Christmas after opening many gifts, including a pack of plain white socks.');
            }),
        },
        {
          label: 'Laugh it off',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              adjustParents(d, 10);
              addLog(d, 'I made a lighthearted joke about the pack of plain white socks my parents gave me for Christmas and declared that they were "just what I wanted".');
            }),
        },
        {
          label: 'Lose it',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 30);
              adjustParents(d, -rand(25, 40));
              addLog(d, 'I peppered my parents with a bevy of profanities after unwrapping a pack of plain white socks they "gifted" me for Christmas.', 'bad');
            }),
        },
      ],
    }));
  }

  // --- Universal Family / Social (Ages 8+) ---
  if (s.age >= 8) {
    // 📸 Photo Op
    pool.push(() => ({
      id: uid('xmas_photo'),
      kicker: 'Christmas',
      title: '📸 Photo Op',
      body: 'Your family is gathering around the Christmas tree to take a family photo. What will you do?',
      buttons: [
        {
          label: 'Run and hide',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, 'I ran and hid to avoid looking stupid in our family Christmas photo.');
            }),
        },
        {
          label: 'Smile gleefully',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              adjustFamily(d, 5);
              addLog(d, 'I gleefully smiled for our family Christmas photo.');
            }),
        },
        {
          label: 'Covertly flash a gang sign',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.looks = clamp(d.looks - 4);
              addLog(d, 'I covertly flashed a gang sign when taking a Christmas photo with my kinfolk.');
            }),
        },
        {
          label: 'Make a funny face',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              adjustFamily(d, 5);
              addLog(d, 'I made a silly face when taking a Christmas photo with my kinfolk.');
            }),
        },
      ],
    }));

    // 😟 Forgot Mom
    pool.push(() => ({
      id: uid('xmas_mom'),
      kicker: 'Christmas',
      title: '😟 Forgot Mom',
      body: "It's late Christmas Eve, and the stores have all closed when you suddenly realize you didn't buy a gift for your mom.\nWhat will you do?",
      buttons: [
        {
          label: 'Regift her a gift',
          variant: 'secondary',
          onClick: () => {
            const caught = Math.random() < 0.3;
            onMutate((d) => {
              const mom = d.people.find((p) => p.role === 'Mother');
              if (mom) mom.rel = clamp(mom.rel + (caught ? -15 : 8));
              addLog(d, 'I randomly pulled a gift from under our tree and gave it to my mom for Christmas.');
            });
          },
        },
        {
          label: 'Amazon to the rescue',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.cash = Math.max(0, d.cash - 120);
              const mom = d.people.find((p) => p.role === 'Mother');
              if (mom) mom.rel = clamp(mom.rel + 15);
              addLog(d, "I paid more than double for my mom's Christmas gift to be delivered on Christmas day.");
            }),
        },
        {
          label: 'Make a special card',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 8);
              const mom = d.people.find((p) => p.role === 'Mother');
              if (mom) mom.rel = clamp(mom.rel + 10);
              addLog(d, 'I handcrafted a Christmas card for my mom, expressing how special she is to me.');
            }),
        },
        {
          label: 'Do nothing',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              const mom = d.people.find((p) => p.role === 'Mother');
              if (mom) mom.rel = clamp(mom.rel - 20);
              addLog(d, "I didn't get my mom anything for Christmas.", 'bad');
            }),
        },
      ],
    }));

    // 🎁 Gift Exchange (General)
    pool.push(() => ({
      id: uid('xmas_gex1'),
      kicker: 'Christmas',
      title: '🎁 Gift Exchange',
      body: 'At a holiday gift exchange, you receive a gift that you hate. The person who brought it asks how you like it.\nWhat will you do?',
      buttons: [
        {
          label: 'Tell her you love it',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 5);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I received a terrible gift at a holiday gift exchange and then pretended I actually liked it.');
            }),
        },
        {
          label: 'Tell her the gift sucks',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma - 6);
              d.happiness = clamp(d.happiness - 4);
              addLog(d, "I received a terrible gift at a holiday exchange. I didn't hide my feelings about it.");
            }),
        },
        {
          label: 'Laugh it off',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I received a terrible gift at a holiday gift exchange but I was able to laugh about it.');
            }),
        },
      ],
    }));

    // 🧦 Gift Exchange (Socks)
    pool.push(() => ({
      id: uid('xmas_gex2'),
      kicker: 'Christmas',
      title: '🧦 Gift Exchange',
      body: "At a holiday gift exchange, you receive an ugly pair of socks you'll never, ever wear. The person who gave them to you is asking what you think of the gift.\nWhat will you say?",
      buttons: [
        {
          label: 'You love it',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 4);
              addLog(d, 'I unabashedly lied about loving a pair of ugly socks given to me at a gift exchange.');
            }),
        },
        {
          label: 'The gift sucks',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, "I received an ugly pair of socks at a holiday gift exchange. I didn't hide my feelings about it.");
            }),
        },
        {
          label: 'Laugh it off',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I received an ugly pair of socks at a holiday gift exchange but I was able to laugh about it.');
            }),
        },
      ],
    }));

    // 🎥 Which Grinch
    pool.push(() => ({
      id: uid('xmas_grinch'),
      kicker: 'Christmas',
      title: '🎥 Which Grinch',
      body: 'Your friends are asking which Grinch movie you think is the best.\nWhich Grinch will you choose?',
      buttons: [
        {
          label: 'The 1966 original Grinch',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I told my friends I think the original 1966 Grinch movie is the best Grinch movie of all-time.');
            }),
        },
        {
          label: 'The 2000 Jim Carrey Grinch',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I told my friends I think the 2000 Jim Carrey Grinch movie is the best Grinch movie of all-time.');
            }),
        },
        {
          label: 'The 2018 animated Grinch',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I told my friends I think the 2018 animated Grinch movie is the best Grinch movie of all-time.');
            }),
        },
        {
          label: "I don't like the Grinch",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, "I told my friends I don't like the Grinch because he stole Christmas.");
            }),
        },
      ],
    }));

    // 🍰 The Fruitcake
    pool.push(() => ({
      id: uid('xmas_fcake'),
      kicker: 'Christmas',
      title: '🍰 The Fruitcake',
      body: 'A friendly neighbor just gifted you a homemade fruitcake.\nWhat will you do?',
      buttons: [
        {
          label: "What's a fruitcake?",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 8);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, "A friendly neighbor gave me a fruitcake, but it didn't taste like fruit or cake. It was so heavy I used it as a doorstop.");
            }),
        },
        {
          label: 'Eat it all',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 4);
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'A friendly neighbor gave me a delicious homemade fruitcake. I ate the whole thing.');
            }),
        },
        {
          label: 'I hate fruitcake',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma - 4);
              addLog(d, 'A friendly neighbor gave me a fruitcake, and I threw it into the trash.');
            }),
        },
        {
          label: 'Regift it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I regifted a fruitcake that was given to me by a friendly neighbor.');
            }),
        },
      ],
    }));

    // 🎼 Christmas Carolers
    pool.push(() => ({
      id: uid('xmas_carol'),
      kicker: 'Christmas',
      title: '🎼 Christmas Carolers',
      body: 'A group of joyous Christmas carolers just showed up on your front porch and are asking you to choose a favorite song for them to sing.\nWhich song will you choose?',
      buttons: [
        {
          label: 'Jingle Bells',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'A joyous group of Christmas carolers sang "Jingle Bells" to me.');
            }),
        },
        {
          label: 'Last Christmas',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'A joyous group of Christmas carolers sang "Last Christmas" to me.');
            }),
        },
        {
          label: 'Joy to the World',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'A joyous group of Christmas carolers sang "Joy to the World" to me.');
            }),
        },
        {
          label: "Please don't sing",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, 'I was embarrassed when a group of Christmas carolers wanted to sing for me and so I asked them not to.');
            }),
        },
      ],
    }));

    // 🕎 Dreidel, Dreidel, Dreidel
    pool.push(() => ({
      id: uid('xmas_dreid'),
      kicker: 'Holidays',
      title: '🕎 Dreidel, Dreidel, Dreidel',
      body: 'You just won all of the chocolate coins in a friendly game of dreidel with the family.\nWhat will you do with the winnings?',
      buttons: [
        {
          label: 'Give it back',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 8);
              adjustFamily(d, 8);
              addLog(d, 'I gave back all the candy I won after dominating my family at the dreidel game.');
            }),
        },
        {
          label: 'Eat it all',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I quickly consumed all the chocolate coins I won from our family dreidel game.');
            }),
        },
        {
          label: 'Share them',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 6);
              adjustFamily(d, 6);
              addLog(d, 'I shared all the candy I won after dominating my family at the dreidel game.');
            }),
        },
        {
          label: 'Save them',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I saved all the candy I won from dominating my family at the dreidel game.');
            }),
        },
      ],
    }));

    // 💢 Christmas Clash
    pool.push(() => ({
      id: uid('xmas_clash'),
      kicker: 'Christmas',
      title: '💢 Christmas Clash',
      body: 'While enjoying Christmas dinner with your extended family, a distant relative makes a politically divisive comment, starting a heated debate.\nHow will you react?',
      buttons: [
        {
          label: 'Join in',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              adjustFamily(d, -rand(10, 20));
              addLog(d, 'I joined a heated debate after someone made a politically divisive comment at our Christmas dinner.', 'bad');
            }),
        },
        {
          label: 'Take a break',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I took a quiet break away from the heated debate at Christmas dinner.');
            }),
        },
        {
          label: 'Enjoy the show',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I sat back and watched in amusement as all hell broke loose at our Christmas dinner.');
            }),
        },
      ],
    }));

    // 🎁 Recycled Gifts
    pool.push(() => ({
      id: uid('xmas_regift'),
      kicker: 'Christmas',
      title: '🎁 Recycled Gifts',
      body: "Upon opening a Christmas gift from your friend, you quickly realize you've been regifted the same gift you gave your friend last year.\nWhat will you do?",
      buttons: [
        {
          label: 'Regift it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I decided to keep the fun going by regifting a regift Christmas gift back to my friend next year.');
            }),
        },
        {
          label: 'Be gracious',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 6);
              addLog(d, 'I graciously accepted a regift from my friend and said nothing.');
            }),
        },
        {
          label: 'Retaliate',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              const f = d.people.find((p) => p.role === 'Friend');
              if (f) f.rel = clamp(f.rel - 12);
              addLog(d, 'I gave my friend a hard time for regifting me the present I gave them last year for Christmas.');
            }),
        },
      ],
    }));
  }

  // --- Teens & Adults (Ages 16+) ---
  if (s.age >= 16) {
    // 💋 Mistletoe Moment (Big Trap!)
    pool.push(() => ({
      id: uid('xmas_cuz'),
      kicker: 'Christmas',
      title: '💋 Mistletoe Moment',
      body: "You're celebrating a festive Christmas Eve with extended family when both you and your hot cousin simultaneously realize that you're standing under the mistletoe.\nWhat will you do?",
      buttons: [
        {
          label: 'Make a joke',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I told my cousin to kiss my butt when I realized we were both standing under the mistletoe together.');
            }),
        },
        {
          label: 'Walk away awkwardly',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I quickly scurried off after making awkward eye contact with my cousin under the mistletoe.');
            }),
        },
        {
          label: 'Peck on the lips',
          variant: 'danger',
          onClick: () => {
            sfx.damage(s.gender, s.muted);
            onMutate(
              (d) => {
                d.smarts = clamp(d.smarts - 50);
                adjustFamily(d, 0, true);
                addLog(d, 'I got smacked in the mouth when I tried kissing my cousin under the mistletoe.', 'bad');
              },
              [
                {
                  id: uid('xmas_cuz_hit'),
                  kicker: pick(['Hearing jingle bells', 'Oop- my bad', 'Awkward', 'Holy s%@&']),
                  title: 'Smacked!',
                  tone: 'bad',
                  body: 'You tried to kiss your hot cousin under the mistletoe but ended up getting smacked in the mouth!',
                  dismissLabel: 'Ouch',
                },
              ],
            );
          },
        },
        {
          label: 'Kiss on the cheek',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I gave my hot cousin a little peck on the cheek after discovering we were both standing under mistletoe.');
            }),
        },
      ],
    }));

    // ❤️ Charitable Acts
    pool.push(() => ({
      id: uid('xmas_char'),
      kicker: 'Holiday Spirit',
      title: '❤️ Charitable Acts',
      body: 'You are feeling quite fortunate this holiday season and considering ways to give to those in need.\nWhat will you do?',
      buttons: [
        {
          label: 'Go caroling at a hospital',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + rand(15, 20));
              d.happiness = clamp(d.happiness + rand(10, 15));
              addLog(d, 'I spread the holiday spirit by Christmas caroling at a hospital.', 'milestone');
            }),
        },
        {
          label: 'Bring food to a homeless shelter',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + rand(15, 20));
              d.happiness = clamp(d.happiness + rand(10, 15));
              addLog(d, 'I spread the holiday spirit by donating food to a homeless shelter.', 'milestone');
            }),
        },
        {
          label: 'Give gifts to children in need',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + rand(15, 20));
              d.happiness = clamp(d.happiness + rand(10, 15));
              addLog(d, 'I spread the holiday spirit by giving gifts to children in an orphanage.', 'milestone');
            }),
        },
        {
          label: 'Bring cookies to a nursing home',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + rand(15, 20));
              d.happiness = clamp(d.happiness + rand(10, 15));
              addLog(d, 'I spread the holiday spirit by taking homemade cookies to a nursing home.', 'milestone');
            }),
        },
      ],
    }));

    // 🎅 Santa Claus (Orphanage Volunteer)
    pool.push(() => ({
      id: uid('xmas_orph'),
      kicker: 'Holiday Spirit',
      title: '🎅 Santa Claus',
      body: 'While volunteering at an orphanage during the holidays, a young child asks you if Santa Claus is real.\nWhat will you say?',
      buttons: [
        {
          label: 'Santa is real',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 10);
              addLog(d, 'I reaffirmed a young child at the orphanage that Santa Claus is, in fact, real.');
            }),
        },
        {
          label: "He's my friend",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 20);
              d.happiness = clamp(d.happiness + 15);
              d.cash = Math.max(0, d.cash - 35);
              addLog(d, 'I informed a young orphan that Santa is my friend and he will be bringing gifts very soon. I anonymously brought a gift from "Santa" the next day.', 'milestone');
            }),
        },
        {
          label: "Santa isn't real",
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma - 15);
              d.happiness = clamp(d.happiness - 10);
              addLog(d, "I shattered a young orphan's Christmas by revealing the truth that Santa Claus is not real.", 'bad');
            }),
        },
      ],
    }));

    // ☕ Holiday Coffees
    pool.push(() => ({
      id: uid('xmas_cof'),
      kicker: 'Christmas',
      title: '☕ Holiday Coffees',
      body: "You're in line at Starbucks, excited to finally order your favorite Toasted White Chocolate Mocha when two girls, wearing fake antlers, cut in front of you.\nWhat will you do?",
      buttons: [
        {
          label: 'Steal their antlers',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.karma = clamp(d.karma - 8);
              addLog(d, 'I stole fake antlers off some girls who cut in front of me in line at Starbucks.');
            }),
        },
        {
          label: 'Nothing',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I did nothing when two girls, wearing fake antlers, cut in front of me in line at Starbucks.');
            }),
        },
        {
          label: 'Buy their coffees',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.cash = Math.max(0, d.cash - 14);
              d.karma = clamp(d.karma + 15);
              d.happiness = clamp(d.happiness + 8);
              addLog(d, "In the spirit of Christmas, I paid for two girls' coffees at Starbucks and said their fake antlers were cute.");
            }),
        },
        {
          label: 'Push them away',
          variant: 'danger',
          onClick: () => {
            const scuffle = Math.random() < 0.4;
            if (scuffle) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              if (scuffle) d.health = clamp(d.health - 10);
              else d.happiness = clamp(d.happiness - 8);
              addLog(d, 'I got cut off in line at Starbucks by two girls wearing fake antlers. I pushed them out of my way.', 'bad');
            });
          },
        },
      ],
    }));

    // 🍽️ Gourmet Eats
    pool.push(() => ({
      id: uid('xmas_food'),
      kicker: 'Christmas',
      title: '🍽️ Gourmet Eats',
      body: 'Your friends are inviting you to their gourmet pot-luck Christmas dinner party.\nWhat will you bring?',
      buttons: [
        {
          label: 'Brioche Bread Sticky Pudding',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I brought brioche bread sticky pudding to a pot-luck Christmas party.');
            }),
        },
        {
          label: 'A Dungeness Crab Cioppino',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I brought a Dungeness crab Cioppino to a pot-luck Christmas party.');
            }),
        },
        {
          label: 'Truffle-infused French Onion Soup',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I brought truffle-infused French onion soup to a pot-luck Christmas party.');
            }),
        },
        {
          label: 'Shiitake and Fresh Herb Stuffing',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I brought shiitake mushroom and fresh herb stuffing to a pot-luck Christmas party.');
            }),
        },
      ],
    }));

    // 🌰 The Nutcracker
    pool.push(() => ({
      id: uid('xmas_nut'),
      kicker: 'Christmas',
      title: '🌰 The Nutcracker',
      body: 'Your friends are so excited to see the Nutcracker again this year and want you to join them, but you loathe the ballet.\nWhat will you do?',
      buttons: [
        {
          label: 'Politely decline',
          variant: 'secondary',
          onClick: () => onMutate((d) => addLog(d, "I declined my friends' offer to join them at the Nutcracker Suite ballet.")),
        },
        {
          label: 'Suggest a movie instead',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'When my friends asked me to join them at the Nutcracker Suite, I suggested we see a movie instead.');
            }),
        },
        {
          label: 'Join them anyway',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              d.people.filter((p) => p.role === 'Friend').forEach((f) => (f.rel = clamp(f.rel + 8)));
              addLog(d, "Even though I despise ballet, I accepted my friends' invitation to join them at the Nutcracker Suite.");
            }),
        },
        {
          label: 'That sounds painful',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I declined my friends\' invitation to join them at the ballet because "Nutcracker" sounded too painful to watch.');
            }),
        },
      ],
    }));

    // 🐴 Horse Pucky
    pool.push(() => ({
      id: uid('xmas_horse'),
      kicker: 'Christmas',
      title: '🐴 Horse Pucky',
      body: 'Some friends are inviting you to join them on a horse-drawn carriage ride through the park. You want to go, but the potential of witnessing a horse pooping right in front of you is prohibitively nauseating.\nWhat will you do?',
      buttons: [
        {
          label: "Tell them you can't go",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'The potentiality of witnessing a horse pooping convinced me to pass on a carriage ride through the park.');
            }),
        },
        {
          label: 'Wear welding goggles',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              addLog(d, 'I wore welding goggles during a carriage ride through the park to avoid witnessing a horse pooping.');
            }),
        },
        {
          label: 'Slip the horse Imodium',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              addLog(d, "Just before a carriage ride through the park with friends, I slipped some Imodium into the horse's oats.");
            }),
        },
        {
          label: 'Covertly diaper the horse',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              addLog(d, 'When nobody was looking, I quickly diapered a horse before taking a horse-drawn carriage through the park with friends.');
            }),
        },
      ],
    }));
  }

  // --- Adult / Household (Ages 18+) ---
  if (s.age >= 18) {
    // 💋 Under the Mistletoe
    pool.push(() => ({
      id: uid('xmas_mistle'),
      kicker: 'Christmas',
      title: '💋 Under the Mistletoe',
      body: 'While gleefully singing carols at a Christmas party, you suddenly notice a beautiful married woman, who is very drunk, holding a mistletoe above your head.\nWhat will you do?',
      buttons: [
        {
          label: 'Pucker up',
          variant: 'danger',
          onClick: () => {
            const punched = Math.random() < 0.3;
            if (punched) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              d.karma = clamp(d.karma - 10);
              if (punched) {
                d.health = clamp(d.health - rand(15, 25));
                addLog(d, 'I kissed a married woman at a Christmas party, and her husband punched me!', 'bad');
              } else {
                d.happiness = clamp(d.happiness + 15);
                addLog(d, 'I kissed a married woman at a Christmas party.');
              }
            });
          },
        },
        {
          label: 'Reprimand her',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 8);
              addLog(d, 'When a drunk woman tried kissing me at a Christmas party, I sternly reminded her that she was married.');
            }),
        },
        {
          label: 'Walk away',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 5);
              addLog(d, 'I walked away when a drunk married woman tried to kiss me at a Christmas party.');
            }),
        },
        {
          label: "Pretend you don't notice",
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 5);
              addLog(d, 'I pretended not to notice a drunk married woman who tried to kiss me at a Christmas party.');
            }),
        },
      ],
    }));

    // 🌟 Deck the Halls
    pool.push(() => ({
      id: uid('xmas_deck'),
      kicker: 'Christmas',
      title: '🌟 Deck the Halls',
      body: "With Christmas drawing near, you're questioning how extensive you want to go with your decorations this season.\nWhat will you do?",
      buttons: [
        {
          label: 'Nothing',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, "I decided I didn't want to waste any time, money, or energy on decorating for Christmas this year.");
            }),
        },
        {
          label: 'Just the basics',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I put up a Christmas tree and hung a single string of Christmas lights outside my house.');
            }),
        },
        {
          label: 'Go all out',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 12);
              d.cash = Math.max(0, d.cash - 120);
              addLog(d, 'I went all out with my Christmas decorations this year, both inside and outside.');
            }),
        },
      ],
    }));

    // 💌 Season's Greetings
    pool.push(() => ({
      id: uid('xmas_cards'),
      kicker: 'Christmas',
      title: "💌 Season's Greetings",
      body: "It's the holiday season, and you're deciding whether you want to send holiday cards to loved ones this year.\nWhat will you do?",
      buttons: [
        {
          label: 'Send to all',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              d.karma = clamp(d.karma + 6);
              adjustFamily(d, 6);
              addLog(d, 'I mailed cute, festive holiday cards to everyone I know.');
            }),
        },
        {
          label: 'Maybe next year',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I decided not to send holiday cards.');
            }),
        },
        {
          label: 'Just a few',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'To not look like a scrooge, I mailed a few simple holiday cards to just my loved ones.');
            }),
        },
      ],
    }));

    // 🎄 Tis the Season
    pool.push(() => ({
      id: uid('xmas_tree'),
      kicker: 'Christmas',
      title: '🎄 Tis the Season',
      body: 'With Christmas just around the corner, you need to decide which type of Christmas tree you want this year.\nWhat will you get?',
      buttons: [
        {
          label: 'A palm tree',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I went tropical for Christmas this year by installing a palm tree inside my home.');
            }),
        },
        {
          label: 'A small pine',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 6);
              addLog(d, 'I installed a small Pinus ponderosa in my home for Christmas.');
            }),
        },
        {
          label: 'A massive pine',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 12);
              addLog(d, 'I installed a massive California redwood pine tree in my home for Christmas.');
            }),
        },
        {
          label: 'Nothing',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness - 4);
              addLog(d, 'I decided not to get a Christmas tree this year.');
            }),
        },
      ],
    }));

    // 😜 Thank Us Later
    pool.push(() => ({
      id: uid('xmas_ling'),
      kicker: 'Christmas',
      title: '😜 Thank Us Later',
      body: "You're opening a gift from your parents on Christmas morning only to discover they just gifted you a very revealing lingerie set.\nHow will you react?",
      buttons: [
        {
          label: 'Instagram it',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 8);
              adjustParents(d, -rand(25, 40));
              if (d.socials.length > 0) d.socials[0].followers += rand(40, 200);
              addLog(d, 'I posted saucy selfies wearing the lingerie set my parents gave me for Christmas.', 'bad');
            }),
        },
        {
          label: "Say it's weird",
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts + 4);
              addLog(d, "I had to explain to my parents why it's inappropriate and awkward for them to give me sexy lingerie.");
            }),
        },
        {
          label: 'Try it on for them',
          variant: 'danger',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 8);
              adjustParents(d, -rand(25, 40));
              addLog(d, 'I tried on the revealing lingerie set my parents gifted me.', 'bad');
            }),
        },
        {
          label: 'Disguise my horror',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I tried to disguise my horror after my parents gifted me a revealing lingerie set.');
            }),
        },
      ],
    }));

    // 😈 Santa Baby
    pool.push(() => ({
      id: uid('xmas_sbaby'),
      kicker: 'Christmas',
      title: '😈 Santa Baby',
      body: 'You\'re goofing off with friends at the mall and decide it would be fun to get a photo sitting on Santa\'s lap. When the photographer tells you to say "cheese," Santa whispers something inappropriate in your ear.\nWhat will you do?',
      buttons: [
        {
          label: 'Hit him where it counts',
          variant: 'danger',
          onClick: () => {
            const caught = Math.random() < 0.2;
            if (caught) {
              onMutate(
                (d) => addLog(d, 'I elbowed mall Santa and security grabbed me!', 'bad'),
                [buildArrestPipelinePopup(s, 'Assault', rand(1, 2), onMutate)],
              );
            } else {
              onMutate((d) => {
                d.happiness = clamp(d.happiness + 10);
                addLog(d, 'I "accidentally" elbowed Santa in the gonads after he whispered something inappropriate in my ear.');
              });
            }
          },
        },
        {
          label: 'Leave your number',
          variant: 'secondary',
          onClick: () => {
            const flingOk = Math.random() < 0.6;
            onMutate((d) => {
              if (flingOk) {
                d.people.push(
                  createNpc({
                    name: 'Kris Kringle',
                    role: 'Fling',
                    gender: 'M',
                    rel: 62,
                    fixedAge: 48,
                    sinceAge: d.age,
                  }),
                );
                addLog(d, 'I gave mall Santa my phone number after he whispered in my ear while I was sitting on his lap.', 'love');
              } else {
                d.happiness = clamp(d.happiness - 8);
                addLog(d, 'I gave mall Santa my phone number, and he awkwardly threw it away.');
              }
            });
          },
        },
        {
          label: 'Report him',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 10);
              d.happiness = clamp(d.happiness + 8);
              addLog(d, 'I reported Santa to the mall authorities after he whispered something inappropriate in my ear.');
            }),
        },
        {
          label: 'Ignore it',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              addLog(d, 'I ignored Santa when he whispered something inappropriate in my ear while I was sitting on his lap for a picture.');
            }),
        },
      ],
    }));

    // 👣 Porch Pirates
    pool.push(() => ({
      id: uid('xmas_porch'),
      kicker: 'Christmas',
      title: '👣 Porch Pirates',
      body: "While sipping on some eggnog, looking out the front window, you notice a shadowy figure across the street stealing a package from your neighbor's front porch.\nWhat will you do?",
      buttons: [
        {
          label: 'Look away',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.karma = clamp(d.karma - 8);
              addLog(d, "I noticed a shadowy figure was stealing my neighbor's package, but I just looked away.");
            }),
        },
        {
          label: 'Call the police',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.karma = clamp(d.karma + 15);
              addLog(d, "I called the cops on a shadowy figure who was stealing my neighbor's package.");
            }),
        },
        {
          label: 'Offer eggnog',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.smarts = clamp(d.smarts - 4);
              d.karma = clamp(d.karma - 8);
              addLog(d, "I offered eggnog to a shadowy figure who had just stolen my neighbor's package.");
            }),
        },
        {
          label: 'Intervene',
          variant: 'danger',
          onClick: () => {
            const won = Math.random() < 0.65;
            if (!won) sfx.damage(s.gender, s.muted);
            onMutate((d) => {
              if (won) {
                d.karma = clamp(d.karma + 15);
                d.happiness = clamp(d.happiness + 10);
                addLog(d, "I tackled a shadowy figure who was attempting to steal my neighbor's package!", 'milestone');
              } else {
                d.health = clamp(d.health - 15);
                addLog(d, "I tried to tackle a porch pirate and got shoved hard (-15 Health).", 'bad');
              }
            });
          },
        },
      ],
    }));

    // 🧥 Eye of the Beholder
    pool.push(() => ({
      id: uid('xmas_swtr'),
      kicker: 'Christmas',
      title: '🧥 Eye of the Beholder',
      body: 'While proudly donning your favorite sweater at a Christmas party, the host compliments you by saying how much he loves your "ugly sweater".\nHow will you react?',
      buttons: [
        {
          label: 'Smile and judge',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I feigned a grin when the host of a Christmas party insulted my favorite sweater. I then silently judged him for his lack of fashion sense.');
            }),
        },
        {
          label: 'No big deal',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, "I didn't let an ignorant comment bother me when the host of a Christmas party said my sweater was ugly.");
            }),
        },
        {
          label: 'Leave an upper decker',
          variant: 'danger',
          onClick: () => {
            const gotAway = Math.random() < 0.6;
            onMutate((d) => {
              if (gotAway) {
                d.happiness = clamp(d.happiness + 10);
                d.karma = clamp(d.karma - 15);
                addLog(d, 'When the host of a Christmas party called my sweater ugly, I retaliated by leaving an "upper decker" in the master bedroom toilet.');
              } else {
                d.happiness = clamp(d.happiness - 15);
                addLog(d, 'The host caught me leaving an "upper decker" and kicked me out of the Christmas party!', 'bad');
              }
            });
          },
        },
        {
          label: 'Compliment his ugly outfit',
          variant: 'secondary',
          onClick: () =>
            onMutate((d) => {
              d.happiness = clamp(d.happiness + 4);
              addLog(d, 'I told the host of a Christmas party that "I love his hideous outfit" after he said my favorite sweater was ugly.');
            }),
        },
      ],
    }));
  }

  if (!pool.length) return null;
  return pick(pool)();
}
