import {
  ASSET_CATALOG,
  CHILD_DILEMMAS,
  COMPANIES,
  COUNTRIES,
  FILMS,
  FIRST_NAMES,
  FRANCHISES,
  ILLNESSES,
  JOB_POSTS,
  LAST_NAMES,
  LIFE_SCENARIOS,
  NPC_JOBS,
  PARENT_JOBS,
  QUIRKY_EVENTS,
  SET_SCENES,
  UNISEX_LEAD_NAMES,
  WORLD_NEWS,
} from './data';
import {
  pickConceptionLine,
  pickRoyalBirthLines,
  rollParentAgeOffsets,
  rollRoyalBirth,
  rollStartingFamilyStructure,
} from './conception';
import {
  AssetItem,
  CemeteryEntry,
  CharacterState,
  CustomLifeOptions,
  FilmCredit,
  FilmRoleType,
  Gender,
  NPC,
  NpcStats,
  Pet,
  PopupRequest,
  RoleOffer,
} from './types';
import {
  clamp,
  formatMoney,
  monthName,
  npcAgeOf,
  pick,
  rand,
  uid,
  zodiacFor,
} from './utils';

export const SAVE_KEY = 'bigbreak_save_v2';
export const META_KEY = 'bigbreak_meta_v2';

export function makeNpcStats(): NpcStats {
  return {
    Generosity: rand(20, 90),
    Money: rand(15, 90),
    Craziness: rand(15, 90),
    Health: rand(60, 98),
    Smarts: rand(25, 92),
    Looks: rand(25, 92),
    Willpower: rand(20, 90),
    Religiousness: rand(10, 85),
  };
}

export function createNpc(params: Partial<NPC> & Pick<NPC, 'name' | 'role' | 'gender'>): NPC {
  const stats = params.stats ?? makeNpcStats();
  return {
    id: params.id ?? uid('npc'),
    name: params.name,
    role: params.role,
    formerRole: params.formerRole,
    gender: params.gender,
    rel: params.rel ?? rand(40, 75),
    prevRel: params.rel ?? 60,
    ageOffset: params.ageOffset,
    bornAt: params.bornAt,
    fixedAge: params.fixedAge,
    sinceAge: params.sinceAge,
    face: params.face ?? rand(0, 4),
    stats,
    money: params.money ?? stats.Money * 1_000,
    jobTitle: params.jobTitle ?? pick(NPC_JOBS),
    education: params.education ?? pick(['High School', 'High School', 'University']),
    withPartner: params.withPartner,
    married: params.married ?? false,
    engaged: params.engaged ?? false,
    publicCouple: params.publicCouple ?? false,
    birthControl: params.birthControl ?? true,
    expecting: params.expecting ?? false,
    named: params.named ?? true,
    actionCounts: {},
    interactedThisYear: false,
  };
}

export function addLog(
  s: CharacterState,
  text: string,
  kind: 'normal' | 'film' | 'award' | 'milestone' | 'bad' | 'love' = 'normal',
) {
  s.diary.push({ id: uid('log'), age: s.age, text, kind });
}

export function getCountry(name: string) {
  return COUNTRIES.find((c) => c.name === name) ?? COUNTRIES[0];
}

export function calcAssetValue(s: CharacterState): number {
  return s.assets.reduce((sum, a) => sum + a.currentValue, 0);
}

export function calcMortgageTotal(s: CharacterState): number {
  return s.assets.reduce((sum, a) => sum + (a.mortgageRemaining ?? 0), 0);
}

export function calcTotalDebt(s: CharacterState): number {
  return s.studentLoan + s.bankLoan + calcMortgageTotal(s);
}

export function calcNetWorth(s: CharacterState): number {
  return s.cash + calcAssetValue(s) - calcTotalDebt(s);
}

export function calcAnnualIncome(s: CharacterState): {
  salaryGross: number;
  tax: number;
  rental: number;
  acting: number;
  partTime: number;
  pension: number;
  totalNet: number;
} {
  const country = getCountry(s.country);
  const salaryGross = s.work && !s.jailYears ? s.work.salary : 0;
  const tax = Math.round(salaryGross * country.taxRate);
  const partTime = s.partTime && !s.jailYears ? s.partTime.salary : 0;
  const rental = s.assets.reduce((sum, a) => sum + (a.rentedOut ? a.annualRent ?? 0 : 0), 0);
  const acting = s.lastActingEarnings;
  const pension = s.pension;
  return {
    salaryGross,
    tax,
    rental,
    acting,
    partTime,
    pension,
    totalNet: salaryGross - tax + partTime + rental + acting + pension,
  };
}

