import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prefetchAll, prefetchGame, warmForPath } from '@/lib/prefetch';
import { settleCache } from '@/lib/loadCache';
import { dashGame } from '@/test/dashboard';
import type { Game } from '@/lib/games';

const { mockPeek } = vi.hoisted(() => ({ mockPeek: vi.fn<() => string | null>(() => null) }));
vi.mock('@/lib/persistedSession', () => ({ peekPersistedUserId: mockPeek }));

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('prefetch', () => {
  beforeEach(() => mockPeek.mockReturnValue('user-1'));

  it('does nothing without a persisted user', async () => {
    mockPeek.mockReturnValue(null);
    const brief = vi.fn();
    const game = { ...dashGame('hsr', 'HSR'), brief } as Game;
    prefetchGame(game);
    prefetchAll([game]);
    await flush();
    expect(brief).not.toHaveBeenCalled();
  });

  it('prefetches one game for the persisted user', async () => {
    const prefetch = vi.fn(async () => {});
    prefetchGame(dashGame('hsr', 'HSR', { prefetch }));
    await flush();
    expect(prefetch).toHaveBeenCalledWith('user-1');
  });

  it('prefetches every game with a brief, skipping the rest', async () => {
    const hsr = vi.fn(async () => {});
    const zzz = vi.fn(async () => {});
    const noBrief = { ...dashGame('digimon', 'Digimon'), brief: undefined } as Game;
    prefetchAll([
      dashGame('hsr', 'HSR', { prefetch: hsr }),
      noBrief,
      dashGame('zzz', 'ZZZ', { prefetch: zzz }),
    ]);
    await flush();
    expect(hsr).toHaveBeenCalledWith('user-1');
    expect(zzz).toHaveBeenCalledWith('user-1');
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
  });

  describe('warmForPath', () => {
    const hsr = vi.fn(async () => {});
    const zzz = vi.fn(async () => {});
    const games = [
      { ...dashGame('hsr', 'HSR', { prefetch: hsr }), path: '/honkai-star-rail' },
      { ...dashGame('zzz', 'ZZZ', { prefetch: zzz }), path: '/zenless-zone-zero' },
    ] as Game[];
    beforeEach(() => vi.clearAllMocks());

    it('warms every game on /dashboard', async () => {
      warmForPath('/dashboard', games);
      await flush();
      expect(hsr).toHaveBeenCalledWith('user-1');
      expect(zzz).toHaveBeenCalledWith('user-1');
    });

    it('warms only the opened game on a game page, nested paths included', async () => {
      warmForPath('/honkai-star-rail/anything', games);
      await flush();
      expect(hsr).toHaveBeenCalledTimes(1);
      expect(zzz).not.toHaveBeenCalled();
    });

    it('warms nothing on any other path', async () => {
      warmForPath('/', games);
      warmForPath('/honkai-star-rail-extra', games);
      await flush();
      expect(hsr).not.toHaveBeenCalled();
      expect(zzz).not.toHaveBeenCalled();
    });
  });
});
