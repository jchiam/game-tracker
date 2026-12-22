import { useState, useEffect, useCallback, useRef } from 'react';
import { type Session } from '@supabase/supabase-js';
import Fuse from 'fuse.js';
import { usePendingSaves } from '@/hooks/usePendingSaves';
import { addToast, removeToast } from '@/utils/toast';
import { UNDO_TOAST_MS } from '@/config/roster';
import type { CachedLoad, LoadedRoster } from '@/services/rosterPersistence';
import { useLoadUserId } from '@/hooks/useLoadUserId';
import { FRESH, type Freshness } from '@/lib/freshness';

/**
 * Minimum shape every game's base entity must satisfy.
 */
export interface RosterBase {
  id: string;
}

/**
 * Minimum shape every game's tracked entity must satisfy. The roster skeleton
 * relies on `id` (local identity), `dbId` (DB row id, absent until insert
 * resolves), `name` (search/sort), and `isFavorited` (favorited-first sort).
 */
export interface RosterTracked {
  id: string;
  dbId?: string;
  name: string;
  isFavorited: boolean;
}

export interface RosterConfig<
  TBase extends RosterBase,
  TTracked extends RosterTracked,
  TPatch extends Partial<TTracked> = Partial<TTracked>,
> {
  allEntities: TBase[];
  /** Live and removed (soft-deleted) entities for the profile. */
  loadFromDB: (userId: string) => Promise<LoadedRoster<TTracked>>;
  /** Load Cache copy, painted at once while `loadFromDB` refetches (`shared-load-cache`). */
  readCached?: (userId: string) => CachedLoad<LoadedRoster<TTracked>> | null;
  /** Refetches into the Load Cache after the roster's writes drain. */
  refreshCache?: (userId: string) => Promise<void>;
  insertEntity: (userId: string, entityId: string) => Promise<string | null>;
  /** Soft-deletes the row: it and its children stay, marked removed. */
  deleteEntity: (dbId: string) => Promise<void>;
  /** Clears a soft delete, making the row and its build live again. */
  restoreEntity: (dbId: string) => Promise<void>;
  /**
   * Persist a partial update for one tracked row. Required for `applyPatch` /
   * `makeFieldUpdater`; without it patches stay local-only.
   */
  updateEntity?: (dbId: string, patch: TPatch) => Promise<void>;
  /** Build the optimistic tracked entity from its base record. */
  createTracked: (base: TBase) => TTracked;
  /** Noun used in toast messages, e.g. "character" / "characters". */
  nounSingular: string;
  nounPlural: string;
  /** Fuse.js search keys for `filterRoster`. */
  fuseKeys: string[];
}

type LoadSource =
  { kind: 'none' } | { kind: 'network' } | { kind: 'cache'; at: number; failed: boolean };
const NO_SOURCE: LoadSource = { kind: 'none' };
const NETWORK_SOURCE: LoadSource = { kind: 'network' };

export interface FieldUpdaterOptions<V> {
  /** Inclusive [min, max] applied when the incoming value is a number. */
  clamp?: [number, number];
  /** Normalize the incoming value before it is stored and saved (e.g. dedupe a list). */
  transform?: (value: V) => V;
}

/**
 * Shared roster lifecycle for the per-game tracking hooks. Concentrates the
 * load effect, optimistic add/remove with rollback, the in-flight insert dedup,
 * the debounced-save wiring, and the Fuse search + favorited-first sort
 * primitive. Per-game hooks layer their typed field updaters on top, calling
 * the returned `queueUpdate` / `queueAction`.
 */
export function useRoster<
  TBase extends RosterBase,
  TTracked extends RosterTracked,
  TPatch extends Partial<TTracked> = Partial<TTracked>,
