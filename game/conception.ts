import { pick, rand } from './utils';

export type FamilyStructure =
  | 'two-parent'
  | 'single-mother'
  | 'teen-parents'
  | 'same-sex'
  | 'adopted-two'
  | 'adopted-same-sex'
  | 'assisted-single-mother'
  | 'assisted-two-mothers'
  | 'assisted-two-fathers';

export interface RoyalBirthInfo {
  rank: 'crown' | 'noble';
  childTitleM: string;
  childTitleF: string;
  parentTitleM: string;
  parentTitleF: string;
}

export const MONARCHIES = [
  'United Kingdom', 'Japan', 'Spain', 'Monaco', 'Sweden',
  'Thailand', 'Saudi Arabia', 'Norway', 'Denmark', 'Belgium', 'Netherlands',
];

const ROYAL_TRANSPORTS = [
  'carriage', 'Rolls-Royce', 'Bentley', 'limousine', 'horse-drawn coach',
  'state motorcade SUV', 'Maybach', 'vintage Jaguar', 'armored sedan',
];

const ROYAL_BOW_ACTIONS = [
  'a little too low', 'seductively before the servants', 'with unusual enthusiasm',
  'right into the royal rosebushes', 'long after everyone left the hall',
];

const ROYAL_THRONE_ACTIONS = [
  'twerked', 'did a little dance', 'sat backwards', 'slipped and fell',
  'struck a regal pose', 'whispered scandalously', 'spilled her tea',
];

const ROYAL_GARDENS = [
  'rose', 'lavender', 'botanical', 'secret palace', 'hedged', 'moonlit', 'sunken', 'tulip',
];

const ROYAL_FEELINGS = [
  'regal', 'majestic', 'privileged', 'poised', 'fabulous', 'pampered',
  'dignified', 'aristocratic', 'royal', 'refined', 'charming',
];

const ROYAL_MEDIA_FEELS = [
  'wonderful', 'glowing', 'adoring', 'flattering', 'enthusiastic', 'enchanting', 'delightful',
];

const ROYAL_CONCEPTION_POOL: string[] = [
  'I was a by-product of some seriously royal love.',
  'I was conceived after a particularly hot spot of tea.',
  'I was conceived after my parents effectively executed a plan to extend the royal bloodline.',
  'I was conceived in the backseat of a royal [RoyalTransport].',
  'I was conceived on a royal festive night full of fireworks.',
  'I was conceived on a summer {{holiday|vacation}} in the countryside.',
  'I was conceived when my father gave my mother a royal {{banging|pounding}}.',
  'I was conceived when my father gave my mother his {{imperial|majestic|noble}} "D".',
  'I was conceived when my father impregnated my mother in {{imperial|regal}} fashion.',
  'I was conceived when my mother and father started the Mile High Royalty Club.',
  'I was conceived when my {{mother|father}} bowed [RoyalBowAction].',
  'I was conceived when my mother gave my father her {{imperial|majestic|noble}} "V".',
  'I was conceived when my mother [RoyalThroneAction] on my father’s throne.',
  'I was conceived when my parents whispered sweet nothings in a [RoyalGarden] garden.',
  'I was conceived when tea time got a little too hot and steamy.',
];

interface ConceptionTemplate {
  /** Text appended right after "I was born a male/female in City, Country. " */
  t: string;
  /** Which starting family structures may roll this line */
  filter: Array<'two-parent' | 'single-mother' | 'teen-parents' | 'same-sex' | 'any-two'>;
  /** Relative probability weight (common ~4, standard ~1.2, rare ~0.3) */
  weight: number;
  /** If true and rolled on a non-single-mother start, forces unknown father */
  forcesUnknownFather?: boolean;
}

interface AdoptionTemplate {
  t: string;
  sameSexMode?: 'only-moms' | 'only-any' | 'exclude-same-sex';
  weight: number;
  statBoost?: 'low-looks' | 'low-health';
}

