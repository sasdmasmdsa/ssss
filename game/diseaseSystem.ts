import { addLog } from './engine';
import { CharacterState, Illness, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

export type DiseaseTier = 'mild' | 'bacterial' | 'chronic' | 'severe' | 'incurable';
export type DiseaseCategory = 'general' | 'sti' | 'contagion' | 'travel' | 'pediatric';

export interface DiseaseDef {
  name: string;
  emoji: string;
  tier: DiseaseTier;
  category?: DiseaseCategory;
  severity: number;
  drainMin: number;
  drainMax: number;
  minAge: number;
  maxAge: number;
  naturalRecovery: number;
  doctorCure: number; // 0 = hard-coded incurable at standard clinic
  canCauseInfertility?: boolean;
  fatalYears?: number; // guaranteed fatal complication window if uncured (e.g. Rabies/Ebola 1–3 yrs)
  requiresUnvaccinated?: boolean;
  passive?: boolean; // false if normally acquired via exposure trigger only
}

export const STILL_SICK_TAGLINES = [
  'Status: Still sick',
  'Treat me right',
  'No luck',
  'Onto the witch doctor...',
  'Time to experiment',
] as const;

const WITCH_DOCTOR_CONCOCTIONS = [
  'bat guano tea',
  'fermented toad slime',
  'crushed beetle powder',
  'boiled swamp moss',
  'mystery bone broth',
  'pickled snake oil',
  'dried salamander ash',
];

export const DISEASE_CATALOG: DiseaseDef[] = [
  // Mild acute bugs (drain 2–5%/yr, ~80–90% clear in 1 yr, ~85–90% doctor cure)
  { name: 'Common Cold', emoji: '🤧', tier: 'mild', severity: 3, drainMin: 2, drainMax: 4, minAge: 1, maxAge: 110, naturalRecovery: 0.88, doctorCure: 0.9 },
  { name: 'Flu', emoji: '🤒', tier: 'mild', severity: 4, drainMin: 2, drainMax: 5, minAge: 1, maxAge: 110, naturalRecovery: 0.84, doctorCure: 0.86 },
  { name: 'Sinusitis', emoji: '🤧', tier: 'mild', severity: 2, drainMin: 2, drainMax: 4, minAge: 3, maxAge: 110, naturalRecovery: 0.82, doctorCure: 0.88 },
  { name: 'Gastroenteritis', emoji: '🤢', tier: 'mild', severity: 3, drainMin: 2, drainMax: 5, minAge: 1, maxAge: 110, naturalRecovery: 0.86, doctorCure: 0.85 },
  { name: 'Salmonella', emoji: '🤢', tier: 'bacterial', severity: 6, drainMin: 5, drainMax: 9, minAge: 2, maxAge: 110, naturalRecovery: 0.45, doctorCure: 0.84, passive: false },
  { name: 'Pink Eye', emoji: '👁️', tier: 'mild', severity: 2, drainMin: 2, drainMax: 3, minAge: 2, maxAge: 16, naturalRecovery: 0.85, doctorCure: 0.92 },
  { name: 'Allergies', emoji: '🌼', tier: 'mild', severity: 2, drainMin: 2, drainMax: 3, minAge: 3, maxAge: 110, naturalRecovery: 0.72, doctorCure: 0.78 },
  { name: 'Sprained Ankle', emoji: '🩹', tier: 'mild', severity: 3, drainMin: 2, drainMax: 4, minAge: 4, maxAge: 95, naturalRecovery: 0.84, doctorCure: 0.88 },

  // Bacterial infections (drain 5–12%/yr, ~60–75% persist untreated, ~75–90% doctor cure)
  { name: 'Ear Infection', emoji: '👂', tier: 'bacterial', severity: 5, drainMin: 5, drainMax: 8, minAge: 1, maxAge: 14, naturalRecovery: 0.35, doctorCure: 0.88 },
  { name: 'Strep Throat', emoji: '🤒', tier: 'bacterial', severity: 6, drainMin: 5, drainMax: 9, minAge: 3, maxAge: 65, naturalRecovery: 0.32, doctorCure: 0.86 },
  { name: 'Tonsillitis', emoji: '🤒', tier: 'bacterial', severity: 5, drainMin: 5, drainMax: 8, minAge: 4, maxAge: 25, naturalRecovery: 0.34, doctorCure: 0.85 },
  { name: 'Bronchitis', emoji: '🫁', tier: 'bacterial', severity: 7, drainMin: 5, drainMax: 10, minAge: 4, maxAge: 110, naturalRecovery: 0.32, doctorCure: 0.8 },
  { name: 'Pneumonia', emoji: '🫁', tier: 'bacterial', severity: 10, drainMin: 7, drainMax: 12, minAge: 2, maxAge: 110, naturalRecovery: 0.25, doctorCure: 0.76 },
  { name: 'Burnout', emoji: '😩', tier: 'bacterial', severity: 5, drainMin: 4, drainMax: 7, minAge: 20, maxAge: 72, naturalRecovery: 0.35, doctorCure: 0.75 },

  // Preventable pediatric diseases (unlocked ONLY if parents were anti-vaxxers!)
  { name: 'Whooping Cough', emoji: '🤧', tier: 'bacterial', category: 'pediatric', severity: 8, drainMin: 6, drainMax: 11, minAge: 2, maxAge: 14, naturalRecovery: 0.25, doctorCure: 0.76, requiresUnvaccinated: true },
  { name: 'Measles', emoji: '🤒', tier: 'bacterial', category: 'pediatric', severity: 9, drainMin: 7, drainMax: 12, minAge: 2, maxAge: 14, naturalRecovery: 0.28, doctorCure: 0.75, requiresUnvaccinated: true },
  { name: 'Mumps', emoji: '🤒', tier: 'bacterial', category: 'pediatric', severity: 7, drainMin: 5, drainMax: 10, minAge: 2, maxAge: 14, naturalRecovery: 0.3, doctorCure: 0.78, requiresUnvaccinated: true },
  { name: 'Rubella', emoji: '🤒', tier: 'bacterial', category: 'pediatric', severity: 7, drainMin: 5, drainMax: 10, minAge: 2, maxAge: 14, naturalRecovery: 0.32, doctorCure: 0.8, requiresUnvaccinated: true },

  // STIs — Curable (Chlamydia, Gonorrhea, Syphilis) & Incurable (HIV, Genital Herpes, Hepatitis B)
  { name: 'Chlamydia', emoji: '🦠', tier: 'bacterial', category: 'sti', severity: 6, drainMin: 5, drainMax: 10, minAge: 16, maxAge: 85, naturalRecovery: 0.26, doctorCure: 0.82, canCauseInfertility: true, passive: false },
  { name: 'Gonorrhea', emoji: '🦠', tier: 'bacterial', category: 'sti', severity: 7, drainMin: 6, drainMax: 11, minAge: 16, maxAge: 85, naturalRecovery: 0.25, doctorCure: 0.84, canCauseInfertility: true, passive: false },
  { name: 'Syphilis', emoji: '🦠', tier: 'bacterial', category: 'sti', severity: 9, drainMin: 6, drainMax: 12, minAge: 16, maxAge: 85, naturalRecovery: 0.25, doctorCure: 0.78, canCauseInfertility: true, passive: false },
  { name: 'Genital Herpes', emoji: '🦠', tier: 'incurable', category: 'sti', severity: 6, drainMin: 5, drainMax: 9, minAge: 16, maxAge: 85, naturalRecovery: 0, doctorCure: 0, passive: false },
  { name: 'Hepatitis B', emoji: '🦠', tier: 'incurable', category: 'sti', severity: 10, drainMin: 8, drainMax: 15, minAge: 16, maxAge: 85, naturalRecovery: 0, doctorCure: 0, passive: false },
  { name: 'HIV', emoji: '🦠', tier: 'incurable', category: 'sti', severity: 18, drainMin: 15, drainMax: 24, minAge: 16, maxAge: 85, naturalRecovery: 0, doctorCure: 0, passive: false },

  // Travel / High-Risk Contagions
  { name: 'Malaria', emoji: '🦟', tier: 'severe', category: 'travel', severity: 14, drainMin: 12, drainMax: 22, minAge: 5, maxAge: 100, naturalRecovery: 0.08, doctorCure: 0.34, passive: false },
  { name: 'Zika', emoji: '🦟', tier: 'bacterial', category: 'travel', severity: 6, drainMin: 5, drainMax: 9, minAge: 5, maxAge: 100, naturalRecovery: 0.4, doctorCure: 0.76, passive: false },
  { name: 'Cholera', emoji: '💧', tier: 'severe', category: 'travel', severity: 15, drainMin: 14, drainMax: 24, minAge: 5, maxAge: 100, naturalRecovery: 0.12, doctorCure: 0.35, passive: false },

  // Rare / Lethal Contagions
  { name: 'Bubonic Plague', emoji: '🐀', tier: 'severe', category: 'contagion', severity: 24, drainMin: 18, drainMax: 32, minAge: 5, maxAge: 100, naturalRecovery: 0.02, doctorCure: 0.25, fatalYears: 3 },
  { name: 'Ebola', emoji: '☣️', tier: 'incurable', category: 'contagion', severity: 32, drainMin: 24, drainMax: 40, minAge: 5, maxAge: 100, naturalRecovery: 0, doctorCure: 0, fatalYears: 3 },
  { name: 'Rabies', emoji: '🦇', tier: 'incurable', category: 'contagion', severity: 34, drainMin: 26, drainMax: 40, minAge: 5, maxAge: 100, naturalRecovery: 0, doctorCure: 0, fatalYears: 3 },

  // Chronic conditions
  { name: 'Asthma', emoji: '🫁', tier: 'chronic', severity: 4, drainMin: 3, drainMax: 6, minAge: 3, maxAge: 95, naturalRecovery: 0.04, doctorCure: 0.24 },
  { name: 'High Blood Pressure', emoji: '❤️', tier: 'chronic', severity: 6, drainMin: 4, drainMax: 8, minAge: 25, maxAge: 110, naturalRecovery: 0.03, doctorCure: 0.3 },
  { name: 'Migraines', emoji: '🤕', tier: 'chronic', severity: 3, drainMin: 2, drainMax: 5, minAge: 14, maxAge: 90, naturalRecovery: 0.08, doctorCure: 0.35 },
  { name: 'Depression', emoji: '😔', tier: 'chronic', severity: 5, drainMin: 4, drainMax: 8, minAge: 15, maxAge: 110, naturalRecovery: 0.08, doctorCure: 0.35 },
  { name: 'Arthritis', emoji: '🦴', tier: 'chronic', severity: 4, drainMin: 3, drainMax: 6, minAge: 45, maxAge: 110, naturalRecovery: 0.02, doctorCure: 0.2 },
  { name: 'Diabetes', emoji: '🩸', tier: 'chronic', severity: 6, drainMin: 5, drainMax: 9, minAge: 18, maxAge: 110, naturalRecovery: 0.01, doctorCure: 0.15 },
  { name: 'Cataracts', emoji: '👁️', tier: 'chronic', severity: 3, drainMin: 2, drainMax: 4, minAge: 55, maxAge: 110, naturalRecovery: 0, doctorCure: 0.55 },
  { name: 'Epilepsy', emoji: '⚡', tier: 'chronic', severity: 6, drainMin: 4, drainMax: 8, minAge: 6, maxAge: 95, naturalRecovery: 0.02, doctorCure: 0.2 },

  // Severe / potentially fatal (15–40% drain/yr, 15–35% doctor cure)
  { name: 'Cancer', emoji: '🎗️', tier: 'severe', severity: 22, drainMin: 15, drainMax: 30, minAge: 16, maxAge: 110, naturalRecovery: 0.01, doctorCure: 0.22 },
  { name: 'Heart Disease', emoji: '💔', tier: 'severe', severity: 20, drainMin: 15, drainMax: 26, minAge: 45, maxAge: 110, naturalRecovery: 0.01, doctorCure: 0.2 },
  { name: 'Stroke', emoji: '🧠', tier: 'severe', severity: 24, drainMin: 16, drainMax: 30, minAge: 50, maxAge: 110, naturalRecovery: 0.01, doctorCure: 0.24 },
  { name: 'Kidney Disease', emoji: '🩺', tier: 'severe', severity: 18, drainMin: 15, drainMax: 25, minAge: 35, maxAge: 110, naturalRecovery: 0.015, doctorCure: 0.25 },
  { name: 'Leukemia', emoji: '🎗️', tier: 'severe', severity: 24, drainMin: 16, drainMax: 32, minAge: 6, maxAge: 90, naturalRecovery: 0.01, doctorCure: 0.24 },

  // Hard-coded incurable via standard doctor (Witch Doctor / rare prayer only)
  { name: 'Sickle Cell Disease', emoji: '🩸', tier: 'incurable', severity: 10, drainMin: 6, drainMax: 12, minAge: 1, maxAge: 80, naturalRecovery: 0, doctorCure: 0 },
  { name: 'Dementia', emoji: '🧠', tier: 'incurable', severity: 9, drainMin: 6, drainMax: 12, minAge: 65, maxAge: 110, naturalRecovery: 0, doctorCure: 0 },
  { name: 'Alzheimer’s Disease', emoji: '🧠', tier: 'incurable', severity: 11, drainMin: 8, drainMax: 14, minAge: 65, maxAge: 110, naturalRecovery: 0, doctorCure: 0 },
  { name: 'Huntington’s Disease', emoji: '🧬', tier: 'incurable', severity: 12, drainMin: 9, drainMax: 15, minAge: 30, maxAge: 75, naturalRecovery: 0, doctorCure: 0 },
];

const UNIVERSAL_HEALTHCARE_COUNTRIES = new Set([
  'United Kingdom',
  'Canada',
  'France',
  'Ireland',
  'Spain',
  'Japan',
  'Australia',
]);

// Subtle sanitation/public-health multiplier for passive annual illness rolls
const COUNTRY_SANITATION_RISK: Record<string, number> = {
  Japan: 0.85,
  Canada: 0.9,
  Australia: 0.92,
  France: 0.95,
  Ireland: 0.95,
  Spain: 0.98,
  'United Kingdom': 0.98,
  'United States': 1.0,
};

export function getDoctorVisitCost(s: CharacterState): number {
  if (s.age < 18 || UNIVERSAL_HEALTHCARE_COUNTRIES.has(s.country)) return 0;
  return 150;
}

export function getDiseaseDef(name: string): DiseaseDef | undefined {
  return DISEASE_CATALOG.find((d) => d.name.toLowerCase() === name.toLowerCase());
}

export function getDiseaseMeta(illness: Illness): {
  emoji: string;
  tier: DiseaseTier;
  category?: DiseaseCategory;
  naturalRecovery: number;
  doctorCure: number;
  drainMin: number;
  drainMax: number;
  canCauseInfertility?: boolean;
  fatalYears?: number;
} {
  const exact = getDiseaseDef(illness.name);
  if (exact) {
    return {
      emoji: exact.emoji,
      tier: exact.tier,
      category: exact.category,
      naturalRecovery: exact.naturalRecovery,
      doctorCure: exact.doctorCure,
      drainMin: exact.drainMin,
      drainMax: exact.drainMax,
      canCauseInfertility: exact.canCauseInfertility,
      fatalYears: exact.fatalYears,
    };
  }
  if (/addiction/i.test(illness.name)) {
    return { emoji: '💊', tier: 'chronic', naturalRecovery: 0.08, doctorCure: 0.45, drainMin: 3, drainMax: 6 };
  }
  if (/chicken pox/i.test(illness.name)) {
    return { emoji: '🤒', tier: 'mild', naturalRecovery: 0.85, doctorCure: 0.9, drainMin: 2, drainMax: 5 };
  }
  return { emoji: '🤒', tier: 'bacterial', naturalRecovery: 0.25, doctorCure: 0.78, drainMin: 5, drainMax: 10 };
}

export function recordCuredIllness(s: CharacterState, name: string): void {
  if (!s.formerlySuffered) s.formerlySuffered = [];
  if (!s.formerlySuffered.some((x) => x.toLowerCase() === name.toLowerCase())) {
    s.formerlySuffered.push(name);
  }
}

export function buildCuredPopup(names: string[], extraNote?: string): PopupRequest {
  const list = names.join(', ');
  return {
    id: uid('dis_cure'),
    kicker: 'Cured',
    title: '🕊️ Cured',
    tone: 'good',
    body: `You are no longer suffering from ${list}.${extraNote ? `\n\n${extraNote}` : ''}`,
    dismissLabel: 'OK',
  };
}

/**
 * Direct exposure trigger (Stage 2: "You are suffering from [Disease Name].").
 * Returns a popup if contracted, or null if already suffering from that illness.
 */
export function contractDirectIllness(s: CharacterState, diseaseName: string): PopupRequest | null {
  const def = getDiseaseDef(diseaseName);
  if (!def) return null;
  if (s.illnesses.some((x) => x.name.toLowerCase() === def.name.toLowerCase())) return null;

  s.illnesses.push({ name: def.name, severity: def.severity, yearsActive: 0 });
  const impact = def.tier === 'incurable' || def.tier === 'severe' ? rand(10, 18) : rand(4, 9);
  s.happiness = clamp(s.happiness - impact);
  addLog(s, `I am suffering from ${def.name}.`, 'bad');

  return {
    id: uid('dis_exp'),
    kicker: 'Illness',
    title: `${def.emoji} ${def.name}`,
    tone: 'bad',
    body: `You are suffering from ${def.name}.`,
    dismissLabel: 'OK',
  };
}

/**
 * Unprotected hookup contagion roll:
 * ~15–25% curable STI (Chlamydia, Gonorrhea, Syphilis)
 * ~1–3% incurable STI (HIV, Genital Herpes, Hepatitis B)
 */
export function rollStiExposure(s: CharacterState): PopupRequest | null {
  const roll = Math.random();
  if (roll < 0.025) {
    const pool = ['HIV', 'Genital Herpes', 'Hepatitis B'].filter(
      (n) => !s.illnesses.some((x) => x.name === n),
    );
    if (pool.length) return contractDirectIllness(s, pick(pool));
  } else if (roll < 0.22) {
    const pool = ['Chlamydia', 'Gonorrhea', 'Syphilis'].filter(
      (n) => !s.illnesses.some((x) => x.name === n),
    );
    if (pool.length) return contractDirectIllness(s, pick(pool));
  }
  return null;
}

/**
 * Wild animal bite / exotic black-market pet encounter:
 * ~5–15% chance of Rabies or Bubonic Plague.
 */
export function rollAnimalExposure(s: CharacterState, odds = 0.1): PopupRequest | null {
  if (Math.random() < odds) {
    const name = Math.random() < 0.65 ? 'Rabies' : 'Bubonic Plague';
    return contractDirectIllness(s, name);
  }
  return null;
}

/**
 * High-risk travel / vacation exposure:
 * Rolls Malaria, Zika, Cholera, Ebola (rare), or Salmonella.
 */
export function rollTravelExposure(s: CharacterState): PopupRequest | null {
  const roll = Math.random();
  if (roll < 0.008) return contractDirectIllness(s, 'Ebola');
  if (roll < 0.055) return contractDirectIllness(s, pick(['Malaria', 'Zika', 'Cholera']));
  if (roll < 0.095) return contractDirectIllness(s, 'Salmonella');
  return null;
}

/**
 * Bad food exposure helper.
 */
export function rollFoodPoisoningExposure(s: CharacterState, odds = 0.25): PopupRequest | null {
  if (Math.random() < odds) return contractDirectIllness(s, 'Salmonella');
  return null;
}

/**
 * Stages 2 & 3 (Persistence / Natural Recovery / Fatal Complications)
 * for illnesses the player ALREADY had before this year.
 * Must run BEFORE rollYearlyDiseases so new diagnoses don't instantly vanish.
 */
export function tickExistingIllnesses(s: CharacterState): PopupRequest[] {
  const popups: PopupRequest[] = [];
  const remaining: Illness[] = [];

  for (const ill of s.illnesses) {
    const meta = getDiseaseMeta(ill);
    const years = (ill.yearsActive ?? 0) + 1;
    const karmaHealthBonus =
      meta.tier === 'incurable'
        ? 0
        : (s.health >= 70 ? 0.04 : 0) + (s.karma >= 70 ? 0.02 : 0);
    const recovered = meta.naturalRecovery > 0 && Math.random() < meta.naturalRecovery + karmaHealthBonus;

    if (recovered) {
      recordCuredIllness(s, ill.name);
      s.happiness = clamp(s.happiness + (meta.tier === 'severe' ? 18 : 6));
      addLog(s, `I was cured of ${ill.name}.`, 'milestone');
      popups.push(buildCuredPopup([ill.name]));
      continue;
    }

    const updated: Illness = { ...ill, yearsActive: years };
    remaining.push(updated);

    // Annual health drain matching severity tier
    const drain = rand(meta.drainMin, meta.drainMax);
    s.health = clamp(s.health - drain);

    if (meta.tier === 'chronic' || meta.tier === 'severe' || meta.tier === 'incurable') {
      s.happiness = clamp(s.happiness - rand(2, 6));
    }

    // Untreated curable STIs can cause infertility
    if (meta.canCauseInfertility && !s.infertile && years >= 1 && Math.random() < 0.14) {
      s.infertile = true;
      addLog(s, `Complications from untreated ${ill.name} left me infertile.`, 'bad');
    }

    // Fatal complication check for critical / lethal illnesses
    if (meta.fatalYears != null) {
      const lethalOdds = years >= meta.fatalYears ? 1 : years === 2 ? 0.48 : 0.16;
      if (Math.random() < lethalOdds) {
        s.health = 0;
        s.deathCause = `Complications from ${ill.name.toLowerCase()}`;
        addLog(s, `I continue to suffer from ${ill.name}.`, 'bad');
        continue;
      }
    } else if (meta.tier === 'severe' && Math.random() < 0.07 + (years >= 3 ? 0.06 : 0)) {
      s.health = 0;
      s.deathCause = `Complications from ${ill.name.toLowerCase()}`;
      addLog(s, `I continue to suffer from ${ill.name}.`, 'bad');
      continue;
    } else if (ill.name === 'HIV' && years >= 4 && Math.random() < 0.06) {
      s.health = 0;
      s.deathCause = 'Complications from HIV';
      addLog(s, `I continue to suffer from ${ill.name}.`, 'bad');
      continue;
    }

    addLog(s, `I continue to suffer from ${ill.name}.`, 'bad');

    // Surface a persistence popup for severe, incurable, or lethal illnesses (using exact table tagline)
    if (meta.tier === 'severe' || meta.tier === 'incurable') {
      popups.push({
        id: uid('dis_cont'),
        kicker: 'Still Sick',
        title: `${meta.emoji} ${ill.name}`,
        tone: 'bad',
        body: `You continue to suffer from ${ill.name}.`,
        dismissLabel: meta.doctorCure === 0 ? 'Onto the witch doctor...' : pick([...STILL_SICK_TAGLINES]),
      });
    }
  }

  s.illnesses = remaining;
  return popups;
}

/**
 * Stage 1 (Passive Annual Diagnosis): weighted by Health, Age, Country sanitation/healthcare, and Karma.
 */
export function rollYearlyDiseases(s: CharacterState): PopupRequest[] {
  const popups: PopupRequest[] = [];
  const isUnvax = !!s.seenEvents?.includes('unvaccinated_antivax');
  const lowHealth = s.health < 40;
  const lowKarma = s.karma < 35;
  const countryRisk = COUNTRY_SANITATION_RISK[s.country] ?? 1.0;

  const tryDiagnose = (def: DiseaseDef) => {
    if (s.illnesses.some((x) => x.name === def.name)) return;
    s.illnesses.push({ name: def.name, severity: def.severity, yearsActive: 0 });
    addLog(s, `I have been diagnosed with ${def.name}.`, 'bad');

    if (def.tier === 'severe' || def.tier === 'incurable') {
      s.happiness = clamp(s.happiness - rand(12, 22));
      popups.push({
        id: uid('dis_dx'),
        kicker: 'Diagnosis',
        title: `${def.emoji} ${def.name}`,
        tone: 'bad',
        body: `You have been diagnosed with ${def.name}.`,
        dismissLabel: 'OK',
      });
    } else if (def.tier === 'chronic' || def.requiresUnvaccinated) {
      s.happiness = clamp(s.happiness - rand(6, 12));
      popups.push({
        id: uid('dis_dx'),
        kicker: 'Diagnosis',
        title: `${def.emoji} ${def.name}`,
        tone: 'bad',
        body: `You have been diagnosed with ${def.name}.`,
        dismissLabel: 'OK',
      });
    }
  };

  // Preventable pediatric bug if parents refused vaccines
  if (isUnvax && s.age >= 2 && s.age <= 14 && Math.random() < 0.14 * countryRisk) {
    const pool = DISEASE_CATALOG.filter(
      (d) => d.requiresUnvaccinated && s.age >= d.minAge && s.age <= d.maxAge,
    );
    if (pool.length) tryDiagnose(pick(pool));
  }

  // Mild infectious / acute bug (~15–25% per year, higher if low health)
  const mildOdds = (lowHealth ? 0.25 : 0.18) * countryRisk;
  if (Math.random() < mildOdds) {
    const pool = DISEASE_CATALOG.filter(
      (d) =>
        (d.tier === 'mild' || d.tier === 'bacterial') &&
        d.passive !== false &&
        !d.requiresUnvaccinated &&
        s.age >= d.minAge &&
        s.age <= d.maxAge &&
        !s.illnesses.some((x) => x.name === d.name),
    );
    if (pool.length) tryDiagnose(pick(pool));
  }

  // Moderate / chronic illness (~3.5%/yr, higher at low health or 55+)
  if (Math.random() < (lowHealth || s.age >= 55 ? 0.065 : 0.035) * countryRisk) {
    const pool = DISEASE_CATALOG.filter(
      (d) =>
        d.tier === 'chronic' &&
        d.passive !== false &&
        s.age >= d.minAge &&
        s.age <= d.maxAge &&
        !s.illnesses.some((x) => x.name === d.name),
    );
    if (pool.length) tryDiagnose(pick(pool));
  }

  // Rare / lethal natural contagions (Rabies, Ebola, Bubonic Plague: ~0.1–0.5%/yr naturally)
  if (s.age >= 5 && Math.random() < (lowKarma ? 0.004 : 0.002) * countryRisk) {
    const rarePool = DISEASE_CATALOG.filter(
      (d) =>
        d.category === 'contagion' &&
        s.age >= d.minAge &&
        s.age <= d.maxAge &&
        !s.illnesses.some((x) => x.name === d.name),
    );
    if (rarePool.length) tryDiagnose(pick(rarePool));
  }

  // Severe / incurable (~0.8%/yr under 45, ~1.5% 45–64, ~4.2%/yr 65+, nudged by low karma)
  const severeOdds =
    ((s.age >= 65 ? 0.042 : s.age >= 45 ? 0.015 : 0.008) + (lowKarma ? 0.008 : 0)) * countryRisk;
  if (Math.random() < severeOdds) {
    const pool = DISEASE_CATALOG.filter(
      (d) =>
        (d.tier === 'severe' || d.tier === 'incurable') &&
        d.passive !== false &&
        d.category !== 'contagion' &&
        s.age >= d.minAge &&
        s.age <= d.maxAge &&
        !s.illnesses.some((x) => x.name === d.name),
    );
    if (pool.length) tryDiagnose(pick(pool));
  }

  return popups;
}

/**
 * Resolves a standard Doctor visit (per-illness cure rolls; 0% for hard-coded incurable illnesses!).
 */
export function resolveDoctorVisit(s: CharacterState): {
  cured: string[];
  stillSick: string[];
  hasIncurable: boolean;
  kicker: string;
  title: string;
  body: string;
  buttonLabel: string;
  tone: 'good' | 'bad' | 'default';
} {
  if (!s.illnesses.length) {
    return {
      cured: [],
      stillSick: [],
      hasIncurable: false,
      kicker: 'Doctor Visit',
      title: 'Clean Bill of Health',
      body: 'You’re feeling healthy and strong! No active conditions found.',
      buttonLabel: 'OK',
      tone: 'good',
    };
  }

  const cured: string[] = [];
  const stillSick: string[] = [];
  let hasIncurable = false;

  for (const ill of s.illnesses) {
    const meta = getDiseaseMeta(ill);
    if (meta.doctorCure === 0) {
      hasIncurable = true;
      stillSick.push(ill.name);
      continue;
    }
    const bonus = (s.health > 70 ? 0.06 : 0) + (s.karma >= 65 ? 0.04 : 0);
    if (Math.random() < clamp(meta.doctorCure + bonus, 0, 0.95)) {
      cured.push(ill.name);
    } else {
      stillSick.push(ill.name);
    }
  }

  if (cured.length && !stillSick.length) {
    return {
      cured,
      stillSick,
      hasIncurable: false,
      kicker: 'Cured',
      title: '🕊️ Cured',
      body: `You are no longer suffering from ${cured.join(', ')}.`,
      buttonLabel: 'OK',
      tone: 'good',
    };
  }

  const failLabel = hasIncurable
    ? 'Onto the witch doctor...'
    : pick([...STILL_SICK_TAGLINES]);

  if (cured.length && stillSick.length) {
    return {
      cured,
      stillSick,
      hasIncurable,
      kicker: 'Status: Still sick',
      title: 'Partial Recovery',
      body: `You are no longer suffering from ${cured.join(', ')}.\n\nYou continue to suffer from ${stillSick.join(', ')}.`,
      buttonLabel: failLabel,
      tone: 'default',
    };
  }

  const first = getDiseaseMeta(s.illnesses.find((x) => x.name === stillSick[0]) ?? s.illnesses[0]);
  return {
    cured,
    stillSick,
    hasIncurable,
    kicker: hasIncurable ? 'No Known Cure' : 'Status: Still sick',
    title: `${first.emoji} ${stillSick[0]}`,
    body: `You continue to suffer from ${stillSick.join(', ')}.${
      hasIncurable ? '\n\nModern medicine has no cure for this condition.' : ''
    }`,
    buttonLabel: failLabel,
    tone: 'bad',
  };
}

/**
 * Resolves a Witch Doctor hail-mary visit matching spec odds:
 * - ~3% (1–4%) Miracle Cure — wipes even HIV, Herpes, Rabies, Ebola, Cancer!
 * - ~16% (12–20%) Toxic Backfire — drops Health 30–80% (can be fatal!)
 * - ~81% (75–85%) No Effect — bizarre concoction, tagline "No luck" / "Time to experiment"
 */
export function resolveWitchDoctorVisit(s: CharacterState): {
  cured: string[];
  harmed: boolean;
  dmg: number;
  kicker: string;
  title: string;
  body: string;
  buttonLabel: string;
  tone: 'good' | 'bad' | 'default';
} {
  const concoction = pick(WITCH_DOCTOR_CONCOCTIONS);
  const roll = Math.random();

  if (s.illnesses.length && roll < 0.03) {
    const target = pick(s.illnesses);
    return {
      cured: [target.name],
      harmed: false,
      dmg: 0,
      kicker: 'Miracle Cure',
      title: '🕊️ Cured',
      body: `After drinking ${concoction}, something miraculous happened!\n\nYou are no longer suffering from ${target.name}.`,
      buttonLabel: 'OK',
      tone: 'good',
    };
  }

  if (roll < 0.19) {
    const dmg = rand(30, 80);
    return {
      cured: [],
      harmed: true,
      dmg,
      kicker: 'Toxic Backfire',
      title: '☠️ Poisoned!',
      body: `The Witch Doctor forced you to drink ${concoction}. It violently poisoned your system (-${dmg} Health)!`,
      buttonLabel: 'Oh no...',
      tone: 'bad',
    };
  }

  return {
    cured: [],
    harmed: false,
    dmg: 0,
    kicker: 'No luck',
    title: s.illnesses.length ? `🤒 ${s.illnesses[0].name}` : 'No Effect',
    body: s.illnesses.length
      ? `You swallowed ${concoction}, but nothing happened.\n\nYou continue to suffer from ${s.illnesses.map((i) => i.name).join(', ')}.`
      : `You swallowed ${concoction} and felt nothing. The Witch Doctor charged you anyway.`,
    buttonLabel: pick(['No luck', 'Time to experiment', 'Status: Still sick']),
    tone: 'bad',
  };
}
