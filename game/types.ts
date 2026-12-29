export type Gender = 'F' | 'M';

export type RelationshipRole =
  | 'Mother'
  | 'Father'
  | 'Sibling'
  | 'Partner'
  | 'Child'
  | 'Grandchild'
  | 'Nephew'
  | 'Friend'
  | 'Classmate'
  | 'Coworker'
  | 'Faculty'
  | 'Ex'
  | 'Fling'
  | 'Enemy'
  | 'Late';

export type FilmRoleType = 'Lead' | 'Supporting' | 'Bit';

export type SpecialTalent = 'Acting' | 'Music' | 'Sports' | 'Crime' | 'None';

export interface HeirloomItem {
  id: string;
  name: string;
  icon: string;
  value: number;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Super Rare';
  condition: number; // 0-100
  ageYears: number;
  playedThisYear?: boolean;
  refurbished?: boolean;
}

export interface AvatarConfig {
  skin: number;
  hair: number;
  colour: number;
  eyes: number;
  mouth: number;
  extra: number;
}

export interface NpcStats {
  Generosity: number;
  Money: number;
  Craziness: number;
  Health: number;
  Smarts: number;
  Looks: number;
  Willpower: number;
  Religiousness: number;
}

export interface NPC {
  id: string;
  name: string;
  role: RelationshipRole;
  formerRole?: RelationshipRole;
  gender: Gender;
  rel: number; // 0-100 relationship meter
  prevRel: number;
  ageOffset?: number; // age = playerAge + ageOffset (for parents, siblings, friends)
  bornAt?: number; // playerAge when born (for children, nephews)
  fixedAge?: number; // direct age (for partners/dates/coworkers)
  sinceAge?: number;
  diedAt?: number;
  diedAge?: number;
  face: number;
  stats: NpcStats;
  money: number; // dollars
  jobTitle?: string;
  education?: string;
  withPartner?: string;
  married?: boolean;
  engaged?: boolean;
  publicCouple?: boolean;
  birthControl?: boolean;
  expecting?: boolean;
  intimacyUnlocked?: boolean;
  isBestFriend?: boolean;
  isStepParent?: boolean;
  isStepSibling?: boolean;
  isHalfSibling?: boolean;
  isStepChild?: boolean;
  isTwin?: boolean;
  otherBioParent?: string;
  becameStepAt?: number;
  abandoned?: boolean;
  deathCause?: string;
  partnerChildren?: Array<{ name: string; gender: Gender; bornAtPlayerAge: number }>;
  isSupervisor?: boolean;
  strictness?: number;
  discipline?: number;
  professionalism?: number;
  coolness?: number;
  locationCountry?: string;
  restrainingOrder?: boolean;
  exBotherCount?: number;
  isFlingEx?: boolean;
  isSchoolRomance?: boolean;
  hasPrenup?: boolean;
  isAdoptedChild?: boolean;
  adoptedAt?: number;
  sexuality?: 'Straight' | 'Gay' | 'Bisexual';
  annivAt?: number;
  videoAt?: number;
  soldAt?: number;
  babyAt?: number;
  cult?: boolean;
  illness?: string;
  named?: boolean;
  mourned?: boolean;
  actionCounts: Record<string, number>;
  interactedThisYear?: boolean;
}

export interface Pet {
  id: string;
  name: string;
  kind: 'Dog' | 'Cat' | 'Rabbit' | 'Bird' | 'Hamster' | 'Horse' | 'Exotic';
  age: number;
  happiness: number;
  health: number;
  smartness: number;
  craziness?: number;
  rel?: number;
  gender?: Gender;
  breed?: string;
  ownership?: 'Personal' | 'Family';
  isExotic?: boolean;
  sinceAge: number;
  diedAt?: number;
  deathCause?: string;
  illness?: string;
}

export type AssetCategory = 'vehicle' | 'property' | 'luxury';

export interface AssetItem {
  id: string;
  name: string;
  icon: string;
  category: AssetCategory;
  basePrice: number; // dollars
  currentValue: number; // dollars
  condition: number; // 0-100
  age: number; // years owned
  mortgageRemaining?: number; // dollars
  mortgagePayment?: number; // annual dollars
  rentedOut?: boolean;
  annualRent?: number; // annual dollars
  maintenanceCost: number; // annual dollars
  outOfOrder?: boolean;
  brokenPart?: string;
}

export interface FilmDef {
  id: number;
  title: string;
  director: string;
  costar: string;
  minAge: number;
  maxAge: number;
  budgetM: number; // budget in millions (catalog unit)
  quality: number;
  fameNeeded: number;
  oneOffVillain?: boolean;
}

