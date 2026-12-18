import type { SpTrackedCharacter } from '@/types';
import { ALL_SP_IMPLEMENT_SETS, type SpImplementSet } from '@/data/silver-palace/implementSets';
import {
  SP_IMPLEMENT_SLOTS,
  SP_IMPLEMENT_SLOT_FIELDS,
  type SpImplementSlot,
} from '@/data/silver-palace/implements';

/**
 * Derived Implement state, single-sourced for the card, the editor, Set Fill
 * and the Priority gap rules. Every function is pure and keyed by set id, so a
 * stale id (no longer in the catalog) is kept and counted, never dropped.
 */

type ImplementFields = Pick<
  SpTrackedCharacter,
  'implementHead' | 'implementNeck' | 'implementSecondary' | 'implementAccessory'
>;

export interface ImplementSlotState {
  slot: SpImplementSlot;
  setId: string | null;
  /** Catalog entry for `setId`; null when the slot is empty or the id is stale. */
  set: SpImplementSet | null;
}

const SET_BY_ID = new Map(ALL_SP_IMPLEMENT_SETS.map((s) => [s.id, s]));

export function findImplementSet(setId: string | null): SpImplementSet | null {
  return setId === null ? null : (SET_BY_ID.get(setId) ?? null);
}

/** The four slots in slot order with the set each holds. */
export function implementSlots(c: ImplementFields): ImplementSlotState[] {
  return SP_IMPLEMENT_SLOTS.map((slot) => {
    const setId = c[SP_IMPLEMENT_SLOT_FIELDS[slot]];
    return { slot, setId, set: findImplementSet(setId) };
  });
}

/** Number of slots holding a set (a stale id counts as filled). */
export function filledImplementCount(c: ImplementFields): number {
  return implementSlots(c).filter((s) => s.setId !== null).length;
}

/**
 * The complete set: the set id all four slots hold, or null. The set bonus
 * needs all four pieces, so a partial count is never a complete set.
 */
export function completeImplementSet(c: ImplementFields): string | null {
  const [first, ...rest] = implementSlots(c).map((s) => s.setId);
  return first !== null && rest.every((id) => id === first) ? first : null;
}

export interface ImplementDigestGroup {
  setId: string;
  /** The set's short name, or the raw id when the catalog no longer lists it. */
  label: string;
  count: number;
}

/** Equipped sets grouped by id, by count descending, then label. */
export function implementDigest(c: ImplementFields): ImplementDigestGroup[] {
  const groups = new Map<string, ImplementDigestGroup>();
  for (const { setId, set } of implementSlots(c)) {
    if (setId === null) continue;
    const group = groups.get(setId);
    if (group) group.count++;
    else groups.set(setId, { setId, label: set?.shortName ?? setId, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export type ImplementMatch =
  /** The complete set is preferred, at 0-based `rank`. */
  | { kind: 'rank'; rank: number }
  /** A complete set the preferred list does not hold. */
  | { kind: 'off-build' }
  /** No complete set; `filled` is the most slots any one preferred set fills. */
  | { kind: 'partial'; filled: number };

/** The Implements against the preferred list; null when the list is empty. */
export function resolveImplementMatch(
  c: ImplementFields & Pick<SpTrackedCharacter, 'implementSetPreferences'>,
): ImplementMatch | null {
  const preferences = c.implementSetPreferences;
  if (preferences.length === 0) return null;
  const complete = completeImplementSet(c);
  if (complete !== null) {
    const rank = preferences.indexOf(complete);
    return rank === -1 ? { kind: 'off-build' } : { kind: 'rank', rank };
  }
  const equipped = implementSlots(c).map((s) => s.setId);
  const filled = Math.max(...preferences.map((p) => equipped.filter((id) => id === p).length));
  return { kind: 'partial', filled };
}

/** Badge text: `#k`, `Off-build`, or `n/4`. */
export function formatImplementMatch(match: ImplementMatch): string {
  switch (match.kind) {
    case 'rank':
      return `#${match.rank + 1}`;
    case 'off-build':
      return 'Off-build';
    case 'partial':
      return `${match.filled}/${SP_IMPLEMENT_SLOTS.length}`;
  }
}

/**
 * Where the match sits on the shared rust→teal scale, as `[value, min, max]`
 * for `getProgressStyle`: first choice full, lower ranks stepped toward rust,
 * off-build rust, partial by slots filled.
 */
export function implementMatchProgress(
  match: ImplementMatch,
  preferenceCount: number,
): [number, number, number] {
  switch (match.kind) {
    case 'rank':
      return [preferenceCount - match.rank, 0, preferenceCount];
    case 'off-build':
      return [0, 0, 1];
    case 'partial':
      return [match.filled, 0, SP_IMPLEMENT_SLOTS.length];
  }
}
