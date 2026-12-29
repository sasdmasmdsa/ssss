import { COUNTRIES, FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, getCountry } from './engine';
import { CharacterState, PopupRequest } from './types';
import { clamp, npcAgeOf, pick, uid } from './utils';

// ---------- Blank-fill pools (varied options for childhood events) ----------

const BREAKABLE_ITEMS = [
  'chainsaw', 'favorite vase', 'flat-screen TV', 'espresso machine', 'guitar',
  'vintage lamp', 'china plate', 'laptop', 'crystal bowl', 'porcelain figurine',
  'reading glasses', 'record player', 'wedding photo frame', 'golf club',
];

const TOYS = [
  'action figure', 'Barbie doll', 'stuffed giraffe', 'robot dinosaur',
  'LEGO spaceship', 'plush bunny', 'superhero cape', 'race car', 'light saber',
];

const GROCERY_FOODS = [
  'candy bar', 'box of donuts', 'bag of gummies', 'jar of Nutella',
  'package of cookies', 'pint of ice cream', 'bag of chips', 'soda', 'chocolate frog',
];

const CARTOONS = [
  'SpongeBob SquarePants', 'Bluey', 'Peppa Pig', 'Paw Patrol', 'Adventure Time',
  'Avatar: The Last Airbender', 'Arthur', 'Phineas and Ferb', 'Tom and Jerry', 'Scooby-Doo',
];

interface ChildChoice {
  label: string;
  journal: string;
  stats?: Partial<Record<'happiness' | 'health' | 'smarts' | 'looks' | 'karma', number>>;
  parentRel?: number;
  npcRoleRel?: { role: 'Mother' | 'Friend' | 'Sibling'; delta: number };
}

interface ChildEventDef {
  id: string;
  emoji: string;
  title: string;
  body: string;
  minAge: number;
  maxAge: number;
  gender?: 'F' | 'M';
  /** Weight for random rolling inside its bracket */
  weight?: number;
  choices: ChildChoice[];
}

function makeFillVars(s: CharacterState) {
  const countryObj = getCountry(s.country);
  const otherCities = countryObj.cities.filter((c) => c !== s.city);
  const city = otherCities.length ? pick(otherCities) : pick(countryObj.cities);
  const friend = s.people.find((p) => p.diedAt == null && p.role === 'Friend');
  const randomChildName = `${pick(FIRST_NAMES[Math.random() < 0.5 ? 'F' : 'M'])} ${pick(LAST_NAMES)}`;
  const item = pick(BREAKABLE_ITEMS);
  const toy = pick(TOYS);
  const food = pick(GROCERY_FOODS);
  const cartoon = pick(CARTOONS);

  return (str: string) =>
    str
      .replace(/\[Item\]/g, item)
      .replace(/\[Toy\]/g, toy)
      .replace(/\[Food\]/g, food)
      .replace(/\[food\]/g, food)
      .replace(/\[Cartoon\]/g, cartoon)
      .replace(/\[City\]/g, city)
      .replace(/\[Country\]/g, s.country)
      .replace(/\[Name\]/g, friend?.name ?? randomChildName);
}

