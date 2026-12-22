import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useGrindDashboard } from '@/hooks/useGrindDashboard';
import { createMockSession } from '@/test/mocks/supabase';
import { dashGame, dashParty, dashUnit } from '@/test/dashboard';

const session = createMockSession();

const cachedKafka = dashUnit('kafka', { level: 60 });
const cachedReaders = (at = 1000) => ({
  readCachedRoster: () => ({ data: [cachedKafka], at }),
  readCachedParties: () => ({ data: [dashParty('A', 'S', ['kafka'])], at: at + 5 }),
});

describe('useGrindDashboard', () => {
  it('requests nothing while signed out', () => {
    const loadRoster = vi.fn(async () => []);
    const games = [dashGame('hsr', 'HSR', { loadRoster })];
    const { result } = renderHook(() => useGrindDashboard(null, games));
    expect(result.current.states).toEqual({});
    expect(loadRoster).not.toHaveBeenCalled();
  });

  it('loads every game with the signed-in user', async () => {
    const kafka = dashUnit('kafka', { level: 70 });
    const loadRoster = vi.fn(async () => [kafka]);
    const loadParties = vi.fn(async () => [dashParty('A', 'S', ['kafka'])]);
    const games = [dashGame('hsr', 'HSR', { loadRoster, loadParties }), dashGame('zzz', 'ZZZ')];
    const { result } = renderHook(() => useGrindDashboard(session, games));
    await waitFor(() => expect(result.current.states.hsr?.status).toBe('ready'));
    await waitFor(() => expect(result.current.states.zzz?.status).toBe('ready'));
    expect(loadRoster).toHaveBeenCalledWith(session.user.id);
    expect(loadParties).toHaveBeenCalledWith(session.user.id);
    const hsr = result.current.states.hsr;
    expect(hsr.status === 'ready' && hsr.entities).toEqual([kafka]);
  });

  it('isolates a failing game and retries only that one', async () => {
    const failing = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue([]);
    const healthy = vi.fn(async () => []);
    const games = [
      dashGame('hsr', 'HSR', { loadRoster: healthy }),
      dashGame('zzz', 'ZZZ', { loadParties: failing }),
    ];
    const { result } = renderHook(() => useGrindDashboard(session, games));
    await waitFor(() => expect(result.current.states.zzz?.status).toBe('error'));
    expect(result.current.states.hsr?.status).toBe('ready');

    act(() => result.current.retry('zzz'));
    await waitFor(() => expect(result.current.states.zzz?.status).toBe('ready'));
    expect(failing).toHaveBeenCalledTimes(2);
    expect(healthy).toHaveBeenCalledTimes(1);
  });

  it('drops a response that a retry has superseded', async () => {
    let resolveFirst: (v: never[]) => void = () => {};
    const loadRoster = vi
      .fn()
      .mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
      .mockRejectedValueOnce(new Error('down'));
    const games = [dashGame('hsr', 'HSR', { loadRoster })];
    const { result } = renderHook(() => useGrindDashboard(session, games));
    await waitFor(() => expect(loadRoster).toHaveBeenCalledTimes(1));
    act(() => result.current.retry('hsr'));
    await waitFor(() => expect(result.current.states.hsr?.status).toBe('error'));
    await act(async () => resolveFirst([]));
    expect(result.current.states.hsr?.status).toBe('error');
  });

  it('paints a game from its cached copy, then swaps in fresh rows', async () => {
    const fresh = dashUnit('kafka', { level: 80 });
    let resolve!: (v: (typeof fresh)[]) => void;
    const loadRoster = vi.fn(() => new Promise<(typeof fresh)[]>((r) => (resolve = r)));
    const games = [dashGame('hsr', 'HSR', { loadRoster, ...cachedReaders() })];
    const { result } = renderHook(() => useGrindDashboard(session, games));

    await waitFor(() => expect(result.current.states.hsr?.status).toBe('ready'));
    const cached = result.current.states.hsr;
    expect(cached.status === 'ready' && cached.entities).toEqual([cachedKafka]);
    expect(cached.status === 'ready' && cached.freshness).toEqual({
      status: 'cached',
      updatedAt: 1000,
    });

    await act(async () => resolve([fresh]));
    const now = result.current.states.hsr;
    expect(now.status === 'ready' && now.entities).toEqual([fresh]);
    expect(now.status === 'ready' && now.freshness.status).toBe('fresh');
  });

  it('shows the loader when only one of roster and parties is cached', async () => {
    const games = [
      dashGame('hsr', 'HSR', {
        loadRoster: () => new Promise(() => {}),
        readCachedRoster: () => ({ data: [cachedKafka], at: 1 }),
      }),
    ];
    const { result } = renderHook(() => useGrindDashboard(session, games));
    await act(async () => {});
    expect(result.current.states.hsr?.status).toBe('loading');
  });

  it('keeps the cached copy when its refresh fails, and retries without the loader', async () => {
    const loadRoster = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue([]);
    const games = [dashGame('hsr', 'HSR', { loadRoster, ...cachedReaders() })];
    const { result } = renderHook(() => useGrindDashboard(session, games));
    await waitFor(() => {
      const s = result.current.states.hsr;
      expect(s.status === 'ready' && s.freshness.status).toBe('cached-error');
    });

    act(() => result.current.retry('hsr'));
    const retrying = result.current.states.hsr;
    expect(retrying.status === 'ready' && retrying.freshness.status).toBe('cached');
    await waitFor(() => {
      const s = result.current.states.hsr;
      expect(s.status === 'ready' && s.freshness.status).toBe('fresh');
    });
  });

  it('reads and requests nothing until auth settles, then paints the cached copy', async () => {
    const loadRoster = vi.fn(() => new Promise<never[]>(() => {}));
    const readCachedRoster = vi.fn(() => ({ data: [cachedKafka], at: 1000 }));
    const games = [dashGame('hsr', 'HSR', { ...cachedReaders(), loadRoster, readCachedRoster })];
    const { result, rerender } = renderHook(
      ({ s, loading }) => useGrindDashboard(s, games, loading),
      { initialProps: { s: session as typeof session | null, loading: true } },
    );
    await act(async () => {});
    expect(result.current.userId).toBeNull();
    expect(result.current.states).toEqual({});
    expect(readCachedRoster).not.toHaveBeenCalled();
    expect(loadRoster).not.toHaveBeenCalled();

    rerender({ s: session, loading: false });
    await waitFor(() => expect(result.current.states.hsr?.status).toBe('ready'));
    expect(readCachedRoster).toHaveBeenCalledWith(session.user.id);
  });
});
