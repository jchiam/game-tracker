import {
  SCORE_WEIGHTS,
  achievableSubSum,
  createEquipmentScore,
  getScoreGrade,
  type Grade,
} from './equipmentScore';
import type { StatMatcher } from './statMatch';

/**
 * Gear of one game, declared once as data. `defineGear` derives both the gear
 * match score of the whole loadout and the rating of each piece from it, so the
 * two share every match rule and cannot disagree.
 */

type StatChain = { stat: string }[];

/** One equipped piece, reduced to what scoring needs. */
export interface GearPiece {
  setId: string | null;
  /** The main stat(s) the piece has; empty while none is entered. */
  mains: readonly string[];
  subStats: readonly string[];
}

export interface GearSlot<S> {
  id: S;
  piece: GearPiece | null;
  /** Wanted main stats, or `null` when the slot's main is fixed. */
  mainChain: StatChain | null;
  /** The fixed main(s), so an empty slot does not ask for them as substats. */
  fixedMains?: readonly string[];
}

/** Pieces of one target set, and what each is worth within the set term. */
export interface SetPlace<S> {
  setId: string;
  count: number;
  /** Share of the set term (0–1) that one piece earns. */
  value: number;
  /** Slots that can hold the set; every slot when omitted. */
  slots?: readonly S[];
}

export interface GearConfig<T, S> {
  matcher: StatMatcher;
  /** Every stat a substat can roll. */
  subPool: readonly string[];
  /** True when a substat may repeat the piece's main stat (N2E). */
  mainCanRepeatAsSub?: boolean;
  hasTarget: (entity: T) => boolean;
  /** Every slot in display order, empty ones included. */
  slots: (entity: T) => GearSlot<S>[];
  subChain: (entity: T) => StatChain;
  /** Set term in [0, 1]. */
  setTerm: (entity: T) => number;
  /** The same set target as `setTerm`, broken into places. */
  setPlaces: (entity: T) => SetPlace<S>[];
  /** Credit in [0, 1] of an equipped set for a wanted one; equality when omitted. */
  setMatch?: (wantedSetId: string, equippedSetId: string) => number;
}

export type MatchState = 'right' | 'partly' | 'wrong';

export interface MatchLine {
  state: MatchState;
  equipped: string[];
  /** What to look for; empty when nothing better exists. */
  wanted: string[];
}

export interface SubLine {
  state: MatchState;
  /** Wanted substats the piece has, out of `total` (at most four). */
  met: number;
  total: number;
  /** Wanted substats it lacks, in target order. */
  missing: string[];
  /** With nothing missing, stats that would still add credit. */
  alsoCounts: string[];
}

export interface PieceRating<S> {
  slot: S;
  isEmpty: boolean;
  /** `''` for an empty slot and for a piece with nothing to judge. */
  grade: Grade;
  /** Points of the 0–100 gear match score lost at this slot. */
  gap: number;
  /** 1 or 2 on the slots to farm first; `null` elsewhere and in one-slot games. */
  farmRank: 1 | 2 | null;
  /** A criterion that is not judged, or has nothing to look for, has no line. */
  set?: MatchLine;
  main?: MatchLine;
  sub?: SubLine;
}

/** Drops float noise, so equal gaps tie and exact grade thresholds hold. */
const settle = (n: number) => Math.round(n * 1e6) / 1e6;

const stateOf = (match: number): MatchState =>
  match >= 1 ? 'right' : match > 0 ? 'partly' : 'wrong';

const unique = (ids: readonly string[]) => [...new Set(ids)];

interface SlotMatch {
  mainMatch: number;
  subMatches: number[];
  subAchievable: number;
  /** Normalized substat credit in [0, 1]. */
  subMatch: number;
}

/** The wanted set of each slot that a target set is assigned to. */
interface SetAssignment {
  match: number;
  /** Points of the set term this slot fails to earn. */
  lost: number;
  wanted: string[];
}

