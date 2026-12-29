import type { ZzzTrackedAgent } from '../types';
import { calculateDiscScore } from './discScoring';
import { rankTerm } from './rankTerm';

// Blend weights once W-Engine preferences exist. A missing disc score counts as
// 0 at its full weight; it never hands that weight to the engine.
const ENGINE_WEIGHT = 0.25;
const DISC_WEIGHT = 0.75;

/** Engine term in [0, 1]: preference-rank match of the equipped W-Engine. */
export function engineTerm(agent: ZzzTrackedAgent): number {
  return agent.wEngineId ? rankTerm(agent.wEnginePreferences.indexOf(agent.wEngineId)) : 0;
}

/**
 * Overall ZZZ build score in 0–100, or -1 for insufficient data: the disc
 * score (unchanged, see discScoring) blended with the W-Engine
 * preference-rank term. An empty engine preference list is don't-care (disc
 * side alone); with engine preferences a -1 disc score counts as 0, so the
 * engine alone is worth at most 25; -1 only when both sides are inactive.
 * Engine level and Phase are display-only and never affect the score.
 */
export function calculateZzzBuildScore(agent: ZzzTrackedAgent): number {
  const discScore = calculateDiscScore(agent);
  if (agent.wEnginePreferences.length === 0) return discScore;
  return (ENGINE_WEIGHT * engineTerm(agent) + DISC_WEIGHT * (Math.max(discScore, 0) / 100)) * 100;
}

export { getScoreGrade } from './scoring';
