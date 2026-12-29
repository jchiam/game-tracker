/**
 * One weighted share of an entity's completion (Completion in CONTEXT.md).
 * Each game declares its parts in `src/pages/{game}/completionWeights.ts`;
 * the weights of one game sum to 100.
 */
export interface CompletionPart<TEntity> {
  /** Stable key, unique within the game. */
  id: string;
  /** Display name in the card's completion breakdown, unique within the game. */
  label: string;
  weight: number;
  /** Progress from the starting value (0) to the target (1); clamped. */
  value: (entity: TEntity) => number;
  /**
   * Whether the entity can ever have this part. A part that does not apply is
   * dropped and the remaining weights are rescaled. Omitted: always applies.
   */
  applies?: (entity: TEntity) => boolean;
  /**
   * The Target Build a match or gear score part is measured against. While it
   * is not set the part scores 0 and keeps its weight.
   */
  target?: {
    /** Singular noun, shown as "No {name} target". */
    name: string;
    isSet: (entity: TEntity) => boolean;
  };
}

/** One part of an entity's completion, in points out of 100 for the whole entity. */
export interface CompletionRow {
  id: string;
  label: string;
  /** Unrounded. */
  earned: number;
  /** The part's weight, rescaled over the parts that apply. Unrounded. */
  possible: number;
  /** False while the part's target is not set; true for a part without one. */
  hasTarget: boolean;
}

export interface Completion {
  /** 0–100, unrounded. */
  percent: number;
  /** Names of the targets that are not set, in part order. */
  missingTargets: string[];
  /** True when the entity has parts with a target and none of those targets is set. */
  noTargetSet: boolean;
  /** The parts that apply, in declaration order. */
  parts: CompletionRow[];
}

/** Absorbs floating-point error, so a finished build does not floor to 99. */
const DISPLAY_TOLERANCE = 1e-6;

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

/** Linear progress from a field's starting value to its target, in [0, 1]. */
export function ladderProgress(value: number, start: number, target: number): number {
  return clamp01((value - start) / (target - start));
}

/** A 0–100 gear score as a part value; the -1 "cannot be computed" sentinel is 0. */
export function gearProgress(score: number): number {
  return clamp01(score / 100);
}

/** Weighted completion of an entity over its game's parts. Pure; never stored. */
export function calculateCompletion<TEntity>(
  entity: TEntity,
  parts: readonly CompletionPart<TEntity>[],
): Completion {
  let earned = 0;
  let total = 0;
  let targets = 0;
  const missingTargets: string[] = [];
  const rows: CompletionRow[] = [];
  for (const part of parts) {
    if (part.applies && !part.applies(entity)) continue;
    total += part.weight;
    if (part.target) targets += 1;
    const hasTarget = !part.target || part.target.isSet(entity);
    if (part.target && !hasTarget) missingTargets.push(part.target.name);
    const partEarned = hasTarget ? part.weight * clamp01(part.value(entity)) : 0;
    earned += partEarned;
    rows.push({
      id: part.id,
      label: part.label,
      earned: partEarned,
      possible: part.weight,
      hasTarget,
    });
  }
  // The total is summed before rescaling: summing rescaled rows would add
  // floating-point error, and equal totals would stop sorting as ties.
  const toPoints = (weight: number) => (weight / total) * 100;
  return {
    percent: total === 0 ? 0 : (earned / total) * 100,
    missingTargets,
    noTargetSet: targets > 0 && missingTargets.length === targets,
    parts: rows.map((row) => ({
      ...row,
      earned: toPoints(row.earned),
      possible: toPoints(row.possible),
    })),
  };
}

/** Whole percentage to show: rounded down, so 100 means every part is done. */
export function displayCompletion(percent: number): number {
  return Math.floor(percent + DISPLAY_TOLERANCE);
}

/** Points to show: at most one decimal, rounded down, so a part looks full only when it is. */
export function formatPoints(points: number): string {
  return String(Math.floor((points + DISPLAY_TOLERANCE) * 10) / 10);
}

/** Index of the part with the most unearned points, the first on a tie; -1 when all are full. */
export function largestGapIndex(parts: readonly CompletionRow[]): number {
  let index = -1;
  let largest = 0;
  parts.forEach(({ earned, possible }, i) => {
    const gap = possible - earned;
    if (gap > largest + DISPLAY_TOLERANCE) {
      index = i;
      largest = gap;
    }
  });
  return index;
}

/**
 * Orders an already filtered roster by completion, highest first, with
 * favorites first. The sort is stable, so ties keep the incoming order: pass
 * the alphabetical roster to get name as the tiebreak.
 */
export function sortByCompletion<TEntity extends { isFavorited: boolean }>(
  entities: readonly TEntity[],
  parts: readonly CompletionPart<TEntity>[],
): TEntity[] {
  return entities
    .map((entity) => ({ entity, percent: calculateCompletion(entity, parts).percent }))
    .sort(
      (a, b) =>
        Number(b.entity.isFavorited) - Number(a.entity.isFavorited) || b.percent - a.percent,
    )
    .map(({ entity }) => entity);
}