const CHILD_EVENT_POOL: ChildEventDef[] = [
  // ---------- INFANT / TODDLER (Ages 1–3) ----------
  {
    id: 'mouth_noises',
    emoji: '👄',
    title: 'Mouth Noises',
    body: 'Your mother is calling towards you in a soft voice. You feel inclined to respond.\n\nHow will you react?',
    minAge: 1,
    maxAge: 2,
    choices: [
      {
        label: 'Say "ma ma"',
        journal: 'I made the noise "ma ma" with my mouth and my caretaker became ecstatic. I was held, kissed, and fed immediately thereafter.',
        stats: { happiness: 16, smarts: 8 },
        parentRel: 8,
      },
      {
        label: 'Say "da da"',
        journal: 'I disappointed my caretaker when I made the noise "da da." I was still fed promptly thereafter.',
        stats: { smarts: 4 },
        parentRel: -2,
      },
      {
        label: 'Cry',
        journal: 'I cried after finding myself confused by the intricacies of the English language.',
        stats: { happiness: -16, smarts: -4 },
      },
      {
        label: 'Spit',
        journal: 'I spit some liquid that was in my mouth onto the face of my caretaker. She wasn’t happy!',
        stats: { happiness: -4 },
        parentRel: -6,
      },
    ],
  },
  {
    id: 'mashed_avocado',
    emoji: '🥑',
    title: 'Mashed Avocado',
    body: 'It’s dinner time and, once again, your mother is swirling a spoonful of your least-favorite green muck through the air. The spoon approaches your lips.\n\nWhat will you do?',
    minAge: 1,
    maxAge: 3,
    choices: [
      {
        label: 'Eat it',
        journal: 'My mother gave me a big smile and kissed me after I ate some mashed avocado that she shoveled in my face.',
        stats: { smarts: 8 },
        parentRel: 6,
      },
      {
        label: 'Cry',
        journal: 'I wailed loudly when my mother tried to feed me mashed avocado. I was given a replacement banana for my efforts.',
        stats: { happiness: -2 },
      },
      {
        label: 'Slap the spoon',
        journal: 'My mother tried to feed me some mashed avocado, but I slapped it to the floor.',
        stats: { karma: -4 },
        parentRel: -4,
      },
    ],
  },
  {
    id: 'toying_around',
    emoji: '🚒',
    title: 'Toying Around',
    body: 'You’re at home, lying inside your crib. Luckily, there are a few things nearby to keep you occupied.\n\nWhich will you reach for?',
    minAge: 1,
    maxAge: 2,
    choices: [
      {
        label: 'The firetruck',
        journal: 'I played with a toy firetruck that I found in my crib.',
        stats: { smarts: 4 },
      },
      {
        label: 'The picture book',
        journal: 'I looked at a picture book that I found in my crib.',
        stats: { smarts: 8 },
      },
      {
        label: 'The xylophone',
        journal: 'I banged on a xylophone that I found in my crib.',
        stats: { smarts: 4 },
      },
    ],
  },
  {
    id: 'teething',
    emoji: '🦷',
    title: 'Teething',
    body: 'Your gums hurt, and you’re looking for something within reach to chew on to make them feel better.\n\nWhat will you grab?',
    minAge: 1,
    maxAge: 2,
    choices: [
      {
        label: 'A Sharpie marker',
        journal: 'I chewed on a Sharpie marker to make my gums feel better.',
        stats: { health: -2, smarts: -2 },
      },
      {
        label: 'The TV remote',
        journal: 'I chewed on a TV remote to help my gums feel better.',
      },
      {
        label: 'My mother’s cell phone',
        journal: 'I chewed on my mother’s cell phone to help my gums feel better.',
        parentRel: -3,
      },
      {
        label: 'Rubber chew ring',
        journal: 'I chewed on a rubber chew ring to help my gums feel better.',
        stats: { smarts: 4, health: 2 },
      },
    ],
  },
  {
    id: 'physical_dev',
    emoji: '💪',
    title: 'Physical Development',
    body: 'You’re starting to discover what your little body can do, and your mother is encouraging you to perform one of your favorite moves.\n\nWhat will you do?',
    minAge: 1,
    maxAge: 2,
    choices: [
      {
        label: 'Grab her hair',
        journal: 'I grabbed my parent’s hair when they asked me to perform my favorite move.',
        parentRel: -2,
      },
      {
        label: 'Hold a ball',
        journal: 'I practiced holding a ball for my parent.',
      },
      {
        label: 'Stand up in the crib',
        journal: 'I practiced standing up in the crib for my parent.',
        stats: { smarts: 4 },
      },
      {
        label: 'Crawl across the floor',
        journal: 'I crawled across the floor for my parent.',
      },
    ],
  },
  {
    id: 'fav_activity_crib',
    emoji: '🚼',
    title: 'Favorite Activity',
    body: 'You’re learning new things to do with your body and are trying to decide which activity is the most fun.\n\nWhat will you choose?',
    minAge: 1,
    maxAge: 3,
    choices: [
      { label: 'Swaying to music', journal: 'I had fun swaying to some music my mother was playing.', stats: { happiness: 3 } },
      { label: 'Scribbling with crayons', journal: 'I had fun scribbling with crayons.', stats: { smarts: 2 } },
      { label: 'Throwing food on the floor', journal: 'I had fun throwing food off my high chair.', stats: { karma: -2 } },
      { label: 'Walking backward', journal: 'I had fun walking backwards.', stats: { happiness: 2 } },
    ],
  },
  {
    id: 'fav_activity_body',
    emoji: '🍼',
    title: 'Favorite Activity',
    body: 'You’re learning new things to do with your body and are trying to decide which activity is the most fun.\n\nWhat will you choose?',
    minAge: 2,
    maxAge: 4,
    choices: [
      { label: 'Running fast', journal: 'I ran fast just for fun.', stats: { health: 2 } },
      { label: 'Standing on one foot', journal: 'I had fun just standing on one foot.' },
      { label: 'Drawing circles', journal: 'I had fun drawing circles.', stats: { smarts: 2 } },
      { label: 'Jumping in place', journal: 'I had fun jumping in place.', stats: { happiness: 2 } },
    ],
  },
  {
    id: 'fun_toys',
    emoji: '🧸',
    title: 'Fun Toys',
    body: 'While lying on a big soft blanket on the floor, you notice some fun toys to play with around you.\n\nWhat will you choose?',
    minAge: 1,
    maxAge: 3,
    choices: [
      { label: 'The TV remote', journal: 'I played with the TV remote while lying on a blanket.' },
      { label: 'Beanie Baby penguin', journal: 'I played with a Beanie Baby penguin while lying on a blanket.', stats: { happiness: 2 } },
      { label: 'Plush picture book', journal: 'I looked at a plush picture book while lying on a blanket.', stats: { smarts: 4 } },
      { label: 'A pair of dirty socks', journal: 'I played with a pair of dirty socks while lying on a blanket.', stats: { smarts: -4 } },
    ],
  },

  // ---------- PRESCHOOL / EARLY CHILDHOOD (Ages 3–7) ----------
  {
    id: 'tolerance',
    emoji: '😳',
    title: 'Tolerance',
    body: 'While playing at the park, a big-haired, colorful lady who is having a conversation with your mom squeezes your cheek and attempts to pick you up.\n\nHow will you react?',
    minAge: 3,
    maxAge: 6,
    choices: [
      {
        label: 'Hit her',
        journal: 'I clocked a weird lady in the jaw after she tried to pick me up at the park.',
        stats: { karma: -6 },
        parentRel: -4,
      },
      {
        label: 'Scream',
        journal: 'I screamed after a strange-looking woman tried to lift me up at the park.',
        stats: { looks: -4 },
      },
      {
        label: 'Up, up',
        journal: 'I allowed a strange-looking woman to hold me at the park.',
        stats: { looks: 8 },
        parentRel: 4,
      },
    ],
  },
  {
    id: 'vaccination',
    emoji: '💉',
    title: 'Vaccination',
    body: 'Your parent is taking you to the doctor’s office to get vaccinated.\n\nHow will you behave?',
    minAge: 3,
    maxAge: 7,
    choices: [
      {
        label: 'Bite them',
        journal: 'I bit my parent when they took me to the doctor’s office to get vaccinated.',
        stats: { happiness: -8, karma: -6 },
        parentRel: -8,
      },
      {
        label: 'Throw a tantrum',
        journal: 'I threw a tantrum when my parent took me to the doctor’s office to get vaccinated.',
        stats: { happiness: -30 },
        parentRel: -5,
      },
      {
        label: 'Try to stay calm',
        journal: 'I remained calm when my parent took me to the doctor’s office to get vaccinated.',
        stats: { health: 4, karma: 4 },
        parentRel: 5,
      },
    ],
  },
  {
    id: 'jump_around',
    emoji: '🌧️',
    title: 'Jump Around',
    body: 'While at the park, you see many awesome things you want to jump in.\n\nWhich will you choose?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'A pile of leaves', journal: 'I had a great time running and jumping into a big pile of leaves at the park.', stats: { happiness: 3 } },
      { label: 'A huge puddle', journal: 'I had a great time jumping and splashing in an enormous puddle at the park.', stats: { looks: 4 } },
      { label: 'A lake', journal: 'While at the park, I had a blast running and jumping into a lake with all of my clothes on.', stats: { smarts: -4, looks: 4 } },
      { label: 'A pile of horse droppings', journal: 'I jumped straight into a pile of horse droppings at the park. Everyone bolted.', stats: { happiness: -8, looks: -6 } },
    ],
  },
  {
    id: 'family_vacation',
    emoji: '🚘',
    title: 'Family Vacation',
    body: 'Your parents want to take you on a road trip to visit relatives in [City], [Country].\n\nHow will you behave?',
    minAge: 4,
    maxAge: 11,
    choices: [
      {
        label: 'Be appreciative',
        journal: 'I was appreciative to my parents for taking me on a road trip to visit relatives in [City], [Country].',
        stats: { happiness: 8, karma: 6 },
        parentRel: 8,
      },
      {
        label: 'Complain but go',
        journal: 'I complained the whole way, but still went on a road trip to visit relatives in [City], [Country].',
        parentRel: -3,
      },
      {
        label: 'Refuse to go',
        journal: 'I refused to go with my family on a road trip to visit relatives in [City], [Country].',
        stats: { karma: -4 },
        parentRel: -10,
      },
    ],
  },
  {
    id: 'natures_call',
    emoji: '🌲',
    title: 'Nature’s Call',
    body: 'You are encouraged to "spend some time in the great outdoors" while being escorted outside to play.\n\nWhat will you do?',
    minAge: 4,
    maxAge: 8,
    choices: [
      { label: 'Climb a tree', journal: 'I discovered new heights when I climbed trees outside.', stats: { smarts: 4 } },
      { label: 'Kick a ball around', journal: 'I got a solid leg and lung workout by kicking a ball into a makeshift goal.', stats: { smarts: 4, health: 2 } },
      { label: 'Dig a hole', journal: 'I got my hands dirty and dug a deep hole in the ground.', stats: { happiness: -4, smarts: -4, looks: -4 } },
    ],
  },
  {
    id: 'free_rein',
    emoji: '🌳',
    title: 'Free Rein',
    body: 'You are at the park and have free rein to play as you choose.\n\nWhat will you choose?',
    minAge: 4,
    maxAge: 8,
    choices: [
      { label: 'Sit in the shade', journal: 'While at the park, I chose to sit alone in the shade instead of playing with the other kids.', stats: { looks: -4 } },
      { label: 'Play house', journal: 'While at the park, I played house with other kids on the jungle gym.', stats: { looks: 4, smarts: 4 } },
      { label: 'Swing set', journal: 'While at the park, I tested the laws of physics as I swung on the swing set.', stats: { smarts: 4, looks: 4 } },
      { label: 'Practice my soccer skills', journal: 'While at the park, I worked hard on my soccer skills.', stats: { looks: 4, health: 2 } },
    ],
  },
  {
    id: 'wet_pants',
    emoji: '😬',
    title: 'Wet Pants',
    body: 'While playing at the park, you accidentally wet your pants.\n\nWhat will you do?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'Go home', journal: 'I went home with my head hung low after I peed myself in front of the other kids at the park.', stats: { happiness: -4, looks: -4 } },
      { label: 'Get wet before anyone notices', journal: 'I used the drinking fountain to splash water on myself at the park so no one could see that I peed myself.', stats: { smarts: 16 } },
      { label: 'Own it', journal: 'I joked with my friends after I wet myself and we all had a good laugh together.', stats: { smarts: 4, happiness: 4 } },
    ],
  },
  {
    id: 'toy_time',
    emoji: '🧸',
    title: 'Toy Time',
    body: 'A little girl that you are playing with picks up your favorite toy.\n\nWhat will you do?',
    minAge: 3,
    maxAge: 6,
    choices: [
      { label: 'Let her play with it', journal: 'I let another child play with my favorite teddy bear.', stats: { smarts: 4, karma: 5 } },
      { label: 'Refuse to let her play with it', journal: 'I refused to let another child play with my favorite stuffed animal.', stats: { happiness: -4, karma: -3 } },
      { label: 'Play with it together', journal: 'I let another child play with me and my favorite toy.', stats: { smarts: 4, karma: 6, happiness: 2 } },
      { label: 'Give it to her', journal: 'I gave my toy to another child I was playing with.', stats: { karma: 10 } },
    ],
  },
  {
    id: 'favorite_toy',
    emoji: '😲',
    title: 'Favorite Toy',
    body: 'You’re playing with some friends in your room when suddenly a little boy grabs the [Toy] right out of your hands.\n\nHow will you react?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'Let him play with it', journal: 'When a little boy took my [Toy], I generously let him play with it.', stats: { karma: 5 } },
      { label: 'Cry', journal: 'I burst into tears when a little boy grabbed my [Toy] out of my hands.', stats: { happiness: -4 } },
      { label: 'Grab it back', journal: 'When a little boy took my favorite [Toy], I grabbed it back out of his hands.', stats: { karma: -2 } },
      { label: 'Be a tattletale', journal: 'I immediately ran to tell an adult when a little boy grabbed my [Toy].', stats: { karma: 1 } },
    ],
  },
  {
    id: 'bee_careful',
    emoji: '🐝',
    title: 'Bee Careful',
    body: 'While playing on the sidewalk outside of your home, you notice a group of buzzing insects flying in and out of a nearby lamp post.\n\nWhat will you do?',
    minAge: 4,
    maxAge: 8,
    choices: [
      { label: 'Observe them', journal: 'I carefully examined some bees I spotted outside of my home.', stats: { smarts: 16 } },
      { label: 'Disregard them', journal: 'I ignored some bees I spotted outside of my home.' },
      { label: 'Throw a rock at them', journal: 'I threw a rock at a beehive outside of my home and was chased back inside by a swarm of angry bees.', stats: { smarts: -8, happiness: -8, health: -4 } },
    ],
  },
  {
    id: 'big_flex',
    emoji: '🤔',
    title: 'Big Flex',
    body: 'You are considering which skill you will perfect in order to impress everyone you know.\n\nWhich will you choose?',
    minAge: 4,
    maxAge: 7,
    choices: [
      { label: 'Tooth brushing skills', journal: 'I worked intensely on my tooth brushing skills until I was able to thoroughly clean my teeth without missing a spot.', stats: { smarts: 8, looks: 16 } },
      { label: 'Tricycle skills', journal: 'I trained until I could ride my tricycle down to the corner and back in less than 60 seconds.', stats: { looks: 16 } },
      { label: 'Writing skills', journal: 'I practiced my penmanship until I could write my name flawlessly.', stats: { smarts: 8 } },
      { label: 'Building block skills', journal: 'I developed my block stacking skills until I could stack 25 building blocks.', stats: { smarts: 8 } },
    ],
  },
  {
    id: 'sweet_dreams',
    emoji: '🛏️',
    title: 'Sweet Dreams',
    body: 'It’s late at night, but you are extremely restless and completely awake. You’ve already been tucked into bed twice.\n\nWhat will you do?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'Get up & play', journal: 'I got up and played for a bit after having a hard time falling asleep.' },
      { label: 'Try to sleep', journal: 'I managed to fall asleep after setting my mind to it.', stats: { smarts: 4, health: 2 } },
      { label: 'Go get my parents', journal: 'I wandered into my parents’ room because I couldn’t fall asleep.', parentRel: 2 },
    ],
  },
  {
    id: 'playground',
    emoji: '🎪',
    title: 'Playground',
    body: 'Wow, the playground is actually empty! What will you pick?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'The swing', journal: 'I played on the swing.', stats: { happiness: 3 } },
      { label: 'The slide', journal: 'I played on the slide.', stats: { happiness: 3 } },
      { label: 'The monkey bars', journal: 'I played on the monkey bars.', stats: { health: 2 } },
      { label: 'None, they are too dangerous', journal: 'I refused to get on playground equipment because it’s too dangerous.', stats: { smarts: 2 } },
    ],
  },
  {
    id: 'mud',
    emoji: '💩',
    title: 'Mud?',
    body: 'While playing outside of your home, you notice a neat pile of brown mud swirled on the sidewalk.\n\nWhat will you do?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'Throw it', journal: 'I grabbed a pile of mud off the sidewalk and tossed it. It smelled absolutely horrible and left smudges all over my hand.', stats: { happiness: -16, smarts: -8 } },
      { label: 'Leave it alone', journal: 'I left a random pile of mud alone after spotting it on the sidewalk.', stats: { smarts: 4 } },
      { label: 'Stomp on it', journal: 'I stomped on a random pile of brown mud on the sidewalk. It smelled absolutely horrid.', stats: { smarts: -8 } },
    ],
  },
  {
    id: 'dental_care',
    emoji: '🦷',
    title: 'Dental Care',
    body: 'You are told to brush your teeth before going to bed.\n\nWhat will you do?',
    minAge: 4,
    maxAge: 9,
    choices: [
      { label: 'Brush them well', journal: 'After being told to do so, I brushed my teeth thoroughly before going to bed.', stats: { smarts: 4, looks: 8 } },
      { label: 'I’ll pass', journal: 'I finished my soda and went to bed without brushing, even though I was told to brush my teeth.', stats: { looks: -6, health: -2 } },
      { label: 'Mouthwash only', journal: 'I was told to brush my teeth before going to bed, but instead I just did a quick rinse with mouthwash.', stats: { smarts: -4, looks: -4 } },
      { label: 'Brush and floss', journal: 'After being told to do so, I brushed and flossed my teeth to keep my pearly whites shining bright.', stats: { happiness: 8, smarts: 8, looks: 30 } },
    ],
  },
  {
    id: 'rejection',
    emoji: '🛒',
    title: 'Rejection',
    body: 'Your mother is refusing to buy you a [Food] while on a shopping trip at the grocery store.\n\nWhat will you do?',
    minAge: 4,
    maxAge: 8,
    choices: [
      { label: 'Steal it', journal: 'While at the grocery store, I secretly stole and ate a [Food].', stats: { happiness: 4, karma: -10 } },
      { label: 'Throw a tantrum', journal: 'I threw myself on the floor kicking and screaming because I didn’t get the [Food] I wanted at the grocery store. I still didn’t get it.', stats: { happiness: -8, karma: -4 }, parentRel: -6 },
      { label: 'Stay cool', journal: 'I kept my composure when I didn’t get the [Food] I wanted at the grocery store.', stats: { karma: 8 }, parentRel: 5 },
    ],
  },
  {
    id: 'fav_fast_food',
    emoji: '🍔',
    title: 'Favorite Fast Food',
    body: 'Your parents are taking you out for dinner and are asking which fast-food restaurant is your favorite.\n\nWhat will you tell them?',
    minAge: 4,
    maxAge: 9,
    choices: [
      { label: 'Pizza Hut', journal: 'I told my parents that Pizza Hut is my favorite fast-food restaurant.' },
      { label: 'McDonald’s', journal: 'I told my parents that McDonald’s is my favorite fast-food restaurant.' },
      { label: 'KFC', journal: 'I told my parents that KFC is my favorite fast-food restaurant.' },
      { label: 'I don’t like fast food', journal: 'I told my parents that I didn’t like fast food because it tastes fake.', stats: { smarts: 16 } },
    ],
  },
  {
    id: 'lunchtime',
    emoji: '🍌',
    title: 'Lunchtime',
    body: 'While watching "[Cartoon]" on TV, your mother asks what you want to eat for lunch.\n\nWhat will you choose?',
    minAge: 3,
    maxAge: 8,
    choices: [
      { label: 'Mac and cheese', journal: 'I chose to eat some mac and cheese for lunch while watching "[Cartoon]".' },
      { label: 'A PB&J', journal: 'I chose to eat a PB&J sandwich for lunch while watching "[Cartoon]".' },
      { label: 'Yogurt and a fruit cup', journal: 'I chose to eat some yogurt and a fruit cup for lunch while watching "[Cartoon]".', stats: { health: 2 } },
      { label: 'Banana and turkey slices', journal: 'I chose to eat a banana and some turkey slices for lunch while watching "[Cartoon]".', stats: { health: 2 } },
    ],
  },
  {
    id: 'free_samples',
    emoji: '🍪',
    title: 'Free Samples',
    body: 'You’re riding in the cart at the supermarket, shopping for groceries with your mother, and pass by a woman handing out free samples of [Food]. You want some, but your mother says no and keeps walking.\n\nHow will you react?',
    minAge: 3,
    maxAge: 6,
    choices: [
      { label: 'Kick and scream', journal: 'I threw a tantrum at the supermarket because my mother wouldn’t let me have a free sample of [food].', stats: { smarts: -8 }, parentRel: -6 },
      { label: 'Ask again, and again', journal: 'I annoyed my mother by repeatedly asking for a free sample of [food] at the supermarket.', stats: { happiness: -8, smarts: -4 }, parentRel: -4 },
      { label: 'Cry', journal: 'I cried when my mother wouldn’t let me have a free sample of [food] at the supermarket.', stats: { happiness: -4 } },
      { label: 'Say nothing', journal: 'I didn’t protest when my mother wouldn’t let me have a free sample of [food] at the supermarket.', stats: { karma: 4 }, parentRel: 3 },
    ],
  },
  {
    id: 'nap_time',
    emoji: '💤',
    title: 'Nap Time',
    body: 'Your mother is saying it’s time for you to take a nap, but you want to play some more.\n\nWhat will you do?',
    minAge: 2,
    maxAge: 5,
    choices: [
      { label: 'Kick and scream', journal: 'I threw a tantrum because my mother said I had to take a nap, but I wanted to play some more.', stats: { happiness: -4 }, parentRel: -5 },
      { label: 'Compromise', journal: 'I negotiated with my mother for an additional ten minutes of playtime before taking a nap.', stats: { smarts: 8 }, parentRel: 4 },
      { label: 'Cry', journal: 'I cried when my mother made me take a nap because I wanted to play some more.' },
      { label: 'Take a nap', journal: 'Even though I wanted to play some more, I took a nap when my mother said it was time.', stats: { health: 2, karma: 4 }, parentRel: 4 },
    ],
  },
  {
    id: 'fav_activity_crafts',
    emoji: '🖍️',
    title: 'Favorite Activity',
    body: 'You’re learning new things to do with your body and are trying to decide which activity you like doing the most.\n\nWhat will you choose?',
    minAge: 3,
    maxAge: 6,
    choices: [
      { label: 'Coloring', journal: 'I decided that coloring was my favorite thing to do.' },
      { label: 'Building a tower with blocks', journal: 'I decided that building a really tall tower out of blocks was my favorite thing to do.', stats: { smarts: 2 } },
      { label: 'Marching in a straight line', journal: 'I decided that marching in a straight line was my favorite thing to do.' },
      { label: 'Riding my tricycle', journal: 'I decided that riding my tricycle was my favorite thing to do.', stats: { health: 2 } },
    ],
  },
  {
    id: 'fav_drink',
    emoji: '🥤',
    title: 'Favorite Drink',
    body: 'After playing all morning, your mother says you need to drink something and asks what sounds good.\n\nWhat will you choose?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'Water', journal: 'I drank a tall glass of water after playing all morning.', stats: { health: 2 } },
      { label: 'A glass of milk', journal: 'I drank a glass of milk after playing all morning.', stats: { health: 2 } },
      { label: 'Prune juice', journal: 'I drank a glass of prune juice after playing all morning.' },
      { label: 'Apple juice', journal: 'I drank a cold glass of apple juice after playing all morning.', stats: { happiness: 2 } },
    ],
  },
  {
    id: 'what_to_wear',
    emoji: '👗',
    title: 'What to Wear',
    body: 'Your mother is taking you to play in the park and is asking what you want to wear.\n\nWhat will you choose?',
    minAge: 3,
    maxAge: 7,
    gender: 'F',
    choices: [
      { label: 'Red and white Polo dress', journal: 'I wore a red and white Polo dress to play in the park.' },
      { label: 'Burberry princess dress', journal: 'I wore a Burberry princess dress to play in the park.', stats: { happiness: 3 } },
      { label: 'Fendi skirt with plaid blouse', journal: 'I wore a Fendi skirt with a plaid blouse to play in the park.' },
      { label: 'Gucci jeans and white tee', journal: 'I wore Gucci jeans and a white tee to play in the park.' },
    ],
  },
  {
    id: 'fav_color',
    emoji: '🎨',
    title: 'Favorite Color',
    body: 'Your mother is asking what your favorite color is.\n\nWhat color will you choose?',
    minAge: 3,
    maxAge: 6,
    choices: [
      { label: 'Blue', journal: 'I told my mother that blue is my favorite color.' },
      { label: 'Yellow', journal: 'I told my mother that yellow is my favorite color.' },
      { label: 'Green', journal: 'I told my mother that green is my favorite color.' },
      { label: 'Pink', journal: 'I told my mother that pink is my favorite color.' },
    ],
  },
  {
    id: 'pretending',
    emoji: '💭',
    title: 'Pretending',
    body: 'Pretending to do things is a lot of fun, but you’re not sure which activity is the most fun.\n\nWhat will you choose?',
    minAge: 3,
    maxAge: 7,
    choices: [
      { label: 'Playing house', journal: 'I decided that pretending to play house is the most fun thing to do.' },
      { label: 'Cooking food', journal: 'I decided that pretending to cook food is the most fun thing to do.' },
      { label: 'Driving a car', journal: 'I decided that pretending to drive a car is the most fun thing to do.' },
      { label: 'Talking on the phone', journal: 'I decided that pretending to talk on the phone is the most fun thing to do.' },
    ],
  },

  // ---------- PRE-TEEN / MIDDLE SCHOOL (Ages 8–13) ----------
  {
    id: 'dinner_gross',
    emoji: '🍛',
    title: 'Dinner',
    body: 'You’re at your friend [Name]’s house sitting down to dinner, but the food looks kind of disgusting.\n\nWhat will you do?',
    minAge: 7,
    maxAge: 12,
    choices: [
      { label: 'Refuse to eat it', journal: 'I refused to eat a gross dinner at my friend’s house.', npcRoleRel: { role: 'Friend', delta: -4 } },
      { label: 'Suck it up & push it down', journal: 'I made myself eat a gross dinner at my friend’s house.', stats: { karma: 4, health: -2 } },
      { label: 'Slip it to the dog', journal: 'I secretly slipped my gross dinner under the table to my friend’s dog.', stats: { smarts: 4 } },
    ],
  },
  {
    id: 'xxx_link',
    emoji: '📲',
    title: 'XXX',
    body: 'A kid from school named [Name] is sending everyone links to obscene websites with videos of people doing weird things to each other. They sent it to you too.\n\nWhat will you do?',
    minAge: 9,
    maxAge: 13,
    choices: [
      { label: 'Click the first video just to see', journal: 'I was exposed to pornographic content.', stats: { karma: -3 } },
      { label: 'Watch all the videos they sent', journal: 'I watched a bunch of explicit videos that someone at school sent me.', stats: { karma: -8 } },
      { label: 'Delete their text', journal: 'I resisted a classmate’s attempt to expose me to pornography.', stats: { karma: 10, smarts: 2 } },
    ],
  },
  {
    id: 'swear_club',
    emoji: '🤬',
    title: 'Swear Club',
    body: 'A group of neighborhood children are creating a secret club. They call it the "Swear Club" and only allow in kids who say bad words.\n\nWhat will you do?',
    minAge: 7,
    maxAge: 11,
    choices: [
      { label: 'Let me in, dammit!', journal: 'I joined a secret profanity club for kids in my neighborhood.', stats: { karma: -10, happiness: 3 } },
      { label: 'Ignore them', journal: 'I took no part in a naughty club that some kids in my neighborhood organized.', stats: { karma: 4 } },
      { label: 'Tell an adult', journal: 'I tattled on a naughty neighborhood club of children, and the club they started was disbanded.', stats: { karma: 8, happiness: -2 } },
    ],
  },
  {
    id: 'talent_show',
    emoji: '⭐',
    title: 'Talent Show',
    body: 'You’ve been invited to perform at a children’s talent show at the mall.\n\nWhat will you do?',
    minAge: 6,
    maxAge: 12,
    choices: [
      { label: 'Tell a joke', journal: 'I told my favorite knock-knock joke at a talent show at the mall.', stats: { happiness: 4 } },
      { label: 'Sing the ABCs', journal: 'I sang the ABCs at the mall for a kiddie talent show.', stats: { happiness: 2 } },
      { label: 'Break dance', journal: 'I performed break dancing at a talent show at the mall.', stats: { looks: 4, happiness: 5 } },
      { label: 'Decline', journal: 'I declined an invitation to perform at a children’s talent show at the mall.' },
    ],
  },
  {
    id: 'tenth_birthday',
    emoji: '🎂',
    title: '10th Birthday',
    body: 'You are asked what theme you’d like to have for your 10th birthday party.\n\nWhat will you choose?',
    minAge: 10,
    maxAge: 10,
    weight: 4.0,
    choices: [
      { label: 'A Teletubbies theme', journal: 'I had a Teletubbies-themed birthday party, but I was left disappointed after I was the only one who dressed as a Teletubbie.', stats: { smarts: -8, happiness: -6 } },
      { label: 'A Disney theme', journal: 'I threw a Disney-themed 10th birthday party and everyone had a blast.', stats: { happiness: 8 } },
      { label: 'A superhero theme', journal: 'I had a superhero-themed 10th birthday party.', stats: { happiness: 8 } },
      { label: 'A unicorn theme', journal: 'I had a magical unicorn-themed 10th birthday party.', stats: { happiness: 8 } },
    ],
  },
  {
    id: 'daredevil',
    emoji: '🌉',
    title: 'Daredevil',
    body: 'A couple of your friends literally just jumped off a bridge into the river below.\n\nWhat will you do?',
    minAge: 9,
    maxAge: 14,
    choices: [
      { label: 'Jump!', journal: 'I jumped off a bridge after I saw my friends do it.', stats: { health: -6, happiness: 4, karma: -4 } },
      { label: 'Turn around and leave', journal: 'I was uninterested in jumping off a bridge.', stats: { smarts: 6, karma: 4 } },
      { label: 'Climb down and swim', journal: 'I didn’t have the guts to jump off a bridge, so I climbed down and swam instead.' },
    ],
  },
  {
    id: 'mailbox_mischief',
    emoji: '📬',
    title: 'Mailbox Mischief',
    body: 'Your delinquent friend [Name] invites you to go bash in mailboxes with a sledgehammer.\n\nWhat will you do?',
    minAge: 10,
    maxAge: 15,
    choices: [
      { label: 'I’ll go, but just watch', journal: 'I tagged along and watched while my friend bashed in mailboxes with a sledgehammer.', stats: { karma: -6 } },
      { label: 'No way, I’m busy', journal: 'I turned down an opportunity to bash in mailboxes with a delinquent friend.', stats: { karma: 10 } },
      { label: 'Let’s get into some mischief!', journal: 'I smashed mailboxes across the neighborhood with my delinquent friend!', stats: { karma: -14, happiness: 4 } },
    ],
  },
];

