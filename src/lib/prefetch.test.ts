import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prefetchAll, prefetchGame, warmForPath } from '@/lib/prefetch';
import { settleCache } from '@/lib/loadCache';
import { dashGame } from '@/test/dashboard';
import type { Game } from '@/lib/games';

const { mockPeek } = vi.hoisted(() => ({ mockPeek: vi.fn<() => string | null>(() => null) }));
vi.mock('@/lib/persistedSession', () => ({ peekPersistedUserId: mockPeek }));
const { mockPrefetchDashboard } = vi.hoisted(() => ({
  mockPrefetchDashboard: vi.fn(
    async (_userId: string, _sources: readonly unknown[], _boot?: boolean) => {},
  ),
}));
vi.mock('@/services/dashboardLoad', () => ({ prefetchDashboard: mockPrefetchDashboard }));

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('prefetch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPeek.mockReturnValue('user-1');
  });

  it('does nothing without a persisted user', async () => {
    mockPeek.mockReturnValue(null);
    const brief = vi.fn();
    const game = { ...dashGame('hsr', 'HSR'), brief } as Game;
    prefetchGame(game);
    prefetchAll([game]);
    await flush();
    expect(brief).not.toHaveBeenCalled();
    expect(mockPrefetchDashboard).not.toHaveBeenCalled();
  });

  it('prefetches one game for the persisted user', async () => {
    const prefetch = vi.fn(async () => {});
    prefetchGame(dashGame('hsr', 'HSR', { prefetch }));
    await flush();
    expect(prefetch).toHaveBeenCalledWith('user-1');
  });

  it('prefetches every game with a brief in one combined request, skipping the rest', async () => {
    const hsr = dashGame('hsr', 'HSR');
    const zzz = dashGame('zzz', 'ZZZ');
    const noBrief = { ...dashGame('digimon', 'Digimon'), brief: undefined } as Game;
    prefetchAll([hsr, noBrief, zzz]);
    await flush();
    expect(mockPrefetchDashboard).toHaveBeenCalledTimes(1);
    expect(mockPrefetchDashboard).toHaveBeenCalledWith(
      'user-1',
      [await hsr.brief!(), await zzz.brief!()],
      false,
    );
  });

  it('leaves a game whose source fails to load out of the combined request', async () => {
    const hsr = dashGame('hsr', 'HSR');
    const broken = {
      ...dashGame('ae', 'AE'),
      brief: () => Promise.reject(new Error('chunk')),
    } as Game;
    prefetchAll([broken, hsr]);
    await flush();
    expect(mockPrefetchDashboard).toHaveBeenCalledWith('user-1', [await hsr.brief!()], false);
  });

  it('stays silent when the combined request fails', async () => {
    mockPrefetchDashboard.mockRejectedValueOnce(new Error('down'));
    expect(() => prefetchAll([dashGame('hsr', 'HSR')])).not.toThrow();
    await flush();
  });

  it('swallows a failing source or prefetch', async () => {
    const broken = {
      ...dashGame('ae', 'AE'),
      brief: () => Promise.reject(new Error('chunk')),
    } as Game;
    const failing = dashGame('hsr', 'HSR', { prefetch: () => Promise.reject(new Error('down')) });
    expect(() => prefetchAll([broken, failing])).not.toThrow();
    expect(() => prefetchGame(broken)).not.toThrow();
    await flush();
  });

  it('uses the settled user once auth settles, and nothing when it settled signed out', async () => {
    const prefetch = vi.fn(async () => {});
    const game = dashGame('hsr', 'HSR', { prefetch });
    settleCache('settled-user');
    prefetchGame(game);
    await flush();
    expect(prefetch).toHaveBeenLastCalledWith('settled-user');

    settleCache(null);
    prefetchGame(game);
    prefetchAll([game]);
    await flush();
    expect(prefetch).toHaveBeenCalledTimes(1);
    expect(mockPrefetchDashboard).not.toHaveBeenCalled();
  });

  describe('warmForPath', () => {
    const hsr = vi.fn(async () => {});
    const zzz = vi.fn(async () => {});
    const games = [
      { ...dashGame('hsr', 'HSR', { prefetch: hsr }), path: '/honkai-star-rail' },
      { ...dashGame('zzz', 'ZZZ', { prefetch: zzz }), path: '/zenless-zone-zero' },
    ] as Game[];

    it('warms every game on /dashboard with one combined request', async () => {
      warmForPath('/dashboard', games);
      await flush();
      expect(mockPrefetchDashboard).toHaveBeenCalledTimes(1);
      expect(mockPrefetchDashboard.mock.calls[0][1]).toHaveLength(2);
      // Marked as the boot request, the only one a dashboard load may reuse.
      expect(mockPrefetchDashboard.mock.calls[0][2]).toBe(true);
      expect(hsr).not.toHaveBeenCalled();
    });

    it('warms only the opened game on a game page, nested paths included', async () => {
      warmForPath('/honkai-star-rail/anything', games);
      await flush();
      expect(hsr).toHaveBeenCalledTimes(1);
      expect(zzz).not.toHaveBeenCalled();
      expect(mockPrefetchDashboard).not.toHaveBeenCalled();
    });

    it('warms nothing on any other path', async () => {
      warmForPath('/', games);
      warmForPath('/honkai-star-rail-extra', games);
      await flush();
      expect(hsr).not.toHaveBeenCalled();
      expect(zzz).not.toHaveBeenCalled();
      expect(mockPrefetchDashboard).not.toHaveBeenCalled();
    });
  });
});
