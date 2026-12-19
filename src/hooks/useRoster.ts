import { useState, useEffect, useCallback, useRef } from 'react';
import { type Session } from '@supabase/supabase-js';
import Fuse from 'fuse.js';
import { usePendingSaves } from '@/hooks/usePendingSaves';
import { addToast, removeToast } from '@/utils/toast';
import { UNDO_TOAST_MS } from '@/config/roster';
import type { LoadedRoster } from '@/services/rosterPersistence';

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
  } = config;
  const [availableEntities] = useState<TBase[]>(allEntities);
  const [trackedEntities, setTrackedEntities] = useState<TTracked[]>([]);
  // Removed (soft-deleted) entities with their full build, so a re-add or an
  // Undo restores them optimistically with no fetch.
  const [removedEntities, setRemovedEntities] = useState<TTracked[]>([]);
  const removedRef = useRef<TTracked[]>([]);
  // eslint-disable-next-line react-hooks/refs
  removedRef.current = removedEntities;
  const [isInitialLoad, setIsInitialLoad] = useState(true);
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

  // Load from DB on session change
  useEffect(() => {
    if (isAuthLoading) return;
    if (!session?.user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTrackedEntities([]);
      setRemovedEntities([]);
      setIsInitialLoad(false);
      return;
    }
    let isMounted = true;
    (async () => {
      try {
        const roster = await loadFromDB(session.user.id);
        if (isMounted) {
          setTrackedEntities(roster.live);
          setRemovedEntities(roster.removed);
          setIsLoadError(false);
        }
      } catch (e) {
        console.error(e);
        if (isMounted) setIsLoadError(true);
      } finally {
        if (isMounted) setIsInitialLoad(false);
      }
    })();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, isAuthLoading, retryCount]);

  const addEntity = async (base: TBase) => {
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
    }
  };

  /**
   * Soft remove: the entity leaves the roster at once and joins the removed
   * entities with its build; the toast offers Undo. An entity whose insert
   * never resolved has no row, so it is only dropped locally.
   */
  const removeEntity = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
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
    }
  };

  /**
   * Brings a removed entity back with the build it had when removed — the
   * path both Undo and re-adding take. In-flight guarded like an insert.
   */
  const restoreEntity = async (id: string) => {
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
    const row = trackedRef.current.find((t) => t.id === id);
    setTrackedEntities((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    if (row?.dbId && updateEntity) {
      const dbId = row.dbId;
      if (!patchSnapshots.current[dbId]) patchSnapshots.current[dbId] = row;
      queueUpdate(dbId, patch, async (merged) => {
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

  const retryLoad = () => {
    setIsLoadError(false);
    setIsInitialLoad(true);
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
    pendingSaveCount,
    queueUpdate,
    queueAction,
    addEntity,
    removeEntity,
    restoreEntity,
    applyPatch,
    makeFieldUpdater,
    filterRoster,
  };
}
