import { GAMES, type Game } from '@/lib/games';
import { peekPersistedUserId } from '@/lib/persistedSession';
import { settledUser } from '@/lib/loadCache';

/**
 * Navigation-intent prefetch (`shared-load-cache`): warms the Load Cache so
 * the page about to open refreshes from a warm cache. Fire-and-forget: it
 * never throws or rejects, does nothing signed out, and skips games without a
 * brief source. The factories skip a query whose cached copy is under 30 s
 * old, so repeated hovers cost nothing. Nothing here shows data: requests are
 * authorized by the session token (RLS), and the Load Cache stores rows only
 * for the user auth settles on.
 */
export function prefetchGame(game: Game): void {
  const userId = prefetchUser();
  if (!userId || !game.brief) return;
  void warm(game, userId);
}

/** Prefetch every game with a brief source (the dashboard's whole load). */
export function prefetchAll(games: readonly Game[] = GAMES): void {
  const userId = prefetchUser();
  if (!userId) return;
  for (const game of games) if (game.brief) void warm(game, userId);
}

/**
 * Boot-time warm-up, called once before auth settles: starts the opened
 * page's queries for the persisted user so the confirmed load joins them
 * instead of waiting for the sign-in check. `/dashboard` warms every game, a
 * game page its own game, any other path nothing.
 */
export function warmForPath(pathname: string, games: readonly Game[] = GAMES): void {
  if (pathname === '/dashboard') return prefetchAll(games);
  const game = games.find((g) => pathname === g.path || pathname.startsWith(`${g.path}/`));
  if (game) prefetchGame(game);
}

/** The settled user once auth has settled (null signed out), else the persisted one. */
function prefetchUser(): string | null {
  const settled = settledUser();
  return settled === undefined ? peekPersistedUserId() : settled;
}

async function warm(game: Game, userId: string): Promise<void> {
  try {
    const source = await game.brief!();
    await source.prefetch(userId);
  } catch {
    // A failed prefetch is invisible: the page's own load reports errors.
  }
}