// Hard-coded guaranteed Integrity event (ages 4–8)
const INTEGRITY_EVENT: ChildEventDef = {
  id: 'integrity',
  emoji: '😳',
  title: 'Integrity',
  body: 'You broke your parents’ [Item] while you were playing.\n\nWhat will you do?',
  minAge: 4,
  maxAge: 8,
  choices: [
    {
      label: 'Admit that I broke it',
      journal: 'I admitted to my parents that I broke their [Item].',
      stats: { karma: 12 },
      parentRel: 4,
    },
    {
      label: 'It wasn’t me',
      journal: 'I broke my parents’ [Item] and then lied about it.',
      stats: { karma: -12 },
      parentRel: -6,
    },
  ],
};

// Gender-locked milestone (female ages 10–15)
const MENSTRUAL_EVENT: ChildEventDef = {
  id: 'menstrual_cycle',
  emoji: '🔴',
  title: 'Menstrual Cycle',
  body: 'You just got your first period.',
  minAge: 10,
  maxAge: 15,
  gender: 'F',
  choices: [
    {
      label: 'Tell my mother about it',
      journal: 'I got my first period and shared the news with my mother.',
      npcRoleRel: { role: 'Mother', delta: 10 },
    },
    {
      label: 'Tell my friend',
      journal: 'I got my first period and confided in my friend.',
      npcRoleRel: { role: 'Friend', delta: 8 },
    },
    {
      label: 'Tell my sister',
      journal: 'I got my first period and talked about it with my sibling.',
      npcRoleRel: { role: 'Sibling', delta: 8 },
    },
    {
      label: 'Keep it a secret',
      journal: 'I got my first period and kept it to myself.',
    },
  ],
};