const SPORTS_TEAMS = [
  'Cowboys', 'Yankees', 'Lakers', 'Patriots', 'Red Sox', 'Packers', 'Bears',
  'Eagles', 'Raiders', 'Maple Leafs', 'Manchester United', 'Arsenal', 'Chelsea',
  'Liverpool', 'Real Madrid', 'Barcelona', 'Leafs', 'Knicks', 'Jets', 'Browns',
];

const ADOPTION_JOBS = [
  'a reality TV star', 'an influencer', 'a trapeze artist', 'a pro wrestler',
  'a dolphin trainer', 'a DJ', 'a crypto bro', 'a stunt double', 'a stand-up comic',
  'a cruise ship singer', 'a yoga guru', 'a professional gamer', 'a florist',
];

const ADOPTION_ACTIVITIES = [
  'brunch', 'pickleball', 'True Crime podcast', 'golf', 'karaoke',
  'wine tasting', 'roller derby', 'mahjong', 'pilates', 'video game', 'napping',
];

const ADOPTION_CRIMES = [
  'grand theft auto', 'embezzlement', 'tax evasion', 'identity theft',
  'stealing a zoo penguin', 'shoplifting', 'insider trading', 'bank robbery',
  'counterfeiting Pokémon cards', 'public urination',
];

const ADOPTION_DRUGS = [
  'opioids', 'bath salts', 'cough syrup', 'crystal meth', 'nitrous oxide',
  'heroin', 'prescription painkillers', 'gas station energy shots', 'cocaine',
];

const ADOPTION_MOVIES = [
  'Annie', 'Matilda', 'The Blind Side', 'Stuart Little', 'Meet the Robinsons',
  'Kung Fu Panda', 'Lion', 'Tarzan', 'Despicable Me', 'Shrek', 'Elf', 'Paddington',
];

const GOOD_BEHAVIORS = [
  'compassionate', 'distinguished', 'brilliant', 'award-winning', 'handsome',
  'kind-hearted', 'well-respected', 'philanthropic', 'charismatic', 'noble',
];

const DONOR_CELEB_NAMES = [
  'Keanu Reeves', 'Chris Evans', 'Michael B. Jordan', 'Henry Cavill', 'Pedro Pascal',
  'Ryan Gosling', 'Matt Damon', 'John Krasinski', 'Bradley Cooper', 'Dev Patel',
  'Idris Elba', 'George Clooney', 'Ben Affleck', 'Alex Rodriguez',
];

const DONOR_JOBS = [
  'Olympic swimmer', 'neurosurgeon', 'astronaut', 'architect', 'concert pianist',
  'fighter pilot', 'quantum physicist', 'commercial pilot', 'pro tennis player',
  'firefighter', 'cardiac surgeon', 'university professor',
];

const CONCERT_MUSICIANS = [
  'Taylor Swift', 'Beyoncé', 'Adele', 'Brandi Carlile', 'Lady Gaga',
  'Elton John', 'Celine Dion', 'Coldplay', 'Harry Styles', 'Florence + the Machine',
  'Billie Eilish', 'Sade', 'Dolly Parton', 'Ed Sheeran',
];

const ASSISTED_SINGLE_MOTHER_POOL: string[] = [
  'According to the records, my single mother was impregnated with sperm donated by a [GoodBehavior] doctor.',
  'I came into the world after one of my mother’s eggs was successfully used for in vitro fertilization.',
  'My mother decided to have me after winning a free sperm sample at the grand opening of a local fertility clinic.',
  'My single mother was impregnated by a sperm load that was anonymously donated to a fertility clinic.',
];

const ASSISTED_TWO_MOTHERS_POOL: string[] = [
  'It is rumored that my mothers paid a large sum of money for [DonorName] to be the sperm donor.',
  'My mothers both realized it was time to settle down, get married, and adopt a kid after breaking down in tears during a [ConcertMusician] concert.',
  'My mothers chose a [DonorJob] to be the sperm donor.',
  'One of my mothers was impregnated by a sperm load that was anonymously donated to a fertility clinic.',
];

