import {
  useState,
  useEffect,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { type Session } from '@supabase/supabase-js';
import type { PartySaveResult } from '@/types';
import { addToast } from '@/utils/toast';
import type { CachedLoad } from '@/services/rosterPersistence';
import { useLoadUserId } from '@/hooks/useLoadUserId';
import { FRESH, type Freshness } from '@/lib/freshness';

export interface PartyConfig<TParty, TMember> {
  loadParties: (userId: string) => Promise<TParty[]>;
  /** Load Cache copy, painted at once while `loadParties` refetches (`shared-load-cache`). */
  readCached?: (userId: string) => CachedLoad<TParty[]> | null;
  /** Refetches into the Load Cache after a write that does not reload. */
  refreshCache?: (userId: string) => Promise<void>;
  saveParty: (
    userId: string,
    party: Partial<TParty> & { members: TMember[] },
  ) => Promise<PartySaveResult>;
  deleteParty: (partyId: string) => Promise<boolean>;
  /** Lowercase nouns for toast copy, e.g. { party: 'lineup', parties: 'lineups' }. */
  nouns: { party: string; parties: string };
}

/**
 * Shared party-lineup lifecycle for the per-game party hooks. Concentrates the
 * load-on-session effect (with load-error state and retry, mirroring
 * `useRoster`), the save-then-reload flow, confirmed delete, and the manual
 * refresh. The hook owns mutation feedback: every failed outcome the service
 * reports reaches the user as a toast — the same placement as `useRoster`'s
 * add/remove toasts. Per-game hooks supply the typed service fns and layer on
 * any game-specific extras (e.g. favorite toggling).
 */
export function useParties<TParty extends { id: string }, TMember>(
  session: Session | null,
  config: PartyConfig<TParty, TMember>,
  isAuthLoading = false,
) {
  const {
    loadParties,
    saveParty: apiSaveParty,
    deleteParty: apiDeleteParty,
    nouns,
    readCached,
    refreshCache,
  } = config;
  const loadUserId = useLoadUserId(session, isAuthLoading);
  // The Load Cache copy painted on the first render, before any fetch.
  const [seed] = useState(() => (loadUserId && readCached ? readCached(loadUserId) : null));
  const [parties, setParties] = useState<TParty[]>(seed?.data ?? []);
  const [isInitialLoad, setIsInitialLoad] = useState(!seed);
  // Where the parties on screen came from (mirrors useRoster).
  const [source, setSource] = useState<PartySource>(() =>
    seed ? { kind: 'cache', at: seed.at, failed: false } : { kind: 'none' },
  );
  const shownFromCacheRef = useRef(false);
  // eslint-disable-next-line react-hooks/refs
  shownFromCacheRef.current = source.kind === 'cache';
  const [isLoadError, setIsLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  // Always holds the latest parties — read for rollback snapshots without
  // capturing state inside an (impure) updater.
  const partiesRef = useRef<TParty[]>([]);
  // eslint-disable-next-line react-hooks/refs
  partiesRef.current = parties;

  // The user whose parties are on screen and the latest load request: a
  // superseded or unmounted response is dropped, and auth settling on the same
  // user neither cancels nor repeats the request in flight.
  const shownUser = useRef<string | null>(seed ? loadUserId : null);
  const request = useRef({ user: null as string | null, retry: -1, id: 0 });
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!loadUserId) {
      if (isAuthLoading) return;
      request.current = { user: null, retry: retryCount, id: request.current.id + 1 };
      shownUser.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setParties([]);
      setSource({ kind: 'none' });
      setIsInitialLoad(false);
      return;
    }
    if (request.current.user === loadUserId && request.current.retry === retryCount) return;
    if (shownUser.current !== loadUserId) {
      const cached = readCached?.(loadUserId) ?? null;
      setParties(cached?.data ?? []);
      setSource(cached ? { kind: 'cache', at: cached.at, failed: false } : { kind: 'none' });
      setIsLoadError(false);
      shownUser.current = loadUserId;
      setIsInitialLoad(!cached);
    } else if (!shownFromCacheRef.current) {
      setIsInitialLoad(true);
    }
    const id = request.current.id + 1;
    request.current = { user: loadUserId, retry: retryCount, id };
    const isCurrent = () => isMounted.current && request.current.id === id;
    (async () => {
      try {
        const data = await loadParties(loadUserId);
        if (!isCurrent()) return;
        setParties(data);
        setSource({ kind: 'network' });
        setIsLoadError(false);
      } catch (e) {
        console.error(e);
        if (!isCurrent()) return;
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
  // Writes are ignored unless fresh (`shared-parties`: read-only until fresh).
  const canWrite = () => freshness.status === 'fresh';
  /** After a write that does not reload, refetch into the Load Cache. */
  const onWritten = () => {
    if (session?.user && refreshCache) void refreshCache(session.user.id);
  };

  /** Refetch after a failure; a cached copy stays on screen while it runs. */
  const retryLoad = () => {
    if (source.kind === 'cache') {
      setSource({ ...source, failed: false });
    } else {
      setIsLoadError(false);
      setIsInitialLoad(true);
    }
    setRetryCount((n) => n + 1);
  };

  /**
   * Reload after a mutation or on demand. Keeps the existing list on failure
   * and flags a load error so the tab offers Retry.
   */
  const reload = async (userId: string, failureMessage: string) => {
    try {
      const data = await loadParties(userId);
      setParties(data);
      setIsLoadError(false);
    } catch (e) {
      console.error(e);
      setIsLoadError(true);
      addToast(failureMessage, 'error');
    }
  };

  const saveParty = async (
    party: Partial<TParty> & { members: TMember[] },
  ): Promise<PartySaveResult> => {
    if (!session?.user || !canWrite()) return { partyId: null };
    const result = await apiSaveParty(session.user.id, party);
    if (!result.partyId) {
      addToast(`Couldn't save ${nouns.party}. Please try again.`, 'error');
      return result;
    }
    await reload(session.user.id, `Saved, but couldn't refresh your ${nouns.parties}.`);
    return result;
  };

  const deleteParty = async (partyId: string) => {
    if (!session?.user || !canWrite()) return false;
    const success = await apiDeleteParty(partyId);
    if (success) {
      setParties((prev) => prev.filter((p) => p.id !== partyId));
      onWritten();
    } else {
      addToast(`Couldn't delete ${nouns.party}. Please try again.`, 'error');
    }
    return success;
  };

  const refreshParties = async () => {
    if (session?.user) {
      await reload(session.user.id, `Couldn't refresh your ${nouns.parties}.`);
    }
  };

  return {
    parties,
    setParties,
    partiesRef,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    /** For per-game write extras (favorite toggle): `makeFavoriteToggle`'s guard. */
    writeGuard: { canWrite, onWritten },
    saveParty,
    deleteParty,
    refreshParties,
  };
}

type PartySource =
  { kind: 'none' } | { kind: 'network' } | { kind: 'cache'; at: number; failed: boolean };

/** Read-only guard and post-write cache refresh for a party write outside the hook. */
export interface PartyWriteGuard {
  canWrite: () => boolean;
  onWritten: () => void;
}

/**
 * Builds an optimistic favorite-toggle for the games that support it. Applies
 * the change locally, persists it, and reverts to the pre-toggle snapshot with
 * an error toast if the write reports failure — keeping local state from
 * silently diverging. Snapshots from a ref so the capture survives React's
 * dev-mode double-invoke of state updaters.
 */
export function makeFavoriteToggle<TParty extends { id: string; isFavorited?: boolean }>(
  setParties: Dispatch<SetStateAction<TParty[]>>,
  partiesRef: MutableRefObject<TParty[]>,
  persist: (partyId: string, value: boolean) => Promise<boolean>,
  guard?: PartyWriteGuard,
) {
  return async (partyId: string, value: boolean) => {
    if (guard && !guard.canWrite()) return;
    const snapshot = partiesRef.current;
    setParties((prev) => prev.map((p) => (p.id === partyId ? { ...p, isFavorited: value } : p)));
    let ok = false;
    try {
      ok = await persist(partyId, value);
    } catch (e) {
      console.error(e);
    }
    if (!ok) {
      setParties(snapshot);
      addToast("Couldn't update favorite. Please try again.", 'error');
    } else {
      guard?.onWritten();
    }
  };
}