export function calcAnnualExpenses(s: CharacterState): {
  living: number;
  kids: number;
  maintenance: number;
  mortgages: number;
  loanPayment: number;
  total: number;
} {
  const living = s.age >= 18 && !s.jailYears ? 12_000 : 0;
  const minorKids = s.people.filter((p) => p.role === 'Child' && npcAgeOf(p, s.age) < 18).length;
  const kids = minorKids * 2_800;
  const maintenance = s.assets.reduce((sum, a) => sum + a.maintenanceCost, 0);
  const mortgages = s.assets.reduce(
    (sum, a) => sum + (a.mortgageRemaining && a.mortgageRemaining > 0 ? Math.min(a.mortgageRemaining, a.mortgagePayment ?? 0) : 0),
    0,
  );
  const salary = s.work && !s.jailYears ? s.work.salary : 0;
  const loanPayment =
    (s.studentLoan > 0 ? Math.min(s.studentLoan, Math.max(1_200, Math.round(salary * 0.05))) : 0) +
    (s.bankLoan > 0 ? Math.min(s.bankLoan, Math.round(s.bankLoan * 0.1 + 1_000)) : 0);
  return {
    living,
    kids,
    maintenance,
    mortgages,
    loanPayment,
    total: living + kids + maintenance + mortgages + loanPayment,
  };
}

export function getStatusLabel(s: CharacterState): string {
  if (s.dead) return 'Deceased';
  if (s.jailYears > 0) return `In prison (${s.jailYears}y left)`;
  if (s.activeFilm) return `${s.activeFilm.role === 'Bit' ? 'Bit-part' : s.activeFilm.role} Actor`;
  if (s.retired) return 'Retired';
  if (s.work) return s.work.title;
  if (s.education?.stage === 'grad') return `${s.education.major} Student`;
  if (s.education?.stage === 'university') return 'University Student';
  if (s.age === 0) return 'Infant';
  if (s.age < 5) return 'Toddler';
  if (s.age < 11 && !s.droppedOut) return 'Primary School Student';
  if (s.age < 18 && !s.droppedOut) return 'Secondary School Student';
  const activeContract = Object.keys(s.contracts)[0];
  if (activeContract != null) return `Actor (${FRANCHISES[Number(activeContract)].name})`;
  if (s.fame >= 40) return 'Actor';
  return 'Unemployed';
}

export function makeJobListings(age: number): CharacterState['jobListings'] {
  const pool = [...JOB_POSTS].sort(() => Math.random() - 0.5).slice(0, age < 22 ? 6 : 8);
  return pool.map((p) => ({
    title: p.title,
    company: pick(COMPANIES),
    salary: Math.round(p.baseSalary * (0.9 + Math.random() * 0.25)),
    reqDegree: p.reqDegree,
    reqSmarts: p.reqSmarts,
  }));
}