const ASSISTED_TWO_FATHERS_POOL: string[] = [
  'My fathers chose a dear friend of theirs to be my surrogate birth mother.',
];

const ADOPTION_POOL: AdoptionTemplate[] = [
  // Common everyday adoption lines
  {
    t: 'After an unplanned pregnancy, my birth mother determined it would be best to give me up for adoption so that I could be raised in {{a family of unconditional love|a two-parent household}}.',
    weight: 3.4,
  },
  {
    t: 'I was given up for adoption after my birth mother determined that she wanted a better life for me.',
    weight: 3.2,
  },
  {
    t: 'I was given up for adoption when my biological mother decided she couldn’t afford to raise a child as a single mom.',
    weight: 3.2,
  },
  {
    t: 'I was put up for adoption after my birth mother determined that she wanted a better life for me.',
    weight: 2.2,
  },
  {
    t: 'I was given up for adoption after my biological mother decided she didn’t want people to know that she had a baby.',
    weight: 1.5,
  },
  {
    t: 'I was given up for adoption after my mother was unable to determine which of her many, many lovers was my father.',
    weight: 1.4,
  },
  {
    t: 'Government services forced my birth mother to surrender me for adoption after determining that she was an unfit parent.',
    weight: 1.5,
  },
  {
    t: 'I was left on the doorstep of the fire station by my birth mother.',
    weight: 1.4,
  },
  {
    t: 'The adoption happened when my mom left me on the doorstep of the fire station.',
    weight: 1.1,
  },
  {
    t: 'My biological mom surrendered me for adoption because I cried too much.',
    weight: 1.3,
  },
  {
    t: 'My biological mother decided to give me up for adoption when she realized that she didn’t want to forever be connected to my deadbeat biological father.',
    weight: 1.4,
  },
  {
    t: 'My biological mother decided to give me up for adoption, as she didn’t want the raising of a child to get in the way of her career as [AdoptionJob].',
    weight: 1.3,
  },
  {
    t: 'My biological mother gave me up for adoption after she determined I was just too stinky.',
    weight: 1.2,
  },
  {
    t: 'After I was conceived in a one-night stand, my biological mother gave me up for adoption when she learned that my biological father was a [SportsTeam] fan.',
    weight: 1.2,
  },
  {
    t: 'My mother gave me up for adoption when she found out my father was a [SportsTeam] fan.',
    weight: 1.0,
  },
  {
    t: 'My birth mother determined that she was too young to be a parent and left me at a convent.',
    weight: 1.3,
  },
  {
    t: 'My birth mother gave me up for adoption when she realized raising me would cut into her [AdoptionActivity] time.',
    weight: 1.3,
  },
  {
    t: 'My birth mother was forced to put me up for adoption after she was incarcerated for [AdoptionCrime].',
    weight: 1.3,
  },
  {
    t: 'My birth mother was forced to surrender me for adoption because of her addiction to [AdoptionDrug].',
    weight: 1.3,
  },
  {
    t: 'I was put up for adoption after the government determined that my biological mother’s drug issues made her an unfit parent.',
    weight: 1.4,
  },
  {
    t: 'My parents originally wanted a Subaru and to rescue a dog, but decided to adopt me instead.',
    weight: 1.3,
  },
  {
    t: 'The adoption happened after a stork delivered me to my parents’ house.',
    weight: 1.0,
  },

  // Same-sex adoptive parent boosted lines
  {
    t: 'My [SameSexParents] adopted me as an infant and fought over who got to hold me first.',
    sameSexMode: 'only-any',
    weight: 4.0,
  },
  {
    t: 'My mothers decided to adopt me after watching the movie "[AdoptionMovie]".',
    sameSexMode: 'only-moms',
    weight: 3.6,
  },

  // Stat-linked flavor lines
  {
    t: 'My biological mother was required to give me up for adoption after the doctors at the hospital diagnosed me with fetal alcohol syndrome.',
    weight: 0.7,
    statBoost: 'low-health',
  },
  {
    t: 'The adoption occurred after my biological mother decided that she couldn’t look at my ugly face any longer.',
    weight: 0.7,
    statBoost: 'low-looks',
  },

  // Ultra-rare / dramatic line (~0.05%–0.1% overall)
  {
    t: 'I was put up for adoption after my birth mother died from complications during my delivery.',
    weight: 0.25,
  },
];

