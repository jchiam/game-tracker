import type { InlineIcon, Party } from '@/types';
import { getScoreGrade } from '@/utils/scoring';

/**
 * One unit of unfinished investment a game declares for its tracked entity
 * (Gap Rule in CONTEXT.md). A rule that does not apply to an entity is simply
 * never open for it. Dupe-gated ranks never get a rule.
 */
export interface GapRule<TEntity> {
  /** Stable key — React key of the row chip. */
  id: string;
  /** Whether this investment is still unfinished for the entity. */
  isOpen: (entity: TEntity) => boolean;
  /** Chip text showing the current value, e.g. "Lv 70/80". */
  label: (entity: TEntity) => string;
  /** Gate item icon while the entity sits at a rung behind a rare item. */
  icon?: (entity: TEntity) => InlineIcon | undefined;
}

/** Minimum shape the Build Priority derivation needs from a tracked entity. */
export interface PriorityEntity {
  id: string;
  name: string;
  isFavorited: boolean;
}

/** A party tier, or null for a party saved without one (the lowest tier). */
export type PriorityTier = 'S+' | 'S' | 'A' | 'B' | null;

/** Priority tiers in display order, best first; null is the untiered group. */
export const PRIORITY_TIERS: readonly PriorityTier[] = ['S+', 'S', 'A', 'B', null];

/** An open gap as a row renders it. */
export interface PriorityGap {
  id: string;
  label: string;
  icon?: InlineIcon;
}

export interface PriorityRow<TEntity> {
  /** 1-based position, continuous across tier groups. */
  rank: number;
  entity: TEntity;
  tier: PriorityTier;
  /** Open gaps in rule declaration order; never empty. */
  gaps: PriorityGap[];
  /** Names of the parties that gave the entity its priority tier. */
  parties: string[];
}

export interface PriorityGroup<TEntity> {
  tier: PriorityTier;
  /** Never empty — a tier with no unfinished entity yields no group. */
  rows: PriorityRow<TEntity>[];
}

const UNTIERED_RANK = PRIORITY_TIERS.length - 1;

/** Position of a party's tier in `PRIORITY_TIERS`; an unknown value counts as untiered. */
function tierRank(tier: string | null | undefined): number {
  const rank = PRIORITY_TIERS.indexOf((tier ?? null) as PriorityTier);
  return rank === -1 ? UNTIERED_RANK : rank;
}

/**
 * Build Priority derivation (CONTEXT.md): the tracked entities that belong to
 * a party and still have an open gap, grouped by Priority Tier — the best
 * tier of any party holding the entity — and ordered inside a tier by
 * open-gap count ascending, favorites first, then name. Pure: nothing is
 * stored, and party-level companion picks are never members.
 */
export function buildPriority<TEntity extends PriorityEntity>(
  parties: Party[],
  tracked: TEntity[],
  rules: GapRule<TEntity>[],
): PriorityGroup<TEntity>[] {
  // Best tier rank per entity id, with the names of the parties at that rank.
  const best = new Map<string, { rank: number; parties: string[] }>();
  for (const party of parties) {
    const rank = tierRank(party.tier);
    for (const member of party.members) {
      const current = best.get(member.entityId);
      if (!current || rank < current.rank) {
        best.set(member.entityId, { rank, parties: [party.name] });
      } else if (rank === current.rank && !current.parties.includes(party.name)) {
        current.parties.push(party.name);
      }
    }
  }

  const buckets: Omit<PriorityRow<TEntity>, 'rank'>[][] = PRIORITY_TIERS.map(() => []);
  for (const entity of tracked) {
    const membership = best.get(entity.id);
    if (!membership) continue;
    const gaps: PriorityGap[] = rules
      .filter((rule) => rule.isOpen(entity))
      .map((rule) => {
        const icon = rule.icon?.(entity);
        return { id: rule.id, label: rule.label(entity), ...(icon ? { icon } : {}) };
      });
    if (gaps.length === 0) continue;
    buckets[membership.rank].push({
      entity,
      tier: PRIORITY_TIERS[membership.rank],
      gaps,
      parties: membership.parties,
    });
  }

  let rank = 0;
  const groups: PriorityGroup<TEntity>[] = [];
  buckets.forEach((bucket, index) => {
    if (bucket.length === 0) return;
    bucket.sort(
      (a, b) =>
        a.gaps.length - b.gaps.length ||
        Number(b.entity.isFavorited) - Number(a.entity.isFavorited) ||
        a.entity.name.localeCompare(b.entity.name),
    );
    groups.push({
      tier: PRIORITY_TIERS[index],
      rows: bucket.map((row) => ({ ...row, rank: ++rank })),
    });
  });
  return groups;
}

/**
 * Helpers for the common rule shapes, so a game's rule list reads as a table.
 * `levelGap`: open while the value is below its cap; `scoreGap`: open while
 * the equipment grade is below S; `flagGap`: open while a boolean investment
 * is not done.
 */
export function levelGap<TEntity>(
  id: string,
  name: string,
  value: (entity: TEntity) => number,
  cap: number | ((entity: TEntity) => number),
  applies: (entity: TEntity) => boolean = () => true,
): GapRule<TEntity> {
  const capOf = (entity: TEntity) => (typeof cap === 'function' ? cap(entity) : cap);
  return {
    id,
    isOpen: (entity) => applies(entity) && value(entity) < capOf(entity),
    label: (entity) => `${name} ${value(entity)}/${capOf(entity)}`,
  };
}

/**
 * Equipment-score rule: open while the grade is below the top grade (S),
 * closed when no score can be computed (negative sentinel — no build
 * preferences or nothing equipped).
 */
export function scoreGap<TEntity>(
  id: string,
  name: string,
  score: (entity: TEntity) => number,
): GapRule<TEntity> {
  return {
    id,
    isOpen: (entity) => {
      const grade = getScoreGrade(score(entity));
      return grade !== '' && grade !== 'S';
    },
    label: (entity) => `${name} ${getScoreGrade(score(entity))}`,
  };
}

export function flagGap<TEntity>(
  id: string,
  label: string,
  done: (entity: TEntity) => boolean,
): GapRule<TEntity> {
  return { id, isOpen: (entity) => !done(entity), label: () => label };
}