export function createNewLife(opts: CustomLifeOptions = {}, generation = 1, inheritedCash = 0): CharacterState {
  const gender: Gender = opts.gender ?? (Math.random() < 0.5 ? 'F' : 'M');
  const firstName =
    opts.firstName?.trim() ||
    (Math.random() < 0.4 ? pick(UNISEX_LEAD_NAMES) : pick(FIRST_NAMES[gender]));
  const lastName = opts.lastName?.trim() || pick(LAST_NAMES);
  const name = `${firstName} ${lastName}`;
  const countryObj = getCountry(opts.country ?? pick(COUNTRIES).name);
  const city = pick(countryObj.cities);
  const birthMonth = rand(0, 11);
  const birthDay = rand(1, 28);
  const zodiac = zodiacFor(birthMonth, birthDay);

  const familyStructure = rollStartingFamilyStructure();
  const isAdopted = familyStructure === 'adopted-two' || familyStructure === 'adopted-same-sex';
  const royalBirth = rollRoyalBirth(countryObj.name, isAdopted);
  const ages = rollParentAgeOffsets(royalBirth ? 'two-parent' : familyStructure);
  const isAssisted =
    !royalBirth &&
    (familyStructure === 'assisted-single-mother' ||
      familyStructure === 'assisted-two-mothers' ||
      familyStructure === 'assisted-two-fathers');
  const isSingleMom =
    !royalBirth &&
    (familyStructure === 'single-mother' || familyStructure === 'assisted-single-mother');
  const isSameSex =
    !royalBirth &&
    (familyStructure === 'same-sex' ||
      familyStructure === 'adopted-same-sex' ||
      familyStructure === 'assisted-two-mothers' ||
      familyStructure === 'assisted-two-fathers');
  const hasHighResourceParents = isAdopted || isAssisted || !!royalBirth;
  const sameSexMoms =
    familyStructure === 'assisted-two-mothers'
      ? true
      : familyStructure === 'assisted-two-fathers'
        ? false
        : isSameSex && Math.random() < 0.5;
  const startingPeople = [];

  const makePlannedParentStats = () => ({
    Generosity: rand(65, 96),
    Money: rand(62, 95),
    Smarts: rand(45, 90),
    Looks: rand(35, 85),
    Health: rand(55, 92),
    Craziness: rand(10, 50),
    Willpower: rand(50, 90),
    Religiousness: rand(20, 85),
  });

  const mother =
    isSameSex && !sameSexMoms
      ? null
      : createNpc({
          name: `${pick(FIRST_NAMES.F)} ${lastName}`,
          role: 'Mother',
          gender: 'F',
          rel: rand(78, 98),
          ageOffset: ages.p1,
          jobTitle: royalBirth
            ? royalBirth.parentTitleF
            : familyStructure === 'teen-parents'
              ? 'student'
              : pick(PARENT_JOBS),
          stats: hasHighResourceParents ? makePlannedParentStats() : undefined,
        });
  const father =
    isSingleMom || sameSexMoms
      ? null
      : createNpc({
          name: `${pick(FIRST_NAMES.M)} ${lastName}`,
          role: 'Father',
          gender: 'M',
          rel: rand(72, 96),
          ageOffset: ages.p2,
          jobTitle: royalBirth
            ? royalBirth.parentTitleM
            : familyStructure === 'teen-parents'
              ? 'student'
              : pick(PARENT_JOBS),
          stats: hasHighResourceParents ? makePlannedParentStats() : undefined,
        });

  if (isSameSex) {
    if (sameSexMoms && mother) {
      const mother2 = createNpc({
        name: `${pick(FIRST_NAMES.F)} ${lastName}`,
        role: 'Mother',
        gender: 'F',
        rel: rand(74, 96),
        ageOffset: ages.p2,
        jobTitle: pick(PARENT_JOBS),
        stats: hasHighResourceParents ? makePlannedParentStats() : undefined,
      });
      startingPeople.push(mother, mother2);
    } else if (father) {
      const father2 = createNpc({
        name: `${pick(FIRST_NAMES.M)} ${lastName}`,
        role: 'Father',
        gender: 'M',
        rel: rand(74, 96),
        ageOffset: ages.p1,
        jobTitle: pick(PARENT_JOBS),
        stats: hasHighResourceParents ? makePlannedParentStats() : undefined,
      });
      startingPeople.push(father, father2);
    }
  } else {
    if (mother) startingPeople.push(mother);
    if (father) startingPeople.push(father);
  }

  const siblingList: typeof startingPeople = [];
  // ~2.5% chance of a same-age Twin
  if (Math.random() < 0.025) {
    const tg: Gender = Math.random() < 0.5 ? 'F' : 'M';
    siblingList.push(
      createNpc({
        name: `${pick(FIRST_NAMES[tg])} ${lastName}`,
        role: 'Sibling',
        gender: tg,
        rel: rand(65, 92),
        ageOffset: 0,
        isTwin: true,
      }),
    );
  }
  // 0–3 older siblings (with chance of half-siblings)
  const olderCount = rand(0, 3);
  for (let i = 0; i < olderCount; i += 1) {
    const sg: Gender = Math.random() < 0.5 ? 'F' : 'M';
    const isHalf = !isAdopted && Math.random() < 0.25;
    siblingList.push(
      createNpc({
        name: `${pick(FIRST_NAMES[sg])} ${isHalf ? pick(LAST_NAMES) : lastName}`,
        role: 'Sibling',
        gender: sg,
        rel: rand(48, 86),
        ageOffset: familyStructure === 'teen-parents' ? rand(0, 1) : rand(1, 9),
        isHalfSibling: isHalf || undefined,
        otherBioParent: isHalf
          ? `${pick(FIRST_NAMES[Math.random() < 0.5 ? 'F' : 'M'])} ${pick(LAST_NAMES)}`
          : undefined,
      }),
    );
  }
  const sibling = siblingList[0] ?? null;

  const conceptionMethod = isAdopted
    ? 'adoption'
    : isAssisted
      ? pick(['IVF', 'sperm donor'])
      : isSingleMom
        ? pick(['one-night stand', 'unknown fling', 'anonymous sperm donor'])
        : pick(['romance', 'romance', 'one-night stand']);
  const adoptionReason = isAdopted
    ? pick([
        'my biological parents were teenagers and unable to care for me',
        'my biological parents struggled with severe financial hardship',
        'my biological parents surrendered me to give me a better life',
        'my biological mother passed away shortly after childbirth',
      ])
    : undefined;

  const friendGender: Gender = Math.random() < 0.5 ? 'F' : 'M';
  const friend = createNpc({
    name: `${pick(FIRST_NAMES[friendGender])} ${pick(LAST_NAMES)}`,
    role: 'Friend',
    gender: friendGender,
    rel: rand(55, 78),
    ageOffset: rand(-1, 1),
  });

  const s: CharacterState = {
    id: uid('life'),
    name,
    firstName,
    lastName,
    gender,
    country: countryObj.name,
    city,
    birthMonth,
    birthDay,
    zodiac,
    isAdopted: isAdopted || undefined,
    conceptionMethod,
    adoptionReason,
    age: 0,
    maxAge: rand(88, 106),
    dead: false,
    generation,

    happiness: clamp(opts.happiness ?? rand(68, 92)),
    health: clamp(opts.health ?? rand(78, 98)),
    smarts: clamp(opts.smarts ?? rand(42, 84)),
    looks: clamp(opts.looks ?? rand(40, 88)),
    fame: 0,
    talent: clamp(opts.talent ?? rand(38, 60)),
    karma: rand(45, 70),
    grades: rand(55, 80),

    cash: Math.round((opts.startingCash ?? 0) + inheritedCash),
    studentLoan: 0,
    bankLoan: 0,
    lastActingEarnings: 0,
    currentActingEarnings: 0,
    pension: 0,
    hasLicense: false,

    education: null,
    degrees: [],
    droppedOut: false,
    work: null,
    peakJob: null,
    partTime: null,
    retired: false,

    agent: false,
    activeFilm: null,
    contracts: {},
    doneFilms: {},
    doneFranchises: {},
    roleOffers: [],
    roleOffersAge: -1,
    filmCredits: [],
    oscars: 0,
    goldenGlobes: 0,
    workedThisYear: false,

    jailYears: 0,
    criminalRecord: 0,
    prisonBehavior: 65,
    prisonRespect: 45,
    prisonRelations: 50,
    illnesses: [],
    formerlySuffered: [],
    infertile: false,
    willpower: rand(25, 85),
    totalTripsTaken: 0,
    caughtChickenPox: false,
    hadHalfSibling: false,

    avatar: {
      skin: rand(0, 4),
      hair: gender === 'F' ? pick([1, 2, 0]) : pick([0, 2, 3]),
      colour: rand(0, 4),
      eyes: rand(0, 3),
      mouth: rand(0, 1),
      extra: 0,
    },
    people: [...startingPeople, ...siblingList, friend],
    pets:
      Math.random() < 0.32
        ? [createPet(pick<Pet['kind']>(['Dog', 'Cat', 'Rabbit', 'Bird', 'Hamster']), undefined, { ownership: 'Family' })]
        : [],
    assets: [],
    rings: [],
    socials: [],
    cult: false,
    spyAgency: false,
    spyAgents: 0,
    godMode: opts.godMode ?? false,
    specialTalent: opts.specialTalent ?? 'Acting',
    heirloomReady: true,
    heirlooms: [],
    prayReady: true,
    challengeCompletedIds: [],

    diary: [],
    didThisYear: {},
    jobListingsAge: -1,
    jobListings: [],
    muted: false,
  };

  const royalLines = royalBirth ? pickRoyalBirthLines(royalBirth, s.looks) : null;
  const conceptionLine = royalLines
    ? royalLines.conception
    : pickConceptionLine(familyStructure, {
        sameSexMoms,
        looks: s.looks,
        health: s.health,
      });
  const zodiacArticle = /^[AEIOU]/i.test(zodiac) ? 'an' : 'a';

  if (royalBirth) {
    const title = gender === 'M' ? royalBirth.childTitleM : royalBirth.childTitleF;
    addLog(
      s,
      `👑 I was born ${title} ${name} in ${city}, ${countryObj.name}. ${conceptionLine}`,
      'milestone',
    );
    royalLines?.reception.forEach((line) => addLog(s, line));
  } else {
    addLog(
      s,
      `I was born a ${gender === 'M' ? 'male' : 'female'} in ${city}, ${countryObj.name}. ${conceptionLine}`,
      'milestone',
    );
  }
  addLog(s, `My birthday is ${monthName(birthMonth)} ${birthDay}. I am ${zodiacArticle} ${zodiac}.`);
  addLog(s, `My name is ${name}.`);
  if (isSingleMom && mother) {
    addLog(s, `My mother is ${mother.name}, a ${mother.jobTitle} (age ${mother.ageOffset}).`);
    addLog(s, 'My father is unknown.');
  } else {
    for (const p of startingPeople) {
      const label = p.role === 'Mother' ? 'mother' : 'father';
      addLog(s, `My ${label} is ${p.name}, a ${p.jobTitle} (age ${p.ageOffset}).`);
    }
  }
  if (isAdopted && adoptionReason) {
    addLog(s, `I was adopted because ${adoptionReason}.`, 'milestone');
  }
  for (const sib of siblingList) {
    const label = sib.isTwin
      ? 'twin'
      : sib.isHalfSibling
        ? 'half-sibling'
        : 'older sibling';
    addLog(
      s,
      `I have a ${label}, ${sib.name} (age ${Math.max(0, sib.ageOffset ?? 0)})${sib.otherBioParent ? `, whose other biological parent is ${sib.otherBioParent}` : ''}.`,
    );
  }
  if (s.pets.length > 0) {
    const fp = s.pets[0];
    addLog(s, `My family already has a ${fp.kind.toLowerCase()} named ${fp.name}.`);
  }
  if (inheritedCash > 0) {
    addLog(s, `I inherited ${formatMoney(inheritedCash)} from my family estate.`, 'milestone');
  }

  return s;
}

