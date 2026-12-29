// Fixed-step rank decay: #1 → 1.0, each rank down −0.25, floored so any
// listed item stays strictly above off-build (0). Length-independent.
const RANK_STEP = 0.25;
const RANK_FLOOR = 0.25;

/**
 * Preference-rank match in [0, 1] for a 0-based rank in a preference list.
 * A negative rank (`indexOf` found nothing: off-build or nothing equipped) is 0.
 */
export function rankTerm(rank: number): number {
  return rank < 0 ? 0 : Math.max(1 - RANK_STEP * rank, RANK_FLOOR);
}
