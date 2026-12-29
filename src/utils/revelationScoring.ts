import type { P5xRevelationPreferences, P5xTrackedThief } from '../types';
import {
  HEAVENS_SLOTS,
  MAIN_STATS,
  REVELATION_SLOTS,
  SUB_STATS,
  type RevelationSlot,
} from '../data/persona-5-phantom-x/revelations';
import { defineGear, makeStatMatcher, type StatShape } from './scoring';

// Within the set term: four Heavens cards vs one Space card.
const HEAVENS_SUBWEIGHT = 0.75;
const SPACE_SUBWEIGHT = 0.25;

const VARIABLE_MAIN_SLOTS = ['moon', 'star', 'sky'] as const;

// P5X stat-id vocabulary → normalized shape. Only the partial-match
// participants are mapped; everything else falls back to an identity shape
// (isPercent false) so non-participants can only exact-match.
const P5X_STAT_SHAPES: Record<string, StatShape> = {
  attack: { base: 'atk', isPercent: false },
  'attack-pct': { base: 'atk', isPercent: true },
  defense: { base: 'def', isPercent: false },
  'defense-pct': { base: 'def', isPercent: true },
  hp: { base: 'hp', isPercent: false },
  'hp-pct': { base: 'hp', isPercent: true },
  'crit-rate': { base: 'crit-rate', isPercent: false },
  'crit-mult': { base: 'crit-mult', isPercent: false },
};

const matcher = makeStatMatcher(P5X_STAT_SHAPES);
export const { getStatMatchScore } = matcher;

function setTerm(thief: P5xTrackedThief): number {
  const { revelations } = thief;
  const prefs = thief.revelationPreferences;

  let heavensMatchCount = 0;
  if (prefs.heavensSetId) {
    for (const slot of HEAVENS_SLOTS) {
      if (revelations[slot]?.setId === prefs.heavensSetId) heavensMatchCount++;
    }
  }
  const heavensMatch = prefs.heavensSetId ? Math.min(heavensMatchCount, 4) / 4 : 0;
  // Guard the preference first so a null pref never scores via null === null.
  const spaceMatch = prefs.spaceSetId && revelations.space?.setId === prefs.spaceSetId ? 1 : 0;
  return heavensMatch * HEAVENS_SUBWEIGHT + spaceMatch * SPACE_SUBWEIGHT;
}

/**
 * Overall revelation match score for a Thief, in 0–100, or -1 for insufficient data.
 * Three N2E-parity terms via the shared scoring core:
 *   set  0.35 — emergent composition: graded Heavens (min(matching,4)/4) + gated Space
 *   main 0.30 — per-slot main match averaged over all five slots (Sun/Space fixed = 1.0;
 *               empty chain on an occupied slot = don't-care 1.0)
 *   sub  0.35 — per-slot sub match normalized by the achievable sum (best legal card,
 *               occupied-main-excluded pool incl. Space's dual fixed mains, top 4),
 *               averaged over all five slots
 */
/**
 * Whether a Thief has any revelation Target Build set — a Heavens set, a Space
 * set, a sub-stat chain, or a Moon/Star/Sky main-stat chain. Shared by the
 * scorer's insufficient-data sentinel and the roster's `◈ No prefs` chip so
 * the two can never disagree.
 */
export function hasRevelationPreferences(prefs: P5xRevelationPreferences): boolean {
  return (
    prefs.heavensSetId != null ||
    prefs.spaceSetId != null ||
    prefs.subStats.length > 0 ||
    VARIABLE_MAIN_SLOTS.some((s) => prefs.mainStats[s].length > 0)
  );
}

const revelationGear = defineGear<P5xTrackedThief, RevelationSlot>({
  matcher,
  subPool: SUB_STATS,
  hasTarget: (thief) => hasRevelationPreferences(thief.revelationPreferences),
  slots: (thief) =>
    REVELATION_SLOTS.map((slot) => {
      const card = thief.revelations[slot];
      if (slot === 'sun' || slot === 'space') {
        // Space's dual fixed mains (attack + defense) are derived, not stored, so
        // fixed mains always come from the catalog.
        const fixedMains = MAIN_STATS[slot === 'sun' ? 'SUN' : 'SPACE'];
        return {
          id: slot,
          piece: card && { setId: card.setId, mains: fixedMains, subStats: card.subStats },
          mainChain: null,
          fixedMains,
        };
      }
      return {
        id: slot,
        piece: card && {
          setId: card.setId,
          mains: card.mainStat ? [card.mainStat] : [],
          subStats: card.subStats,
        },
        mainChain: thief.revelationPreferences.mainStats[slot],
      };
    }),
  subChain: (thief) => thief.revelationPreferences.subStats,
  setTerm,
  setPlaces: ({ revelationPreferences: { heavensSetId, spaceSetId } }) => [
    ...(heavensSetId
      ? [{ setId: heavensSetId, count: 4, value: HEAVENS_SUBWEIGHT / 4, slots: HEAVENS_SLOTS }]
      : []),
    ...(spaceSetId
      ? [{ setId: spaceSetId, count: 1, value: SPACE_SUBWEIGHT, slots: ['space' as const] }]
      : []),
  ],
});

export const calculateRevelationScore = revelationGear.calculateScore;
/** Rating of each revelation card against the Target Build, or `null` without one. */
export const rateRevelations = revelationGear.ratePieces;

export { getScoreGrade } from './scoring';