export function continueAsChild(parent: CharacterState, child: NPC): CharacterState {
  const inheritance = Math.max(0, Math.round(calcNetWorth(parent) * 0.8));
  const age = npcAgeOf(child, parent.age);
  const s = createNewLife(
    {
      firstName: child.name.split(' ')[0],
      lastName: parent.lastName,
      gender: child.gender,
      country: parent.country,
      looks: child.stats.Looks,
      smarts: child.stats.Smarts,
      health: child.stats.Health,
      talent: rand(35, 65),
    },
    parent.generation + 1,
    inheritance,
  );
  s.age = age;
  s.diary = [
    {
      id: uid('log'),
      age,
      text: `I took over my family legacy from ${parent.name} at age ${age} with ${formatMoney(inheritance)}.`,
      kind: 'milestone',
    },
  ];
  if (age >= 5 && age < 11) s.education = { stage: 'primary', yearsLeft: 11 - age, clubs: [] };
  if (age >= 11 && age < 18) s.education = { stage: 'secondary', yearsLeft: 18 - age, clubs: [] };
  // Enforce No Generational Inheritance: parent's pets do not transfer to the child's roster.
  s.pets = [];
  return s;
}

export function computeLifeSummary(s: CharacterState): CemeteryEntry {
  const nw = calcNetWorth(s);
  const kids = s.people.filter(
    (p) => p.role === 'Child' || p.formerRole === 'Child',
  ).length;
  const rating = clamp(
    Math.max(
      1,
      s.happiness * 0.22 +
        s.smarts * 0.14 +
        s.fame * 0.2 +
        s.karma * 0.14 +
        Math.min(20, Math.log10(Math.max(10, nw)) * 2.5) +
        Math.min(10, kids * 3),
    ),
  );
  const peak =
    s.oscars > 0
      ? `${s.oscars} Oscar${s.oscars === 1 ? '' : 's'} Winner`
      : s.filmCredits.length > 0
        ? `Actor (${s.filmCredits.length} credits)`
        : s.peakJob
          ? s.peakJob.title
          : 'Unemployed';

  let ribbon = 'Mediocre';
  if (nw >= 1_000_000_000) ribbon = 'Billionaire';
  else if (s.oscars > 0 && s.fame >= 70) ribbon = 'Icon';
  else if (s.criminalRecord >= 2) ribbon = 'Outlaw';
  else if (nw < -25_000) ribbon = 'Wasteful';
  else if (s.age >= 95) ribbon = 'Centenarian';
  else if (nw >= 50_000_000) ribbon = 'Loaded';
  else if (s.fame >= 75) ribbon = 'Famous';
  else if (kids >= 3 && s.happiness >= 60) ribbon = 'Family First';
  else if (s.degrees.length > 0 && s.smarts >= 80) ribbon = 'Scholar';
  else if (nw >= 500_000 && s.happiness >= 55) ribbon = 'Successful';

  return {
    id: s.id,
    name: s.name,
    age: s.age,
    country: s.country,
    netWorth: nw,
    peak,
    oscars: s.oscars,
    children: kids,
    rating,
    ribbon,
    deathCause: s.deathCause ?? 'Natural causes',
    generation: s.generation,
  };
}

