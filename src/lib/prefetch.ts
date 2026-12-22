import { GAMES, type Game } from '@/lib/games';
import { peekPersistedUserId } from '@/lib/persistedSession';
import { settledUser } from '@/lib/loadCache';
import type { BriefSource } from '@/lib/briefSource';
import { prefetchDashboard } from '@/services/dashboardLoad';

/**
 * Navigation-intent prefetch (`shared-load-cache`): warms the Load Cache so
 * the page about to open refreshes from a warm cache. Fire-and-forget: it
 * never throws or rejects, does nothing signed out, and skips games without a
 * brief source. A query whose cached copy is under 30 s old is skipped (for
 * the whole-dashboard prefetch, when every copy is), so repeated hovers cost
 * nothing. Nothing here shows data: requests are
 * authorized by the session token (RLS), and the Load Cache stores rows only
 * for the user auth settles on.
 */
export function prefetchGame(game: Game): void {
  const userId = prefetchUser();
  if (!userId || !game.brief) return;
  void warm(game, userId);
}

/**
 * Prefetch every game with a brief source with one request (the dashboard's
 * combined load). A dashboard load that overlaps it shares the request.
 * `boot` marks the warm-up sent at page boot, whose rows a dashboard load
 * that just missed it may reuse.
 */
export function prefetchAll(games: readonly Game[] = GAMES, boot = false): void {
  const userId = prefetchUser();
  if (!userId) return;
  void warmAll(games, userId, boot);
}

/**
 * Boot-time warm-up, called once before auth settles: starts the opened
 * page's queries for the persisted user so the confirmed load joins them
 * instead of waiting for the sign-in check. `/dashboard` warms every game, a
 * game page its own game, any other path nothing.
 */
export function warmForPath(pathname: string, games: readonly Game[] = GAMES): void {
  if (pathname === '/dashboard') return prefetchAll(games, true);
  const game = games.find((g) => pathname === g.path || pathname.startsWith(`${g.path}/`));
  if (game) prefetchGame(game);
}

/** The settled user once auth has settled (null signed out), else the persisted one. */
function prefetchUser(): string | null {
  const settled = settledUser();
  return settled === undefined ? peekPersistedUserId() : settled;
}

async function warmAll(games: readonly Game[], userId: string, boot: boolean): Promise<void> {
  try {
    const resolved = await Promise.all(
      games.map((game) => (game.brief ? game.brief().catch(() => null) : null)),
    );
    const sources = resolved.filter((source): source is BriefSource => source !== null);
    await prefetchDashboard(userId, sources, boot);
  } catch {
    // A failed prefetch is invisible: the page's own load reports errors.
  }
}

async function warm(game: Game, userId: string): Promise<void> {
  try {
    const source = await game.brief!();
    await source.prefetch(userId);
  } catch {
    // A failed prefetch is invisible: the page's own load reports errors.
  }
}
