import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Party } from '@/types';
import type { Game } from '@/lib/games';
import type { BriefSource } from '@/lib/briefSource';
import type { PriorityEntity } from '@/utils/buildPriority';
import { useLoadUserId } from '@/hooks/useLoadUserId';
import { FRESH, type Freshness } from '@/lib/freshness';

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
 * Grind Dashboard data (`shared-grind-dashboard`): for every game with a
 * `brief` source, loads the source, paints its Load Cache copy when both the
 * roster and the parties are cached, then refetches the user's live roster
 * and parties in parallel. Games load and fail independently; `retry(gameId)`
 * reloads one, keeping a cached copy on screen. Nothing is read or requested
 * until auth settles on a user (`userId`); signed out, the map stays empty. Read-only: no pending saves, no toasts.
 */
export function useGrindDashboard(
  session: Session | null,
  games: readonly Game[],
  isAuthLoading = false,
) {
  const userId = useLoadUserId(session, isAuthLoading);
  const [states, setStates] = useState<Record<string, StoredState>>({});
  // Latest request per game: a stale response (older retry, signed-out user)
  // is dropped instead of overwriting a newer one.
  const generation = useRef<Record<string, number>>({});

  const load = useCallback(async (game: Game, forUser: string) => {
    if (!game.brief) return;
    const ticket = (generation.current[game.id] ?? 0) + 1;
    generation.current[game.id] = ticket;
    const update = (next: (prev: StoredState | undefined) => StoredState) => {
      if (generation.current[game.id] !== ticket) return;
      setStates((all) => ({ ...all, [game.id]: next(all[game.id]) }));
    };
    // A retry from a failed refresh keeps the cached copy on screen.
    update((prev) =>
      prev?.status === 'ready' && prev.origin.kind === 'cache'
        ? { ...prev, origin: { ...prev.origin, failed: false } }
        : { status: 'loading' },
    );
    try {
      const source = await game.brief();
      const cachedRoster = source.readCachedRoster(forUser);
      const cachedParties = source.readCachedParties(forUser);
      if (cachedRoster && cachedParties) {
        update((prev) =>
          prev?.status === 'ready'
            ? prev
            : {
                status: 'ready',
                source,
                entities: cachedRoster.data,
                parties: cachedParties.data,
                origin: {
                  kind: 'cache',
                  at: Math.min(cachedRoster.at, cachedParties.at),
                  failed: false,
                },
              },
        );
      }
      const [entities, parties] = await Promise.all([
        source.loadRoster(forUser),
        source.loadParties(forUser),
      ]);
      update(() => ({ status: 'ready', source, entities, parties, origin: { kind: 'network' } }));
    } catch (e) {
      console.error(e);
      update((prev) =>
        prev?.status === 'ready' && prev.origin.kind === 'cache'
          ? { ...prev, origin: { ...prev.origin, failed: true } }
          : { status: 'error' },
      );
    }
  }, []);

  useEffect(() => {
    // Invalidate every in-flight request from a previous user.
    for (const id of Object.keys(generation.current)) generation.current[id] += 1;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStates({});
    if (!userId) return;
    for (const game of games) void load(game, userId);
  }, [userId, games, load]);

  const retry = (gameId: string) => {
    const game = games.find((g) => g.id === gameId);
    if (game && userId) void load(game, userId);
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