export function auditionFit(s: CharacterState, fameNeeded: number): number {
  return clamp(
    25 +
      (s.talent - 45) +
      (s.looks - 50) / 3 +
      (s.fame - fameNeeded) / 0.8 +
      (s.agent ? 10 : 0),
    5,
    92,
  );
}

export function estimateRoleFee(
  s: CharacterState,
  budgetM: number,
  role: FilmRoleType,
  payMult = 1,
): number {
  const share = role === 'Lead' ? 1 : role === 'Supporting' ? 0.4 : 0.08;
  const rawM = Math.max(0.02, budgetM * (0.005 + s.fame / 1000)) * payMult * share;
  const minorMult = s.age < 18 ? 0.5 : 1;
  const agentMult = s.agent ? 0.9 : 1;
  return Math.round(rawM * 1_000_000 * minorMult * agentMult);
}

export function getOrGenerateMovieOffers(s: CharacterState): RoleOffer[] {
  if (s.roleOffersAge === s.age && s.roleOffers.length > 0) return s.roleOffers;
  const a = s.age;
  const list: RoleOffer[] = FILMS.filter(
    (f) => a >= f.minAge && a <= f.maxAge && s.fame >= f.fameNeeded - 20 && !s.doneFilms[f.id],
  )
    .sort(() => Math.random() - 0.5)
    .slice(0, s.agent ? 10 : 6)
    .map((f) => ({
      kind: 'film' as const,
      filmId: f.id,
      role: (s.fame + 20 >= f.fameNeeded + rand(0, 28)
        ? 'Lead'
        : Math.random() < 0.6
          ? 'Supporting'
          : 'Bit') as FilmRoleType,
    }));

  FRANCHISES.forEach((fr) => {
    if (
      !s.contracts[fr.id] &&
      !s.doneFranchises[fr.id] &&
      a >= fr.minAge &&
      a <= fr.maxAge &&
      s.fame >= fr.fameNeeded - 8 &&
      Math.random() < 0.6
    ) {
      list.unshift({ kind: 'franchise', franchiseId: fr.id, role: 'Lead' });
    }
  });

  s.roleOffers = list;
  s.roleOffersAge = s.age;
  return list;
}