export interface FranchiseFilm {
  title: string;
  director: string;
  budgetM: number;
}

export interface FranchiseDef {
  id: number;
  name: string;
  minAge: number;
  maxAge: number;
  fameNeeded: number;
  length: number;
  films: FranchiseFilm[];
}

export interface TvShowDef {
  id: number;
  title: string;
  creator: string;
  minAge: number;
  maxAge: number;
  budgetM: number;
  quality: number;
  fameNeeded: number;
}

export interface ActiveFilmJob {
  title: string;
  director: string;
  budgetM: number;
  quality: number;
  role: FilmRoleType;
  payMult: number;
  franchiseId?: number;
  prep: number;
  castRel: number;
  used: Record<string, boolean>;
}

export interface FranchiseContract {
  franchiseId: number;
  nextIndex: number;
  payMult: number;
  waitYears: number;
}

export interface FilmCredit {
  id: string;
  title: string;
  kind: 'Film' | 'Franchise' | 'TV';
  role: string;
  director: string;
  age: number;
  budget?: number;
  boxOffice?: number;
  fee: number;
  critics: number;
  performance?: number;
  viewersM?: number;
  verdict: string;
  awards: string[];
}

export interface RoleOffer {
  kind: 'film' | 'franchise';
  filmId?: number;
  franchiseId?: number;
  role: FilmRoleType;
}

export interface RegularJob {
  title: string;
  company: string;
  salary: number; // annual dollars
  performance: number; // 0-100
  level: number; // 1 = entry, 2 = mid, 3 = senior, 4 = lead/exec
  yearsWorked: number;
}

export interface PartTimeJob {
  title: string;
  icon: string;
  salary: number; // annual dollars
}

export interface EducationState {
  stage: 'primary' | 'secondary' | 'university' | 'grad';
  major?: string;
  yearsLeft: number;
  isPrivate?: boolean;
  clubs: string[];
}

export interface Illness {
  name: string;
  severity: number; // baseline annual health loss
  yearsActive?: number; // years currently active (for fatal countdowns on Rabies/Ebola etc.)
}

export interface DiaryEntry {
  id: string;
  age: number;
  text: string;
  kind?: 'normal' | 'film' | 'award' | 'milestone' | 'bad' | 'love';
}

export interface SocialAccount {
  platform: 'InstaFrame' | 'TokClip' | 'CineTube';
  followers: number;
  verified: boolean;
  monetized: boolean;
  postsThisYear: number;
}

export interface RingItem {
  id: string;
  name: string;
  price: number;
  quality: number;
  isFakeRing?: boolean;
}

export interface CharacterState {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  birthGender?: Gender;
  sexuality?: 'Straight' | 'Gay' | 'Bisexual';
  country: string;
  city: string;
  birthMonth: number;
  birthDay: number;
  zodiac: string;
  isAdopted?: boolean;
  conceptionMethod?: string;
  adoptionReason?: string;
  age: number;
  maxAge: number;
  dead: boolean;
  deathCause?: string;
  generation: number;

  // Core stats (0-100)
  happiness: number;
  health: number;
  smarts: number;
  looks: number;
  fame: number;
  talent: number;
  karma: number;
  grades: number;
  willpower?: number;

  // Finances (ALL in integer dollars!)
  cash: number;
  studentLoan: number;
  bankLoan: number;
  lastActingEarnings: number;
  currentActingEarnings: number;
  pension: number;
  hasLicense: boolean;

  // Career & Education
  education: EducationState | null;
  degrees: string[];
  droppedOut: boolean;
  work: RegularJob | null;
  peakJob: { title: string; salary: number } | null;
  partTime: PartTimeJob | null;
  retired: boolean;

  // Acting
  agent: boolean;
  activeFilm: ActiveFilmJob | null;
  contracts: Record<number, FranchiseContract>;
  doneFilms: Record<number, boolean>;
  doneFranchises: Record<number, boolean>;
  roleOffers: RoleOffer[];
  roleOffersAge: number;
  filmCredits: FilmCredit[];
  oscars: number;
  goldenGlobes: number;
  workedThisYear: boolean;
  fameUnlocked?: boolean;
  stalkerActive?: boolean;

  // Legal & Health
  jailYears: number;
  juvieYears?: number;
  pendingAdultPrisonYears?: number;
  deathSentenceYearsLeft?: number;
  deathSentenceMethod?: string;
  criminalRecord: number;
  prisonBehavior?: number;
  prisonRespect?: number;
  prisonRelations?: number;
  illnesses: Illness[];
  formerlySuffered?: string[];
  infertile?: boolean;
  caughtChickenPox: boolean;
  hadHalfSibling: boolean;