>(session: Session | null, isAuthLoading: boolean, config: RosterConfig<TBase, TTracked, TPatch>) {
  const {
    allEntities,
    loadFromDB,
    insertEntity,
    deleteEntity,
    restoreEntity: restoreInDB,
    updateEntity,
    createTracked,
    readCached,
    refreshCache,
  } = config;
  const loadUserId = useLoadUserId(session, isAuthLoading);
  // The Load Cache copy painted on the first render, before any fetch.
  const [seed] = useState(() => (loadUserId && readCached ? readCached(loadUserId) : null));
  const [availableEntities] = useState<TBase[]>(allEntities);
  const [trackedEntities, setTrackedEntities] = useState<TTracked[]>(seed?.data.live ?? []);
  // Removed (soft-deleted) entities with their full build, so a re-add or an
  // Undo restores them optimistically with no fetch.
  const [removedEntities, setRemovedEntities] = useState<TTracked[]>(seed?.data.removed ?? []);
  const removedRef = useRef<TTracked[]>([]);
  // eslint-disable-next-line react-hooks/refs
  removedRef.current = removedEntities;
  const [isInitialLoad, setIsInitialLoad] = useState(!seed);
  // Where the roster on screen came from: nothing yet, the Load Cache (with its
  // load time, and whether its refetch failed), or the network.
  const [source, setSource] = useState<LoadSource>(() =>
    seed ? { kind: 'cache', at: seed.at, failed: false } : NO_SOURCE,
  );
  const shownFromCacheRef = useRef(false);
  // eslint-disable-next-line react-hooks/refs
  shownFromCacheRef.current = source.kind === 'cache';
  const [isLoadError, setIsLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Track in-flight inserts to prevent race condition on rapid adds
  const pendingInserts = useRef<Set<string>>(new Set());
  // In-flight soft deletes by entity id: a restore waits for its remove so the
  // two writes reach the DB in order (an Undo pressed at once).
  const pendingRemovals = useRef<Map<string, Promise<void>>>(new Map());
  // Ref always holds the latest trackedEntities to avoid stale closures in update functions
  const trackedRef = useRef<TTracked[]>([]);
  // eslint-disable-next-line react-hooks/refs
  trackedRef.current = trackedEntities;
  // Pre-edit row snapshots keyed by dbId, captured when a row's first pending
  // patch is queued and released when its debounced write starts. A failed
  // write restores only the fields in the failed payload from this snapshot.
  const patchSnapshots = useRef<Record<string, TTracked>>({});

  const { pendingSaveCount, queueUpdate, queueAction } = usePendingSaves(1000, () =>
    addToast('Failed to save changes. Please try again.', 'error'),
  );

  // The user whose roster is on screen, the latest load request, and whether
  // the hook is mounted: a response for a superseded request or another user
  // is dropped, and an effect re-run (auth settling on the same user) does not
  // cancel or repeat the request already in flight.
  const shownUser = useRef<string | null>(seed ? loadUserId : null);
  const request = useRef({ user: null as string | null, retry: -1, id: 0 });
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Load on session change: paint the Load Cache copy, then refetch.
  useEffect(() => {
    if (!loadUserId) {
      if (isAuthLoading) return;
      request.current = { user: null, retry: retryCount, id: request.current.id + 1 };
      shownUser.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTrackedEntities([]);
      setRemovedEntities([]);
      setSource(NO_SOURCE);
      setIsInitialLoad(false);
      return;
    }
    if (request.current.user === loadUserId && request.current.retry === retryCount) return;
    if (shownUser.current !== loadUserId) {
      // Another user than the one on screen: their cached copy, or the loader.
      const cached = readCached?.(loadUserId) ?? null;
      setTrackedEntities(cached?.data.live ?? []);
      setRemovedEntities(cached?.data.removed ?? []);
      setSource(cached ? { kind: 'cache', at: cached.at, failed: false } : NO_SOURCE);
      setIsInitialLoad(!cached);
      setIsLoadError(false);
      shownUser.current = loadUserId;
    }
    const id = request.current.id + 1;
    request.current = { user: loadUserId, retry: retryCount, id };
    const isCurrent = () => isMounted.current && request.current.id === id;
    (async () => {
      try {
        const roster = await loadFromDB(loadUserId);
        if (!isCurrent()) return;
        setTrackedEntities(roster.live);
        setRemovedEntities(roster.removed);
        setSource(NETWORK_SOURCE);
        setIsLoadError(false);
      } catch (e) {
        console.error(e);
        if (!isCurrent()) return;
        // A cached copy stays on screen, read-only, with Retry on its
        // freshness line; without one the page error state shows.
        setSource((prev) => (prev.kind === 'cache' ? { ...prev, failed: true } : prev));
        setIsLoadError(!shownFromCacheRef.current);
      } finally {
        if (isCurrent()) setIsInitialLoad(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadUserId, isAuthLoading, retryCount]);

  const freshness: Freshness =
    source.kind === 'cache'
      ? { status: source.failed ? 'cached-error' : 'cached', updatedAt: source.at }
      : FRESH;
  // Mutations are ignored unless fresh (`shared-roster`: read-only until fresh).
  const isWritable = useRef(true);
  // eslint-disable-next-line react-hooks/refs
  isWritable.current = freshness.status === 'fresh';

  // Once the roster's writes drain, refetch into the Load Cache so the next
  // visit (or the dashboard) starts from the saved state.
  const cacheDirty = useRef(false);
  const [writeTick, setWriteTick] = useState(0);
  const noteWrite = () => {
    cacheDirty.current = true;
    setWriteTick((n) => n + 1);
  };
  useEffect(() => {
    if (!cacheDirty.current || pendingSaveCount > 0 || !session?.user || !refreshCache) return;
    cacheDirty.current = false;
    void refreshCache(session.user.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSaveCount, writeTick]);

  const guardedQueueUpdate: typeof queueUpdate = (...args) => {
    if (!isWritable.current) return;
    noteWrite();
    queueUpdate(...args);
  };
  const guardedQueueAction: typeof queueAction = (...args) => {
    if (!isWritable.current) return;
    noteWrite();
    queueAction(...args);
  };

  const addEntity = async (base: TBase) => {
    if (!isWritable.current) return;
    if (!session) {
      addToast(`Please log in to add ${config.nounPlural}.`, 'warning');
      return;
    }
    // Check both local state AND in-flight inserts to prevent duplicates
    if (trackedRef.current.some((t) => t.id === base.id)) return;
    if (pendingInserts.current.has(base.id)) return;
    // A removed entity comes back with its old build instead of a new row.
    if (removedRef.current.some((t) => t.id === base.id)) {
      await restoreEntity(base.id);
      return;
    }

    pendingInserts.current.add(base.id);
    const newEntity = createTracked(base);
    setTrackedEntities((prev) => [...prev, newEntity]);
    try {
      const dbId = await insertEntity(session.user.id, base.id);
      if (dbId)
        setTrackedEntities((prev) => prev.map((t) => (t.id === base.id ? { ...t, dbId } : t)));
    } catch (e) {
      console.error(e);
      setTrackedEntities((prev) => prev.filter((t) => t.id !== base.id));
      addToast(`Failed to add ${config.nounSingular}. Please try again.`, 'error');
    } finally {
      pendingInserts.current.delete(base.id);
      noteWrite();
    }
  };

  /**
   * Soft remove: the entity leaves the roster at once and joins the removed
   * entities with its build; the toast offers Undo. An entity whose insert
   * never resolved has no row, so it is only dropped locally.
   */
  const removeEntity = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isWritable.current) return;
    const toRemove = trackedRef.current.find((t) => t.id === id);
    if (!toRemove) return;
    const snapshot = trackedRef.current;
    setTrackedEntities((prev) => prev.filter((t) => t.id !== id));
    if (!toRemove.dbId) return;
    setRemovedEntities((prev) => [...prev.filter((t) => t.id !== id), toRemove]);
    const undoToastId = addToast(`Removed ${toRemove.name}`, 'info', {
      durationMs: UNDO_TOAST_MS,
      action: { label: 'Undo', onClick: () => void restoreEntity(id) },
    });
    const removal = deleteEntity(toRemove.dbId);
    pendingRemovals.current.set(id, removal);
    try {
      await removal;
    } catch (err) {
      console.error(err);
      setTrackedEntities(snapshot);
      setRemovedEntities((prev) => prev.filter((t) => t.id !== id));
      removeToast(undoToastId);
      addToast(`Failed to remove ${config.nounSingular}. Please try again.`, 'error');
    } finally {
      if (pendingRemovals.current.get(id) === removal) pendingRemovals.current.delete(id);
      noteWrite();
    }
  };

  /**
   * Brings a removed entity back with the build it had when removed — the
   * path both Undo and re-adding take. In-flight guarded like an insert.
   */
  const restoreEntity = async (id: string) => {
    if (!isWritable.current) return;
    const entity = removedRef.current.find((t) => t.id === id);
    if (!entity?.dbId) return;
    if (trackedRef.current.some((t) => t.id === id)) return;
    if (pendingInserts.current.has(id)) return;
    pendingInserts.current.add(id);
    setRemovedEntities((prev) => prev.filter((t) => t.id !== id));
    setTrackedEntities((prev) => [...prev, entity]);
    try {
      await pendingRemovals.current.get(id)?.catch(() => {});
      await restoreInDB(entity.dbId);
    } catch (err) {
      console.error(err);
      setTrackedEntities((prev) => prev.filter((t) => t.id !== id));
      setRemovedEntities((prev) => [...prev, entity]);
      addToast(`Failed to restore ${config.nounSingular}. Please try again.`, 'error');
    } finally {
      pendingInserts.current.delete(id);
      noteWrite();
    }
  };

  /**
   * Optimistic partial update for one tracked row: set state, then debounce the
   * DB write through `queueUpdate` (merged per dbId). Rows without a `dbId`
   * (insert still in flight) update locally only — same contract the per-game
   * hand-written updaters had.
   *
   * On write failure the fields in the failed merged payload roll back to the
   * snapshot taken before the row's first pending patch; the error is rethrown
   * so `usePendingSaves` still raises its toast. Patches to other fields keep
   * their values.
   */
  const applyPatch = (id: string, patch: TPatch) => {
    if (!isWritable.current) return;
    const row = trackedRef.current.find((t) => t.id === id);
    setTrackedEntities((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    if (row?.dbId && updateEntity) {
      const dbId = row.dbId;
      if (!patchSnapshots.current[dbId]) patchSnapshots.current[dbId] = row;
      guardedQueueUpdate(dbId, patch, async (merged) => {
        const before = patchSnapshots.current[dbId];
        delete patchSnapshots.current[dbId];
        try {
          await updateEntity(dbId, merged as TPatch);
        } catch (e) {
          if (before) {
            const restored: Partial<TTracked> = {};
            for (const key of Object.keys(merged) as (keyof TTracked)[]) {
              restored[key] = before[key];
            }
            setTrackedEntities((prev) =>
              prev.map((t) => (t.dbId === dbId ? { ...t, ...restored } : t)),
            );
          }
          throw e;
        }
      });
    }
  };

  /**
   * Single-field updater factory over `applyPatch`. Clamp bounds and value
   * transforms live here as config so per-game hooks declare updaters as data:
   * `makeFieldUpdater('level', { clamp: [1, 80] })`.
   */
  const makeFieldUpdater =
    <K extends keyof TTracked & keyof TPatch & string>(
      field: K,
      options?: FieldUpdaterOptions<TTracked[K]>,
    ) =>
    (id: string, value: TTracked[K]) => {
      let next = value;
      if (options?.clamp && typeof next === 'number') {
        const [min, max] = options.clamp;
        next = Math.min(max, Math.max(min, next)) as TTracked[K];
      }
      if (options?.transform) next = options.transform(next);
      applyPatch(id, { [field]: next } as unknown as TPatch);
    };

  /**
   * Fuse search (when a term is present) followed by favorited-first ordering
   * with an alphabetical tiebreak. A per-game `secondaryCompare` slots between
   * the favorited check and the alpha fallback to express SCORE / LEVEL sorts.
   *
   * Runs over `entities` when given (basis-snapshot projection — see
   * `useRosterView`), otherwise the live roster via `trackedRef`. Reading the
   * ref instead of state keeps this callback referentially stable across
   * edits — load-bearing: a per-edit identity change would cascade into the
   * page-level filter function and refresh every projection basis, silently
   * defeating deferred eviction.
   */
  const filterRoster = useCallback(
    (
      searchTerm: string,
      secondaryCompare?: (a: TTracked, b: TTracked) => number,
      entities?: TTracked[],
    ) => {
      let result = entities ?? trackedRef.current;
      if (searchTerm.trim()) {
        const fuse = new Fuse(result, { keys: config.fuseKeys, threshold: 0.3 });
        result = fuse.search(searchTerm).map((r) => r.item);
      }
      return [...result].sort((a, b) => {
        if (a.isFavorited && !b.isFavorited) return -1;
        if (!a.isFavorited && b.isFavorited) return 1;
        if (secondaryCompare) {
          const diff = secondaryCompare(a, b);
          if (diff !== 0) return diff;
        }
        return a.name.localeCompare(b.name);
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /**
   * Refetch after a failure: from the page error state (loader again), or from
   * a failed refresh of a cached copy (the copy stays on screen).
   */
  const retryLoad = () => {
    if (source.kind === 'cache') {
      setSource({ ...source, failed: false });
    } else {
      setIsLoadError(false);
      setIsInitialLoad(true);
    }
    setRetryCount((n) => n + 1);
  };

  return {
    availableEntities,
    trackedEntities,
    removedEntities,
    setTrackedEntities,
    trackedRef,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    queueUpdate: guardedQueueUpdate,
    queueAction: guardedQueueAction,
    addEntity,
    removeEntity,
    restoreEntity,
    applyPatch,
    makeFieldUpdater,
    filterRoster,
  };
}