export function resolveFilmRelease(
  s: CharacterState,
  params: {
    title: string;
    director: string;
    budgetM: number;
    quality: number;
    role: FilmRoleType;
    payMult: number;
    franchiseId?: number;
    prep?: number;
    castRel?: number;
  },
): { credit: FilmCredit; popups: PopupRequest[]; mult: number } {
  const prepBonus = params.prep != null ? (params.prep - 55) / 2.6 : 0;
  const relBonus = params.castRel != null ? (params.castRel - 50) / 8 : 0;
  const effectiveTalent = clamp(s.talent + prepBonus + relBonus);

  const perf = clamp(effectiveTalent + rand(-14, 14));
  const score = clamp(params.quality * 0.65 + perf * 0.35 + rand(-8, 8));
  let mult = Math.pow(score / 55, 3) * (0.6 + Math.random() * 1.4) + s.fame / 200 + (params.franchiseId != null ? 1 : 0);
  if (params.budgetM < 10 && score > 80) mult *= 1 + Math.random() * 5.5;

  const budget = Math.round(params.budgetM * 1_000_000);
  const gross = Math.round(budget * mult);
  const fee = estimateRoleFee(s, params.budgetM, params.role, params.payMult);
  const verdict =
    mult >= 3.5 ? 'Smash hit' : mult >= 2.5 ? 'Success' : mult >= 1.8 ? 'Underperformed' : 'Flop';
  const share = params.role === 'Lead' ? 1 : params.role === 'Supporting' ? 0.4 : 0.08;

  s.cash += fee;
  s.currentActingEarnings += fee;
  s.fame = clamp(
    s.fame + ((mult > 2.5 ? 6 : 2) + Math.sqrt(params.budgetM) / (mult > 1 ? 2 : 5)) * (share + 0.2),
  );
  // Keep a real permanent gain from preparation & experience!
  const permGain = Math.max(2, Math.round(3 + Math.max(0, prepBonus / 5)));
  s.talent = clamp(s.talent + permGain);
  s.happiness = clamp(s.happiness + (mult > 2.5 ? 9 : -7));

  const credit: FilmCredit = {
    id: uid('cr'),
    title: params.title,
    kind: params.franchiseId != null ? 'Franchise' : 'Film',
    role: params.role,
    director: params.director,
    age: s.age,
    budget,
    boxOffice: gross,
    fee,
    critics: score,
    performance: perf,
    verdict,
    awards: [],
  };
  s.filmCredits.unshift(credit);

  addLog(
    s,
    `🎬 ${params.title} (${params.role}) made ${formatMoney(gross)} at the box office — ${verdict}! Critics: ${score}%. My fee: ${formatMoney(fee)}. (+${permGain} Talent)`,
    'film',
  );

  const popups: PopupRequest[] = [
    {
      id: uid('pop'),
      kicker: 'Box Office Release',
      title: params.title,
      tone: mult >= 2.5 ? 'good' : mult < 1.8 ? 'bad' : 'default',
      body: `Directed by ${params.director}\nRole: ${params.role}\nBudget: ${formatMoney(budget)}\nBox office: ${formatMoney(gross)} (${verdict})\nMy fee: ${formatMoney(fee)}\nPermanent skill gain: +${permGain} Talent`,
      meters: [
        { label: 'Box Office', value: clamp(mult * 25) },
        { label: 'Critics', value: score },
        { label: 'Performance', value: perf },
      ],
    },
  ];

  // Award nominations
  if (params.role !== 'Bit' && s.age >= 10 && perf >= 70) {
    const queueAward = (awardName: 'Golden Globe' | 'Oscar', baseOdds: number) => {
      popups.push({
        id: uid('pop'),
        kicker: 'Award Nomination',
        title: `${awardName} Nomination`,
        tone: 'award',
        body: `I was nominated for a ${awardName} for ${params.title}. How will I attend?`,
        buttons: [
          {
            label: 'Attend in person',
            variant: 'primary',
            onClick: () => {},
          },
        ],
      });
      // Resolve immediately as a tracked award outcome marker via engine helper in UI
      void baseOdds;
    };
    if (score >= 80) queueAward('Golden Globe', 0.4);
    if (score >= 86) queueAward('Oscar', 0.3);
  }

  return { credit, popups, mult };
}

