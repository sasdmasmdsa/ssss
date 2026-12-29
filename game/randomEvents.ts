import { COUNTRIES, FIRST_NAMES, LAST_NAMES } from './data';
import { CharacterState, NPC } from './types';
import { clamp, npcAgeOf, pick, rand } from './utils';

// ---------- Placeholder Fill Pools (varied versions for every [Blank]) ----------

const CARS = [
  'Honda Civic', 'Toyota Corolla', 'Ford Mustang', 'Mazda Miata', 'Subaru Outback',
  'Jeep Wrangler', 'Volkswagen Beetle', 'BMW M3', 'Audi A4', 'Mercedes G-Wagon',
  'Porsche 911', 'Ferrari 488', 'Lamborghini Huracan', 'Tesla Model 3', 'Dodge Charger',
  'Chevy Camaro', 'Toyota Prius', 'Nissan Altima', 'Kia Soul', 'Ford F-150',
  'Range Rover', 'Rolls-Royce Phantom', 'Mini Cooper', 'Hyundai Elantra', 'Lexus RX',
];

const US_STATES = [
  'Florida', 'Texas', 'California', 'Ohio', 'New York', 'Michigan', 'Georgia',
  'Arizona', 'Nevada', 'Colorado', 'Oregon', 'Pennsylvania', 'Illinois', 'Montana',
  'Alaska', 'Louisiana', 'Tennessee', 'Indiana', 'Kentucky', 'Wisconsin',
];

const EXTRA_COUNTRIES = [
  'Andorra', 'Indonesia', 'Brazil', 'Norway', 'Egypt', 'Thailand', 'Poland',
  'Argentina', 'Finland', 'Portugal', 'Greece', 'Vietnam', 'Turkey', 'South Korea',
  'Chile', 'New Zealand', 'Morocco', 'Ireland', 'Netherlands', 'Belgium', 'Austria',
  'Switzerland', 'Denmark', 'Peru', 'Colombia', 'Nigeria', 'Kenya', 'Malaysia',
  'Philippines', 'Hungary', 'Czechia', 'Croatia', 'Iceland', 'Uruguay', 'Monaco',
];

const EXTRA_CITIES = [
  'Reykjavik', 'Prague', 'Lisbon', 'Bangkok', 'Lima', 'Dublin', 'Oslo', 'Vienna',
  'Warsaw', 'Seoul', 'Nairobi', 'Bogota', 'Zurich', 'Cairo', 'Athens', 'Helsinki',
  'Auckland', 'Brussels', 'Santiago', 'Manila', 'Budapest', 'Copenhagen', 'Zagreb',
];

const INSULTS = [
  'dimwit', 'muppet', 'loser', 'bozo', 'coward', 'nimrod', 'clown', 'knobhead',
  'buffoon', 'idiot', 'menace', 'freeloader', 'halfwit', 'turd', 'doorknob',
  'scumbag', 'wackjob', 'dunce', 'blockhead', 'twit',
];

const BODY_PARTS = [
  'left foot', 'right shoulder', 'lower back', 'tailbone', 'buttocks', 'elbow',
  'shin', 'neck', 'wrist', 'hamstring', 'stomach', 'left knee', 'big toe', 'ribcage',
  'forearm', 'hip', 'ankle', 'ears', 'nose', 'eyebrows',
];

const FOODS = [
  'sushi', 'tacos', 'pad thai', 'ramen', 'spaghetti', 'curry', 'burritos',
  'dumplings', 'bibimbap', 'pierogi', 'pizza', 'pho', 'wings', 'chili',
  'lasagna', 'paella', 'falafel', 'poutine', 'goulash', 'lobster roll',
  'clam chowder', 'biryani', 'mac and cheese', 'beef stew', 'kimchi stew',
];

const SNACKS = [
  'Sour Patch Kids', 'gummy bears', 'a chocolate bar', 'potato chips', 'popcorn',
  'pretzels', 'Skittles', 'jelly beans', 'oreos', 'a cinnamon roll', 'beef jerky',
  'nachos', 'ice cream', 'trail mix', 'licorice', 'cotton candy',
];

const DRUGS = [
  'ayahuasca', 'shrooms', 'CBD oil', 'medical marijuana', 'microdosing LSD',
  'kombucha', 'ketamine therapy', 'magic truffles', 'cough syrup', 'caffeine pills',
];

const DISEASES = [
  'explosive vertigo', 'spontaneous hiccups', 'chronic toenail fungus', 'sleep paralysis',
  'mild amnesia', 'uncontrollable sneezing', 'temporary colorblindness', 'phantom itch',
  'chronic flatulence', 'restless leg syndrome', 'severe migraines', 'gout', 'tinnitus',
];

const HEALTH_PROBLEMS = [
  'back pain', 'insomnia', 'migraines', 'anxiety', 'sciatica', 'joint stiffness',
  'seasonal allergies', 'vertigo', 'acid reflux', 'tennis elbow',
];

const CELEBRITIES = [
  'Keanu Reeves', 'Zendaya', 'Tom Cruise', 'Pedro Pascal', 'Taylor Swift',
  'Dwayne Johnson', 'Scarlett Johansson', 'Ryan Reynolds', 'Rihanna', 'Leonardo DiCaprio',
  'Margot Robbie', 'Beyoncé', 'Drake', 'Gordon Ramsay', 'Shaquille O’Neal',
  'Snoop Dogg', 'Jennifer Lawrence', 'Morgan Freeman', 'Lady Gaga', 'Matt Damon',
];

const MUSICIANS = [
  'Nickelback', 'Ed Sheeran', 'Taylor Swift', 'Drake', 'Pitbull', 'ABBA',
  'Kenny G', 'Rick Astley', 'Celine Dion', 'Bad Bunny', 'Justin Bieber',
  'Kanye West', 'Eminem', 'Cher', 'Billy Joel', 'Weird Al Yankovic',
];

const BANDS = [
  'Coldplay', 'Radiohead', 'Fleetwood Mac', 'Green Day', 'Linkin Park',
  'My Chemical Romance', 'Daft Punk', 'Arctic Monkeys', 'Blink-182', 'Metallica',
  'The Cure', 'Gorillaz', 'Paramore', 'Tame Impala', 'Weezer',
];

const ARTIST_NAMES = [
  'Jean-Luc Moreau', 'Sora Takahashi', 'Elena Novak', 'Mateo Cruz', 'Nadia Haddad',
  'Viktor Lindqvist', 'Amara Okafor', 'Lorenzo Bellini', 'Freya Holm', 'Kenji Sato',
];

const SPORTS = [
  'competitive curling', 'synchronized napping', 'extreme ironing', 'cheese rolling',
  'hobby horsing', 'speed walking', 'darts', 'mini golf', 'cornhole', 'pickleball',
  'table tennis', 'slap fighting', 'competitive tag', 'lawn bowling',
];

const SUBJECTS = [
  'math', 'history', 'science', 'English', 'art', 'geography', 'biology',
  'chemistry', 'music', 'gym', 'Spanish', 'social studies',
];

const RECESS_ACTIVITIES = [
  'four-square court', 'monkey bars', 'swings', 'kickball field', 'tetherball pole',
  'sandbox', 'slide', 'hopscotch grid', 'dodgeball pit',
];

const GYM_ACTIVITIES = [
  'dodgeball', 'capture the flag', 'kickball', 'volleyball', 'floor hockey',
  'badminton', 'parachute games', 'knockout basketball', 'relay races',
];

const MARTIAL_ARTS = [
  'Krav Maga', 'Muay Thai', 'Brazilian Jiu-Jitsu', 'Taekwondo', 'Karate',
  'Judo', 'Boxing', 'Kickboxing', 'Kung Fu', 'Capoeira',
];

const PLACES = [
  'strip club', 'casino', 'liquor store', '24-hour diner', 'bowling alley',
  'karaoke bar', 'tattoo parlor', 'drive-thru taco stand', 'bingo hall',
  'pet store', 'arcade', 'buffet',
];

const LOCATIONS = [
  'an elevator', 'a subway car', 'a coffee shop', 'an Uber', 'a bowling alley',
  'a crowded airport gate', 'a grocery store aisle', 'a library', 'a taco stand',
  'a movie theater lobby', 'a parking garage', 'a bus stop',
];

const ITEMS = [
  'a PlayStation 5', 'a puppy', 'a bicycle', 'a Nintendo Switch', 'a skateboard',
  'a gold watch', 'a vintage guitar', 'a pair of sneakers', 'a leather jacket',
  'a telescope', 'a drone', 'a mountain bike', 'a drum kit',
];

const ITEMS_BAD = [
  'a pack of tube socks', 'an itchy sweater', 'a dictionary', 'a fruitcake',
  'a nose hair trimmer', 'a calendar from last year', 'a novelty mug',
  'a coupon book', 'a pair of crocs', 'a potted cactus',
];

const WEIRD_ITEMS = [
  'hemorrhoid cream', 'a giant inflatable flamingo', 'bulk mayonnaise',
  'an anime body pillow', 'a plastic skeleton', 'six boxes of laxatives',
  'a rhinestone cowboy hat', 'adult diapers', 'a live lobster', 'a bag of wigs',
];

const STUFF_THROWN = [
  'a wet paper towel', 'a chewed-up eraser', 'a crumpled love note',
  'a grape', 'a rubber band', 'a highlighter cap', 'a paper airplane',
  'a stale pretzel', 'a tiny wad of foil',
];

