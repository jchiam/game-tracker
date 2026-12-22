import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useGrindDashboard } from '@/hooks/useGrindDashboard';
import { createMockSession } from '@/test/mocks/supabase';
import { dashGame, dashLoader, dashParty, dashUnit } from '@/test/dashboard';
import type { DashboardLoader, LoadedGame } from '@/services/dashboardLoad';
import type { Game } from '@/lib/games';

// The hook imports the real combined load, whose module builds the Supabase
// client at import; every test here passes its own loader instead.
vi.mock('@/lib/supabase', () => ({ supabase: {} }));

const session = createMockSession();

const cachedKafka = dashUnit('kafka', { level: 60 });
const cachedReaders = (at = 1000) => ({
  readCachedRoster: () => ({ data: [cachedKafka], at }),
  readCachedParties: () => ({ data: [dashParty('A', 'S', ['kafka'])], at: at + 5 }),
});
const pending: DashboardLoader = () => new Promise(() => {});
const statusOf = (state: { status: string; freshness?: { status: string } } | undefined) =>
  state?.status === 'ready' ? state.freshness?.status : state?.status;

describe('useGrindDashboard', () => {
  it('requests nothing while signed out', () => {
    const load = vi.fn(dashLoader());
    const games = [dashGame('hsr', 'HSR')];
    const { result } = renderHook(() => useGrindDashboard(null, games, false, load));
    expect(result.current.states).toEqual({});
    expect(load).not.toHaveBeenCalled();
  });

  it('loads every game with one request for the signed-in user', async () => {
    const kafka = dashUnit('kafka', { level: 70 });
    const parties = [dashParty('A', 'S', ['kafka'])];
    const load = vi.fn(dashLoader({ hsr: { entities: [kafka], parties } }));
    const games = [dashGame('hsr', 'HSR'), dashGame('zzz', 'ZZZ')];
    const { result } = renderHook(() => useGrindDashboard(session, games, false, load));
    await waitFor(() => expect(result.current.states.zzz?.status).toBe('ready'));
    expect(load).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith(session.user.id, [
      await games[0].brief!(),
      await games[1].brief!(),
    ]);
    const hsr = result.current.states.hsr;
    expect(hsr.status === 'ready' && hsr.entities).toEqual([kafka]);
    expect(hsr.status === 'ready' && hsr.parties).toEqual(parties);
    expect(statusOf(hsr)).toBe('fresh');
  });

  it('fails every game together and retries them with one request', async () => {
    const load = vi
      .fn<DashboardLoader>()
      .mockRejectedValueOnce(new Error('down'))
      .mockImplementation(dashLoader());
    const games = [dashGame('hsr', 'HSR'), dashGame('zzz', 'ZZZ')];
    const { result } = renderHook(() => useGrindDashboard(session, games, false, load));
    await waitFor(() => expect(result.current.states.zzz?.status).toBe('error'));
    expect(result.current.states.hsr?.status).toBe('error');

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.states.zzz?.status).toBe('ready'));
    expect(result.current.states.hsr?.status).toBe('ready');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('fails only the game whose source cannot be loaded', async () => {
    const broken = {
      ...dashGame('ae', 'AE'),
      brief: () => Promise.reject(new Error('chunk')),
    } as Game;
    const load = vi.fn(dashLoader());
    const games = [broken, dashGame('hsr', 'HSR')];
    const { result } = renderHook(() => useGrindDashboard(session, games, false, load));
    await waitFor(() => expect(result.current.states.hsr?.status).toBe('ready'));
    expect(result.current.states.ae?.status).toBe('error');
    expect(load.mock.calls[0][1]).toHaveLength(1);
  });

  it('drops a response that a retry has superseded', async () => {
    let resolveFirst: (v: LoadedGame[]) => void = () => {};
    const load = vi
      .fn<DashboardLoader>()
      .mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
      .mockRejectedValueOnce(new Error('down'));
    const games = [dashGame('hsr', 'HSR')];
    const { result } = renderHook(() => useGrindDashboard(session, games, false, load));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.states.hsr?.status).toBe('error'));
    await act(async () => resolveFirst([{ entities: [], parties: [] }]));
    expect(result.current.states.hsr?.status).toBe('error');
  });

  it('drops a response for a user who has since signed out', async () => {
    let resolve: (v: LoadedGame[]) => void = () => {};
    const load = vi.fn<DashboardLoader>(() => new Promise((r) => (resolve = r)));
    const games = [dashGame('hsr', 'HSR')];
    const { result, rerender } = renderHook(({ s }) => useGrindDashboard(s, games, false, load), {
      initialProps: { s: session as typeof session | null },
    });
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    rerender({ s: null });
    await act(async () => resolve([{ entities: [dashUnit('kafka')], parties: [] }]));
    expect(result.current.states).toEqual({});
  });

  it('paints a game from its cached copy, then swaps in fresh rows', async () => {
    const fresh = dashUnit('kafka', { level: 80 });
    let resolve!: (v: LoadedGame[]) => void;
    const load = vi.fn<DashboardLoader>(() => new Promise((r) => (resolve = r)));
    const games = [dashGame('hsr', 'HSR', cachedReaders())];
    const { result } = renderHook(() => useGrindDashboard(session, games, false, load));

    await waitFor(() => expect(result.current.states.hsr?.status).toBe('ready'));
    const cached = result.current.states.hsr;
    expect(cached.status === 'ready' && cached.entities).toEqual([cachedKafka]);
    expect(cached.status === 'ready' && cached.freshness).toEqual({
      status: 'cached',
      updatedAt: 1000,
    });

    await act(async () => resolve([{ entities: [fresh], parties: [] }]));
    const now = result.current.states.hsr;
    expect(now.status === 'ready' && now.entities).toEqual([fresh]);
    expect(statusOf(now)).toBe('fresh');
  });

  it('shows the loader when only one of roster and parties is cached', async () => {
    const games = [
      dashGame('hsr', 'HSR', { readCachedRoster: () => ({ data: [cachedKafka], at: 1 }) }),
    ];
    const { result } = renderHook(() => useGrindDashboard(session, games, false, pending));
    await act(async () => {});
    expect(result.current.states.hsr?.status).toBe('loading');
  });

  it('on a failed load keeps cached copies, errors uncached games, and retries without the loader', async () => {
    const load = vi
      .fn<DashboardLoader>()
      .mockRejectedValueOnce(new Error('down'))
      .mockImplementation(dashLoader());
    const games = [dashGame('hsr', 'HSR', cachedReaders()), dashGame('zzz', 'ZZZ')];
    const { result } = renderHook(() => useGrindDashboard(session, games, false, load));
    await waitFor(() => expect(statusOf(result.current.states.hsr)).toBe('cached-error'));
    expect(result.current.states.zzz?.status).toBe('error');

    act(() => result.current.retry());
    expect(statusOf(result.current.states.hsr)).toBe('cached');
    expect(result.current.states.zzz?.status).toBe('loading');
    await waitFor(() => expect(statusOf(result.current.states.hsr)).toBe('fresh'));
    expect(result.current.states.zzz?.status).toBe('ready');
  });

  it('reads and requests nothing until auth settles, then paints the cached copy', async () => {
    const load = vi.fn(pending);
    const readCachedRoster = vi.fn(() => ({ data: [cachedKafka], at: 1000 }));
    const games = [dashGame('hsr', 'HSR', { ...cachedReaders(), readCachedRoster })];
    const { result, rerender } = renderHook(
      ({ s, loading }) => useGrindDashboard(s, games, loading, load),
      { initialProps: { s: session as typeof session | null, loading: true } },
    );
    await act(async () => {});
    expect(result.current.userId).toBeNull();
    expect(result.current.states).toEqual({});
    expect(readCachedRoster).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();

    rerender({ s: session, loading: false });
    await waitFor(() => expect(result.current.states.hsr?.status).toBe('ready'));
    expect(readCachedRoster).toHaveBeenCalledWith(session.user.id);
  });
});