  // Social & Special
  avatar: AvatarConfig;
  people: NPC[];
  pets: Pet[];
  assets: AssetItem[];
  rings: RingItem[];
  socials: SocialAccount[];
  cult: boolean;
  spyAgency: boolean;
  spyAgents: number;
  godMode: boolean;
  totalTripsTaken?: number;
  specialTalent?: SpecialTalent;
  heirloomReady?: boolean;
  heirlooms?: HeirloomItem[];
  prayReady?: boolean;
  challengeCompletedIds?: string[];
  devotedFamilyScore?: number;
  biologicalChildrenCount?: number;
  moneyRequestsCount?: number;

  // Yearly gates & diary
  diary: DiaryEntry[];
  didThisYear: Record<string, number>;
  seenEvents?: string[];
  inOrphanage?: boolean;
  schoolPopularity?: number;
  schoolStrikes?: number;
  jobListingsAge: number;
  jobListings: Array<{ title: string; company: string; salary: number; reqDegree: boolean; reqSmarts: number }>;
  lastRibbon?: string;
  muted: boolean;
}

export interface CemeteryEntry {
  id: string;
  name: string;
  age: number;
  country: string;
  netWorth: number;
  peak: string;
  oscars: number;
  children: number;
  rating: number;
  ribbon: string;
  deathCause: string;
  generation: number;
}

export interface SavedMeta {
  cemetery: CemeteryEntry[];
  ribbons: string[];
  darkMode: boolean;
}

export interface PopupButton {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  onClick?: () => void;
}

export interface PopupMeter {
  label: string;
  value: number;
  tone?: 'good' | 'warn' | 'bad';
}

export interface PopupRequest {
  id: string;
  kicker?: string;
  title: string;
  body: string;
  meters?: PopupMeter[];
  tone?: 'default' | 'good' | 'bad' | 'award';
  buttons?: PopupButton[];
  input?: {
    label: string;
    defaultValue: string;
    placeholder?: string;
    onSubmit: (value: string) => void;
  };
  select?: {
    label: string;
    options: Array<{ label: string; value: string }>;
    defaultValue: string;
    onConfirm: (value: string, extra?: string) => void;
    actionLabel: string;
    extraSelect?: {
      label: string;
      options: Array<{ label: string; value: string }>;
      defaultValue: string;
    };
  };
  slider?: {
    label: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
    formatValue: (v: number) => string;
    actionLabel: string;
    onConfirm: (v: number) => void;
  };
  godModeTarget?: {
    kind: 'player' | 'npc';
    npcId?: string;
  };
  dismissibleBackdrop?: boolean;
  dismissLabel?: string;
}

export interface CustomLifeOptions {
  firstName?: string;
  lastName?: string;
  gender?: Gender;
  country?: string;
  happiness?: number;
  health?: number;
  smarts?: number;
  looks?: number;
  talent?: number;
  startingCash?: number;
  godMode?: boolean;
  specialTalent?: SpecialTalent;
}

export type SheetRoute =
  | { type: 'job' }
  | { type: 'actor' }
  | { type: 'movies' }
  | { type: 'shows' }
  | { type: 'myRole' }
  | { type: 'filmography' }
  | { type: 'train' }
  | { type: 'school' }
  | { type: 'uni' }
  | { type: 'board' }
  | { type: 'myJob' }
  | { type: 'gigs' }
  | { type: 'parts' }
  | { type: 'assets' }
  | { type: 'shop'; category: AssetCategory }
  | { type: 'assetDetail'; assetId: string }
  | { type: 'relationships' }
  | { type: 'npc'; npcId: string }
  | { type: 'pets' }
  | { type: 'petDetail'; petId: string }
  | { type: 'petShop' }
  | { type: 'activities' }
  | { type: 'fame' }
  | { type: 'social' }
  | { type: 'love' }
  | { type: 'mind' }
  | { type: 'crime' }
  | { type: 'prison' }
  | { type: 'salon' }
  | { type: 'outdoor' }
  | { type: 'luxury' }
  | { type: 'casino' }
  | { type: 'emigrate' }
  | { type: 'avatar' }
  | { type: 'menu' }
  | { type: 'profile' }
  | { type: 'challenges' }
  | { type: 'heirlooms' }
  | { type: 'heirloomDetail'; heirloomId: string }
  | { type: 'customLife' }
  | { type: 'cemetery' }
  | { type: 'ribbons' };
