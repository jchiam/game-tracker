import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { Session } from '@supabase/supabase-js';
import { useParties, makeFavoriteToggle, type PartyConfig } from '@/hooks/useParties';
import type { PartySaveResult } from '@/types';
import { addToast } from '@/utils/toast';

vi.mock('@/utils/toast', () => ({ addToast: vi.fn() }));

interface TestParty {
  id: string;
  name: string;
  isFavorited?: boolean;
}
interface TestMember {
  entityId: string;
  slotIndex: number;
}

const session = { user: { id: 'user-1' } } as unknown as Session;

function party(id: string, name = `Party ${id}`): TestParty {
  return { id, name, isFavorited: false };
}

describe('useParties', () => {
  let loadParties: Mock<(userId: string) => Promise<TestParty[]>>;
  let saveParty: Mock<
    (
      userId: string,
      party: Partial<TestParty> & { members: TestMember[] },
    ) => Promise<PartySaveResult>
  >;
  let deleteParty: Mock<(partyId: string) => Promise<boolean>>;
  let config: PartyConfig<TestParty, TestMember>;

  beforeEach(() => {
    vi.clearAllMocks();
    loadParties = vi.fn<(userId: string) => Promise<TestParty[]>>().mockResolvedValue([]);
    saveParty = vi
      .fn<
        (
          userId: string,
          party: Partial<TestParty> & { members: TestMember[] },
        ) => Promise<PartySaveResult>
      >()
      .mockResolvedValue({ partyId: 'p1' });
    deleteParty = vi.fn<(partyId: string) => Promise<boolean>>().mockResolvedValue(true);
    config = {
      loadParties,
      saveParty,
      deleteParty,
      nouns: { party: 'lineup', parties: 'lineups' },
    };
  });

  describe('initial load', () => {
    it('loads parties for a session and clears the loading flag', async () => {
      loadParties.mockResolvedValue([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      expect(result.current.isInitialLoad).toBe(true);
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
      expect(result.current.parties).toEqual([party('p1')]);
      expect(result.current.isLoadError).toBe(false);
    });

    it('clears parties without a session', async () => {
      const { result } = renderHook(() => useParties(null, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
      expect(result.current.parties).toEqual([]);
      expect(loadParties).not.toHaveBeenCalled();
    });

    it('flags a load error instead of resolving to an empty list', async () => {
      loadParties.mockRejectedValue(new Error('500'));
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
      expect(result.current.isLoadError).toBe(true);
      expect(result.current.parties).toEqual([]);
    });

    it('retryLoad clears the error, reloads, and recovers', async () => {
      loadParties.mockRejectedValueOnce(new Error('500')).mockResolvedValueOnce([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.isLoadError).toBe(true));

      act(() => {
        result.current.retryLoad();
      });
      expect(result.current.isLoadError).toBe(false);
      expect(result.current.isInitialLoad).toBe(true);

      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
      expect(result.current.parties).toEqual([party('p1')]);
      expect(loadParties).toHaveBeenCalledTimes(2);
    });
  });

  describe('saveParty', () => {
    it('reloads after a full success and shows no toast', async () => {
      loadParties.mockResolvedValueOnce([]).mockResolvedValueOnce([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      let outcome: PartySaveResult | undefined;
      await act(async () => {
        outcome = await result.current.saveParty({ name: 'New', members: [] });
      });

      expect(outcome).toEqual({ partyId: 'p1' });
      expect(result.current.parties).toEqual([party('p1')]);
      expect(addToast).not.toHaveBeenCalled();
    });

    it('resolves a null partyId without a session', async () => {
      const { result } = renderHook(() => useParties(null, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
      let outcome: PartySaveResult | undefined;
      await act(async () => {
        outcome = await result.current.saveParty({ name: 'New', members: [] });
      });
      expect(outcome).toEqual({ partyId: null });
      expect(saveParty).not.toHaveBeenCalled();
    });

    it('toasts an error and skips the reload when the party row failed', async () => {
      saveParty.mockResolvedValue({ partyId: null });
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      let outcome: PartySaveResult | undefined;
      await act(async () => {
        outcome = await result.current.saveParty({ name: 'New', members: [] });
      });

      expect(outcome).toEqual({ partyId: null });
      expect(addToast).toHaveBeenCalledWith("Couldn't save lineup. Please try again.", 'error');
      expect(loadParties).toHaveBeenCalledTimes(1);
    });

    it('keeps the id, toasts, and flags a load error when the post-save reload fails', async () => {
      loadParties.mockResolvedValueOnce([party('old')]).mockRejectedValueOnce(new Error('500'));
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      let outcome: PartySaveResult | undefined;
      await act(async () => {
        outcome = await result.current.saveParty({ name: 'New', members: [] });
      });

      expect(outcome).toEqual({ partyId: 'p1' });
      expect(addToast).toHaveBeenCalledWith("Saved, but couldn't refresh your lineups.", 'error');
      expect(result.current.isLoadError).toBe(true);
      // Existing list is kept rather than wiped.
      expect(result.current.parties).toEqual([party('old')]);
    });
  });

  describe('deleteParty', () => {
    it('removes the party from state on success', async () => {
      loadParties.mockResolvedValue([party('p1'), party('p2')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.parties).toHaveLength(2));

      await act(async () => {
        await result.current.deleteParty('p1');
      });

      expect(result.current.parties).toEqual([party('p2')]);
      expect(addToast).not.toHaveBeenCalled();
    });

    it('keeps the party and toasts an error when the delete fails', async () => {
      deleteParty.mockResolvedValue(false);
      loadParties.mockResolvedValue([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.parties).toHaveLength(1));

      let ok: boolean | undefined;
      await act(async () => {
        ok = await result.current.deleteParty('p1');
      });

      expect(ok).toBe(false);
      expect(result.current.parties).toEqual([party('p1')]);
      expect(addToast).toHaveBeenCalledWith("Couldn't delete lineup. Please try again.", 'error');
    });
  });

  describe('refreshParties', () => {
    it('reloads on demand', async () => {
      loadParties.mockResolvedValueOnce([]).mockResolvedValueOnce([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      await act(async () => {
        await result.current.refreshParties();
      });

      expect(result.current.parties).toEqual([party('p1')]);
    });

    it('keeps existing parties, toasts, and flags a load error when the refresh fails', async () => {
      loadParties.mockResolvedValueOnce([party('p1')]).mockRejectedValueOnce(new Error('500'));
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.parties).toHaveLength(1));

      await act(async () => {
        await result.current.refreshParties();
      });

      expect(result.current.parties).toEqual([party('p1')]);
      expect(result.current.isLoadError).toBe(true);
      expect(addToast).toHaveBeenCalledWith("Couldn't refresh your lineups.", 'error');
    });
  });

  describe('Load Cache', () => {
    const cached = () => ({ data: [party('c1', 'Cached')], at: 1000 });

    it('exposes the cached copy at once, read-only, then the fetched parties', async () => {
      let resolve!: (p: TestParty[]) => void;
      loadParties.mockReturnValue(new Promise((r) => (resolve = r)));
      const { result } = renderHook(() =>
        useParties(session, { ...config, readCached: () => cached() }),
      );
      expect(result.current.isInitialLoad).toBe(false);
      expect(result.current.parties).toEqual([party('c1', 'Cached')]);
      expect(result.current.freshness).toEqual({ status: 'cached', updatedAt: 1000 });

      await act(async () => resolve([party('p1')]));
      expect(result.current.parties).toEqual([party('p1')]);
      expect(result.current.freshness.status).toBe('fresh');
    });

    it('keeps the cached copy when the fetch fails, and retries without the loader', async () => {
      loadParties.mockRejectedValueOnce(new Error('down'));
      const { result } = renderHook(() =>
        useParties(session, { ...config, readCached: () => cached() }),
      );
      await waitFor(() => expect(result.current.freshness.status).toBe('cached-error'));
      expect(result.current.isLoadError).toBe(false);
      expect(result.current.parties).toEqual([party('c1', 'Cached')]);

      loadParties.mockResolvedValueOnce([party('p1')]);
      act(() => result.current.retryLoad());
      expect(result.current.isInitialLoad).toBe(false);
      await waitFor(() => expect(result.current.freshness.status).toBe('fresh'));
    });

    it('ignores save, delete and favorite toggles while cached', async () => {
      loadParties.mockReturnValue(new Promise(() => {}));
      const { result } = renderHook(() =>
        useParties(session, { ...config, readCached: () => cached() }),
      );
      const persist = vi.fn().mockResolvedValue(true);
      let deleted = true;
      await act(async () => {
        await result.current.saveParty({ name: 'x', members: [] });
        deleted = await result.current.deleteParty('c1');
        await makeFavoriteToggle(
          vi.fn(),
          { current: result.current.parties },
          persist,
          result.current.writeGuard,
        )('c1', true);
      });
      expect(saveParty).not.toHaveBeenCalled();
      expect(deleteParty).not.toHaveBeenCalled();
      expect(persist).not.toHaveBeenCalled();
      expect(deleted).toBe(false);
      expect(result.current.parties).toEqual([party('c1', 'Cached')]);
    });

    it('refreshes the Load Cache after a delete and a favorite toggle', async () => {
      loadParties.mockResolvedValue([party('p1'), party('p2')]);
      const refreshCache = vi.fn().mockResolvedValue(undefined);
      const { result } = renderHook(() => useParties(session, { ...config, refreshCache }));
      await waitFor(() => expect(result.current.parties).toHaveLength(2));

      await act(async () => {
        await result.current.deleteParty('p1');
      });
      expect(refreshCache).toHaveBeenCalledTimes(1);

      await act(async () => {
        await makeFavoriteToggle(
          vi.fn(),
          { current: result.current.parties },
          vi.fn().mockResolvedValue(true),
          result.current.writeGuard,
        )('p2', true);
      });
      expect(refreshCache).toHaveBeenCalledTimes(2);
    });

    it('reads and requests nothing until auth settles on the user', () => {
      const readCached = vi.fn(() => ({ data: [party('p1')], at: Date.now() }));
      const { result, rerender } = renderHook(
        ({ s, loading }) => useParties(s, { ...config, readCached }, loading),
        { initialProps: { s: session as typeof session | null, loading: true } },
      );
      expect(readCached).not.toHaveBeenCalled();
      expect(loadParties).not.toHaveBeenCalled();
      loadParties.mockReturnValue(new Promise(() => {}));
      rerender({ s: session, loading: false });
      expect(result.current.parties).toEqual([party('p1')]);
      expect(result.current.freshness.status).toBe('cached');
    });
  });

  describe('makeFavoriteToggle', () => {
    it('applies optimistically and keeps the value on success', async () => {
      loadParties.mockResolvedValue([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.parties).toHaveLength(1));
      const persist = vi.fn().mockResolvedValue(true);
      const toggle = makeFavoriteToggle(
        result.current.setParties,
        result.current.partiesRef,
        persist,
      );

      await act(async () => {
        await toggle('p1', true);
      });

      expect(result.current.parties[0].isFavorited).toBe(true);
      expect(persist).toHaveBeenCalledWith('p1', true);
      expect(addToast).not.toHaveBeenCalled();
    });

    it('reverts and toasts when the persist reports failure', async () => {
      loadParties.mockResolvedValue([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.parties).toHaveLength(1));
      const persist = vi.fn().mockResolvedValue(false);
      const toggle = makeFavoriteToggle(
        result.current.setParties,
        result.current.partiesRef,
        persist,
      );

      await act(async () => {
        await toggle('p1', true);
      });

      expect(result.current.parties[0].isFavorited).toBe(false);
      expect(addToast).toHaveBeenCalledWith("Couldn't update favorite. Please try again.", 'error');
    });

    it('reverts and toasts when the persist rejects', async () => {
      loadParties.mockResolvedValue([party('p1')]);
      const { result } = renderHook(() => useParties(session, config));
      await waitFor(() => expect(result.current.parties).toHaveLength(1));
      const persist = vi.fn().mockRejectedValue(new Error('500'));
      const toggle = makeFavoriteToggle(
        result.current.setParties,
        result.current.partiesRef,
        persist,
      );

      await act(async () => {
        await toggle('p1', true);
      });

      expect(result.current.parties[0].isFavorited).toBe(false);
      expect(addToast).toHaveBeenCalledWith("Couldn't update favorite. Please try again.", 'error');
    });
  });
});