function buildPopupFromDef(
  s: CharacterState,
  def: ChildEventDef,
  onMutate: (fn: (draft: CharacterState) => void) => void,
): PopupRequest {
  const fill = makeFillVars(s);
  if (!s.seenEvents) s.seenEvents = [];
  if (!s.seenEvents.includes(def.id)) s.seenEvents.push(def.id);

  return {
    id: uid('child'),
    kicker: `${def.emoji} ${def.title}`,
    title: def.title,
    body: fill(def.body),
    buttons: def.choices.map((c) => ({
      label: fill(c.label),
      variant: 'primary' as const,
      onClick: () =>
        onMutate((draft) => {
          if (c.stats) {
            Object.entries(c.stats).forEach(([k, v]) => {
              const key = k as 'happiness' | 'health' | 'smarts' | 'looks' | 'karma';
              if (typeof v === 'number') draft[key] = clamp(draft[key] + v);
            });
          }
          if (c.parentRel) {
            draft.people.forEach((p) => {
              if (p.diedAt == null && (p.role === 'Mother' || p.role === 'Father')) {
                p.rel = clamp(p.rel + c.parentRel!);
              }
            });
          }
          if (c.npcRoleRel) {
            const target = draft.people.find(
              (p) => p.diedAt == null && p.role === c.npcRoleRel!.role,
            );
            if (target) target.rel = clamp(target.rel + c.npcRoleRel.delta);
          }
          addLog(draft, fill(c.journal));
        }),
    })),
  };
}

