import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useGrindDashboard } from '@/hooks/useGrindDashboard';
import { createMockSession } from '@/test/mocks/supabase';
import { dashGame, dashParty, dashUnit } from '@/test/dashboard';

const session = createMockSession();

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
});
