import { AssetCategory, FilmDef, FranchiseDef, Gender, TvShowDef } from './types';

export const COUNTRIES: Array<{ name: string; flag: string; cities: string[]; taxRate: number }> = [
  { name: 'United States', flag: '🇺🇸', cities: ['Los Angeles', 'New York', 'Chicago', 'Atlanta', 'Austin'], taxRate: 0.24 },
  { name: 'United Kingdom', flag: '🇬🇧', cities: ['London', 'Manchester', 'Edinburgh', 'Bristol', 'Oxford'], taxRate: 0.28 },
  { name: 'Canada', flag: '🇨🇦', cities: ['Toronto', 'Vancouver', 'Montreal', 'Calgary'], taxRate: 0.26 },
  { name: 'Australia', flag: '🇦🇺', cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'], taxRate: 0.27 },
  { name: 'France', flag: '🇫🇷', cities: ['Paris', 'Lyon', 'Marseille', 'Bordeaux'], taxRate: 0.30 },
  { name: 'Ireland', flag: '🇮🇪', cities: ['Dublin', 'Cork', 'Galway'], taxRate: 0.25 },
  { name: 'Japan', flag: '🇯🇵', cities: ['Tokyo', 'Osaka', 'Kyoto'], taxRate: 0.26 },
  { name: 'Spain', flag: '🇪🇸', cities: ['Madrid', 'Barcelona', 'Seville'], taxRate: 0.25 },
];

export const FIRST_NAMES: Record<Gender, string[]> = {
  F: ['Ava', 'Cara', 'Ella', 'Grace', 'Isla', 'Mia', 'Nora', 'Ruby', 'Sophie', 'Maya', 'Hannah', 'Zoe'],
  M: ['Ben', 'Dev', 'Finn', 'Hugo', 'Jay', 'Noah', 'Leo', 'Owen', 'Sam', 'Theo', 'Liam', 'Max'],
};

export const UNISEX_LEAD_NAMES = ['Alex', 'Jamie', 'Sam', 'Charlie', 'Jordan', 'Riley', 'Morgan', 'Casey'];

export const LAST_NAMES = [
  'Reed', 'Hart', 'Cole', 'Bennett', 'Shaw', 'Lane', 'Moss', 'Vega', 'Quinn',
  'Lee', 'Khan', 'Diaz', 'Novak', 'Brooks', 'Park', 'Hayes', 'Grant', 'Mercer',
];

export const PARENT_JOBS = ['baker', 'nurse', 'bus driver', 'florist', 'receptionist', 'plumber', 'teacher', 'accountant', 'chef', 'architect'];
export const NPC_JOBS = ['Teacher', 'Chef', 'Nurse', 'Electrician', 'Barista', 'Accountant', 'Photographer', 'Architect', 'Pilot', 'Florist', 'Engineer', 'Writer'];
export const COMPANIES = ['Northside', 'Bluebird', 'Harbour', 'Oakline', 'Pinnacle', 'Silvergate', 'Crescent', 'Atlas'];

export const SCHOOL_CLUBS = ['Drama Club', 'Debate Team', 'Track & Field', 'Student Council', 'Jazz Band', 'Chess Club', 'Art Society'];

export const UNI_MAJORS = ['Acting & Drama', 'Finance', 'Computer Science', 'Biology', 'Communications', 'History', 'Psychology'];
export const GRAD_PROGRAMS = [
  { name: 'Law School', degree: 'Law Degree (JD)', years: 3, cost: 65_000, requires: undefined },
  { name: 'Medical School', degree: 'Medical Degree (MD)', years: 4, cost: 95_000, requires: 'Biology' },
  { name: 'Business School', degree: 'MBA', years: 2, cost: 55_000, requires: undefined },
];

export const JOB_POSTS: Array<{
  title: string;
  baseSalary: number;
  reqDegree: boolean;
  reqDegreeName?: string;
  reqSmarts: number;
}> = [
  { title: 'Barista', baseSalary: 24_000, reqDegree: false, reqSmarts: 0 },
  { title: 'Retail Associate', baseSalary: 27_000, reqDegree: false, reqSmarts: 0 },
  { title: 'Warehouse Worker', baseSalary: 32_000, reqDegree: false, reqSmarts: 0 },
  { title: 'Junior Sales Rep', baseSalary: 40_000, reqDegree: false, reqSmarts: 35 },
  { title: 'Accountant', baseSalary: 68_000, reqDegree: true, reqSmarts: 60 },
  { title: 'Software Developer', baseSalary: 88_000, reqDegree: true, reqSmarts: 70 },
  { title: 'Corporate Lawyer', baseSalary: 125_000, reqDegree: true, reqDegreeName: 'Law Degree (JD)', reqSmarts: 75 },
  { title: 'Hospital Physician', baseSalary: 165_000, reqDegree: true, reqDegreeName: 'Medical Degree (MD)', reqSmarts: 80 },
  { title: 'Strategy Director', baseSalary: 135_000, reqDegree: true, reqDegreeName: 'MBA', reqSmarts: 72 },
  { title: 'Theatre Stage Manager', baseSalary: 58_000, reqDegree: true, reqSmarts: 50 },
];

export const PART_TIME_JOBS = [
  { title: 'Cinema Usher', icon: '🍿', salary: 7_200 },
  { title: 'Café Helper', icon: '☕', salary: 8_000 },
  { title: 'Library Assistant', icon: '📚', salary: 6_600 },
  { title: 'Theatre Crew', icon: '🎭', salary: 8_800 },
];

export const FREELANCE_GIGS = [
  { label: 'Walk dogs', icon: '🐕', min: 25, max: 95 },
  { label: 'Babysit', icon: '🍼', min: 45, max: 160 },
  { label: 'Rake leaves', icon: '🍂', min: 20, max: 75 },
  { label: 'Party entertainer', icon: '🎂', min: 70, max: 320 },
  { label: 'Tutor a neighbour', icon: '📝', min: 40, max: 180 },
];

export const INTERVIEW_QUESTIONS = [
  {
    q: 'What is your biggest weakness?',
    good: 'I sometimes over-check my work, so I set clear time limits.',
    bad: ['I don’t have any.', 'Mornings. Definitely all of them.'],
  },
  {
    q: 'Why do you want this job?',
    good: 'It fits my strengths and I want to grow with the team.',
    bad: ['My sofa is being repossessed.', 'I heard the snacks are free.'],
  },
  {
    q: 'A colleague strongly disagrees with you. What do you do?',
    good: 'Listen carefully, then talk it through together.',
    bad: ['Stop speaking to them completely.', 'Reply-all to the whole company.'],
  },
];

export const ASSET_CATALOG: Array<{
  name: string;
  icon: string;
  category: AssetCategory;
  price: number;
  maintenance: number;
  annualRent?: number;
}> = [
  { name: 'City Bike', icon: '🚲', category: 'vehicle', price: 450, maintenance: 40 },
  { name: 'Used Hatchback', icon: '🚙', category: 'vehicle', price: 11_500, maintenance: 850 },
  { name: 'Sports Sedan', icon: '🚗', category: 'vehicle', price: 44_000, maintenance: 2_100 },
  { name: 'Classic Convertible', icon: '🏎️', category: 'vehicle', price: 145_000, maintenance: 5_200 },
  { name: 'Studio Apartment', icon: '🏢', category: 'property', price: 240_000, maintenance: 2_800, annualRent: 16_800 },
  { name: 'Suburban House', icon: '🏠', category: 'property', price: 650_000, maintenance: 6_200, annualRent: 34_000 },
  { name: 'City Townhouse', icon: '🏡', category: 'property', price: 1_250_000, maintenance: 11_000, annualRent: 62_000 },
  { name: 'Hollywood Hills Mansion', icon: '🏰', category: 'property', price: 18_000_000, maintenance: 110_000, annualRent: 540_000 },
  { name: 'Luxury Watch Collection', icon: '⌚', category: 'luxury', price: 28_000, maintenance: 300 },
  { name: 'Fine Art Piece', icon: '🖼️', category: 'luxury', price: 250_000, maintenance: 1_200 },
  { name: 'Motor Yacht', icon: '🛥️', category: 'luxury', price: 60_000_000, maintenance: 450_000 },
];

export const PET_CATALOG: Array<{
  kind: 'Dog' | 'Cat' | 'Rabbit' | 'Bird' | 'Hamster' | 'Horse' | 'Exotic';
  icon: string;
  price: number;
  names: string[];
}> = [
  { kind: 'Dog', icon: '🐕', price: 350, names: ['Biscuit', 'Milo', 'Barnaby', 'Pepper', 'Clover'] },
  { kind: 'Cat', icon: '🐈', price: 200, names: ['Mochi', 'Attila', 'Olive', 'Salem', 'Pumpkin'] },
  { kind: 'Rabbit', icon: '🐇', price: 90, names: ['Pickle', 'Thumper', 'Maple', 'Snowball'] },
  { kind: 'Bird', icon: '🦜', price: 120, names: ['Kiwi', 'Sunny', 'Echo', 'Ziggy'] },
  { kind: 'Hamster', icon: '🐹', price: 45, names: ['Nugget', 'Pip', 'Sprout', 'Waffles'] },
  { kind: 'Horse', icon: '🐴', price: 4500, names: ['Spirit', 'Clover', 'Apollo', 'Maverick', 'Willow'] },
];

export const RINGS = [
  { name: 'Cubic zirconia band', price: 250, quality: 15 },
  { name: 'Sterling silver solitaire', price: 1_400, quality: 45 },
  { name: '18k gold emerald ring', price: 6_500, quality: 75 },
  { name: '2-carat platinum diamond ring', price: 24_000, quality: 98 },
];

export const PROPOSAL_SETTINGS = [
  { name: 'Art Gallery', bonus: 0.08 },
  { name: 'Fancy Resort', bonus: 0.15 },
  { name: 'Sunset Beach', bonus: 0.12 },
  { name: 'Airport Gate', bonus: 0 },
  { name: 'Pub', bonus: -0.05 },
  { name: 'Mall Food Court', bonus: -0.15 },
  { name: 'Supermarket Aisle', bonus: -0.15 },
];

export const GIFTS = [
  { name: 'Storybook', price: 12, tier: 'good', kidOnly: true },
  { name: 'Box of crayons', price: 10, tier: 'good', kidOnly: true },
  { name: 'Teddy bear', price: 24, tier: 'good', kidOnly: true },
  { name: 'Artisanal chocolates', price: 35, tier: 'good', kidOnly: false },
  { name: 'Bouquet of fresh roses', price: 60, tier: 'good', kidOnly: false },
  { name: 'Fruitcake', price: 25, tier: 'risky', kidOnly: false },
  { name: 'Big Break hoodie', price: 65, tier: 'good', kidOnly: false },
  { name: 'Cordless vacuum cleaner', price: 250, tier: 'risky', kidOnly: false },
  { name: '18k gold pendant necklace', price: 1_800, tier: 'luxury', kidOnly: false },
  { name: 'Rolex timepiece', price: 12_000, tier: 'luxury', kidOnly: false },
];

export const DEAL_JUNK = [
  { name: 'Purple hair dye', value: 12, risk: 0 },
  { name: 'Homemade postcard', value: 5, risk: 0 },
  { name: 'Vintage video game', value: 55, risk: 0 },
  { name: 'Sleeping gummies', value: 18, risk: 0.2 },
  { name: 'Jade plant', value: 26, risk: 0 },
  { name: 'Replica luxury watch', value: 450, risk: 0.18 },
];

export const ILLNESSES = [
  { name: 'Flu', severity: 5 },
  { name: 'Sprained Ankle', severity: 6 },
  { name: 'Migraines', severity: 5 },
  { name: 'High Blood Pressure', severity: 10 },
  { name: 'Asthma', severity: 6 },
  { name: 'Burnout', severity: 8 },
];

export const CRIMES = [
  { name: 'Pickpocket', icon: '👛', mod: 0.12, minLoot: 60, maxLoot: 650, fineMin: 400, fineMax: 1_500, jailMin: 1, jailMax: 1 },
  { name: 'Shoplift', icon: '🛍️', mod: 0.06, minLoot: 80, maxLoot: 1_800, fineMin: 600, fineMax: 3_000, jailMin: 1, jailMax: 2 },
  { name: 'Burglary', icon: '🏚️', mod: -0.14, minLoot: 1_200, maxLoot: 9_500, fineMin: 2_500, fineMax: 8_000, jailMin: 2, jailMax: 4 },
  { name: 'Grand Theft Auto', icon: '🚘', mod: -0.2, minLoot: 6_000, maxLoot: 28_000, fineMin: 5_000, fineMax: 15_000, jailMin: 3, jailMax: 6 },
];

export const SET_SCENES: Array<{
  title: string;
  text: string;
  choices: Array<{ label: string; prep: number; castRel: number; outcome: string }>;
}> = [
  {
    title: 'Script changes',
    text: 'The director rewrote your big speech the night before.',
    choices: [
      { label: 'Stay up and learn it', prep: 12, castRel: 4, outcome: 'I nailed the new version on the first take.' },
      { label: 'Fight for the old one', prep: 0, castRel: -8, outcome: 'I kept half of it and made the writer sulk.' },
    ],
  },
  {
    title: 'Nervous co-star',
    text: 'Your co-star keeps freezing during your emotional scene together.',
    choices: [
      { label: 'Run lines with them', prep: 6, castRel: 12, outcome: 'They relaxed and the scene came alive.' },
      { label: 'Focus on your own work', prep: 6, castRel: -6, outcome: 'I was sharp, though the scene felt stiff.' },
    ],
  },
  {
    title: 'Take 27',
    text: 'The director still is not satisfied and the crew is exhausted.',
    choices: [
      { label: 'Try a fresh angle', prep: 10, castRel: 4, outcome: 'That turned out to be the keeper take.' },
      { label: 'Ask for a short break', prep: 2, castRel: 6, outcome: 'The whole crew thanked me for speaking up.' },
      { label: 'Lose your temper', prep: -6, castRel: -15, outcome: 'Awkward silence fell across the soundstage.' },
    ],
  },
  {
    title: 'Stunt day',
    text: 'The coordinator asks if you want to do a tricky stunt yourself.',
    choices: [
      { label: 'Rehearse it carefully first', prep: 10, castRel: 5, outcome: 'It looked electric on the monitors.' },
      { label: 'Use the stunt double', prep: 0, castRel: 3, outcome: 'Sensible call. Nobody minded.' },
    ],
  },
  {
    title: 'Accent trouble',
    text: 'Your accent keeps drifting halfway across the map.',
    choices: [
      { label: 'Work with a dialect coach', prep: 12, castRel: 0, outcome: 'The accent finally locked in.' },
      { label: 'Hope nobody notices', prep: -8, castRel: 0, outcome: 'The sound mixer definitely noticed.' },
    ],
  },
  {
    title: 'Weather delay',
    text: 'Heavy rain has halted filming for the afternoon.',
    choices: [
      { label: 'Organise a card game', prep: 0, castRel: 12, outcome: 'I lost every hand and made fast friends.' },
      { label: 'Study the script alone', prep: 9, castRel: -2, outcome: 'I unlocked a new layer of the character.' },
    ],
  },
  {
    title: 'Director’s note',
    text: 'The director pulls you aside and says your performance is too big.',
    choices: [
      { label: 'Dial it back', prep: 10, castRel: 6, outcome: 'Playing it quieter made it ten times stronger.' },
      { label: 'Stick to your instincts', prep: -4, castRel: -7, outcome: 'My favourite moment did not make the final cut.' },
    ],
  },
];

export const QUIRKY_EVENTS: Array<{
  text: string;
  stat: 'happiness' | 'health' | 'smarts' | 'looks' | 'fame' | 'talent';
  delta: number;
  minAge: number;
  maxAge: number;
}> = [
  { text: 'I lost a tooth halfway through a school play.', stat: 'happiness', delta: 3, minAge: 6, maxAge: 9 },
  { text: 'The class hamster escaped on my watch.', stat: 'happiness', delta: -3, minAge: 6, maxAge: 11 },
  { text: 'I refused to take off a wizard costume for nine days.', stat: 'happiness', delta: 6, minAge: 6, maxAge: 11 },
  { text: 'I was cast as Tree Number 2 and gave it everything.', stat: 'talent', delta: 3, minAge: 6, maxAge: 11 },
  { text: 'I cried on cue to get out of eating vegetables.', stat: 'talent', delta: 3, minAge: 6, maxAge: 12 },
  { text: 'I fell off a skateboard trying to impress the older kids.', stat: 'looks', delta: -3, minAge: 9, maxAge: 17 },
  { text: 'I cut my own fringe. It was a mistake.', stat: 'looks', delta: -5, minAge: 8, maxAge: 17 },
  { text: 'A clip of my Shakespeare monologue got 40 views.', stat: 'fame', delta: 2, minAge: 12, maxAge: 17 },
  { text: 'I forgot my lines in assembly and did a bird call instead.', stat: 'happiness', delta: -4, minAge: 10, maxAge: 17 },
  { text: 'A duck chased me through the park and someone filmed it.', stat: 'fame', delta: 2, minAge: 10, maxAge: 99 },
  { text: 'A pizza place named a sandwich-shaped pizza after me.', stat: 'happiness', delta: 4, minAge: 18, maxAge: 99 },
  { text: 'I sang karaoke so badly the machine was unplugged.', stat: 'happiness', delta: 3, minAge: 18, maxAge: 99 },
  { text: 'Paparazzi caught me buying 30 toilet rolls.', stat: 'fame', delta: 3, minAge: 18, maxAge: 99 },
  { text: 'I tried a silent retreat and lasted 11 minutes.', stat: 'happiness', delta: -2, minAge: 18, maxAge: 99 },
  { text: 'A raccoon broke into my trailer and ate my script.', stat: 'happiness', delta: -3, minAge: 18, maxAge: 99 },
  { text: 'A waxwork of me was unveiled. It looks like my uncle.', stat: 'fame', delta: 4, minAge: 30, maxAge: 99 },
  { text: 'I took up gardening and grew one enormous marrow.', stat: 'happiness', delta: 6, minAge: 40, maxAge: 99 },
];

export const CHILD_DILEMMAS = [
  {
    q: 'I broke a parent’s favourite mug while playing indoors.',
    choices: [
      { label: 'Own up', changes: { karma: 8 }, msg: 'I admitted I broke the mug. They respected my honesty.' },
      { label: 'Blame the cat', changes: { karma: -8, happiness: 3 }, msg: 'I blamed the cat and got away with it.' },
    ],
  },
  {
    q: 'Another child wants the toy I am holding.',
    choices: [
      { label: 'Share it', changes: { karma: 6, happiness: 3 }, msg: 'I shared my toy and made a friend.' },
      { label: 'Hang on tight', changes: { karma: -4 }, msg: 'I kept the toy to myself.' },
    ],
  },
  {
    q: 'I found the biscuit tin left open on the counter.',
    choices: [
      { label: 'Take one', changes: { happiness: 8, karma: -3 }, msg: 'I snuck a biscuit before dinner.' },
      { label: 'Ask first', changes: { karma: 5, smarts: 2 }, msg: 'I asked politely and got one anyway.' },
    ],
  },
];

export const LIFE_SCENARIOS = [
  {
    q: 'A stranger dropped a wallet stuffed with cash on the sidewalk.',
    choices: [
      { label: 'Return it', changes: { happiness: 6, karma: 10 }, msg: 'I chased them down and returned the wallet.' },
      { label: 'Pocket the cash', changes: { cash: 450, karma: -10 }, msg: 'I kept the $450 inside and walked away.' },
    ],
  },
  {
    q: 'A friend asks for help moving house all weekend.',
    choices: [
      { label: 'Help out', changes: { karma: 6, health: -2 }, msg: 'I hauled boxes all weekend and felt tired but proud.' },
      { label: 'Say I am busy', changes: { happiness: 4, karma: -4 }, msg: 'I stayed home for a quiet weekend.' },
    ],
  },
  {
    q: 'A lost puppy follows me down the street.',
    choices: [
      { label: 'Find its owner', changes: { karma: 8, happiness: 4 }, msg: 'I reunited the puppy with its relieved owner.' },
      { label: 'Keep walking', changes: { karma: -5 }, msg: 'I ignored the puppy and kept walking.' },
    ],
  },
  {
    q: 'Friends dare me to jump off the highest diving board.',
    choices: [
      { label: 'Jump', changes: { happiness: 8, health: -3 }, msg: 'I jumped. It stung, but the applause was worth it.' },
      { label: 'Climb down', changes: { smarts: 2 }, msg: 'I climbed down with my dignity intact.' },
      { label: 'Cheer everyone on', changes: { karma: 4 }, msg: 'I hyped up the rest of the group from poolside.' },
    ],
  },
  {
    q: 'A neighbour asks me to water their plants for two weeks.',
    choices: [
      { label: 'Take care of them', changes: { karma: 6, cash: 80 }, msg: 'The plants thrived and they slipped me $80.' },
      { label: 'Completely forget', changes: { karma: -6 }, msg: 'The fern did not survive the summer.' },
    ],
  },
  {
    q: 'A local indie director invites me to a late-night table read.',
    choices: [
      { label: 'Go read the script', changes: { talent: 4, fame: 2 }, msg: 'I sharpened my instincts reading with a passionate cast.' },
      { label: 'Stay in and rest', changes: { happiness: 6, health: 2 }, msg: 'I chose a good night of sleep instead.' },
    ],
  },
];

export const WORLD_NEWS = [
  'A goat was elected honorary mayor of a town nearby.',
  'The world’s longest sandwich was unveiled, then eaten by seagulls.',
  'Scientists confirmed that cats have been ignoring people on purpose.',
  'A cinema nearby screened the same film for a whole week by mistake.',
  'There was a brief national shortage of left socks.',
  'A streaming service announced a reboot of a movie from three years ago.',
];

export const ALL_RIBBONS = [
  { name: 'Icon', desc: 'Won an Oscar and reached high fame' },
  { name: 'Loaded', desc: 'Built a net worth over $50 million' },
  { name: 'Billionaire', desc: 'Crossed $1 billion in net worth' },
  { name: 'Famous', desc: 'Reached 75+ fame' },
  { name: 'Family First', desc: 'Had 3+ children and high happiness' },
  { name: 'Scholar', desc: 'Earned a degree and stayed sharp' },
  { name: 'Outlaw', desc: 'Served time or racked up crimes' },
  { name: 'Centenarian', desc: 'Lived to age 95 or older' },
  { name: 'Wasteful', desc: 'Ended deeply in debt' },
  { name: 'Successful', desc: 'Lived a balanced, prosperous life' },
  { name: 'Mediocre', desc: 'A quiet, ordinary life' },
];

// Full film catalog carried over directly from the original Big Break prototype
const RAW_FILMS = `E.T.|Steven Spielberg|Drew Barrymore|7|13|80|92|0|0
Home Alone|Chris Columbus|Joe Pesci|7|12|60|75|0|0
The Florida Project|Sean Baker|Willem Dafoe|6|10|2|90|0|0
Aftersun|Charlotte Wells|Paul Mescal|9|13|2|92|0|0
Paddington 2|Paul King|Hugh Grant|6|16|55|94|5|0
The Sixth Sense|M. Night Shyamalan|Bruce Willis|8|13|55|86|8|0
Jurassic Park|Steven Spielberg|Sam Neill|8|15|190|88|10|0
Hamnet|Chloé Zhao|Jessie Buckley|8|14|30|90|5|0
Whiplash|Damien Chazelle|J.K. Simmons|17|27|4|94|5|0
Moonlight|Barry Jenkins|Mahershala Ali|16|30|4|95|5|0
Weapons|Zach Cregger|Julia Garner|18|60|38|84|12|0
La Bola Negra|Los Javis|Glenn Close|18|45|20|85|10|0
Sinners|Ryan Coogler|Hailee Steinfeld|20|55|90|93|28|0
Marty Supreme|Josh Safdie|Gwyneth Paltrow|19|35|70|88|30|0
La La Land|Damien Chazelle|Emma Stone|20|45|40|90|25|0
Parasite|Bong Joon Ho|Song Kang-ho|18|50|15|97|18|0
Werwulf|Robert Eggers|Lily-Rose Depp|20|60|70|83|25|0
Digger|Alejandro G. Iñárritu|Sandra Hüller|30|75|125|78|55|0
Project Hail Mary|Lord & Miller|Sandra Hüller|24|55|200|88|50|0
One Battle After Another|Paul Thomas Anderson|Teyana Taylor|25|65|150|95|50|0
The Odyssey|Christopher Nolan|Zendaya|25|55|250|90|60|0
Interstellar|Christopher Nolan|Anne Hathaway|27|55|165|91|45|0
Gladiator|Ridley Scott|Connie Nielsen|22|50|165|86|40|0
The Godfather|Francis Ford Coppola|Marlon Brando|22|45|90|99|35|0
The Dark Knight (the Joker)|Christopher Nolan|Christian Bale|22|55|185|95|40|1
Matilda|Danny DeVito|Rhea Perlman|6|11|36|80|0|0
Mrs. Doubtfire|Chris Columbus|Robin Williams|6|14|50|76|5|0
The Parent Trap|Nancy Meyers|Dennis Quaid|9|13|40|75|0|0
School of Rock|Richard Linklater|Jack Black|9|13|45|86|0|0
Billy Elliot|Stephen Daldry|Julie Walters|10|14|12|88|0|0
Kes|Ken Loach|Colin Welland|12|16|3|93|0|0
The Goonies|Richard Donner|Josh Brolin|9|15|60|80|0|0
Stand By Me|Rob Reiner|Kiefer Sutherland|11|15|18|91|0|0
Room|Lenny Abrahamson|Brie Larson|6|10|13|90|0|0
Lion|Garth Davis|Dev Patel|6|9|12|86|0|0
Belfast|Kenneth Branagh|Judi Dench|8|12|25|83|0|0
Jojo Rabbit|Taika Waititi|Scarlett Johansson|9|13|20|85|0|0
Little Miss Sunshine|Dayton & Faris|Steve Carell|6|10|10|89|0|0
Pan's Labyrinth|Guillermo del Toro|Sergi López|9|13|20|95|0|0
Cinema Paradiso|Giuseppe Tornatore|Philippe Noiret|7|11|8|95|0|0
Minari|Lee Isaac Chung|Steven Yeun|6|10|2|90|0|0
The Kid Who Would Be King|Joe Cornish|Rebecca Ferguson|10|15|60|70|0|0
Hugo|Martin Scorsese|Ben Kingsley|10|14|170|84|8|0
The Jungle Book|Jon Favreau|Idris Elba|8|12|175|80|8|0
Big Fish|Tim Burton|Ewan McGregor|8|12|70|80|5|0
Charlie and the Chocolate Factory|Tim Burton|Johnny Depp|9|13|150|74|10|0
Where the Wild Things Are|Spike Jonze|Catherine Keener|8|12|100|76|5|0
Paper Moon|Peter Bogdanovich|Ryan O'Neal|7|11|3|90|0|0
A Monster Calls|J.A. Bayona|Felicity Jones|10|14|43|84|0|0
Iron Boy|Louis Clichy|Original voice cast|8|14|10|80|0|0
Wonka|Paul King|Olivia Colman|18|28|125|78|20|0
About a Boy|Weitz brothers|Hugh Grant|10|13|30|84|0|0
The Shining|Stanley Kubrick|Jack Nicholson|6|9|50|94|5|0
It|Andy Muschietti|Bill Skarsgård|11|16|40|78|0|0
Super 8|J.J. Abrams|Elle Fanning|12|15|50|77|0|0
Coraline (voice)|Henry Selick|Dakota Fanning|7|14|65|87|0|0
The Iron Giant (voice)|Brad Bird|Vin Diesel|7|12|70|91|0|0
Up (voice)|Pete Docter|Ed Asner|7|12|175|93|0|0
Coco (voice)|Lee Unkrich|Gael García Bernal|10|14|200|92|0|0
Stuart Little|Rob Minkoff|Geena Davis|7|11|130|64|0|0
Nanny McPhee|Kirk Jones|Emma Thompson|7|14|25|70|0|0
Oliver!|Carol Reed|Ron Moody|8|12|20|85|0|0
True Grit|Coen brothers|Jeff Bridges|13|16|38|90|8|0
Lady Bird|Greta Gerwig|Laurie Metcalf|16|22|10|93|5|0
Boyhood|Richard Linklater|Ethan Hawke|12|18|4|89|0|0
The Perks of Being a Wallflower|Stephen Chbosky|Emma Watson|16|22|13|82|5|0
Dead Poets Society|Peter Weir|Robin Williams|15|20|16|89|5|0
Superbad|Greg Mottola|Jonah Hill|17|23|20|81|5|0
Mean Girls|Mark Waters|Rachel McAdams|16|21|18|80|5|0
The Breakfast Club|John Hughes|Molly Ringwald|15|21|5|86|0|0
Back to the Future|Robert Zemeckis|Christopher Lloyd|16|24|60|95|15|0
Romeo + Juliet|Baz Luhrmann|Claire Danes|17|23|20|77|12|0
Dazed and Confused|Richard Linklater|Matthew McConaughey|16|22|7|85|0|0
Eighth Grade|Bo Burnham|Josh Hamilton|12|15|2|90|0|0
Call Me by Your Name|Luca Guadagnino|Michael Stuhlbarg|18|24|4|91|10|0
Good Will Hunting|Gus Van Sant|Robin Williams|19|28|16|92|12|0
The Social Network|David Fincher|Andrew Garfield|19|30|40|95|20|0
Baby Driver|Edgar Wright|Jamie Foxx|19|30|34|83|18|0
Dunkirk|Christopher Nolan|Mark Rylance|18|28|150|90|15|0
1917|Sam Mendes|George MacKay|18|28|95|89|15|0
Elvis|Baz Luhrmann|Tom Hanks|22|35|85|78|28|0
Challengers|Luca Guadagnino|Zendaya|22|34|55|86|25|0
Anora|Sean Baker|Yura Borisov|21|32|6|91|8|0
Drive|Nicolas Winding Refn|Carey Mulligan|24|40|15|85|20|0
Fight Club|David Fincher|Brad Pitt|24|40|65|92|30|0
Pulp Fiction|Quentin Tarantino|Samuel L. Jackson|24|55|8|96|15|0
Goodfellas|Martin Scorsese|Robert De Niro|24|45|25|97|25|0
Heat|Michael Mann|Al Pacino|30|65|60|91|45|0
The Departed|Martin Scorsese|Jack Nicholson|25|45|90|92|40|0
Taxi Driver|Martin Scorsese|Jodie Foster|24|40|2|95|10|0
The Matrix|The Wachowskis|Keanu Reeves|22|45|100|91|30|0
Die Hard|John McTiernan|Alan Rickman|28|50|80|88|30|0
Top Gun: Maverick|Joseph Kosinski|Miles Teller|35|60|177|88|60|0
Mad Max: Fury Road|George Miller|Charlize Theron|25|48|185|94|40|0
The Revenant|Alejandro G. Iñárritu|Tom Hardy|28|55|135|87|50|0
Oppenheimer|Christopher Nolan|Emily Blunt|30|55|100|95|50|0
Killers of the Flower Moon|Martin Scorsese|Lily Gladstone|30|60|200|89|55|0
Barbie|Greta Gerwig|Margot Robbie|24|48|145|86|40|0
Titanic|James Cameron|Kate Winslet|19|32|320|89|35|0
Avatar|James Cameron|Zoe Saldaña|22|40|350|80|30|0
Blade Runner 2049|Denis Villeneuve|Ana de Armas|27|50|180|90|45|0
The Batman|Matt Reeves|Zoë Kravitz|24|40|200|85|40|0
Superman|James Gunn|Rachel Brosnahan|23|36|225|80|30|0
Joker|Todd Phillips|Robert De Niro|30|55|60|84|40|0
No Country for Old Men|Coen brothers|Javier Bardem|25|65|25|95|25|0
There Will Be Blood|Paul Thomas Anderson|Paul Dano|30|65|25|96|45|0
The Grand Budapest Hotel|Wes Anderson|Ralph Fiennes|18|60|25|92|15|0
Hereditary|Ari Aster|Toni Collette|16|30|10|87|0|0
Get Out|Jordan Peele|Allison Williams|21|40|5|92|8|0
Nosferatu|Robert Eggers|Willem Dafoe|20|50|50|83|20|0
The Substance|Coralie Fargeat|Margaret Qualley|20|65|18|86|10|0
The Brutalist|Brady Corbet|Felicity Jones|28|55|10|90|20|0
Conclave|Edward Berger|Stanley Tucci|40|75|20|88|40|0
The Holdovers|Alexander Payne|Da'Vine Joy Randolph|15|19|13|91|0|0
The Father|Florian Zeller|Olivia Colman|65|90|6|94|40|0
Logan|James Mangold|Dafne Keen|35|60|100|88|45|0
Past Lives|Celine Song|Greta Lee|25|40|12|92|8|0
Trainspotting|Danny Boyle|Robert Carlyle|20|32|3|91|0|0
Shaun of the Dead|Edgar Wright|Nick Frost|22|40|6|90|0|0
Hot Fuzz|Edgar Wright|Nick Frost|25|45|16|88|10|0
This Is England|Shane Meadows|Stephen Graham|10|15|2|90|0|0
Sing Street|John Carney|Jack Reynor|14|18|4|85|0|0
The Hangover|Todd Phillips|Zach Galifianakis|26|45|35|78|15|0
Anchorman|Adam McKay|Will Ferrell|25|50|30|76|15|0
Forrest Gump|Robert Zemeckis|Robin Wright|22|50|110|90|30|0
The Truman Show|Peter Weir|Ed Harris|25|48|100|93|30|0
The Shawshank Redemption|Frank Darabont|Morgan Freeman|25|55|50|98|20|0`;

export const FILMS: FilmDef[] = RAW_FILMS.split('\n').map((line, id) => {
  const [title, director, costar, minAge, maxAge, budgetM, quality, fameNeeded, villain] = line.split('|');
  return {
    id,
    title,
    director,
    costar,
    minAge: Number(minAge),
    maxAge: Number(maxAge),
    budgetM: Number(budgetM),
    quality: Number(quality),
    fameNeeded: Number(fameNeeded),
    oneOffVillain: villain === '1',
  };
});

export const FRANCHISES: FranchiseDef[] = [
  {
    id: 0,
    name: 'Harry Potter',
    minAge: 9,
    maxAge: 12,
    fameNeeded: 3,
    length: 8,
    films: [
      { title: "Philosopher's Stone", director: 'Chris Columbus', budgetM: 130 },
      { title: 'Chamber of Secrets', director: 'Chris Columbus', budgetM: 150 },
      { title: 'Prisoner of Azkaban', director: 'Alfonso Cuarón', budgetM: 160 },
      { title: 'Goblet of Fire', director: 'Mike Newell', budgetM: 200 },
      { title: 'Order of the Phoenix', director: 'David Yates', budgetM: 220 },
      { title: 'Half-Blood Prince', director: 'David Yates', budgetM: 250 },
      { title: 'Deathly Hallows Part 1', director: 'David Yates', budgetM: 260 },
      { title: 'Deathly Hallows Part 2', director: 'David Yates', budgetM: 270 },
    ],
  },
  {
    id: 1,
    name: 'The Hunger Games',
    minAge: 15,
    maxAge: 22,
    fameNeeded: 18,
    length: 4,
    films: [
      { title: 'The Hunger Games', director: 'Gary Ross', budgetM: 110 },
      { title: 'Catching Fire', director: 'Francis Lawrence', budgetM: 150 },
      { title: 'Mockingjay Part 1', director: 'Francis Lawrence', budgetM: 170 },
      { title: 'Mockingjay Part 2', director: 'Francis Lawrence', budgetM: 190 },
    ],
  },
  {
    id: 2,
    name: 'Rocky',
    minAge: 18,
    maxAge: 34,
    fameNeeded: 15,
    length: 4,
    films: [
      { title: 'Rocky', director: 'John G. Avildsen', budgetM: 20 },
      { title: 'Rocky II', director: 'Sylvester Stallone', budgetM: 45 },
      { title: 'Rocky III', director: 'Sylvester Stallone', budgetM: 75 },
      { title: 'Rocky IV', director: 'Sylvester Stallone', budgetM: 120 },
    ],
  },
  {
    id: 3,
    name: 'Mission: Impossible',
    minAge: 24,
    maxAge: 48,
    fameNeeded: 45,
    length: 6,
    films: [
      { title: 'Mission: Impossible', director: 'Brian De Palma', budgetM: 150 },
      { title: 'Mission: Impossible 2', director: 'John Woo', budgetM: 190 },
      { title: 'Mission: Impossible III', director: 'J.J. Abrams', budgetM: 220 },
      { title: 'Ghost Protocol', director: 'Brad Bird', budgetM: 240 },
      { title: 'Rogue Nation', director: 'Christopher McQuarrie', budgetM: 260 },
      { title: 'Fallout', director: 'Christopher McQuarrie', budgetM: 290 },
    ],
  },
  {
    id: 4,
    name: 'The Chronicles of Narnia',
    minAge: 8,
    maxAge: 14,
    fameNeeded: 0,
    length: 3,
    films: [
      { title: 'The Lion, the Witch and the Wardrobe', director: 'Andrew Adamson', budgetM: 180 },
      { title: 'Prince Caspian', director: 'Andrew Adamson', budgetM: 225 },
      { title: 'The Voyage of the Dawn Treader', director: 'Michael Apted', budgetM: 155 },
    ],
  },
  {
    id: 5,
    name: 'Twilight',
    minAge: 17,
    maxAge: 25,
    fameNeeded: 10,
    length: 5,
    films: [
      { title: 'Twilight', director: 'Catherine Hardwicke', budgetM: 40 },
      { title: 'New Moon', director: 'Chris Weitz', budgetM: 50 },
      { title: 'Eclipse', director: 'David Slade', budgetM: 70 },
      { title: 'Breaking Dawn Part 1', director: 'Bill Condon', budgetM: 110 },
      { title: 'Breaking Dawn Part 2', director: 'Bill Condon', budgetM: 120 },
    ],
  },
  {
    id: 6,
    name: 'Spider-Man',
    minAge: 17,
    maxAge: 27,
    fameNeeded: 20,
    length: 3,
    films: [
      { title: 'Homecoming', director: 'Jon Watts', budgetM: 175 },
      { title: 'Far From Home', director: 'Jon Watts', budgetM: 160 },
      { title: 'No Way Home', director: 'Jon Watts', budgetM: 200 },
    ],
  },
  {
    id: 7,
    name: 'Star Wars',
    minAge: 19,
    maxAge: 35,
    fameNeeded: 25,
    length: 3,
    films: [
      { title: 'The Force Awakens', director: 'J.J. Abrams', budgetM: 300 },
      { title: 'The Last Jedi', director: 'Rian Johnson', budgetM: 300 },
      { title: 'The Rise of Skywalker', director: 'J.J. Abrams', budgetM: 350 },
    ],
  },
  {
    id: 8,
    name: 'Dune',
    minAge: 20,
    maxAge: 32,
    fameNeeded: 35,
    length: 3,
    films: [
      { title: 'Dune', director: 'Denis Villeneuve', budgetM: 165 },
      { title: 'Dune: Part Two', director: 'Denis Villeneuve', budgetM: 190 },
      { title: 'Dune: Part Three', director: 'Denis Villeneuve', budgetM: 200 },
    ],
  },
  {
    id: 9,
    name: 'John Wick',
    minAge: 30,
    maxAge: 55,
    fameNeeded: 35,
    length: 4,
    films: [
      { title: 'John Wick', director: 'Chad Stahelski', budgetM: 20 },
      { title: 'Chapter 2', director: 'Chad Stahelski', budgetM: 40 },
      { title: 'Chapter 3', director: 'Chad Stahelski', budgetM: 75 },
      { title: 'Chapter 4', director: 'Chad Stahelski', budgetM: 100 },
    ],
  },
  {
    id: 10,
    name: 'James Bond',
    minAge: 28,
    maxAge: 45,
    fameNeeded: 50,
    length: 4,
    films: [
      { title: 'Casino Royale', director: 'Martin Campbell', budgetM: 150 },
      { title: 'Quantum of Solace', director: 'Marc Forster', budgetM: 220 },
      { title: 'Skyfall', director: 'Sam Mendes', budgetM: 220 },
      { title: 'Spectre', director: 'Sam Mendes', budgetM: 300 },
    ],
  },
  {
    id: 11,
    name: 'Avengers',
    minAge: 22,
    maxAge: 50,
    fameNeeded: 40,
    length: 4,
    films: [
      { title: 'The Avengers', director: 'Joss Whedon', budgetM: 280 },
      { title: 'Age of Ultron', director: 'Joss Whedon', budgetM: 330 },
      { title: 'Infinity War', director: 'Russo brothers', budgetM: 360 },
      { title: 'Endgame', director: 'Russo brothers', budgetM: 400 },
    ],
  },
];

const RAW_TV = `Young Sheldon|Chuck Lorre|8|13|40|78|0
Stranger Things|The Duffer Brothers|9|16|200|88|5
Malcolm in the Middle|Linwood Boomer|9|15|35|87|0
Adolescence|Philip Barantini|12|15|25|95|0
Wednesday|Tim Burton|15|22|150|78|10
Euphoria|Sam Levinson|18|30|160|82|15
Peaky Blinders|Steven Knight|22|45|40|89|20
The Bear|Christopher Storer|20|45|50|90|15
Doctor Who|Russell T Davies|25|55|80|80|20
Severance|Ben Stiller|25|60|200|94|35
Succession|Jesse Armstrong|25|55|90|96|30
The Last of Us|Craig Mazin|30|55|150|91|40
Breaking Bad|Vince Gilligan|40|65|40|98|20`;

export const TV_SHOWS: TvShowDef[] = RAW_TV.split('\n').map((line, id) => {
  const [title, creator, minAge, maxAge, budgetM, quality, fameNeeded] = line.split('|');
  return {
    id,
    title,
    creator,
    minAge: Number(minAge),
    maxAge: Number(maxAge),
    budgetM: Number(budgetM),
    quality: Number(quality),
    fameNeeded: Number(fameNeeded),
  };
});

export const AVATAR_OPTIONS = {
  skin: ['#f6d3b3', '#e8b48a', '#c68a5e', '#8d5a3b', '#5c3825'],
  hair: ['Short', 'Long', 'Curly', 'Spiky', 'Bald'],
  colour: ['#2b1b12', '#7a4a25', '#d9a441', '#b3431f', '#151515', '#e24f9b'],
  eyes: ['#3b2314', '#2f6db5', '#3f7d4a', '#6d4c41'],
  mouth: ['Smile', 'Grin', 'Straight'],
  extra: ['Nothing', 'Glasses', 'Shades', 'Earring', 'Beard'],
};