const CONCEPTION_CARS = [
  'Honda Civic', 'Toyota Corolla', 'Ford Mustang', 'Subaru Outback', 'Nissan Altima',
  'Mazda Miata', 'Volkswagen Jetta', 'Dodge Charger', 'BMW 3 Series', 'Prius',
  'Jeep Wrangler', 'minivan', 'beat-up pickup truck', 'limousine', 'Camaro',
];

const DATING_APPS = [
  'Tinder', 'Bumble', 'Hinge', 'Grindr', 'OkCupid', 'Plenty of Fish', 'Match.com', 'Raya',
];

const GRANDPARENT_SPOTS = ['clock', 'loveseat', 'workbench'];

const CONCEPTION_POOL: ConceptionTemplate[] = [
  // Common / higher-weight starters
  { t: 'I was a planned pregnancy.', filter: ['two-parent', 'same-sex'], weight: 4.5 },
  { t: 'I was an accidental pregnancy.', filter: ['two-parent', 'teen-parents'], weight: 4.2 },
  { t: 'I was a bastard.', filter: ['single-mother'], weight: 4.5, forcesUnknownFather: true },

  // Shared two-parent & general lines
  { t: 'I was a product of morning sex.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was a test tube baby.', filter: ['two-parent', 'single-mother', 'same-sex'], weight: 2.2 },
  { t: 'I was the product of artificial insemination.', filter: ['two-parent', 'single-mother', 'same-sex'], weight: 2.4 },
  { t: 'I was an accident after my mother got sloppy with her birth control.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after a failed pull-out.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my father duped my mother by poking holes in the condom.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my father visited my mother’s bakery and sampled her cookie.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my father visited my mother’s bakery and tasted her muffin.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my father’s condom broke.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my father’s condom slid off.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my mother and father went on a romantic date at Olive Garden.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my mother duped my father by poking holes in the condom.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my mother had a botched tubal ligation procedure.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my mother intentionally avoided taking her birth control.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived after my mother visited a witch doctor because she was having trouble getting pregnant.', filter: ['two-parent', 'single-mother'], weight: 1.0 },
  { t: 'I was conceived after my mother’s birth control failed.', filter: ['any-two'], weight: 1.3 },
  { t: 'I was conceived after my parents attended a Trump rally.', filter: ['any-two'], weight: 1.0 },
  { t: 'I was conceived after my parents eloped in Las Vegas.', filter: ['two-parent'], weight: 1.2 },
  { t: 'I was conceived after my parents fornicated while walking through a cemetery.', filter: ['any-two'], weight: 1.1 },
  { t: 'I was conceived at Disneyland.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived at Disneyland. My father got excited while riding "It’s a Small World".', filter: ['any-two'], weight: 1.0 },
  { t: 'I was conceived at a Halloween party. My mother was dressed as a sexy devil and my father was dressed as Bill Gates.', filter: ['any-two'], weight: 1.1 },
  { t: 'I was conceived at a resort in Cancun.', filter: ['two-parent'], weight: 1.2 },
  { t: 'I was conceived behind a dumpster in an alley.', filter: ['any-two', 'single-mother'], weight: 1.1 },
  { t: 'I was conceived despite my mother taking the morning-after pill.', filter: ['any-two', 'single-mother'], weight: 1.2 },
  { t: 'I was conceived in a motel in Las Vegas.', filter: ['any-two', 'single-mother'], weight: 1.2 },
  { t: 'I was conceived in a porta potty.', filter: ['any-two', 'single-mother'], weight: 1.1 },
  { t: 'I was conceived in an igloo.', filter: ['any-two'], weight: 1.0 },
  { t: 'I was conceived in the back of a limo.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived in the back row of a movie theater.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived in the backseat of {{a [Car]|an Uber}}.', filter: ['any-two', 'single-mother'], weight: 1.2 },
  { t: 'I was conceived in the park on a picnic blanket.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived on a camping trip.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived on a Caribbean cruise.', filter: ['two-parent'], weight: 1.2 },
  { t: 'I was conceived on my grandparents’ [GrandparentSpot].', filter: ['any-two'], weight: 1.1 },
  { t: 'I was conceived on my parents’ honeymoon.', filter: ['two-parent'], weight: 1.8 },
  { t: 'I was conceived on the beach in Hawaii.', filter: ['two-parent'], weight: 1.2 },
  { t: 'I was conceived on the Great Wall of China.', filter: ['two-parent'], weight: 1.0 },
  { t: 'I was conceived on the third floor of the public library, in the self-help book section.', filter: ['any-two'], weight: 1.1 },
  { t: 'I was conceived on the washing machine. The machine was on the spin cycle.', filter: ['any-two'], weight: 1.2 },
  { t: 'I was conceived when my parents had a weekend getaway at a cottage in the mountains.', filter: ['two-parent'], weight: 1.3 },
  { t: 'I was conceived when my parents visited Niagara Falls and my mom got wet.', filter: ['two-parent'], weight: 1.1 },
  { t: 'I was conceived when my parents visited the Colosseum and my dad went gladiator.', filter: ['two-parent'], weight: 1.0 },
  { t: 'I was conceived when my parents went golfing and dad got a hole-in-one.', filter: ['two-parent'], weight: 1.1 },
  { t: 'I was conceived while my mother was in a sex swing.', filter: ['any-two'], weight: 1.1 },
  { t: 'I was conceived while my mother was staying at her in-laws’.', filter: ['two-parent'], weight: 1.1 },
  { t: 'I was conceived while my parents were testing a bed at IKEA.', filter: ['two-parent'], weight: 1.2 },
  { t: 'I was conceived while my parents were touring Capitol Hill.', filter: ['two-parent'], weight: 1.0 },
  { t: 'I was conceived while my parents were visiting St. Peter’s Basilica.', filter: ['two-parent'], weight: 1.0 },
  { t: 'I was conceived while my parents were visiting the Alamo.', filter: ['two-parent'], weight: 1.0 },
  { t: 'My conception occurred after a hot blind date.', filter: ['any-two', 'single-mother'], weight: 1.2 },
  { t: 'My conception occurred during a twisted game of Twister.', filter: ['any-two'], weight: 1.2 },
  { t: 'My conception was the result of a bingo game gone wild.', filter: ['two-parent'], weight: 1.1 },
  { t: 'I was the result of a Netflix-and-chill.', filter: ['any-two', 'single-mother'], weight: 1.3 },
  { t: 'I was the result of a random [DatingApp] hookup.', filter: ['single-mother', 'any-two'], weight: 1.4 },
  { t: 'I was the result of an affair.', filter: ['single-mother', 'two-parent'], weight: 1.2 },

  // Teen-parent-specific lines (ages 16–19)
  { t: 'I was conceived behind the bleachers at school.', filter: ['teen-parents'], weight: 3.0 },
  { t: 'I was conceived during high school lunch period.', filter: ['teen-parents'], weight: 3.0 },

  // Single-mother / unknown-father lines
  { t: 'I was conceived after a skydiving instructor charmed his way inside my mother during a tandem jump.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was conceived after my mom "worked" her way backstage at her concert.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was conceived after my mom visited the cockpit mid-flight. It is unknown if my father was the pilot or co-pilot.', filter: ['single-mother'], weight: 1.4, forcesUnknownFather: true },
  { t: 'I was conceived after my mother attended a scandalous pool party.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was conceived after my mother became pregnant after a long night at a swinger’s club.', filter: ['single-mother'], weight: 1.4, forcesUnknownFather: true },
  { t: 'I was conceived after my mother met and fornicated with a stranger on a nude beach.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was conceived after my mother toured the fire station and tested every hose. It is unknown which hero is my father.', filter: ['single-mother'], weight: 1.4, forcesUnknownFather: true },
  { t: 'I was conceived at Bonnaroo. It is unknown which of my mother’s lovers is the father.', filter: ['single-mother'], weight: 1.4, forcesUnknownFather: true },
  { t: 'I was conceived in the judge’s chambers after my mother received a hard sentence.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was conceived when my mother became pregnant after soaking in a filthy public hot tub.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was conceived when my neighbor came to borrow some sugar from my mother.', filter: ['single-mother', 'two-parent'], weight: 1.2 },
  { t: 'My conception happened when my mother got up on stage at a concert. It is unknown if the drummer or the bassist was the father.', filter: ['single-mother'], weight: 1.4, forcesUnknownFather: true },
  { t: 'I was the product of a one night stand.', filter: ['single-mother'], weight: 2.6, forcesUnknownFather: true },
  { t: 'I was the result of a contraceptive-free orgy. It is unknown which participant was the father.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was the result of a devil’s triangle. It is unknown which participant was the father.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },
  { t: 'I was the result of two strangers randomly fornicating in a truck stop bathroom.', filter: ['single-mother'], weight: 1.3, forcesUnknownFather: true },

  // Ultra-specific / rare joke lines (~0.2%–0.5% base weight)
  { t: 'My mother is a virgin. The circumstances as to how I was conceived are perplexing.', filter: ['single-mother'], weight: 0.3, forcesUnknownFather: true },
  { t: 'I was the result of an immaculate conception.', filter: ['single-mother'], weight: 0.3, forcesUnknownFather: true },
  { t: 'I was conceived in the Kanayama Shrine in Japan.', filter: ['any-two'], weight: 0.3 },
];

function fillConceptionBlanks(template: string): string {
  return template
    .replace(/\{\{([^}]+)\}\}/g, (_, opts: string) => pick(opts.split('|')))
    .replace(/\[Car\]/g, () => pick(CONCEPTION_CARS))
    .replace(/\[DatingApp\]/g, () => pick(DATING_APPS))
    .replace(/\[GrandparentSpot\]/g, () => pick(GRANDPARENT_SPOTS));
}