/**
 * State-triggered Orphanage event (100% if under 18 with no surviving parents or adult sibling).
 */
export function checkOrphanageTrigger(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void) => void,
): PopupRequest | null {
  if (s.age >= 18 || s.inOrphanage) return null;
  const hasGuardian = s.people.some(
    (p) =>
      p.diedAt == null &&
      (p.role === 'Mother' ||
        p.role === 'Father' ||
        (p.role === 'Sibling' && npcAgeOf(p, s.age) >= 18)),
  );
  if (hasGuardian) return null;

  s.inOrphanage = true;
  const surrenderedPets = s.pets.filter((p) => p.diedAt == null);
  const petNames = surrenderedPets.map((p) => p.name);
  if (surrenderedPets.length > 0) {
    s.pets = s.pets.filter((p) => p.diedAt != null);
    addLog(
      s,
      `Animal control seized ${surrenderedPets.length === 1 ? 'my pet' : 'my pets'} (${petNames.join(', ')}) when I entered the orphanage.`,
      'bad',
    );
  }
  addLog(s, 'I’ve been sent to an orphanage for the remainder of my childhood.', 'bad');
  const petLine =
    surrenderedPets.length > 0
      ? `\n\nAnimal control seized ${petNames.join(', ')} since pets aren’t allowed at the orphanage.`
      : '';
  return {
    id: uid('orphan'),
    kicker: '🥣 Orphanage',
    title: 'Orphanage',
    tone: 'bad',
    body: `With no surviving parents, you’ve been sent to an orphanage for the remainder of your childhood.${petLine}`,
    buttons: [
      {
        label: 'OK',
        variant: 'primary',
        onClick: () =>
          onMutate((draft) => {
            draft.happiness = clamp(draft.happiness - 18);
          }),
      },
    ],
  };
}

