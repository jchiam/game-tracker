import type { InlineIcon, Party } from '@/types';
import { getScoreGrade, SCORE_GRADES } from '@/utils/scoring';
import { EQUIPMENT_SCORE_PASS_GRADE } from '@/config/thresholds';

/**
 * How an open gap can be worked on (Gap Kind in CONTEXT.md): `finite` closes
 * after a bounded amount of farming, `rng` is farmable but open-ended, and
 * `blocked` cannot be farmed (nothing equipped, or a rung behind a Gate Item or
 * other rare items).
 */
export type GapKind = 'finite' | 'rng' | 'blocked';

/**
 * One unit of unfinished investment a game declares for its tracked entity
 * (Gap Rule in CONTEXT.md). A rule that does not apply to an entity is simply
 * never open for it. Dupe-gated ranks get a rule only where the game lets
 * players max them without pulling for copies.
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
  /**
   * Gap Kind for the entity. Omitted: `blocked` while `icon` returns a gate
   * item icon, otherwise `finite`.
   */
  kind?: (entity: TEntity) => GapKind;
}

/**
 * Resolves a rule's Gap Kind for an entity: the declared kind, else `blocked`
 * while the rule shows a gate item icon, else `finite`.
 */
export function gapKind<TEntity>(rule: GapRule<TEntity>, entity: TEntity): GapKind {
  return rule.kind?.(entity) ?? (rule.icon?.(entity) ? 'blocked' : 'finite');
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
  kind: GapKind;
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
        return {
          id: rule.id,
          label: rule.label(entity),
          kind: gapKind(rule, entity),
          ...(icon ? { icon } : {}),
        };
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

/** One row of the Grind Brief: a priority row cut down to its farmable gaps. */
export interface GrindBriefRow<TEntity> {
  entity: TEntity;
  tier: PriorityTier;
  /** Open gaps that can be farmed (`finite` or `rng`), in rule order; never empty. */
  gaps: PriorityGap[];
}

/** Rows the Grind Brief shows unless told otherwise. */
export const GRIND_BRIEF_LIMIT = 3;

/**
 * Grind Brief derivation (CONTEXT.md) over `buildPriority` output: drops
 * blocked gaps and the rows left with none, then orders inside each tier by
 * finite work before score-only work, farmable-gap count ascending, favorites
 * first, then name, and keeps the first `limit` rows. Tier order is the
 * groups' own. Pure, like the derivation it reads.
 */
export function buildGrindBrief<TEntity extends PriorityEntity>(
  groups: PriorityGroup<TEntity>[],
  limit: number = GRIND_BRIEF_LIMIT,
): GrindBriefRow<TEntity>[] {
  const hasFinite = (row: GrindBriefRow<TEntity>) => row.gaps.some((g) => g.kind === 'finite');
  return groups
    .flatMap((group) =>
      group.rows
        .map((row) => ({
          entity: row.entity,
          tier: row.tier,
          gaps: row.gaps.filter((gap) => gap.kind !== 'blocked'),
        }))
        .filter((row) => row.gaps.length > 0)
        .sort(
          (a, b) =>
            Number(hasFinite(b)) - Number(hasFinite(a)) ||
            a.gaps.length - b.gaps.length ||
            Number(b.entity.isFavorited) - Number(a.entity.isFavorited) ||
            a.entity.name.localeCompare(b.entity.name),
        ),
    )
    .slice(0, limit);
}

/**
 * Helpers for the common rule shapes, so a game's rule list reads as a table.
 * `levelGap`: open while the value is below its cap; `scoreGap`: open while
 * the equipment grade is below the pass grade (kind `rng`); `flagGap`: open while a
 * boolean investment is not done; `equipGap`: open while a slot holds nothing
 * (kind `blocked`).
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
 * Equipment-score rule: open while the grade is below the equipment pass
 * grade (`EQUIPMENT_SCORE_PASS_GRADE` in `src/config/thresholds.ts`), closed
 * at that grade or better and when no score can be computed (negative sentinel — no build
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
      return (
        grade !== '' &&
        SCORE_GRADES.indexOf(grade) > SCORE_GRADES.indexOf(EQUIPMENT_SCORE_PASS_GRADE)
      );
    },
    label: (entity) => `${name} ${getScoreGrade(score(entity))}`,
    kind: () => 'rng',
  };
}

export function flagGap<TEntity>(
  id: string,
  label: string,
  done: (entity: TEntity) => boolean,
): GapRule<TEntity> {
  return { id, isOpen: (entity) => !done(entity), label: () => label };
}

/** Rules built by `equipGap`, so contract tests can tell equipment-presence rules apart. */
const equipGapRules = new WeakSet<object>();

/**
 * Missing-equipment rule: open while the slot holds nothing. Blocked — an
 * item has to be obtained and equipped, which no amount of farming does.
 */
export function equipGap<TEntity>(
  id: string,
  label: string,
  equipped: (entity: TEntity) => boolean,
): GapRule<TEntity> {
  const rule: GapRule<TEntity> = {
    id,
    isOpen: (entity) => !equipped(entity),
    label: () => label,
    kind: () => 'blocked',
  };
  equipGapRules.add(rule);
  return rule;
}

/** Whether `rule` is a missing-equipment rule built by `equipGap`. */
export function isEquipGap<TEntity>(rule: GapRule<TEntity>): boolean {
  return equipGapRules.has(rule);
}

/**
 * Per-game glance configuration for the compact roster's tiles (Glance Ladder
 * in CONTEXT.md). Declared next to the game's Gap Rules.
 */
export interface GlanceConfig<TEntity> {
  /**
   * Gap Rule ids in glance order. Only grindable ladders: never `level`, an
   * equipment level, or an `equipGap` rule (a contract test enforces this).
   */
  order: readonly string[];
  /** The tile's level value. */
  level: (entity: TEntity) => number;
  /**
   * Equipment-match score (0–100, negative when none can be computed) for the
   * tile's grade corner — the same function the card's score
   * badge uses. Omitted for games that do not score equipment.
   */
  score?: (entity: TEntity) => number;
}

/** What a tile shows in its ladder line; `built` only when no gap is open. */
export type GlanceLadder =
  { kind: 'ladder'; id: string; label: string; icon?: InlineIcon } | { kind: 'built' };

/** Text a tile shows when the entity has no open gap. */
export const GLANCE_BUILT_LABEL = 'Built ✓';

/**
 * Glance Ladder derivation (CONTEXT.md): the first rule in `order` that is
 * open for the entity, with the label and gate icon its Grind Brief chip
 * shows. When every ladder in the order is closed, falls back to the first
 * open rule in declaration order (level, missing equipment), so `built` means
 * no gap is open at all. A rule that does not apply to the entity is never
 * open, so it is skipped. Ids naming no rule are skipped too — the
 * glance-order contract test keeps that from happening. Pure.
 */
export function resolveGlance<TEntity>(
  entity: TEntity,
  rules: readonly GapRule<TEntity>[],
  order: readonly string[],
): GlanceLadder {
  const ordered = order.flatMap((id) => rules.find((r) => r.id === id) ?? []);
  const rule = [...ordered, ...rules].find((r) => r.isOpen(entity));
  if (!rule) return { kind: 'built' };
  const icon = rule.icon?.(entity);
  return { kind: 'ladder', id: rule.id, label: rule.label(entity), ...(icon ? { icon } : {}) };
}