function fillAdoptionBlanks(template: string, sameSexMoms: boolean): string {
  return template
    .replace(/\{\{([^}]+)\}\}/g, (_, opts: string) => pick(opts.split('|')))
    .replace(/\[SameSexParents\]/g, () => (sameSexMoms ? 'mothers' : 'fathers'))
    .replace(/\[SportsTeam\]/g, () => pick(SPORTS_TEAMS))
    .replace(/\[AdoptionJob\]/g, () => pick(ADOPTION_JOBS))
    .replace(/\[AdoptionActivity\]/g, () => pick(ADOPTION_ACTIVITIES))
    .replace(/\[AdoptionCrime\]/g, () => pick(ADOPTION_CRIMES))
    .replace(/\[AdoptionDrug\]/g, () => pick(ADOPTION_DRUGS))
    .replace(/\[AdoptionMovie\]/g, () => pick(ADOPTION_MOVIES));
}

function fillAssistedBlanks(template: string): string {
  return template
    .replace(/\[GoodBehavior\]/g, () => pick(GOOD_BEHAVIORS))
    .replace(/\[DonorName\]/g, () => pick(DONOR_CELEB_NAMES))
    .replace(/\[DonorJob\]/g, () => pick(DONOR_JOBS))
    .replace(/\[ConcertMusician\]/g, () => pick(CONCERT_MUSICIANS));
}