/**
 * Rolls at most one childhood interactive pop-up per year (ages 1–15).
 * Enforces:
 * - Single-event-per-life deduplication via `s.seenEvents`
 * - Guaranteed `Integrity` event between ages 4–8
 * - Gender/age-locked `Menstrual Cycle` milestone for female characters (10–15)
 * - ~50% per-year roll rate across eligible age brackets (~6–9 popups per childhood)
 */
export function rollChildhoodPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void) => void,
): PopupRequest | null {
  if (s.age < 1 || s.age > 15) return null;
  const seen = s.seenEvents ?? [];

  // 1. Guaranteed Integrity check (25%/yr at 4–5, 45% at 6–7, 100% forced at 8 if unseen)
  if (!seen.includes('integrity') && s.age >= 4 && s.age <= 8) {
    const chance = s.age === 8 ? 1 : s.age >= 6 ? 0.45 : 0.25;
    if (Math.random() < chance) {
      return buildPopupFromDef(s, INTEGRITY_EVENT, onMutate);
    }
  }

  // 2. Female Menstrual Cycle milestone (10–15, ~35%/yr rising to 80% at 14–15 → >90% overall)
  if (s.gender === 'F' && !seen.includes('menstrual_cycle') && s.age >= 10 && s.age <= 15) {
    const chance = s.age >= 14 ? 0.8 : s.age >= 12 ? 0.45 : 0.25;
    if (Math.random() < chance) {
      return buildPopupFromDef(s, MENSTRUAL_EVENT, onMutate);
    }
  }

  // 3. Standard bracketed childhood pop-up (~50% chance per year)
  if (Math.random() > 0.5) return null;

  const eligible = CHILD_EVENT_POOL.filter((ev) => {
    if (seen.includes(ev.id)) return false;
    if (s.age < ev.minAge || s.age > ev.maxAge) return false;
    if (ev.gender && ev.gender !== s.gender) return false;
    return true;
  });
  if (!eligible.length) return null;

  const totalW = eligible.reduce((sum, ev) => sum + (ev.weight ?? 1), 0);
  let r = Math.random() * totalW;
  let chosen = eligible[eligible.length - 1];
  for (const ev of eligible) {
    r -= ev.weight ?? 1;
    if (r <= 0) {
      chosen = ev;
      break;
    }
  }
  return buildPopupFromDef(s, chosen, onMutate);
}