const COLORS = [
  'permanent black', 'bright red', 'neon green', 'royal blue', 'hot pink',
  'purple', 'orange', 'metallic gold',
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const ANIMALS = [
  'iguana', 'ferret', 'llama', 'tarantula', 'goose', 'miniature pig', 'python',
  'parrot', 'raccoon', 'tortoise', 'chinchilla', 'hedgehog', 'goat',
];

const INSECTS = [
  'gnat', 'housefly', 'moth', 'mosquito', 'june bug', 'ant', 'bee', 'ladybug',
];

const RUMORS = [
  'secretly live in a van', 'eat cereal with water', 'have a secret second family',
  'own 14 identical wigs', 'never tip waiters', 'cry during every car commercial',
  'talk to houseplants by name', 'cheated on a charity trivia night',
  'hate puppies', 'only shower once a week', 'faked my own high school diploma',
];

const HONORING_ACTIVITIES = [
  'returned a lost briefcase full of cash', 'rescued three puppies from a burning car',
  'stopped a runaway shopping cart from hitting a stroller', 'saved a duck family on the highway',
  'fished a toddler’s teddy bear out of a storm drain', 'tackled a fleeing purse-snatcher',
];

const WEIRD_ACTIONS = [
  'fell asleep mid-sentence', 'accidentally drank from a flower vase', 'got stuck in a swivel chair',
  'burped loudly into the microphone', 'forgot which country they represent',
  'started doing finger guns', 'showed everyone a photo of their cat', 'sneezed into a tissue banner',
];

const DOING_ACTIONS = [
  'losing a fight with a revolving door', 'sneezing while holding a burrito',
  'getting chased by an angry goose', 'dropping my sunglasses in a fountain',
  'tripping over my own shoelaces', 'making a terrible face at a dog',
];

const HORROR_FANS = [
  'clown', 'zombie', 'vampire', 'goth', 'doll-collecting', 'true-crime', 'slasher movie',
];

const HORROR_THINGS = [
  'standing at the end of my driveway at 3 a.m.', 'leaving origami frogs on my windshield',
  'mailing me blurry Polaroids of my mailbox', 'playing circus music outside my window',
  'commenting "soon" on every single one of my photos',
];

const GOLF_ACTIONS = [
  'accidentally hit a goose', 'drove the golf cart into a pond', 'got a hole-in-one on a par 3',
  'lost seven balls in a row', 'snapped my 9-iron over my knee', 'hit a passing ice cream truck',
];

const BEACH_ACTIONS = [
  'got pooped on by a seagull', 'lost my swimsuit top to a rogue wave',
  'built an unnecessarily elaborate sandcastle', 'stepped on a jellyfish',
  'fell asleep and turned the color of a boiled lobster', 'found a weirdly intact mannequin arm',
];

const RANDOM_ACTIVITIES = [
  'learn juggling', 'bake a soufflé', 'cut my own bangs', 'assemble a bookshelf without instructions',
  'run a sub-6-minute mile', 'write a novel in a weekend', 'do a standing backflip',
  'learn French in 48 hours', 'parallel park on the first try', 'build a treehouse',
];

const RANDOM_ACTIONS = [
  'left the stove on', 'forgot my own middle name', 'waved back at someone waving behind me',
  'sent that text to the wrong group chat', 'drove past my exit three times',
  'locked my keys inside the trunk', 'accidentally liked a post from 2014',
];

const STRANGERS = [
  'joggers', 'tourist', 'businesswoman', 'teenager', 'skateboarder',
  'mail carrier', 'guy in a cape', 'nun', 'mime', 'delivery driver',
];

const MILITARY_UNITS = ['tanks', 'paratroopers', 'armored trucks', 'marching bands', 'helicopters'];

const MILITARY_ACTIONS = [
  'handing out confusing pamphlets', 'circling every roundabout', 'blocking all coffee shops',
  'honking relentlessly in unison', 'setting up giant folding tables',
];

const FIGHT_MOVES = [
  'a spinning backhand', 'a textbook dropkick', 'a flying clothesline',
  'a wildly dramatic haymaker', 'a sloppy judo throw', 'an accidental elbow',
];

const CAUSES_OF_DEATH = [
  'a freak trampoline accident', 'choking on a luxury crouton', 'getting struck by lightning',
  'a tragic yacht mishap', 'an aggressive allergic reaction to shrimp', 'a mysterious illness',
  'falling into a decorative koi pond', 'a stunt gone horribly wrong',
];

const PRIZES = ['Nobel Prize', 'Pulitzer Prize', 'World Innovation Award', 'Grand Laureate Medal'];

const GENRES = [
  'Literature', 'Peace', 'Economics', 'Interpretive Dance', 'Theoretical Napping',
  'Physics', 'Medicine', 'Culinary Science', 'Botany', 'Acoustics',
];

const WORDS = [
  'gif', 'caramel', 'pecan', 'data', 'schedule', 'route', 'niche',
  'gyro', 'often', 'acai', 'bruschetta', 'nuclear', 'february', 'epitome',
];

const SOMETHINGS = [
  'garden gnomes', 'vintage toasters', 'clouds', 'pigeons', 'escalators',
  'mannequins', 'cottage cheese', 'bubbles', 'mirrors', 'butterflies',
  'antique spoons', 'rubber ducks', 'traffic cones', 'poodles', 'toes',
];

const BAD_HABITS = [
  'biting my fingernails to the quick', 'cracking my knuckles in silent rooms',
  'leaving wet towels on the bed', 'talking during movie trailers',
  'forgetting to mute myself on calls', 'clicking pens nonstop',
  'checking the fridge every ten minutes', 'peeling sunburned skin',
];

const SOMETHING_GENDERS = [
  'Aero', 'Glitter', 'Cloud', 'Vibe', 'Pixel', 'Echo', 'Nova', 'Cosmo', 'Solar', 'Lunar',
];

const FORBIDDEN_EVENTS = [
  'at the dinner table', 'during a church service', 'in front of my grandparents',
  'at a funeral', 'during a school assembly', 'on live television', 'at a job interview',
];

const DATES = [
  'May 14', 'October 3', 'February 19', 'August 22', 'November 7', 'April 2', 'June 29',
];

const RANDOM_PEOPLE = [
  'my barber', 'a neighbor', 'my dentist', 'a guy at the DMV', 'my landlord',
  'a coworker', 'a stranger in line', 'my mechanic', 'a street performer',
];

const FAMOUS_PEOPLE_FANS = [
  'Pentatonix', 'Pink', 'Guy Fieri', 'Bob Ross', 'Martha Stewart', 'Dolly Parton',
  'Nicolas Cage', 'Steve Harvey', 'Enya', 'David Hasselhoff',
];

const SCENARIO_LOCATIONS = [
  'a crowded airport', 'the Oscars red carpet', 'a supermarket checkout',
  'a charity gala', 'a coffee shop', 'a talk show green room', 'a nightclub',
];

const CRITIC_REACTIONS = ['loved', 'hated', 'praised', 'trashed', 'were baffled by', 'raved about'];

const STREAMING_PLATFORMS = ['HBO', 'Hulu', 'Netflix', 'a TV'];

const WORKER_ROLES = ['bodyguard', 'assistant', 'stylist', 'chauffeur', 'personal chef', 'trainer'];

// ---------- Helpers ----------

function pickCountry(exclude: string[] = []): string {
  const pool = [...COUNTRIES.map((c) => c.name), ...EXTRA_COUNTRIES].filter(
    (name) => !exclude.includes(name),
  );
  return pick(pool.length ? pool : EXTRA_COUNTRIES);
}

function pickCity(): string {
  const pool = [...COUNTRIES.flatMap((c) => c.cities), ...EXTRA_CITIES];
  return pick(pool);
}

function pickName(): string {
  const g = Math.random() < 0.5 ? 'M' : 'F';
  return `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`;
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

function resolveSlashChoices(text: string): string {
  // Replace inline slash alternatives inside parenthetical or simple word/phrase groups listed explicitly.
  return text.replace(/\{\{([^}]+)\}\}/g, (_, opts: string) => {
    const parts = opts.split('|');
    return pick(parts);
  });
}

function possessiveCountry(country: string): string {
  if (country === 'United States') return 'American';
  if (country === 'United Kingdom') return 'British';
  if (country === 'France') return 'French';
  if (country === 'Japan') return 'Japanese';
  if (country === 'Germany') return 'German';
  if (country === 'Canada') return 'Canadian';
  if (country === 'Australia') return 'Australian';
  if (country === 'Spain') return 'Spanish';
  if (country === 'Italy') return 'Italian';
  if (country === 'Mexico') return 'Mexican';
  if (country === 'Sweden') return 'Swedish';
  if (country === 'Brazil') return 'Brazilian';
  return country;
}

interface FillCtx {
  state: CharacterState;
  spouse?: NPC;
  child?: NPC;
  sibling?: NPC;
  parent?: NPC;
}

function fillTemplate(template: string, ctx: FillCtx): string {
  const c1 = pickCountry();
  const c2 = pickCountry([c1]);
  const c3 = pickCountry([c1, c2]);
  const numMonth = rand(1, 12);
  const ownedCar = ctx.state.assets.find((a) => a.category === 'vehicle')?.name ?? pick(CARS);

  let out = resolveSlashChoices(template);

  // Specific multi-country tokens first
  out = out.replace(/\[Country 1\]/g, () => c1);
  out = out.replace(/\[Country 2\]/g, () => c2);
  out = out.replace(/\[Country 3\]/g, () => c3);
  out = out.replace(/\[Country-possessive\]/g, () => possessiveCountry(c1));
  out = out.replace(/\[Country\]/g, () => c1);
  out = out.replace(/\[City\]/g, () => pickCity());
  out = out.replace(/\[State\]/g, () => pick(US_STATES));

  // Relationship-aware tokens (use real NPC names when present!)
  out = out.replace(/\[Spouse\]/g, () => ctx.spouse?.name ?? pickName());
  out = out.replace(/\[Child\]/g, () => ctx.child?.name ?? pickName());
  out = out.replace(/\[SiblingName\]/g, () => ctx.sibling?.name ?? pickName());
  out = out.replace(/\[SiblingRole\]/g, () =>
    ctx.sibling ? (ctx.sibling.gender === 'M' ? 'brother' : 'sister') : pick(['brother', 'sister']),
  );
  out = out.replace(/\[ParentRole\]/g, () =>
    ctx.parent ? (ctx.parent.gender === 'M' ? 'dad' : 'mom') : pick(['mom', 'dad']),
  );
  out = out.replace(/\[FamilyMember\]/g, () => {
    const alive = ctx.state.people.filter((p) => p.diedAt == null && p.role !== 'Friend' && p.role !== 'Classmate');
    if (alive.length > 0) {
      const target = pick(alive);
      return `${target.role.toLowerCase()}, ${target.name},`;
    }
    return `${pick(['cousin', 'uncle', 'aunt', 'sibling'])}, ${pickName()},`;
  });

  // General blanks
  out = out.replace(/\[Somethinggender\]/g, () => pick(SOMETHING_GENDERS));
  out = out.replace(/\[Car\]/g, () => ownedCar);
  out = out.replace(/\[AnyCar\]/g, () => pick(CARS));
  out = out.replace(/\[Insult\]/g, () => pick(INSULTS));
  out = out.replace(/\[BodyPart\]/g, () => pick(BODY_PARTS));
  out = out.replace(/\[Food\]/g, () => pick(FOODS));
  out = out.replace(/\[Snack\]/g, () => pick(SNACKS));
  out = out.replace(/\[Drug\]/g, () => pick(DRUGS));
  out = out.replace(/\[Disease\]/g, () => pick(DISEASES));
  out = out.replace(/\[HealthProblem\]/g, () => pick(HEALTH_PROBLEMS));
  out = out.replace(/\[Celebrity\]/g, () => pick(CELEBRITIES));
  out = out.replace(/\[Musician\]/g, () => pick(MUSICIANS));
  out = out.replace(/\[Band\]/g, () => pick(BANDS));
  out = out.replace(/\[ArtistName\]/g, () => pick(ARTIST_NAMES));
  out = out.replace(/\[Name\]/g, () => pickName());
  out = out.replace(/\[Sport\]/g, () => pick(SPORTS));
  out = out.replace(/\[Subject\]/g, () => pick(SUBJECTS));
  out = out.replace(/\[Letter\]/g, () => pick(['A', 'B', 'C', 'D', 'F']));
  out = out.replace(/\[RecessActivity\]/g, () => pick(RECESS_ACTIVITIES));
  out = out.replace(/\[GymActivity\]/g, () => pick(GYM_ACTIVITIES));
  out = out.replace(/\[MartialArt\]/g, () => pick(MARTIAL_ARTS));
  out = out.replace(/\[Place\]/g, () => pick(PLACES));
  out = out.replace(/\[Location\]/g, () => pick(LOCATIONS));
  out = out.replace(/\[Item1\]/g, () => pick(ITEMS));
  out = out.replace(/\[Item2\]/g, () => pick(ITEMS_BAD));
  out = out.replace(/\[WeirdItem\]/g, () => pick(WEIRD_ITEMS));
  out = out.replace(/\[Stuff\]/g, () => pick(STUFF_THROWN));
  out = out.replace(/\[Color\]/g, () => pick(COLORS));
  out = out.replace(/\[Month\]/g, () => pick(MONTHS));
  out = out.replace(/\[Date\]/g, () => pick(DATES));
  out = out.replace(/\[Animal\]/g, () => pick(ANIMALS));
  out = out.replace(/\[Insect\]/g, () => pick(INSECTS));
  out = out.replace(/\[Rumor\]/g, () => pick(RUMORS));
  out = out.replace(/\[HonoringActivity\]/g, () => pick(HONORING_ACTIVITIES));
  out = out.replace(/\[WeirdAction\]/g, () => pick(WEIRD_ACTIONS));
  out = out.replace(/\[DoingAction\]/g, () => pick(DOING_ACTIONS));
  out = out.replace(/\[HorrorFan\]/g, () => pick(HORROR_FANS));
  out = out.replace(/\[HorrorThing\]/g, () => pick(HORROR_THINGS));
  out = out.replace(/\[GolfAction\]/g, () => pick(GOLF_ACTIONS));
  out = out.replace(/\[BeachAction\]/g, () => pick(BEACH_ACTIONS));
  out = out.replace(/\[Activity\]/g, () => pick(RANDOM_ACTIVITIES));
  out = out.replace(/\[RandomAction\]/g, () => pick(RANDOM_ACTIONS));
  out = out.replace(/\[Stranger\]/g, () => pick(STRANGERS));
  out = out.replace(/\[Military\]/g, () => pick(MILITARY_UNITS));
  out = out.replace(/\[MilitaryAction\]/g, () => pick(MILITARY_ACTIONS));
  out = out.replace(/\[Move\]/g, () => pick(FIGHT_MOVES));
  out = out.replace(/\[CauseOfDeath\]/g, () => pick(CAUSES_OF_DEATH));
  out = out.replace(/\[Prize\]/g, () => pick(PRIZES));
  out = out.replace(/\[Genre\]/g, () => pick(GENRES));
  out = out.replace(/\[Word\]/g, () => pick(WORDS));
  out = out.replace(/\[Something\]/g, () => pick(SOMETHINGS));
  out = out.replace(/\[BadHabit\]/g, () => pick(BAD_HABITS));
  out = out.replace(/\[ForbiddenEvent\]/g, () => pick(FORBIDDEN_EVENTS));
  out = out.replace(/\[Person\]/g, () => pick(RANDOM_PEOPLE));
  out = out.replace(/\[FanSubject\]/g, () => pick(FAMOUS_PEOPLE_FANS));
  out = out.replace(/\[CelebLocation\]/g, () => pick(SCENARIO_LOCATIONS));
  out = out.replace(/\[Reaction\]/g, () => pick(CRITIC_REACTIONS));
  out = out.replace(/\[Platform\]/g, () => pick(STREAMING_PLATFORMS));
  out = out.replace(/\[Worker\]/g, () => pick(WORKER_ROLES));
  out = out.replace(/\[Ordinal\]/g, () => ordinal(rand(2, 18)));
  out = out.replace(/\[Percent\]/g, () => `${rand(12, 99)}%`);
  out = out.replace(/\[Number:(\d+)-(\d+)\]/g, (_, a: string, b: string) =>
    rand(Number(a), Number(b)).toLocaleString(),
  );
  out = out.replace(/\[Cat\]/g, () => String(rand(1, 5)));
  out = out.replace(/\[Mag\]/g, () => (rand(42, 89) / 10).toFixed(1));
  out = out.replace(/\[Year\]/g, () => String(rand(2050, 3199)));
  out = out.replace(/\[MonthNum\]/g, () => String(numMonth));

  return out;
}

// ---------- Event Entry Definition ----------

interface PassiveTemplate {
  t: string;
  effect?: Partial<Record<'happiness' | 'health' | 'smarts' | 'looks' | 'fame', number>>;
  kind?: 'normal' | 'bad' | 'milestone';
}

// ---------- Categorized Life-Stage & State Pools ----------

const BABY_EVENTS: PassiveTemplate[] = [
  { t: 'Dad has been beating me to mom’s breast milk a lot lately.' },
  { t: 'Dad has been drinking my breast milk a lot lately.' },
  { t: 'I want my blankie.' },
  { t: 'I’m learning that the louder I cry, the faster they come.' },
  { t: 'I learned how to {{read|tie my shoes|walk}}.', kind: 'milestone' },
  { t: 'Mom has been trying to get out the pea that I stuck in my nose for [Number:5-45] minutes.' },
  { t: 'Mom has read me the same picture book [Number:4-30] times, and unlike her, I love it more each time.' },
  { t: 'I’ve created my crowning achievement on the walls of my home using a [Color] marker. What a work of art!' },
  { t: 'I’m starting to think that nap time is the {{best|worst}} time of the day.' },
  { t: 'I am wondering if there can be anything better than {{puddle jumping|playing hide and seek}}.' },
  { t: 'I’m starting to suspect that I may have been adopted.' },
  { t: 'I’m starting to think my dad may be a superhero.' },
  { t: 'I was hoping for [Item1] for my birthday but instead got [Item2].' },
  { t: 'There was a cat outside but I wasn’t quick enough. It disappeared.' },
];

const SCHOOL_EVENTS: PassiveTemplate[] = [
  { t: 'I can now play "Hot Cross Buns" on the recorder.' },
  { t: 'I got into a heated debate with my classmates about the proper pronunciation of the word "[Word]".' },
  { t: 'I saw some kids passing around acid behind the football fields after the final bell at school.' },
  { t: 'I think my teacher may be experiencing gas issues.' },
  { t: 'I was crowned ruler of the [RecessActivity] at recess.', effect: { happiness: 2 } },
  { t: 'I’m not sure if I know anyone with more problems than my math teacher.' },
  { t: 'I’m starting to develop a crush on my teacher.' },
  { t: 'I’ve gotten a hard-on at school 10 times this week and it’s only Wednesday.' },
  { t: 'It feels like summer vacation is never going to come!' },
  { t: 'Lately, I’ve been thinking a lot about which teacher at my school is the hottest.' },
  { t: 'My classmates and I have been fighting about what the best Disney movie is.' },
  { t: 'My new teacher keeps telling me how wild my big sibling, [SiblingName], used to be in her class.' },
  { t: 'My teacher asked me a question when I wasn’t paying attention [Number:2-8] times in one week. I got half of them wrong.' },
  { t: 'My teacher ripped my AirPods out of my ears, destroyed them and called me an AirPod Jerk in front of the class.', effect: { happiness: -2 } },
  { t: 'My teacher said that they would like to share a word for the wise, then told me that I could check out for that portion of the lesson.' },
  { t: 'There are only [Number:12-160] days left in the school year, but who’s counting?' },
  { t: 'They served my favorite food, [Food], for lunch [Number:3-12] times in [Number:2-5] months. ’Twas a good year for lunchtime.', effect: { happiness: 2 } },
  { t: 'We got to play [GymActivity] during gym class!', effect: { happiness: 2 } },
  { t: '[Name] just KO’d another student with [Move] in [Location].' },
  { t: '[Name] threw [Stuff] at me in class.' },
  { t: 'I accidentally scored a basket for the other team in a co-ed basketball game.' },
  { t: 'My parent taught me about the critical relationship that once existed between a cassette tape and a pencil.' },
];

const GENERAL_LIFE_EVENTS: PassiveTemplate[] = [
  { t: 'A blind man hit me with his cane and called me a [Insult].', effect: { happiness: -1 } },
  { t: 'A friend told me that [Drug] helped {{relieve their [HealthProblem]|overcome their fear of heights}}.' },
  { t: 'A very intelligent man from my town named Jack died, but I wasn’t too upset because I don’t know Jack.' },
  { t: 'Bob Ross has taught me to appreciate how much can be done using titanium white.' },
  { t: 'For some reason hiking boots are starting to remind me of salt water taffy.' },
  { t: 'I accidentally forwarded a naked picture of myself to everyone I know.', effect: { happiness: -3 } },
  { t: 'I accidentally dropped my {{phone|ring}} in the garbage disposal while it was running.', effect: { happiness: -2 } },
  { t: 'I accidentally shouted a forbidden word [ForbiddenEvent].' },
  { t: 'I ate some super spicy [Country] food and my [BodyPart] paid the price for [Number:2-7] days.', effect: { health: -1 } },
  { t: 'I became the butt of a meme that went viral.', effect: { happiness: -2 } },
  { t: 'I believe I saw a {{ghost|UFO}} while taking a walk at night.' },
  { t: 'I bent down to tie my shoes and {{a dog peed on my back|a woman ran over me with her stroller}}.' },
  { t: 'I bent down to tie my shoes and a bum touched my face.' },
  { t: 'I borrowed my friend’s fog-proof mirror to help me shave those hard-to-reach places in the shower.' },
  { t: 'I called my {{internet company|bank}} and waited on hold for [Number:25-140] minutes. I’m now considering looking for a new one.' },
  { t: 'I can’t help but become fascinated with America’s idolization of gangster culture.' },
  { t: 'I can’t help but wonder if Johann Sebastian Bach would be happy or sad to know that his song is played each time someone dies in BitLife.' },
  { t: 'I can’t help but wonder if women who shame men for manspreading ever took an anatomy class.' },
  { t: 'I can’t understand why anyone would ever want to eat vegetables.' },
  { t: 'I committed to volunteering at {{an animal shelter|a community college}} for [Number:2-10] months.', effect: { happiness: 2 } },
  { t: 'I crashed into a tree while skiing and got a concussion.', effect: { health: -3 }, kind: 'bad' },
  { t: 'I completed a 5k race, and my body hurt for [Number:2-9] days.', effect: { health: 2 } },
  { t: 'I decided to ignore the voices in my head.' },
  { t: 'I don’t belong here.' },
  { t: 'I dropped my phone in a {{creek|swimming pool|lake|river}} and it took [Number:2-10] days to be fixed.' },
  { t: 'I farted in public today, and everyone knew it was me.' },
  { t: 'I fell out of a speedboat and got a concussion.', effect: { health: -3 }, kind: 'bad' },
  { t: 'I fell out of bed and injured my [BodyPart] for [Number:2-14] days.', effect: { health: -1 } },
  { t: 'I finally finished a 10,000 piece puzzle.', effect: { smarts: 1, happiness: 2 } },
  { t: 'I finally learned how to play the piano.', effect: { smarts: 1, happiness: 2 } },
  { t: 'I finally solved a Rubik’s cube.', effect: { smarts: 1 } },
  { t: 'I found {{a handful of pennies|a scorpion}} in my {{left|right}} shoe.' },
  { t: 'I got a bad fever of [Number:101-104] degrees.', effect: { health: -2 }, kind: 'bad' },
  { t: 'I got locked out of the house and had to wait outside for [Number:2-8] hours.' },
  { t: 'I got stuck in an elevator with a {{homeless person|know-it-all}} for [Number:1-6] hours.' },
  { t: 'I got thrown off a treadmill and got a concussion.', effect: { health: -3 }, kind: 'bad' },
  { t: 'I had a dream that I got into a plane crash.' },
  { t: 'I had a {{dream|nightmare}} that I got impregnated by Donald Trump.' },
  { t: 'I had a fantasy that {{I could fly|I was a triplet}}.' },
  { t: 'I had an opportunity to be an extra on a movie set.', effect: { fame: 1 } },
  { t: 'I have been considering working on a political campaign.' },
  { t: 'I have been considering exploring my bondage fetish.' },
  { t: 'I have developed an unhealthy obsession with [Something].' },
  { t: 'I have developed the bad habit of [BadHabit].' },
  { t: 'I have developed a bad habit of picking my nose in public.' },
  { t: 'I have learned how much I enjoy chewing on my toenails.' },
  { t: 'I have learned that it’s not a good idea to talk about a woman’s moustache.' },
  { t: 'I have stepped in gum [Number:2-9] times this year and it’s only [Month].' },
  { t: 'I helped a woman deliver her baby in [Location] with the help of a YouTube video.', effect: { happiness: 3 } },
  { t: 'I injured my [BodyPart] while {{having sex|masturbating|jogging|swimming}}. It took [Number:2-6] weeks to heal.', effect: { health: -1 } },
  { t: 'I just found out my smartphone has a {{camera|calculator|games other than BitLife}}.' },
  { t: 'I looked directly into a solar eclipse and couldn’t see for [Number:2-7] days.', effect: { health: -2 }, kind: 'bad' },
  { t: 'I really think it’s going to be a good year.', effect: { happiness: 2 } },
  { t: 'I really think this will be a great year.', effect: { happiness: 2 } },
  { t: 'I renewed my book from the library for the [Ordinal] straight month without accruing a single late fee. I’m going to finally read it one of these days!' },
  { t: 'I saw $[Number:10-100] on the sidewalk but a [Stranger] picked it up before me.' },
  { t: 'I saw a kid coming toward me on a skateboard and I tripped him because I was jealous of his youth.' },
  { t: 'I scratched a {{pimple|mosquito bite}} until it bled.' },
  { t: 'I should learn [MartialArt] just in case the zombie apocalypse happens.' },
  { t: 'I should really exercise more.' },
  { t: 'I spend way too much time reminiscing about Myspace.' },
  { t: 'I spent [Number:40-260] hours of this year sitting in traffic. I could have learned something, could have gone somewhere.' },
  { t: 'I stayed up for [Number:28-64] hours straight due to insomnia.', effect: { health: -1 } },
  { t: 'I stopped {{showering|brushing my teeth}} for [Number:3-14] days because I’m too tired when I get home.' },
  { t: 'I suffered from constipation for [Number:4-12] days and am beginning to think there may be something wrong with my body.', effect: { health: -1 } },
  { t: 'I think I’m starting to develop an irrational fear of [Something]. The first step is realization, isn’t it?' },
  { t: 'I took a sip of scorching hot {{tea|coffee}} and it burned my tongue for [Number:1-3] weeks.' },
  { t: 'I tripped over my phone charger and sprained my pinky toe for [Number:1-4] weeks.', effect: { health: -1 } },
  { t: 'I was eating [Food] and found a {{condom|spider|fingernail}} in my food.', effect: { happiness: -2 } },
  { t: 'I was hoping for [Item1] for my birthday but instead got [Item2].' },
  { t: 'I was traumatized after watching {{a kid punt|a car back over}} my neighbor’s toy poodle.', effect: { happiness: -2 } },
  { t: 'I was walking and swallowed an [Insect].' },
  { t: 'I went [Number:2-6] weeks without taking a shower.' },
  { t: 'I went for a run and collapsed on the sidewalk due to heatstroke.', effect: { health: -2 }, kind: 'bad' },
  { t: 'I went golfing and [GolfAction].' },
  { t: 'I went to the beach and [BeachAction].' },
  { t: 'I went to the cafe and spilled my coffee on a stranger’s laptop.' },
  { t: 'I witnessed a [Stranger] "ghost riding the whip".' },
  { t: 'I wore the same {{socks|underwear}} for [Number:2-5] weeks.' },
  { t: 'I’m [Percent] sure that I [RandomAction].' },
  { t: 'I’m feeling like {{beautiful|great}} things are coming my way.', effect: { happiness: 2 } },
  { t: 'I’m realizing how people are much nicer when you smile.', effect: { happiness: 1 } },
  { t: 'I’m starting to feel uncomfortable in {{large crowds|front of old people}}.' },
  { t: 'I’m starting to think my neighbor is experimenting with [Drug].' },
  { t: 'I’m starting to think my trust issues have developed from all of the raisin cookies I’ve mistaken for chocolate chip cookies.' },
  { t: 'I’m starting to think that a direct kick to the crotch should be a standard protocol for manspreading on a busy bus.' },
  { t: 'I’m starting to think that my vision is getting worse.' },
  { t: 'I’m trying to wrap my head around how there are women selling their dirty bath water on the internet and making good money doing so.' },
  { t: 'I tried, and failed, to [Activity].' },
  { t: 'I’ve become nervous lately that I will get a hard-on at the dinner table.' },
  { t: 'I’ve been considering exploring my spanking fetish.' },
  { t: 'I’ve been considering {{taking ballet lessons|taking ballroom dance lessons|trying to learn to play the banjo|trying to learn to play the flute}}.' },
  { t: 'I’ve been contemplating learning how to cook [Food].' },
  { t: 'I’ve been dealing with some acne on my buttocks.' },
  { t: 'I’ve been drinking a lot of Lady Grey tea lately, and wondering if Lady Grey looked as good as she tastes.' },
  { t: 'I’ve been feeling so good lately that I can’t stop listening to "Happy" by Pharrell Williams.', effect: { happiness: 2 } },
  { t: 'I’ve been listening to [Band] lately to help me fall asleep.' },
  { t: 'I’ve been really feeling like meditating lately.' },
  { t: 'I’ve been reflecting a lot lately on just how awesome my knit blanket really is.' },
  { t: 'I’ve been seeing a lot of {{aggressive behaviors|gang fights}} lately.' },
  { t: 'I’ve been seeing people slip and fall a lot lately. Almost too much.' },
  { t: 'I’ve been seeing sugar daddies with sugar babies a lot lately. Almost too much.' },
  { t: 'I’ve been spending a lot of time wondering if Pinocchio has wooden testicles.' },
  { t: 'I’ve been thinking about how people who throw cigarette butts out of the window deserve bad haircuts.' },
  { t: 'I’ve been thinking a lot lately about what it would be like if I had a doppelgänger out there somewhere, and also wondering what my hypothetical lookalike is doing right now.' },
  { t: 'I’ve been thinking a lot lately about whose computer I would hack into if I could choose just one person.' },
  { t: 'I’ve been thinking about why Westerners don’t wear masks when they have the flu.' },
  { t: 'I’ve been thinking that if men in Saudi Arabia are imprisoned for being homosexual, does that mean that the prisons in Saudi Arabia are super fabulous?' },
  { t: 'I’ve been trying to determine which snobbiness annoys me the most: beer snobbery, wine snobbery, or coffee snobbery.' },
  { t: 'I’ve been wondering about world currencies — when it comes to the Vietnamese dong, how much is enough to get by?' },
  { t: 'I’ve been wondering a lot lately about the negative correlation between vehicle size and penis size and am struggling to determine which vehicle would be best for me.' },
  { t: 'I’ve been wondering if it’s fair to judge a person for having feelings towards a fictional character.' },
  { t: 'I’ve been working my ass off, but my butt is still the same size.' },
  { t: 'I’ve been wondering lately why a woman has two breasts when she typically only has one baby at a time.' },
  { t: 'I’ve been wondering what it was like when you couldn’t watch your favorite TV shows on demand and you actually had to watch them when they aired on TV.' },
  { t: 'I’ve been wondering which factors were considered when setting the price of Gwyneth Paltrow’s "This Smells Like My Vagina" candle at $150.' },
  { t: 'I’ve determined I will not need to worry about food or bills for the next ten years if I attempt to rob a bank, regardless of whether or not I am successful.' },
  { t: 'I’ve had to clear my search history every time I have friends over.' },
  { t: 'I’ve learned that a {{galactic bulge is not referring to an astronaut’s woody|tidal bulge is not referring to a surfer’s erection}}.' },
  { t: 'I’ve learned that there was a time when in order to be considered kind, you had to rewind.' },
  { t: 'I’ve really been wanting to play badminton lately, but I can’t seem to find my shuttlecock.' },
  { t: 'I’ve received [Number:5-28] spam {{calls|emails}} a day from different companies offering me laser hair removal, and I’m wondering if someone’s out to get me.' },
  { t: 'If I convince someone who lives on the other side of the world to place a piece of bread on the ground at the same time I do, we will have successfully made an earth sandwich.' },
  { t: 'It turns out that I’m not the princess they told me I was.' },
  { t: 'Lately, I’ve been hoping that all the little trees are really happy as Bob Ross said they are.' },
  { t: 'Lately, I’ve been pondering why people call orange stoplights "yellow".' },
  { t: 'Lately, I’ve been thinking quite a bit about whether or not all of my struggles in life are stemming from chain emails I’ve failed to forward.' },
  { t: 'Lately, I’ve been wondering if there is a heaven, but more importantly wondering if there are crawfish there.' },
  { t: 'Lately, I’ve had a strong urge to {{go clubbing|get some exercise|play the lottery|go to the movies}}.' },
  { t: 'Lately, I’ve noticed that everyone hates me because I’m paranoid.' },
  { t: 'My [BodyPart] got sunburned and it took [Number:3-10] days to heal.', effect: { health: -1 } },
  { t: 'My computer was hacked and my accounts were compromised.', effect: { happiness: -2 } },
  { t: 'My dishwasher broke and flooded everything.' },
  { t: 'My fear of spiders is getting worse by the day.' },
  { t: 'My friend and I got our dongles tangled up together while we were hanging out in my bedroom.' },
  { t: 'My home was robbed while I was away, but fortunately nothing of value was stolen.' },
  { t: 'My pee smells funny — maybe {{I’m taking too many vitamins|I need to take more vitamins|I should lay off the asparagus}}.' },
  { t: 'Recently, I’ve been having an internal debate about whether I would take the red pill or the blue pill.' },
  { t: 'Recently, I’ve been researching Scientology.' },
  { t: 'Recently, I’ve been thinking about the average Joe, and contemplating how scary it is that half of the world’s population is dumber than that guy.' },
  { t: 'Recently, I’ve been thinking that a sloppy joe is really just a chili sandwich.' },
  { t: 'Recently, I’ve been thinking that if all humans are truly unique, then we must also all be totally typical.' },
  { t: 'Recently, I’ve been wondering why the Bible is the most stolen book in America.' },
  { t: 'Social media has really been getting me down lately.', effect: { happiness: -1 } },
  { t: 'Some [HorrorFan] fan keeps [HorrorThing]. It’s creepy!' },
  { t: 'Someone drove by and splashed me with a puddle, so I yelled at the driver and called them a [Insult].' },
  { t: 'Sometimes, I think they put dragon meat in [Country] food, because I ate some and now I’m breathing fire out of my [BodyPart].' },
  { t: 'Today at a packed gym, I attempted to get on a treadmill that was already going at full speed, and got tossed off.', effect: { health: -1 } },
  { t: 'While crossing a bridge, I convinced a [Person] on the ledge not to jump.', effect: { happiness: 2 } },
  { t: 'While driving on a country road, I ran out of gas. I was stranded for [Number:2-8] hours.' },
  { t: 'While getting a teeth cleaning, the dentist asked me how my tongue got so strong.' },
  { t: 'While getting a haircut, the stylist told me about their alien abduction.' },
  { t: 'While hiking I got stuck in quicksand for [Number:5-40] minutes before escaping.' },
  { t: 'While walking downtown, I noticed some creepy old guys checking me out with binoculars from an office in a nearby building.' },
  { t: 'Why does my [Car] always smell like the inside of a belly button?' },
  { t: 'I got kicked out of the bar for calling the {{bartender|manager|owner|bouncer}} a [Insult].' },
  { t: 'I am required to serve [Number:2-10] days on jury duty.' },
  { t: 'It’s only Thursday, and I’ve already experienced [Number:2-8] of Poseidon’s kisses.' },
  { t: 'I’ve been having {{calm|crazy|painful}} menstrual cramps this year.' },
  { t: 'The BitLife devs gave me a free [AnyCar]!' },
];

const WORK_EVENTS: PassiveTemplate[] = [
  { t: 'I don’t sleep well or long at night. I’m up too early and go to bed too late chasing my career.', effect: { health: -1 } },
  { t: 'I’m feeling extremely exhausted from the daily grind.', effect: { happiness: -1 } },
  { t: 'I’m not sure how much longer my body can withstand the physical stress of working so much.', effect: { health: -1 } },
];

const FAME_EVENTS: PassiveTemplate[] = [
  { t: 'A heckler called me a [Insult] at a celebrity event.', effect: { happiness: -1 } },
  { t: 'A rumor is spreading that I [Rumor]. Sigh, the media.' },
  { t: 'Another celebrity posted on social media telling everyone that I am {{bad at sex|packing a tiny surprise}}.', effect: { happiness: -2 } },
  { t: 'Another celebrity posted on social media that having sex with me is like throwing a hot dog down a hallway.', effect: { happiness: -2 } },
  { t: 'Bright camera flashes blinded me for [Number:2-6] straight hours. Damn paparazzi!' },
  { t: 'Despite attempts to conceal my identity, I’ve already been recognized by fans [Number:4-30] times this month.', effect: { fame: 1 } },
  { t: 'Every bouncer in every club shows me extra love due to my fame.', effect: { happiness: 2 } },
  { t: 'I embarrassed myself by mistaking a celebrity for a different celebrity.' },
  { t: 'I got recognized while buying [Snack], and everyone let me skip to the front of the line.', effect: { happiness: 1 } },
  { t: 'I guess some paparazzi took a funny picture of me [DoingAction] and it ended up being a hit meme.' },
  { t: 'I mispronounced another celebrity’s name at [CelebLocation].' },
  { t: 'I secretly like to read through hundreds of comments about myself online. Sometimes it’s a bit {{annoying|painful|surreal}} though.' },
  { t: 'I started wearing {{bowties|hoodies|polos|bowler hats}} in an attempt to reinvent my image.' },
  { t: 'I vomited in front of everyone at a celebrity event.', effect: { fame: -1, happiness: -2 } },
  { t: 'I was added to BitLife’s BitList of the top 100 "Youngest Stars on the Rise". Damn right!', effect: { fame: 2, happiness: 2 }, kind: 'milestone' },
  { t: 'I was bombarded by {{fans|the paparazzi|TMZ News agents|teenagers}} while leaving {{a restaurant|a house|the store}}.' },
  { t: 'I was featured on [Platform] special. Critics [Reaction] it.' },
  { t: 'I’ve been contemplating punching the next person who puts a camera in my face.' },
  { t: 'I’ve been getting emails from [Celebrity] to work on some sort of business endeavor.' },
  { t: 'I’ve been thinking a lot lately about how many celebrities I could have sex with.' },
  { t: 'It’s not even noon and I’ve already signed [Number:12-120] autographs.' },
  { t: 'It’s only Wednesday, and I’ve already taken [Number:15-150] pics with my fans.' },
  { t: 'LeBron James dunked on me in a celebrity basketball game.' },
  { t: 'My [Worker] took like [Number:20-90] pictures of us.' },
  { t: 'My agent told me I haven’t been getting as many endorsement offers lately.' },
  { t: 'Recently, I’ve been starting to wish I wasn’t famous.' },
  { t: 'Recently, I’ve been thinking about all of the dirty things I would do to increase my level of fame.' },
  { t: 'The paparazzi caught me purchasing [WeirdItem].' },
  { t: 'Today I fell down while throwing the first pitch at a baseball game.' },
  { t: 'Today I wore a costume so I wouldn’t be recognized in public.' },
  { t: '[Celebrity] just asked ME for a picture. We made it!', effect: { fame: 2, happiness: 2 }, kind: 'milestone' },
];

const PRISON_EVENTS: PassiveTemplate[] = [
  { t: 'A guard hit me with their baton and called me a [Insult] for not making my bed.', effect: { health: -2 }, kind: 'bad' },
  { t: 'I can’t wait to be released so I can eat cake.' },
  { t: 'I’m starting to think my cellmate is crushing on me.' },
  { t: 'I’ve noticed another inmate looking at my privates.' },
  { t: 'Lately, I’ve been thinking a lot about busting out of the joint.' },
  { t: 'While I’m in prison, I am considering learning to weld.' },
  { t: 'While I’m in prison, I am considering perfecting my dish washing technique.' },
];

const SENIOR_EVENTS: PassiveTemplate[] = [
  { t: 'I’m feeling depressed because after this, birthdays don’t matter anymore.', effect: { happiness: -2 } },
  { t: 'I was added to BitLife’s BitList of the top 100 "Coolest Oldest People of the 21st Century". Let’s hope I can keep my spot!', effect: { happiness: 3 }, kind: 'milestone' },
  { t: 'I’ve been contemplating strategies for keeping people off of my lawn a lot recently.' },
];

const MARRIED_EVENTS: PassiveTemplate[] = [
  { t: 'I have mistakenly been taking my spouse, [Spouse]’s, {{prostate medicine|penis enlargement pills}} for the last [Number:3-21] days.' },
  { t: 'My spouse, [Spouse]’s, bank account is looking attractive right now. Won’t be long...' },
  { t: 'My spouse, [Spouse], just told me the story of their first [Drug] experience. It was {{crazy|quite unexpected}}.' },
  { t: 'My spouse, [Spouse], likes driving my [Car] even more than I do.' },
  { t: 'My spouse, [Spouse], says that if we ever meet [Celebrity], a hall-pass will be issued in our relationship. I’m {{alright|not on board}} with that.' },
  { t: 'My spouse, [Spouse], told me that I never have time to do the little things anymore, like watching our favorite show on Tuesday nights.' },
  { t: 'While resting my head on my spouse, [Spouse]’s, lap and getting my head rubbed, they farted.' },
];

const PARENT_EVENTS: PassiveTemplate[] = [
  { t: 'I’m beginning to think my child, [Child], could be the next [Celebrity].' },
  { t: 'I’m starting to feel as though my child could become an Emmy winner.' },
  { t: 'My child, [Child], has been getting straight [Letter]’s in [Subject].' },
  { t: 'Over the past few days, my child has been behaving super bratty.' },
  { t: 'I went to visit my kid, [Child], at the prison.' },
  { t: 'My grandchild said that it’s always more fun with me than it is at home.', effect: { happiness: 2 } },
];

const SIBLING_EVENTS: PassiveTemplate[] = [
  { t: 'I saw my [SiblingRole], [SiblingName], during recess. It was {{awesome|nasty|wild}}.' },
  { t: 'I’m beginning to wonder if my [SiblingRole], [SiblingName], has a {{gambling|sex|shopping}} addiction.' },
  { t: 'I’m starting to think my [SiblingRole] has an eating disorder.' },
  { t: 'My [SiblingRole], [SiblingName], is showing obvious signs of jealousy over my [Car].' },
  { t: 'My [SiblingRole], [SiblingName], confronted me about missing their birthday and said that it was because I’m working way too much.' },
  { t: 'My [SiblingRole], [SiblingName], gave me a swirly. I held on to my resentment for [Number:2-12] weeks.' },
  { t: 'My [SiblingRole], [SiblingName], has been sneaking out at night and I’m not sure if I should report them.' },
];

const FAMILY_EVENTS: PassiveTemplate[] = [
  { t: 'I’m beginning to think that my [FamilyMember] will be the next one in the family to have a child.' },
  { t: 'I’m starting to suspect that my {{mom|dad}} has {{started menopause|become a regular at the nudist colony|been becoming incontinent|been experiencing dementia|been experimenting with [Drug]|been experiencing [Disease]}}.' },
  { t: 'I’m starting to think my [ParentRole] is a fan of [FanSubject].' },
  { t: 'I’m starting to think my mother is a fan of {{Pentatonix|Pink}}.' },
  { t: 'I’m starting to wonder if my dad is in the {{mafia|mob}}.' },
  { t: 'I’m starting to wonder if my parents are swingers.' },
  { t: 'I’m starting to worry about my parent’s driving due to their impaired vision.' },
];

// ---------- World News Pools ----------

const WORLD_NEWS_DISASTER: string[] = [
  'A Category [Cat] hurricane makes landfall in [Country]. [Number:400-18000] people lose their homes, while [Number:12-90] more enjoy wonderful kitesurfing conditions.',
  'A Category [Cat] cyclone has made landfall over parts of [Country]. Wind gusts at the eye of the storm have already exceeded 200 miles per hour, and the storm surge has raised the water level more than 15 feet. This catastrophic storm is predicted to have an unprecedented death toll.',
  'A cyclone of never-before-seen strength ravages [Number:200-4500] square miles of land in [Country], displacing [Number:15000-250000] people.',
  'A deadly typhoon mercilessly strikes [Country], killing [Number:80-1200] and destroying thousands of homes.',
  'A determined swarm of {{locusts|wildfires}} consumes [Number:5000-180000] acres of vegetation in [Country]. The resulting drought claims [Number:10-400] lives.',
  'A devastating [Mag] magnitude earthquake strikes [City], resulting in the loss of [Number:40-2200] lives. [Number:20000-500000] more are left without power for weeks.',
  'A dike in [City] broke after [Number:4-18] straight days of torrential rain, resulting in widespread flooding.',
  'A giant sleeping volcano in [Country] erupts, pitching chunks of rock and magma [Number:3-25] miles outward. The death toll rises to [Number:15-600].',
  'A group of lost, misfortunate yodelers accidentally generate an immense avalanche in [Country], killing [Number:3-45] people.',
  'A huge landslide at a decades-old landfill site in [Country] claims [Number:10-180] lives in the neighboring town.',
  'A huge tremor shook [City], leaving hundreds of thousands of citizens without electricity. The epicenter of the earthquake measured 6.0 on the Richter Scale and had a depth of less than one mile.',
  'A local holiday bringing in thousands of tourists inadvertently generates an immense avalanche in [Country], killing [Number:8-95] people.',
  'A major typhoon terrorizes the citizens of [Country] and floods the streets of [City].',
  'A nuclear meltdown in [Country] has claimed the lives of [Number:25-900] people, and forced [Number:12000-180000] people to flee their homes.',
  'A torrential downpour in [Country] has caused several landslides across the country. There are already [Number:15-350] confirmed deaths, and the death toll continues to rise with each new report.',
  'A towering tsunami crashes into [Country]’s seaboard. [Number:120-9000] people couldn’t make it out in time.',
  'A train derailment in [Country] has killed [Number:12-180] people.',
  'A tsunami has pounded the coast of [Country] after a magnitude [Mag] earthquake occurred [Number:15-180] miles offshore. It is expected that there will be tens of thousands of casualties, with most survivors left homeless.',
  'A twister touched down in an urban area of [Country] today, killing [Number:4-75] people and leaving another [Number:30-400] injured.',
  'A vicious tornado tears through the suburbs of [City]. Millions of dollars in property damage ensue and deaths total [Number:5-110].',
  'Afforestation overburdens the terrain of [Country], causing flash landslides countrywide.',
  'An airliner from [Country] has crashed while on final descent in [City], killing [Number:45-260] people.',
  'An enormous tidal wave has engulfed the coastline of [Country] after an asteroid crashed into the nearby sea. The wake of the impact sent an 80-foot tsunami wave racing towards the shore at approximately 20 mph.',
  'An explosives manufacturing plant in [Country] detonates in an immense fatal explosion, killing [Number:12-140] workers and maiming [Number:40-400] more.',
  'An increase in population, combined with decreasing annual precipitation levels, has led to drought throughout parts of [Country].',
  'An outbreak of the plague has descended on [Country], killing [Number:90-4500] in just [Number:2-9] months.',
  'An undersea oil rig explosion off the coast of [Country] spawns a disastrous tsunami that plummets inland. [Number:20-500] people lose their lives and [Number:100-2000] more are injured.',
  'An unforeseen tsunami devastates business in [Country], killing [Number:50-1600] people and causing irreversible damage to surrounding areas.',
  'An unknown genome called BTX-[Number:100-999] has spread in [Country], causing [Disease] in an estimated [Number:1200-95000] people.',
  'Deep sea agitation facilitated a quick but devastating volcanic eruption in [Country]. [Number:18-450] deaths have been confirmed, with up to [Number:40-900] more suspected trapped in the rubble.',
  'Drought conditions have officially beset [Country].',
  'Explosives testing in [Country] loosens underlying earth, producing a magnitude [Mag] earthquake, killing [Number:8-120] people and injuring [Number:40-500] more.',
  'Financial collapse in [Country] caused [Number:15000-400000] people to lose their jobs.',
  'Global warming in [Country] devastates available food sources. [Number:10000-250000] people are forced to migrate.',
  'Hurricane [Name] makes landfall in [Country] as a Category [Cat] storm. [Number:20-850] lose their lives while [Number:1200-35000] homes are destroyed.',
  'Massive deforestation in [Country 1] has resulted in mass emigration to [Country 2].',
  'Massive landslides in [Country] coat essential highways in loose earth. Emergency responders report [Number:12-220] deaths due to lack of resources.',
  'Mother Nature moved her body in a dangerous cyclone through [Country]. Most evacuated, however [Number:15-380] deaths have been confirmed.',
  'Much of [City] is underwater due to a constant torrential downpour that has inundated the area for [Number:5-18] straight days. Bruce Springsteen has been reported lost in the flood.',
  'Overpopulation causes dangerous food shortages in [Country].',
  'Overpopulation in [Country] devastates available food sources. [Number:8000-190000] people are forced to migrate.',
  'Seasonal monsoons pound the terrain of [Country], causing landslides countrywide.',
  'The city of [City] suffers [Number:12-260] casualties after a deadly tornado rips through its streets.',
  'The rooftop water storage tank on [Country]’s capitol building bursts, flooding surrounding areas.',
  'The water level of [Country]’s aquifers are at an all-time low, causing great concern amongst politicians and environmental scientists.',
  'Unstable {{development|industrialization}} weakened the ground in [Country], prying open a [Number:1-14] mile fissure. [Number:4-110] people lost their lives.',
  '[Country] is slammed with an extremely fast-paced and destructive Category [Cat] hurricane, named [Name]. Mandatory evacuation proved successful in saving [Number:4000-90000] families.',
  '[Number:2-5] cyclones batter through [Country] in quick succession, killing [Number:30-700] people and injuring [Number:120-2500] more.',
  '[Number:1200-45000] have been safely evacuated, while [Number:15-380] perish after a predetermined volcanic eruption in [Country].',
  '[Number:12-190] people lost their lives as [Country]’s quest to drill deep tunnels results in a magnitude [Mag] earthquake.',
  'No cows are spared from a terrible twister that tears through [Country]. [Number:40-800] cows perish, while all locals survive unscathed.',
  'The Wizard of Oz sent [Country] his next grandiose dimension-altering tornado. [Number:5-60] people seem to have gone missing along with [Number:3-25] Cairn terriers.',
  'A data breach in [Country] has caused personal information of [Number:100000-9000000] residents to be leaked onto the dark web.',
];

const WORLD_NEWS_WAR: string[] = [
  'A crisis looms as tensions between [Country 1] and [Country 2] heighten.',
  'A depletion of resources has left [Country 1] with no choice but to surrender to [Country 2].',
  'A deranged military veteran unloads [Number:20-90] rounds into a crowd in [Country], killing [Number:3-24] people.',
  'A devastating air campaign by [Country 1] on [Country 2]’s stronghold of [City] has resulted in a 24-hour curfew.',
  'A new rebel governmental uprising in [Country 1] promptly brings an end to the [Number:2-18]-year war with [Country 2].',
  'A new wave of economic sanctions imposed by [Country 1] forces [Country 2] to retaliate with military force.',
  'A resource war between [Country 1] and [Country 2] has been formally declared by the United Nations.',
  'A terrorist attack in [Country] has claimed the lives of [Number:6-120] innocent people.',
  'After failing to respect its cultural preferences, [Country 1] has abruptly initiated war with [Country 2].',
  'Air raid sirens echo around [City] and business comes to a standstill as tensions between [Country 1] and [Country 2] escalate into all-out war.',
  'An airliner from [Country 1] has been hijacked by dissidents from [Country 2] who force the plane to divert to [City]. [Number:2-18] passengers are executed in the resulting standoff with authorities.',
  'An unsolicited missile attack from [Country 1] places [Country 2] in war crisis mode.',
  'Casualties from the war measure in the {{hundreds|thousands|tens of thousands}}.',
  'Citing ideological differences, [Country 1] has condemned [Country 2] to a complete suspension of exports.',
  'Citizens in [Country 1] have fled to bomb shelters to escape air raids from [Country 2].',
  'Corrupt law enforcement in [Country] results in the public execution of [Number:4-60] peaceful protesters.',
  '[Country-possessive] forces have been withdrawn from [Country 2], indicating an end to the war.',
  'Financial markets crash across the globe as fears grow that the conflict between [Country 1] and [Country 2] will result in World War 3.',
  'In the wake of rising ideological tensions, [Country 1] has begun publicly ridiculing the policies of [Country 2].',
  'It is widely believed in [Country 1] that [Country 2] meddled in its last national election and that its new {{authoritarian|misogynist|xenophobic}} leader, [Name], would not be in power if not for [Country 2]’s actions.',
  'Looming conflict between [Country 1] and [Country 2] has spawned intense riots in [City].',
  'Massive casualties of the war with [Country 1] render [Country 3] hopeless against [Country 1]’s war efforts, leading to imminent surrender.',
  'Newly discovered precious natural resources have been found in [Country 1], resulting in an export rivalry with [Country 2].',
  'Nuclear negotiations between [Country 1] and [Country 2] have intensified.',
  'Official numbers have not been reported, but the death toll is expected to be unprecedented.',
  'On the brink of World War 3, [Country 1] and [Country 2] have settled their differences for the betterment of their people.',
  'Peace talks have commenced as [Country 1] and [Country 2] are finally looking to end their conflict.',
  'Recent accusations from [Name], leader of [Country 1], have instigated war between [Country 2] and [Country 3].',
  'Religious feuds fester between [Country 1] and [Country 2].',
  'Tensions are rising between [Country 1] and [Country 2].',
  'The UN drafts a peace treaty that has been adopted by [Country 1] and [Country 2]. Their corresponding war ends.',
  'The death toll from the war reached [Number:400-18000] with an additional [Number:800-45000] injured.',
  'The leader of [Country], [Name], has been assassinated at a political rally in [City].',
  'The leader of [Country 1], [Name], has declared that [Country 2] and [Country 3] represent an axis of evil.',
  'The war left [Number:200-9500] dead and another [Number:500-25000] injured.',
  'War between [Country 1] and [Country 2] has ended following the election of [Country 1]’s new leader, [Name].',
  'War has erupted as [Country 1] has invaded [Country 2] from both the {{north|south}} and {{east|west}}.',
  '[Country 1] and [Country 2] have sided against [Country 3] in a hostile business pact.',
  '[Country 1] has accused [Country 2] of hoarding weapons of mass destruction.',
  '[Country 1] has accused corporations from [Country 2] of willfully avoiding tax obligations to its government.',
  '[Country 1] has allied itself with [Country 2], sparking war with [Country 3].',
  '[Country 1] has begun air strikes against [Country 2], confirming the onset of war.',
  '[Country 1] has blamed a slew of recent car bombs in the city center of [City] on [Country 2].',
  '[Country 1] has denounced [Country 2] on account of fraud and corruption.',
  '[Country 1] has deployed [Number:1200-65000] troops to [Country 2], causing panic across the region.',
  '[Country 1] has enforced a dealings ban on [Country 2].',
  '[Country 1] has enforced an asset freeze on [Country 2].',
  '[Country 1] has expressed concern about potential military conflict with [Country 2].',
  '[Country 1] has implemented a military draft system to boost its forces as it officially declares war on [Country 2].',
  '[Country 1] has invaded [Country 2] in an attempt to establish control of the area.',
  '[Country 1] has launched a boycott of all exports from [Country 2].',
  '[Country 1] has officially declared war on [Country 2].',
  '[Country 1] has officially deployed [Number:3000-120000] soldiers to invade [Country 2].',
  '[Country 1] intervenes in the war between [Country 2] and [Country 3], drawing an end to the [Number:2-15]-year conflict.',
  '[Country 1] overthrows [Country 2]’s government and imposes a new regime in its place, marking the end of the war between the two nations.',
  '[Country 1]’s military strategies have been leaked and compromised, forcing a retreat from the ongoing war with [Country 2]. The war left [Number:100-4000] dead and another [Number:300-9000] injured.',
  '[Country 1]’s [Military] roll into the streets of [City], [MilitaryAction] and terrorizing residents by playing [Musician] on loudspeakers. The [Number:2-14]-year war ends as [Country 2] promptly surrenders.',
  '[Country 1]’s head of state, [Name], has publicly suggested that [Country 2] is willfully harboring terrorists bent on the destruction of [City].',
  '[Country 1]’s leader, [Name], has been assassinated in a covert operation conducted by [Country 2], swiftly ending the war between the two nations.',
  '[Country 1]’s military presence in [Country 2] has ignited long-subdued internal sentiments.',
  '[Country 1]’s political slander campaign against [Country 2]’s leader, [Name], has sparked heated hostility between the two governments.',
  '[Country] has revoked democracy and become totalitarian.',
  '[Number:120-4800] people lost their lives and a further [Number:400-14000] were left injured by the war.',
];

const WORLD_NEWS_ABSURD: string[] = [
  '"[Somethinggender]gender" has now been formally recognized as a gender option on [Country]’s census.',
  'A [Number:8-15]-year-old boy in [Country] purchased a [AnyCar]. The boy saved for the car by collecting coins he found in water fountains for more than [Number:3-9] years.',
  'A [Number:24-78]-year-old {{man|woman}} in [Country] has won the lottery jackpot for the third time, making them one of the wealthiest citizens in the country.',
  'A bank in [Country] is filing for bankruptcy after its ATMs distributed double the cash on withdrawals for [Number:3-14] straight days. The CEO explained that excess humidity caused the bills to stick together.',
  'A group of senior citizens in [City] were arrested after stealing a van from their nursing home. They were detained after the van was spotted outside of a local [Place].',
  'A homeless man in [City] is being honored after he [HonoringActivity].',
  'A law has been passed in [Country] that will require all politicians to be connected to a lie detector machine while speaking in front of crowds.',
  'A man in [Country] has died after being struck by a falling coconut while picking up his dog’s feces.',
  'A man in [Country] is planning to marry a cloned version of himself. He said that he is excited to get to know himself better.',
  'A man in [State] has died after being eaten by an alligator he had been keeping in his bathtub.',
  'A person in [Country] died after plummeting off a 200-foot-high cliff where they had been practicing yoga. It is reported that they were in the downward dog position when the incident occurred.',
  'A new monumental sociological experiment indicates that people all over the world view [Country]’s citizens as the most attractive of all. [Number:25-85]% of them become instantly conceited.',
  'A scientist from [Country] has discovered the world’s largest dinosaur penis fossil in a small village outside of [City]. The find has stirred up jealousy in the archaeological world, leaving some scientists with dinosaur penis envy.',
  'A seismic sensor in [City] detected a magnitude [Number:2-4].[Number:1-9] earthquake moments after the city’s soccer team scored a game-winning goal. Scientists believe the fans caused the small tremor.',
  'A statue created by world-renowned artist [ArtistName] crumbled to pieces moments after being purchased for $[Number:4-85] million at an art auction.',
  'A technology company in [Country] has developed an alarm clock that uses its robotic arm to awaken users with a happy ending massage. Users report starting their days with a strong finish.',
  'Aliens have launched a hostile coordinated attack on [Country]. [Number:12-600] have died and [Number:50-1800] have been injured.',
  'An astronaut in space has spotted and photographed a galactic bulge, much to the chagrin of his fellow astronauts.',
  'Computers in [Country] have become self-aware. The ensuing battle claims [Number:40-900] human lives and destroys [Number:500-18000] robots.',
  'Erectile dysfunction medication sales in [Country] have skyrocketed this quarter, propping up more than just the economy.',
  'Genetic mutations in much of the produce and meat options available take their toll on the human species. Suddenly many people are born with black fingernails.',
  'Hundreds of people collected cash along a highway in [City] after an armored truck exploded. In total, more than 100,000 bills were collected by local citizens.',
  'Radio stations in [Country] have collectively decided to stop playing [Musician] songs.',
  'Recent studies have determined that people are only actually laughing out loud [Number:2-19]% of the time when writing "LOL".',
  'Residents of [Country] have largely converted to fly larvae-based protein as their main source of nutrients.',
  'Scientists have announced that [Percent] of the Earth’s oceans are now comprised of garbage.',
  'Serial criminal [Name] has been taken into custody in [Country] and charged with [Number:4-42] counts of rubbing their [BodyPart] on random {{locations|animals|people}}. The people rejoiced.',
  'Social media is officially banned in [Country].',
  'Stevie Nicks is reported dead after a landslide brought her down in [Country].',
  'The 5 most popular social media platforms on Earth have deactivated their like and view features. Worldwide depression and suicide rates have dropped [Number:12-38]% and [Number:8-29]% respectively.',
  'The citizens of [Country] have officially and unanimously outlawed [Something].',
  'The famous actor [Celebrity] has died at the age of [Number:28-88] from [CauseOfDeath] while filming in [City].',
  'The famous musician [Musician] has unexpectedly died at the age of [Number:26-84] from [CauseOfDeath] while on tour in [City].',
  'The first-ever gaming Olympics have been organized in [Country].',
  'The world’s first confirmed time traveler has arrived in [Country] and brings greetings from the year [Year].',
  'Upside-down hats have become the next trendy fashion fad in [Country].',
  'While attending a seal release event, a rehabilitated seal was eaten by an orca moments after being released.',
  '[City] has been selected to host the next Olympic Games.',
  '[Sport] has become the official sport of [Country]; the term "athlete" is questioned.',
  '[Country] has adopted a program in which convicted animal abusers will be exiled to live in the wild on a remote island full of predatory animals.',
  '[Country] has officially declared [Date] "Bring Your Pet [Animal] To Work Day." Selfish animal owners are rejoicing all over the country.',
  '[Country]’s leader, [Name], [WeirdAction] during their UN address. The internet had a field day.',
  '[Country]’s leader, [Name], threw up during their UN address. The internet had a field day.',
  '[Country]’s space program wins the race to land a human on Mars.',
  '[Country]’s [Name] becomes a local hero after saving [Number:3-45] people from [Location]. They were awarded for their actions.',
  '[Name], a [Number:19-68]-year-old from [Country], has successfully paddleboarded across the entire Pacific Ocean, starting in Los Angeles and finishing in Shanghai. It took [Number:60-240] days to make the 6,500-mile journey.',
  '[Name] from [Country] has been awarded the [Prize] for [Genre] for their extraordinary accomplishments.',
  '[Number:12-400] flat-earthers have succumbed to the realities of our universe after one of [Country]’s leading scientists, [Name], discovered yet another piece of undeniable evidence.',
];

// ---------- Probability Engine (matches BitLife age-up model) ----------

export interface RolledPassiveLine {
  text: string;
  kind: 'normal' | 'bad' | 'milestone';
}

function applyTemplate(tpl: PassiveTemplate, ctx: FillCtx): RolledPassiveLine {
  if (tpl.effect) {
    Object.entries(tpl.effect).forEach(([k, v]) => {
      const key = k as 'happiness' | 'health' | 'smarts' | 'looks' | 'fame';
      if (typeof v === 'number') {
        ctx.state[key] = clamp(ctx.state[key] + v);
      }
    });
  }
  return {
    text: fillTemplate(tpl.t, ctx),
    kind: tpl.kind ?? 'normal',
  };
}

function buildEligiblePool(s: CharacterState, ctx: FillCtx): PassiveTemplate[] {
  // Ages 0–4: dedicated tiny baby/toddler pool (~2–5% per line per year)
  if (s.age <= 4) {
    return [...BABY_EVENTS];
  }

  const pool: PassiveTemplate[] = [...GENERAL_LIFE_EVENTS];

  // School-age lines
  const inSchool =
    s.education?.stage === 'primary' ||
    s.education?.stage === 'secondary' ||
    (s.age >= 5 && s.age <= 17);
  if (inSchool) {
    // Weight school lines slightly higher so students actually feel like they're in school
    pool.push(...SCHOOL_EVENTS, ...SCHOOL_EVENTS);
  }

  // Dedicated Prison pool (high weight when incarcerated)
  if (s.jailYears > 0) {
    pool.push(...PRISON_EVENTS, ...PRISON_EVENTS, ...PRISON_EVENTS, ...PRISON_EVENTS);
  }

  // Dedicated Fame pool (~1–3% per line per year when famous)
  if (s.fame >= 35) {
    pool.push(...FAME_EVENTS, ...FAME_EVENTS);
  }

  // Work/grind lines
  if (s.work || s.activeFilm) {
    pool.push(...WORK_EVENTS, ...WORK_EVENTS);
  }

  // Senior lines
  if (s.age >= 55) {
    pool.push(...SENIOR_EVENTS, ...SENIOR_EVENTS);
  }

  // Relationship-specific lines (only when the NPC actually exists)
  if (ctx.spouse) {
    pool.push(...MARRIED_EVENTS, ...MARRIED_EVENTS);
  }
  if (ctx.child) {
    pool.push(...PARENT_EVENTS);
  }
  if (ctx.sibling) {
    pool.push(...SIBLING_EVENTS);
  }
  if (ctx.parent) {
    pool.push(...FAMILY_EVENTS);
  }

  return pool;
}

/**
 * Rolls BitLife-paced passive diary lines for one age-up tick:
 * - Averages ~2–3 passive lines per year (~200 across an 80-year life)
 * - World news headline roughly every 2–4 years (~35%/yr), split across Disaster/War & Absurd
 * - Natural repeats allowed across a long lifetime ("birthday paradox"), no same-year duplicates
 */
export function rollYearlyPassiveEvents(s: CharacterState): RolledPassiveLine[] {
  const living = s.people.filter((p) => p.diedAt == null);
  const ctx: FillCtx = {
    state: s,
    spouse: living.find((p) => p.role === 'Partner' && p.married),
    child: living.find((p) => p.role === 'Child' && npcAgeOf(p, s.age) >= 4),
    sibling: living.find((p) => p.role === 'Sibling'),
    parent: living.find((p) => p.role === 'Mother' || p.role === 'Father'),
  };

  const results: RolledPassiveLine[] = [];
  const usedTemplates = new Set<string>();

  const pickPersonal = (pool: PassiveTemplate[]) => {
    const candidates = pool.filter((e) => !usedTemplates.has(e.t));
    if (!candidates.length) return null;
    const chosen = pick(candidates);
    usedTemplates.add(chosen.t);
    return applyTemplate(chosen, ctx);
  };

  const pool = buildEligiblePool(s, ctx);

  // Slot 1: almost always a life-stage / state-eligible thought (~88% chance)
  if (Math.random() < 0.88) {
    const first = pickPersonal(pool);
    if (first) results.push(first);
  }

  // Slot 2: second eligible passive thought (~65% chance; slightly quieter for infants)
  if (Math.random() < (s.age <= 4 ? 0.4 : 0.65)) {
    const second = pickPersonal(pool);
    if (second) results.push(second);
  }

  // Slot 3: World News blurb (~35% per year ≈ once every 2.8 years)
  if (Math.random() < 0.35) {
    const newsRoll = Math.random();
    const newsText =
      newsRoll < 0.38
        ? pick(WORLD_NEWS_DISASTER)
        : newsRoll < 0.72
          ? pick(WORLD_NEWS_WAR)
          : pick(WORLD_NEWS_ABSURD);
    results.push({
      text: fillTemplate(newsText, ctx),
      kind: 'normal',
    });
  }

  return results;
}
