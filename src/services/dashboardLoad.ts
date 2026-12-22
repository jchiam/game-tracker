import { supabase } from '@/lib/supabase';
import type { Party } from '@/types';
import type { BriefSource } from '@/lib/briefSource';
import type { PriorityEntity } from '@/utils/buildPriority';
import type { CombinedQuery } from '@/services/rosterPersistence';
import { PREFETCH_FRESH_MS, cacheEpoch, onSettle, readEntry, storeRows } from '@/lib/loadCache';

const DB_ENABLED = !!import.meta.env.VITE_SUPABASE_URL;

/** One game's fresh rows from a combined load. */
export interface LoadedGame {
  entities: PriorityEntity[];
  parties: Party[];
}

/** Loads every given game's live roster and parties, in the order given. */
export type DashboardLoader = (
  userId: string,
  sources: readonly BriefSource[],
) => Promise<LoadedGame[]>;

type RowsByTable = Record<string, unknown[]>;

const queriesOf = (sources: readonly BriefSource[]): CombinedQuery<unknown>[] =>
  sources.flatMap((source) => [source.roster, source.parties]);

// One request per user and set of tables: the boot warm-up, a hover prefetch
// and the dashboard's own load overlap, and share it.
const inflight = new Map<string, Promise<RowsByTable>>();

/** How long the boot warm-up's rows may answer a load that just missed it. */
export const REUSE_MS = 5_000;

// The boot warm-up's finished request. It often completes moments before the
// dashboard mounts; its rows answer that load instead of a second request.
// Only the boot request is kept: no edit can precede it, whereas a hover
// prefetch may have read rows from before a save that is still queued.
let last: {
  id: string;
  userId: string;
  startedAt: number;
  finishedAt: number;
  rows: RowsByTable;
} | null = null;

// A user's rows never outlive their session in memory.
onSettle((userId) => {
  if (last && last.userId !== userId) last = null;
});

/**
 * The boot warm-up's rows, when it finished under `REUSE_MS` ago and every
 * query's Load Cache entry is still the one it stored (any later load or
 * saved edit rewrites its entry with a later time).
 */
function reusable(
  id: string,
  userId: string,
  queries: readonly CombinedQuery<unknown>[],
): RowsByTable | null {
  if (!last || last.id !== id || Date.now() - last.finishedAt >= REUSE_MS) return null;
  const startedAt = last.startedAt;
  const untouched = queries.every((q) => readEntry(q.key(userId))?.at === startedAt);
  return untouched ? last.rows : null;
}

/**
 * Calls `load_game_rows` once. A call that ends with no server response (the
 * 10 s abort or a network error) is sent once more; an error the server
 * answered with is not, because it would fail the same way.
 */
async function callRpc(queries: readonly CombinedQuery<unknown>[]): Promise<RowsByTable> {
  const args = { p_queries: queries.map((q) => q.query) };
  let response = await supabase.rpc('load_game_rows', args);
  if (response.error && response.status === 0) {
    response = await supabase.rpc('load_game_rows', args);
  }
  if (response.error) {
    console.error('Dashboard Load Failed:', response.error);
    throw response.error;
  }
  return (response.data ?? {}) as RowsByTable;
}

/**
 * Fetches the rows of every query and stores each under its own Load Cache
 * key. Overlapping callers share the request, and a caller that arrives just
 * after the `boot` request finished gets its rows (`reusable`).
 */
function request(
  userId: string,
  queries: readonly CombinedQuery<unknown>[],
  boot = false,
): Promise<RowsByTable> {
  const id = `${userId}:${queries.map((q) => q.query.table).join(',')}`;
  const pending = inflight.get(id);
  if (pending) return pending;
  const recent = reusable(id, userId, queries);
  if (recent) return Promise.resolve(recent);
  const startedAt = Date.now();
  const startedEpoch = cacheEpoch();
  const run = callRpc(queries)
    .then((rows) => {
      for (const q of queries) {
        if (!Array.isArray(rows[q.query.table])) {
          throw new Error(`load_game_rows returned no rows for ${q.query.table}`);
        }
      }
      for (const q of queries) {
        storeRows(q.key(userId), rows[q.query.table], startedAt, startedEpoch);
      }
      last = boot ? { id, userId, startedAt, finishedAt: Date.now(), rows } : null;
      return rows;
    })
    .finally(() => {
      if (inflight.get(id) === run) inflight.delete(id);
    });
  inflight.set(id, run);
  return run;
}

/**
 * The Grind Dashboard's load (`shared-grind-dashboard`): every game's live
 * roster and parties in one request instead of two selects per game, which
 * were slow sent together after an idle period. Each query's rows are stored
 * in its own Load Cache entry, so game pages paint from them too. Rejects as a
 * whole: one failed request fails every game.
 */
export const loadDashboard: DashboardLoader = async (userId, sources) => {
  if (!DB_ENABLED || sources.length === 0) {
    return sources.map((source) => ({
      entities: source.roster.map([]),
      parties: source.parties.map([]),
    }));
  }
  const rows = await request(userId, queriesOf(sources));
  return sources.map((source) => ({
    entities: source.roster.map(rows[source.roster.query.table]),
    parties: source.parties.map(rows[source.parties.query.table]),
  }));
};

/**
 * Warms every given game's Load Cache entries with one request, unless all of
 * them are under `PREFETCH_FRESH_MS` old. Never rejects. `boot` marks the
 * warm-up sent at page boot, the only request a later load may reuse.
 */
export async function prefetchDashboard(
  userId: string,
  sources: readonly BriefSource[],
  boot = false,
): Promise<void> {
  if (!DB_ENABLED || sources.length === 0) return;
  const queries = queriesOf(sources);
  const recent = queries.every((q) => {
    const entry = readEntry(q.key(userId));
    return !!entry && Date.now() - entry.at < PREFETCH_FRESH_MS;
  });
  if (recent) return;
  try {
    await request(userId, queries, boot);
  } catch {
    // Silent by design: the dashboard's own load reports errors.
  }
}
