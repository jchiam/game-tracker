import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Party } from '@/types';
import type { Game } from '@/lib/games';
import type { BriefSource } from '@/lib/briefSource';
import type { PriorityEntity } from '@/utils/buildPriority';
import { useLoadUserId } from '@/hooks/useLoadUserId';
import { FRESH, type Freshness } from '@/lib/freshness';
import { loadDashboard, type DashboardLoader } from '@/services/dashboardLoad';

/** One game's load state on the Grind Dashboard. */
export type DashboardGameState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      source: BriefSource;
      entities: PriorityEntity[];
      parties: Party[];
      /** Anything but fresh: a Load Cache copy, read-only until its refetch lands. */
      freshness: Freshness;
    };

/** Where a ready game's rows came from (`freshness` is derived from it). */
type Origin = { kind: 'network' } | { kind: 'cache'; at: number; failed: boolean };

type StoredState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      source: BriefSource;
      entities: PriorityEntity[];
      parties: Party[];
      origin: Origin;
    };

/**
 * Grind Dashboard data (`shared-grind-dashboard`): resolves every game's
 * `brief` source, paints each game's Load Cache copy when both its roster and
 * its parties are cached, then refetches every game's live roster and parties
 * with one request (`loader`, the combined load). The games succeed or fail
 * together; `retry()` sends the request again, keeping cached copies on
 * screen. Nothing is read or requested until auth settles on a user
 * (`userId`); signed out, the map stays empty. Read-only: no pending saves,
 * no toasts.
 */
export function useGrindDashboard(
  session: Session | null,
  games: readonly Game[],
  isAuthLoading = false,
  loader: DashboardLoader = loadDashboard,
) {
  const userId = useLoadUserId(session, isAuthLoading);
  const [states, setStates] = useState<Record<string, StoredState>>({});
  // Latest load: a stale response (older retry, signed-out user) is dropped
  // instead of overwriting a newer one.
  const generation = useRef(0);

  const load = useCallback(
    async (forUser: string) => {
      const ticket = ++generation.current;
      const update = (next: (game: Game, prev: StoredState | undefined) => StoredState) => {
        if (generation.current !== ticket) return;
        setStates((all) => {
          const merged = { ...all };
          for (const game of games) if (game.brief) merged[game.id] = next(game, all[game.id]);
          return merged;
        });
      };
      const failed = (prev: StoredState | undefined): StoredState =>
        prev?.status === 'ready' && prev.origin.kind === 'cache'
          ? { ...prev, origin: { ...prev.origin, failed: true } }
          : { status: 'error' };

      // A retry from a failed refresh keeps the cached copies on screen.
      update((_game, prev) =>
        prev?.status === 'ready' && prev.origin.kind === 'cache'
          ? { ...prev, origin: { ...prev.origin, failed: false } }
          : { status: 'loading' },
      );

      // A source that fails to load (a chunk error) fails its own game only.
      const resolved = await Promise.all(
        games.map(async (game) => {
          try {
            return (await game.brief?.()) ?? null;
          } catch (e) {
            console.error(e);
            return null;
          }
        }),
      );
      const sourceOf = new Map<string, BriefSource>();
      games.forEach((game, i) => {
        const source = resolved[i];
        if (source) sourceOf.set(game.id, source);
      });

      const cached = new Map<string, StoredState>();
      for (const [id, source] of sourceOf) {
        const roster = source.readCachedRoster(forUser);
        const parties = source.readCachedParties(forUser);
        if (!roster || !parties) continue;
        cached.set(id, {
          status: 'ready',
          source,
          entities: roster.data,
          parties: parties.data,
          origin: { kind: 'cache', at: Math.min(roster.at, parties.at), failed: false },
        });
      }
      update((game, prev) => {
        if (!sourceOf.has(game.id)) return { status: 'error' };
        if (prev?.status === 'ready') return prev;
        return cached.get(game.id) ?? prev ?? { status: 'loading' };
      });

      try {
        const sources = [...sourceOf.values()];
        const loaded = await loader(forUser, sources);
        const fresh = new Map([...sourceOf.keys()].map((id, i) => [id, loaded[i]]));
        update((game, prev) => {
          const source = sourceOf.get(game.id);
          const rows = fresh.get(game.id);
          if (!source || !rows) return prev ?? { status: 'error' };
          return { status: 'ready', source, ...rows, origin: { kind: 'network' } };
        });
      } catch (e) {
        console.error(e);
        update((game, prev) => (sourceOf.has(game.id) ? failed(prev) : { status: 'error' }));
      }
    },
    [games, loader],
  );

  useEffect(() => {
    // Invalidate any in-flight load from a previous user.
    generation.current += 1;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStates({});
    if (userId) void load(userId);
  }, [userId, load]);

  const retry = () => {
    if (userId) void load(userId);
  };

  const view: Record<string, DashboardGameState> = {};
  for (const [id, state] of Object.entries(states)) {
    view[id] = state.status === 'ready' ? toView(state) : state;
  }

  return { states: view, retry, userId };
}

function toView({
  origin,
  ...ready
}: Extract<StoredState, { status: 'ready' }>): DashboardGameState {
  const freshness: Freshness =
    origin.kind === 'cache'
      ? { status: origin.failed ? 'cached-error' : 'cached', updatedAt: origin.at }
      : FRESH;
  return { ...ready, freshness };
}
