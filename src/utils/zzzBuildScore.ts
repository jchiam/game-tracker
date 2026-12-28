import type { ZzzTrackedAgent } from '../types';
import { calculateDiscScore } from './discScoring';

// Blend weights once W-Engine preferences exist. A missing disc score counts as
// 0 at its full weight; it never hands that weight to the engine.
const ENGINE_WEIGHT = 0.25;
const DISC_WEIGHT = 0.75;

// Fixed-step rank decay: #1 → 1.0, each rank down −0.25, floored so any
// listed engine stays strictly above off-build (0). Length-independent.
const RANK_STEP = 0.25;
const RANK_FLOOR = 0.25;

/** Engine term in [0, 1]: preference-rank match of the equipped W-Engine. */
function engineTerm(agent: ZzzTrackedAgent): number {
  if (!agent.wEngineId) return 0;
  const rank = agent.wEnginePreferences.indexOf(agent.wEngineId);
  if (rank === -1) return 0; // off-build
  return Math.max(1 - RANK_STEP * rank, RANK_FLOOR);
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