export function defineGear<T, S>(config: GearConfig<T, S>) {
  const { matcher, subPool, mainCanRepeatAsSub = false } = config;
  const { bestMatch, getStatMatchScore } = matcher;
  const setMatch = config.setMatch ?? ((wanted, equipped) => (wanted === equipped ? 1 : 0));

  const occupiedMains = (slot: GearSlot<S>): readonly string[] =>
    mainCanRepeatAsSub ? [] : (slot.piece?.mains ?? slot.fixedMains ?? []);

  function matchSlot(slot: GearSlot<S>, subChain: StatChain): SlotMatch {
    const { piece, mainChain } = slot;
    const subAchievable = achievableSubSum(bestMatch, subPool, occupiedMains(slot), subChain);
    if (!piece) return { mainMatch: 0, subMatches: [], subAchievable, subMatch: 0 };
    // A fixed main and an empty chain are both "nothing to improve": full credit.
    const mainMatch = !mainChain?.length
      ? 1
      : Math.max(0, ...piece.mains.map((stat) => bestMatch(mainChain, stat)));
    const subMatches = piece.subStats.map((stat) => bestMatch(subChain, stat));
    const subSum = subMatches.reduce((a, b) => a + b, 0);
    const subMatch = subAchievable > 0 ? Math.min(subSum, subAchievable) / subAchievable : 1;
    return { mainMatch, subMatches, subAchievable, subMatch };
  }

  /**
   * Gives every target set's places to slots. Matching pieces come first, best
   * main and substats first, so a surplus piece is a spare. Open places then go
   * to empty slots, and after them to the weakest pieces. A slot left without a
   * place has no set requirement.
   */
  function assignSets(
    slots: GearSlot<S>[],
    matches: SlotMatch[],
    places: SetPlace<S>[],
  ): (SetAssignment | undefined)[] {
    const result: (SetAssignment | undefined)[] = slots.map(() => undefined);
    const quality = matches.map((m) =>
      settle(m.mainMatch * SCORE_WEIGHTS.main + m.subMatch * SCORE_WEIGHTS.sub),
    );
    const free = (place: SetPlace<S>) =>
      slots
        .map((_, i) => i)
        .filter((i) => !result[i] && (place.slots?.includes(slots[i].id) ?? true));

    const open = places.map((place) => {
      const credit = (i: number) => {
        const setId = slots[i].piece?.setId;
        return setId ? setMatch(place.setId, setId) : 0;
      };
      const kept = free(place)
        .filter((i) => credit(i) > 0)
        .sort((a, b) => credit(b) - credit(a) || quality[b] - quality[a] || a - b)
        .slice(0, place.count);
      for (const i of kept) {
        const match = credit(i);
        result[i] = {
          match,
          lost: place.value * (1 - match),
          wanted: match < 1 ? [place.setId] : [],
        };
      }
      return place.count - kept.length;
    });

    const short = places.filter((_, p) => open[p] > 0);
    places.forEach((place, p) => {
      const takers = free(place)
        .sort(
          (a, b) =>
            Number(slots[a].piece !== null) - Number(slots[b].piece !== null) ||
            quality[a] - quality[b] ||
            a - b,
        )
        .slice(0, open[p]);
      for (const i of takers) {
        // Any set still short of pieces would help, not only the one assigned.
        const wanted = short
          .filter((s) => s.slots?.includes(slots[i].id) ?? true)
          .map((s) => s.setId);
        result[i] = { match: 0, lost: place.value, wanted: unique(wanted) };
      }
    });
    return result;
  }

  /** The one main a slot still wants. Its replacement cannot also roll that stat as a substat. */
  function reservedMain(slot: GearSlot<S>, match: SlotMatch): string | undefined {
    if (mainCanRepeatAsSub || match.mainMatch >= 1) return undefined;
    const mains = unique((slot.mainChain ?? []).map((p) => p.stat));
    return mains.length === 1 ? mains[0] : undefined;
  }

  /** `undefined` when a replacement with the wanted main leaves no substat to look for. */
  function explainSubs(
    slot: GearSlot<S>,
    match: SlotMatch,
    subChain: StatChain,
  ): SubLine | undefined {
    const equipped = slot.piece?.subStats ?? [];
    const reserved = reservedMain(slot, match);
    // A reserved stat the piece already has as a substat still earns credit, so it counts.
    const occupied = [
      ...occupiedMains(slot),
      ...(reserved && !equipped.includes(reserved) ? [reserved] : []),
    ];
    const rollable = unique(subPool).filter((stat) => !occupied.includes(stat));
    const wanted = unique(subChain.map((p) => p.stat)).filter((stat) => rollable.includes(stat));
    const total = Math.min(4, wanted.length);
    const state = stateOf(match.subMatch);
    // Full credit can also come from two substats meeting one wanted stat.
    if (state === 'right') return { state, met: total, total, missing: [], alsoCounts: [] };

    // Each equipped substat meets one wanted stat at most, exact matches first.
    const spare = new Set(equipped);
    const missing = wanted
      .filter((stat) => !spare.delete(stat))
      .filter((stat) => {
        const standIn = [...spare].find((sub) => getStatMatchScore(stat, sub) >= 1);
        return standIn === undefined || !spare.delete(standIn);
      });
    const met = Math.min(total, wanted.length - missing.length);
    if (met < total) return { state, met, total, missing, alsoCounts: [] };

    const alsoCounts = rollable
      .filter((stat) => !equipped.includes(stat) && bestMatch(subChain, stat) > 0)
      .sort((a, b) => bestMatch(subChain, b) - bestMatch(subChain, a));
    // Only the reserved main is lacking, and the main line already asks for it.
    if (alsoCounts.length === 0) {
      return total > 0 ? { state: 'right', met, total, missing: [], alsoCounts } : undefined;
    }
    return { state, met, total, missing: [], alsoCounts };
  }

  const calculateScore = createEquipmentScore<T>({
    hasPreferences: config.hasTarget,
    hasEquipment: (entity) => config.slots(entity).some((slot) => slot.piece !== null),
    setTerm: config.setTerm,
    slots: (entity) => {
      const subChain = config.subChain(entity);
      return config.slots(entity).map((slot) => (slot.piece ? matchSlot(slot, subChain) : null));
    },
  });

  /** One rating per slot in display order, or `null` when no gear target is set. */
  function ratePieces(entity: T): PieceRating<S>[] | null {
    if (!config.hasTarget(entity)) return null;
    const slots = config.slots(entity);
    const subChain = config.subChain(entity);
    const matches = slots.map((slot) => matchSlot(slot, subChain));
    const sets = assignSets(slots, matches, config.setPlaces(entity));

    const ratings = slots.map((slot, i): PieceRating<S> => {
      const { piece, mainChain } = slot;
      const match = matches[i];
      const set = sets[i];
      const mainJudged = Boolean(mainChain?.length);
      const subJudged = match.subAchievable > 0;

      const judged = [
        ...(set ? [{ weight: SCORE_WEIGHTS.set, match: set.match }] : []),
        ...(mainJudged ? [{ weight: SCORE_WEIGHTS.main, match: match.mainMatch }] : []),
        ...(subJudged ? [{ weight: SCORE_WEIGHTS.sub, match: match.subMatch }] : []),
      ];
      const weight = judged.reduce((sum, c) => sum + c.weight, 0);
      const earned = judged.reduce((sum, c) => sum + c.weight * c.match, 0);

      const lost =
        SCORE_WEIGHTS.set * (set?.lost ?? 0) +
        (SCORE_WEIGHTS.main * (1 - match.mainMatch) + SCORE_WEIGHTS.sub * (1 - match.subMatch)) /
          slots.length;

      return {
        slot: slot.id,
        isEmpty: piece === null,
        grade: piece && weight > 0 ? getScoreGrade(settle((earned / weight) * 100)) : '',
        gap: settle(lost * 100),
        farmRank: null,
        set: set && {
          state: stateOf(set.match),
          equipped: piece?.setId ? [piece.setId] : [],
          wanted: set.wanted,
        },
        main:
          mainJudged && mainChain
            ? {
                state: stateOf(match.mainMatch),
                equipped: [...(piece?.mains ?? [])],
                wanted: match.mainMatch >= 1 ? [] : unique(mainChain.map((p) => p.stat)),
              }
            : undefined,
        sub: subJudged ? explainSubs(slot, match, subChain) : undefined,
      };
    });

    if (ratings.length > 1) {
      const [first, second] = ratings.filter((r) => r.gap > 0).sort((a, b) => b.gap - a.gap);
      if (first) first.farmRank = 1;
      if (second) second.farmRank = 2;
    }
    return ratings;
  }

  return { calculateScore, ratePieces };
}
