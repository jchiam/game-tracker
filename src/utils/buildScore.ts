import type { HsrTrackedCharacter } from '../types';
import { rankTerm } from './rankTerm';
import { calculateRelicScore } from './relicScoring';

// Blend weights once Light Cone preferences exist. A missing relic score counts
// as 0 at its full weight; it never hands that weight to the cone.
const CONE_WEIGHT = 0.25;
const RELIC_WEIGHT = 0.75;

/** Cone term in [0, 1]: preference-rank match of the equipped Light Cone. */
export function coneTerm(char: HsrTrackedCharacter): number {
  return char.lightConeId ? rankTerm(char.lightConePreferences.indexOf(char.lightConeId)) : 0;
}

/**
 * Overall HSR build score in 0–100, or -1 for insufficient data: the relic
 * score (unchanged, see relicScoring) blended with the Light Cone
 * preference-rank term. An empty cone preference list is don't-care (relic
 * side alone); with cone preferences a -1 relic score counts as 0, so the
 * cone alone is worth at most 25; -1 only when both sides are inactive.
 * Cone level and superimposition are display-only and never affect the score.
 */
export function calculateBuildScore(char: HsrTrackedCharacter): number {
  const relicScore = calculateRelicScore(char);
  if (char.lightConePreferences.length === 0) return relicScore;
  return (CONE_WEIGHT * coneTerm(char) + RELIC_WEIGHT * (Math.max(relicScore, 0) / 100)) * 100;
}

export { getScoreGrade } from './scoring';