export function pickSetScenePopup(s: CharacterState, onCommit: () => void): PopupRequest | null {
  if (!s.activeFilm) return null;
  const scene = pick(SET_SCENES);
  return {
    id: uid('pop'),
    kicker: `On Set · ${s.activeFilm.title}`,
    title: scene.title,
    body: scene.text,
    buttons: scene.choices.map((c) => ({
      label: c.label,
      variant: 'primary' as const,
      onClick: () => {
        if (!s.activeFilm) return;
        s.activeFilm.prep = clamp(s.activeFilm.prep + c.prep);
        s.activeFilm.castRel = clamp(s.activeFilm.castRel + c.castRel);
        addLog(s, `On set of ${s.activeFilm.title}: ${c.outcome}`, 'film');
        onCommit();
      },
    })),
  };
}

export function ensurePeers(s: CharacterState, role: 'Classmate' | 'Coworker' | 'Faculty', count: number) {
  const existing = s.people.filter((p) => p.role === role);
  if (existing.length >= count) return;
  const need = count - existing.length;
  for (let i = 0; i < need; i++) {
    const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
    if (role === 'Faculty') {
      const jobs = ['Class Teacher', 'Music Teacher', 'PE Teacher', 'Principal'];
      s.people.push(
        createNpc({
          name: `${g === 'F' ? 'Ms.' : 'Mr.'} ${pick(LAST_NAMES)}`,
          role: 'Faculty',
          gender: g,
          rel: rand(45, 82),
          fixedAge: rand(28, 62),
          jobTitle: jobs[(existing.length + i) % jobs.length],
          strictness: rand(20, 90),
        }),
      );
    } else {
      const hasSupervisor = s.people.some((p) => p.role === 'Coworker' && p.isSupervisor);
      const makeSupervisor = role === 'Coworker' && !hasSupervisor && i === 0;
      s.people.push(
        createNpc({
          name: `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`,
          role,
          gender: g,
          rel: rand(35, 68),
          ageOffset: role === 'Classmate' ? rand(-1, 1) : undefined,
          fixedAge: role === 'Coworker' ? Math.max(makeSupervisor ? 30 : 18, s.age + (makeSupervisor ? rand(4, 22) : rand(-8, 16))) : undefined,
          isSupervisor: makeSupervisor || undefined,
          strictness: makeSupervisor ? rand(25, 92) : undefined,
          jobTitle: makeSupervisor ? 'Supervisor' : undefined,
        }),
      );
    }
  }
}