function weightedPick<T extends { weight: number }>(items: T[]): T {
  const total = items.reduce((sum, x) => sum + x.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

export function rollStartingFamilyStructure(): FamilyStructure {
  const r = Math.random();
  // ~6.5% adopted starts (opposite-sex & same-sex adoptive parents)
  if (r < 0.04) return 'adopted-two';
  if (r < 0.065) return 'adopted-same-sex';
  // ~3.5% assisted reproduction & surrogacy (intentional single mom, two moms, two dads)
  if (r < 0.08) return 'assisted-single-mother';
  if (r < 0.095) return 'assisted-two-mothers';
  if (r < 0.1) return 'assisted-two-fathers';
  // ~68% biological two-parent, ~14% accidental single-mother, ~5% teen-parents, ~3% same-sex
  if (r < 0.78) return 'two-parent';
  if (r < 0.92) return 'single-mother';
  if (r < 0.97) return 'teen-parents';
  return 'same-sex';
}

export function pickConceptionLine(
  structure: FamilyStructure,
  opts?: { sameSexMoms?: boolean; looks?: number; health?: number },
): string {
  if (structure === 'assisted-single-mother') {
    return fillAssistedBlanks(pick(ASSISTED_SINGLE_MOTHER_POOL));
  }
  if (structure === 'assisted-two-mothers') {
    return fillAssistedBlanks(pick(ASSISTED_TWO_MOTHERS_POOL));
  }
  if (structure === 'assisted-two-fathers') {
    return fillAssistedBlanks(pick(ASSISTED_TWO_FATHERS_POOL));
  }

  if (structure === 'adopted-two' || structure === 'adopted-same-sex') {
    const isSameSex = structure === 'adopted-same-sex';
    const isTwoMoms = !!opts?.sameSexMoms;
    const weighted = ADOPTION_POOL.filter((entry) => {
      if (entry.sameSexMode === 'only-any' && !isSameSex) return false;
      if (entry.sameSexMode === 'only-moms' && !(isSameSex && isTwoMoms)) return false;
      if (entry.sameSexMode === 'exclude-same-sex' && isSameSex) return false;
      return true;
    }).map((entry) => {
      let w = entry.weight;
      if (entry.statBoost === 'low-looks' && (opts?.looks ?? 60) < 48) w *= 4;
      if (entry.statBoost === 'low-health' && (opts?.health ?? 80) < 82) w *= 3;
      return { ...entry, weight: w };
    });
    return fillAdoptionBlanks(weightedPick(weighted).t, isTwoMoms);
  }

  const eligible = CONCEPTION_POOL.filter((entry) => {
    if (entry.filter.includes(structure)) return true;
    if (
      entry.filter.includes('any-two') &&
      (structure === 'two-parent' || structure === 'teen-parents')
    ) {
      return true;
    }
    return false;
  });

  const pool = eligible.length ? eligible : CONCEPTION_POOL;
  return fillConceptionBlanks(weightedPick(pool).t);
}

/** Generate realistic parent ages matching the starting family structure. */
export function rollParentAgeOffsets(structure: FamilyStructure): { p1: number; p2: number } {
  if (structure === 'teen-parents') {
    return { p1: rand(16, 19), p2: rand(16, 19) };
  }
  if (structure === 'adopted-two' || structure === 'adopted-same-sex') {
    return { p1: rand(38, 53), p2: rand(39, 55) };
  }
  if (
    structure === 'assisted-single-mother' ||
    structure === 'assisted-two-mothers' ||
    structure === 'assisted-two-fathers'
  ) {
    return { p1: rand(28, 41), p2: rand(29, 43) };
  }
  return { p1: rand(22, 36), p2: rand(23, 39) };
}

function fillRoyalBlanks(template: string): string {
  return template
    .replace(/\{\{([^}]+)\}\}/g, (_, opts: string) => pick(opts.split('|')))
    .replace(/\[RoyalTransport\]/g, () => pick(ROYAL_TRANSPORTS))
    .replace(/\[RoyalBowAction\]/g, () => pick(ROYAL_BOW_ACTIONS))
    .replace(/\[RoyalThroneAction\]/g, () => pick(ROYAL_THRONE_ACTIONS))
    .replace(/\[RoyalGarden\]/g, () => pick(ROYAL_GARDENS))
    .replace(/\[RoyalFeeling\]/g, () => pick(ROYAL_FEELINGS))
    .replace(/\[RoyalMediaFeel\]/g, () => pick(ROYAL_MEDIA_FEELS))
    .replace(/\[CrowdCount\]/g, () => rand(12_000, 480_000).toLocaleString())
    .replace(/\[Days\]/g, () => String(rand(3, 14)));
}

/**
 * Rolls whether a non-adopted birth in a monarchy spawns into the Royal Family (~1.5% chance).
 */
export function rollRoyalBirth(country: string, isAdopted: boolean): RoyalBirthInfo | null {
  if (isAdopted || !MONARCHIES.includes(country)) return null;
  if (Math.random() > 0.015) return null;

  const isCrown = Math.random() < 0.35;
  if (isCrown) {
    if (country === 'Japan') {
      return {
        rank: 'crown',
        childTitleM: 'Prince',
        childTitleF: 'Princess',
        parentTitleM: 'Emperor',
        parentTitleF: 'Empress',
      };
    }
    return {
      rank: 'crown',
      childTitleM: 'Prince',
      childTitleF: 'Princess',
      parentTitleM: 'King',
      parentTitleF: 'Queen',
    };
  }
  const nobles = [
    { childTitleM: 'Duke', childTitleF: 'Duchess', parentTitleM: 'Duke', parentTitleF: 'Duchess' },
    { childTitleM: 'Marquess', childTitleF: 'Marchioness', parentTitleM: 'Marquess', parentTitleF: 'Marchioness' },
    { childTitleM: 'Earl', childTitleF: 'Countess', parentTitleM: 'Earl', parentTitleF: 'Countess' },
    { childTitleM: 'Viscount', childTitleF: 'Viscountess', parentTitleM: 'Viscount', parentTitleF: 'Viscountess' },
    { childTitleM: 'Baron', childTitleF: 'Baroness', parentTitleM: 'Baron', parentTitleF: 'Baroness' },
  ];
  return { rank: 'noble', ...pick(nobles) };
}

/**
 * Returns the royal conception line plus 1–2 public/media reception lines filtered by rank & starting Looks.
 */
export function pickRoyalBirthLines(
  royal: RoyalBirthInfo,
  looks: number,
): { conception: string; reception: string[] } {
  const conception = fillRoyalBlanks(pick(ROYAL_CONCEPTION_POOL));
  const reception: string[] = [];

  const crownCelebrations = [
    'A devoted crowd of thousands erupted in joy when I was presented from the palace balcony for the first time.',
    'More than a million people came to celebrate my entrance into the world.',
    '[CrowdCount] people were in attendance to celebrate the momentous occasion.',
    'People gathered from all around the country to celebrate my birth.',
    'The entire country celebrated my birth for [Days] consecutive days.',
  ];
  const feelingLines = [
    'Everyone said I was [RoyalFeeling] from the start.',
    'I was [RoyalFeeling] from the start.',
    'People said I was [RoyalFeeling] from the very beginning.',
  ];

  // Crown births strongly favor grand public celebration lines
  if (royal.rank === 'crown' || Math.random() < 0.35) {
    reception.push(fillRoyalBlanks(pick(crownCelebrations)));
  } else {
    reception.push(fillRoyalBlanks(pick(feelingLines)));
  }

  // Stat-linked media reception line based on starting Looks
  if (looks >= 80) {
    reception.push(
      fillRoyalBlanks(
        pick([
          'Reporters from around the world raved about what a beautiful baby I was.',
          'Media members around the world have nothing but [RoyalMediaFeel] things to say about me.',
        ]),
      ),
    );
  } else if (looks < 25) {
    reception.push('The media didn’t have many nice things to say about me.');
  } else if (looks >= 40 && looks <= 65) {
    reception.push(
      fillRoyalBlanks(
        'The consensus amongst the media is that I was a pretty {{average|mediocre}}-looking baby.',
      ),
    );
  } else {
    reception.push(
      fillRoyalBlanks(
        pick([
          ...feelingLines,
          'Media members around the world have nothing but [RoyalMediaFeel] things to say about me.',
        ]),
      ),
    );
  }

  return { conception, reception };
}
