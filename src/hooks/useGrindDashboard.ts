import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Party } from '@/types';
import type { Game } from '@/lib/games';
import type { BriefSource } from '@/lib/briefSource';
import type { PriorityEntity } from '@/utils/buildPriority';

/** One game's load state on the Grind Dashboard. */
export type DashboardGameState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; source: BriefSource; entities: PriorityEntity[]; parties: Party[] };

/**
 * Grind Dashboard data (`shared-grind-dashboard`): for every game with a
 * `brief` source, loads the source, then the user's live roster and parties in
 * parallel. Games load and fail independently; `retry(gameId)` reloads one.
 * Signed out, nothing is requested and the map stays empty. Read-only: no
 * pending saves, no toasts.
 */
export function useGrindDashboard(session: Session | null, games: readonly Game[]) {
  const userId = session?.user?.id ?? null;
  const [states, setStates] = useState<Record<string, DashboardGameState>>({});
  // Latest request per game: a stale response (older retry, signed-out user)
  // is dropped instead of overwriting a newer one.
  const generation = useRef<Record<string, number>>({});

  const load = useCallback(async (game: Game, forUser: string) => {
    if (!game.brief) return;
    const ticket = (generation.current[game.id] ?? 0) + 1;
    generation.current[game.id] = ticket;
    const set = (state: DashboardGameState) => {
      if (generation.current[game.id] !== ticket) return;
      setStates((prev) => ({ ...prev, [game.id]: state }));
    };
    set({ status: 'loading' });
    try {
      const source = await game.brief();
      const [entities, parties] = await Promise.all([
        source.loadRoster(forUser),
        source.loadParties(forUser),
      ]);
      set({ status: 'ready', source, entities, parties });
    } catch (e) {
      console.error(e);
      set({ status: 'error' });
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

  return { states, retry };
}
