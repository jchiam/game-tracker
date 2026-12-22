import type { Party } from '@/types';
import type { PriorityEntity } from '@/utils/buildPriority';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import type { CachedLoad, CombinedQuery, LoadedRoster } from '@/services/rosterPersistence';

/**
 * What the Grind Dashboard needs from one roster-modality game (Grind Dashboard
 * in CONTEXT.md): the Priority config its page hands the Grind Brief, and the
 * queries for the user's live tracked entities and parties. Declared per game
 * in `src/pages/<game>/briefSource.ts` and loaded lazily through `Game.brief`.
 */
export interface BriefSource<E extends PriorityEntity = PriorityEntity> {
  config: PriorityViewConfig<E>;
  /** Live (not soft-deleted) tracked entities, as one query of the dashboard's combined load. */
  roster: CombinedQuery<E[]>;
  /** The parties, as one query of the combined load. */
  parties: CombinedQuery<Party[]>;
  /** Load Cache copy of the live entities, or null (`shared-load-cache`). */
  readCachedRoster: (userId: string) => CachedLoad<E[]> | null;
  /** Load Cache copy of the parties, or null. */
  readCachedParties: (userId: string) => CachedLoad<Party[]> | null;
  /** Warms the roster and party caches unless recent; never rejects. */
  prefetch: (userId: string) => Promise<void>;
}

/** The live entities of a cached roster load (removed ones never reach a brief). */
export function cachedLive<E>(cached: CachedLoad<LoadedRoster<E>> | null): CachedLoad<E[]> | null {
  return cached ? { data: cached.data.live, at: cached.at } : null;
}

/** A roster query that maps to live entities only (removed ones never reach a brief). */
export function liveQuery<E>(query: CombinedQuery<LoadedRoster<E>>): CombinedQuery<E[]> {
  return { ...query, map: (rows) => query.map(rows).live };
}

/** Runs a game's roster and party prefetches together. */
export async function prefetchBoth(
  prefetchRoster: (userId: string) => Promise<void>,
  prefetchParties: (userId: string) => Promise<void>,
  userId: string,
): Promise<void> {
  await Promise.all([prefetchRoster(userId), prefetchParties(userId)]);
}

/**
 * Types one game's source against its own entity, then erases the entity type
 * so `GAMES` can hold every game's source in one field. Safe: the dashboard
 * only hands a source's loaded entities back to that same source's config.
 */
export function defineBriefSource<E extends PriorityEntity>(source: BriefSource<E>): BriefSource {
  return source as unknown as BriefSource;
}
