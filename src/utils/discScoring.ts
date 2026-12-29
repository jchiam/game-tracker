import type { ZzzDiscBuildPreferences, ZzzTrackedAgent } from '../types';
import {
  ZZZ_DISC_FIXED_MAINS,
  ZZZ_DISC_SLOTS,
  ZZZ_DISC_SUB_STATS,
  ZZZ_VARIABLE_MAIN_SLOTS,
  type ZzzDiscSlot,
} from '../data/zenless-zone-zero/discs';
import { defineGear, makeStatMatcher, type StatShape } from './scoring';

// Within the set term: the 4-piece suit pick vs the 2-piece suit pick.
const SUIT4_SUBWEIGHT = 0.67;
const SUIT2_SUBWEIGHT = 0.33;

// ZZZ stat-id vocabulary (display strings) → normalized shape. Only the
// partial-match participants are mapped; everything else (element DMG bonuses,
// Impact, Energy Regen, Anomaly Mastery, PEN Ratio-only mains) falls back to
// an identity shape so non-participants can only exact-match.
const ZZZ_STAT_SHAPES: Record<string, StatShape> = {
  HP: { base: 'hp', isPercent: false },
  'HP%': { base: 'hp', isPercent: true },
  ATK: { base: 'atk', isPercent: false },
  'ATK%': { base: 'atk', isPercent: true },
  DEF: { base: 'def', isPercent: false },
  'DEF%': { base: 'def', isPercent: true },
  PEN: { base: 'pen', isPercent: false },
  'PEN Ratio': { base: 'pen', isPercent: true },
  'CRIT Rate': { base: 'crit-rate', isPercent: false },
  'CRIT DMG': { base: 'crit-mult', isPercent: false },
};

const matcher = makeStatMatcher(ZZZ_STAT_SHAPES);
export const { getStatMatchScore } = matcher;

/**
 * Graded suit composition: pieces matching the 4pc pick over /4, pieces
 * matching the 2pc pick over /2. When both picks are the same suit, pieces
 * beyond the first four spill into the 2pc count instead of double-counting —
 * six pieces of one targeted suit score a full set term.
 */
function suitTerm(agent: ZzzTrackedAgent): number {
  const { discSuit4Id, discSuit2Id } = agent.buildPreferences;
  const countFor = (suitId: string | null | undefined) => {
    if (!suitId) return 0;
    let count = 0;
    for (const slot of ZZZ_DISC_SLOTS) {
      if (agent.discs[slot]?.suitId === suitId) count++;
    }
    return count;
  };

  const count4 = discSuit4Id ? Math.min(countFor(discSuit4Id), 4) : 0;
  let count2: number;
  if (!discSuit2Id) {
    count2 = 0;
  } else if (discSuit2Id === discSuit4Id) {
    count2 = Math.min(Math.max(countFor(discSuit2Id) - 4, 0), 2);
  } else {
    count2 = Math.min(countFor(discSuit2Id), 2);
  }

  return (count4 / 4) * SUIT4_SUBWEIGHT + (count2 / 2) * SUIT2_SUBWEIGHT;
}

/**
 * Whether any Drive Disc Target Build preference is set. Shared by the scorer's
 * insufficient-data sentinel and the completion "No target" marker.
 */
export function hasDiscPreferences(bp: ZzzDiscBuildPreferences): boolean {
  return (
    bp.discSuit4Id != null ||
    bp.discSuit2Id != null ||
    bp.subStats.length > 0 ||
    ZZZ_VARIABLE_MAIN_SLOTS.some((s) => bp.mainStats[s].length > 0)
  );
}

/**
 * Overall Drive Disc match score for an agent, in 0–100, or -1 for
 * insufficient data. Three unified terms via the shared scoring core:
 *   set  0.35 — suit composition: 4pc pick (graded /4) + 2pc pick (graded /2)
 *   main 0.30 — per-slot main match averaged over all six slots
 *               (slots 1–3 fixed = 1.0; empty chain on an occupied slot = don't-care 1.0)
 *   sub  0.35 — per-slot sub match normalized by the achievable sum (best legal disc,
 *               main-excluded pool, top 4), averaged over all six slots
 */
const discGear = defineGear<ZzzTrackedAgent, ZzzDiscSlot>({
  matcher,
  subPool: ZZZ_DISC_SUB_STATS,
  hasTarget: (agent) => hasDiscPreferences(agent.buildPreferences),
  slots: (agent) =>
    ZZZ_DISC_SLOTS.map((slot) => {
      const disc = agent.discs[slot];
      return {
        id: slot,
        piece: disc && {
          setId: disc.suitId,
          mains: disc.mainStat ? [disc.mainStat] : [],
          subStats: disc.subStats,
        },
        ...(slot === 1 || slot === 2 || slot === 3
          ? { mainChain: null, fixedMains: [ZZZ_DISC_FIXED_MAINS[slot]] }
          : { mainChain: agent.buildPreferences.mainStats[slot] }),
      };
    }),
  subChain: (agent) => agent.buildPreferences.subStats,
  setTerm: suitTerm,
  // The same suit in both picks makes two places, so its pieces fill four, then two.
  setPlaces: ({ buildPreferences: { discSuit4Id, discSuit2Id } }) => [
    ...(discSuit4Id ? [{ setId: discSuit4Id, count: 4, value: SUIT4_SUBWEIGHT / 4 }] : []),
    ...(discSuit2Id ? [{ setId: discSuit2Id, count: 2, value: SUIT2_SUBWEIGHT / 2 }] : []),
  ],
});

export const calculateDiscScore = discGear.calculateScore;
/** Rating of each Drive Disc against the Target Build, or `null` without one. */
export const rateDiscs = discGear.ratePieces;

export { getScoreGrade } from './scoring';