export function buyAssetItem(
  s: CharacterState,
  catalogIdx: number,
  useMortgage = false,
): { ok: boolean; msg: string } {
  const item = ASSET_CATALOG[catalogIdx];
  if (!item) return { ok: false, msg: 'Item not found.' };
  if (s.age < 18 && item.price > 1_000) return { ok: false, msg: 'You need to be 18 to buy this.' };

  if (useMortgage && item.category === 'property') {
    const down = Math.round(item.price * 0.2);
    if (s.cash < down) return { ok: false, msg: `You need ${formatMoney(down)} for the 20% down payment.` };
    const remaining = item.price - down;
    const payment = Math.round(remaining / 20); // 20-year mortgage
    s.cash -= down;
    const asset: AssetItem = {
      id: uid('asset'),
      name: item.name,
      icon: item.icon,
      category: item.category,
      basePrice: item.price,
      currentValue: item.price,
      condition: 98,
      age: 0,
      mortgageRemaining: remaining,
      mortgagePayment: payment,
      annualRent: item.annualRent,
      maintenanceCost: item.maintenance,
    };
    s.assets.push(asset);
    s.happiness = clamp(s.happiness + 9);
    addLog(
      s,
      `I bought a ${item.name} with a ${formatMoney(down)} down payment (${formatMoney(payment)}/yr mortgage).`,
      'milestone',
    );
    return { ok: true, msg: `Purchased ${item.name} with a mortgage.` };
  }

  if (s.cash < item.price) return { ok: false, msg: `You need ${formatMoney(item.price)} in cash.` };
  s.cash -= item.price;
  s.assets.push({
    id: uid('asset'),
    name: item.name,
    icon: item.icon,
    category: item.category,
    basePrice: item.price,
    currentValue: item.price,
    condition: 100,
    age: 0,
    annualRent: item.annualRent,
    maintenanceCost: item.maintenance,
  });
  s.happiness = clamp(s.happiness + 8);
  addLog(s, `I bought a ${item.name} for ${formatMoney(item.price)}.`, 'milestone');
  return { ok: true, msg: `Bought ${item.name}.` };
}

export function createPet(
  kind: Pet['kind'],
  name?: string,
  opts?: { breed?: string; ownership?: 'Personal' | 'Family'; gender?: 'M' | 'F'; isExotic?: boolean },
): Pet {
  const def = {
    Dog: ['Biscuit', 'Milo', 'Barnaby', 'Pepper'],
    Cat: ['Mochi', 'Attila', 'Olive', 'Salem'],
    Rabbit: ['Pickle', 'Thumper', 'Maple'],
    Bird: ['Kiwi', 'Sunny', 'Echo'],
    Hamster: ['Nugget', 'Pip', 'Waffles'],
    Horse: ['Spirit', 'Apollo', 'Maverick', 'Willow'],
    Exotic: ['Rocco', 'Zazu', 'Fang', 'Saffron', 'Bandit'],
  }[kind];
  const breeds: Record<Pet['kind'], string[]> = {
    Dog: ['Golden Retriever', 'Corgi', 'French Bulldog', 'German Shepherd', 'Rescue Mutt'],
    Cat: ['Ragdoll', 'Orange Tabby', 'Tuxedo', 'Siamese', 'Maine Coon'],
    Rabbit: ['Holland Lop', 'Netherland Dwarf', 'Mini Rex'],
    Bird: ['Parakeet', 'Cockatiel', 'Macaw', 'Lovebird'],
    Hamster: ['Syrian', 'Roborovski', 'Dwarf Campbell'],
    Horse: ['Arabian', 'Thoroughbred', 'Quarter Horse', 'Mustang'],
    Exotic: ['Capuchin Monkey', 'Raccoon', 'Tiger Cub', 'Ball Python', 'Fennec Fox'],
  };
  const isExotic = opts?.isExotic ?? kind === 'Exotic';
  const craziness = isExotic
    ? rand(58, 92)
    : kind === 'Cat'
      ? rand(28, 70)
      : kind === 'Dog'
        ? rand(18, 55)
        : kind === 'Horse'
          ? rand(20, 58)
          : kind === 'Bird'
            ? rand(25, 65)
            : rand(12, 42);
  return {
    id: uid('pet'),
    name: name || pick(def),
    kind,
    age: rand(0, 2),
    happiness: rand(68, 95),
    health: rand(74, 98),
    smartness: rand(35, 85),
    craziness,
    rel: isExotic ? rand(30, 58) : rand(62, 90),
    gender: opts?.gender ?? (Math.random() < 0.5 ? 'F' : 'M'),
    breed: opts?.breed ?? pick(breeds[kind]),
    ownership: opts?.ownership ?? 'Personal',
    isExotic,
    sinceAge: 0,
  };
}

export function hasBeenUsed(s: CharacterState, key: string): boolean {
  return s.didThisYear[key] === s.age;
}

export function markUsed(s: CharacterState, key: string) {
  s.didThisYear[key] = s.age;
}
