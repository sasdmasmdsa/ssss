import { CharacterState } from './types';
import { clamp, rand } from './utils';

export type RelationshipTier = 'high' | 'medium' | 'low';

export interface ReactionOdds {
  tier: RelationshipTier;
  /** Probability (0-1) of a positive response to conversations, compliments, gifts */
  positiveChance: number;
  /** Probability (0-1) of a neutral / lukewarm response or mild disagreement */
  neutralChance: number;
  /** Probability (0-1) of rejecting compliments, conversations, or gifts */
  rejectChance: number;
  /** Probability (0-1) of an insult or heated argument */
  hostileChance: number;
  /** Probability (0-1) of escalating to physical assault */
  assaultChance: number;
  /** Weighted multiplier applied to positive social outcomes */
  positiveMultiplier: number;
  /** Weighted multiplier applied to hostile/negative social outcomes */
  hostileMultiplier: number;
}

/**
 * Exact Relationship Bar color thresholds (0–100):
 * - Green ('good'): 31–100 (Healthy / Positive standing)
 * - Orange ('warn'): 13–30 (Strained / Warning standing)
 * - Red ('bad'): 0–12 (Hostile / Critical standing)
 */
export function getRelationshipBarTone(relationshipValue: number): 'good' | 'warn' | 'bad' {
  const v = clamp(Math.round(relationshipValue));
  if (v >= 31) return 'good';
  if (v >= 13) return 'warn';
  return 'bad';
}

/**
 * Relationship-Weighted Reaction Tiers:
 * - High (60–100): High positive odds, near-zero unprovoked insults or assault.
 * - Medium (30–59): Balanced/neutral odds, moderate disagreements.
 * - Low (0–29): High rejection odds, elevated insults, arguments, or physical assault.
 */
export function getReactionOdds(relationshipValue: number): ReactionOdds {
  const v = clamp(Math.round(relationshipValue));
  if (v >= 60) {
    return {
      tier: 'high',
      positiveChance: 0.85,
      neutralChance: 0.12,
      rejectChance: 0.03,
      hostileChance: 0.01,
      assaultChance: 0.005,
      positiveMultiplier: 1.45,
      hostileMultiplier: 0.15,
    };
  }
  if (v >= 30) {
    return {
      tier: 'medium',
      positiveChance: 0.48,
      neutralChance: 0.3,
      rejectChance: 0.22,
      hostileChance: 0.12,
      assaultChance: 0.04,
      positiveMultiplier: 1.0,
      hostileMultiplier: 0.85,
    };
  }
  return {
    tier: 'low',
    positiveChance: 0.14,
    neutralChance: 0.16,
    rejectChance: 0.7,
    hostileChance: 0.48,
    assaultChance: 0.22,
    positiveMultiplier: 0.4,
    hostileMultiplier: 1.85,
  };
}

/**
 * Annual Relationship Decay Tick:
 * Every living NPC the player did not interact with this year loses 1–5 points (clamped at 0).
 * Also updates the devotedFamilyScore legacy counter for married male players with children.
 */
export function tickAnnualRelationshipDecay(s: CharacterState): void {
  s.people.forEach((p) => {
    if (p.role === 'Late') return;
    if (p.interactedThisYear) {
      p.rel = clamp(p.rel + rand(1, 3));
    } else {
      p.rel = clamp(p.rel - rand(1, 5));
    }
    p.actionCounts = {};
    p.interactedThisYear = false;
  });

  // Update Devoted Family Man counter (married male, cis or trans, with children & high standing)
  const spouse = s.people.find((p) => p.role === 'Partner' && p.married);
  const livingChildren = s.people.filter((p) => p.role === 'Child');
  if (s.gender === 'M' && spouse && livingChildren.length > 0) {
    const highSpouse = spouse.rel >= 75;
    const highKids = livingChildren.every((c) => c.rel >= 75);
    const highHappiness = s.happiness >= 65;
    if (highSpouse && highKids && highHappiness) {
      s.devotedFamilyScore = (s.devotedFamilyScore ?? 0) + 1;
    }
  }
}

/**
 * Evaluates end-of-life social legacy title counters (for summary screen display).
 */
export function evaluateLegacyRelationshipTitle(s: CharacterState): string | null {
  if ((s.biologicalChildrenCount ?? 0) >= 6) return 'High Fertility';
  if (s.gender === 'M' && (s.devotedFamilyScore ?? 0) >= 10) return 'Devoted Family Man';
  if ((s.moneyRequestsCount ?? 0) >= 12) return 'Freeloader / Mooch';
  return null;
}
