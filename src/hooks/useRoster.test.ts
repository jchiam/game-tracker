import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import {
  useRoster,
  type RosterBase,
  type RosterTracked,
  type RosterConfig,
} from '@/hooks/useRoster';
import type { Session } from '@supabase/supabase-js';
import type { LoadedRoster } from '@/services/rosterPersistence';
import { UNDO_TOAST_MS } from '@/config/roster';
import * as toastUtils from '@/utils/toast';

vi.mock('@/hooks/usePendingSaves', () => ({
  usePendingSaves: (_delay?: number, _onFlushError?: unknown) => ({
    pendingSaveCount: 0,
    queueUpdate: vi.fn(
      (
        _key: string,
        updates: Record<string, any>,
        flushFn: (p: Record<string, any>) => Promise<void>,
        // The real queue catches flush rejections (and toasts); swallow here so
        // a deliberate write failure in a test never becomes an unhandled rejection.
      ) => flushFn(updates).catch(() => {}),
    ),
    queueAction: vi.fn((_key: string, action: () => Promise<void>) => action()),
  }),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
  },
}));

interface TestBase extends RosterBase {
  id: string;
  name: string;
}

interface TestTracked extends RosterTracked {
  id: string;
  dbId?: string;
  name: string;
  isFavorited: boolean;
  extraValue?: number;
}

const mockSession: Session = {
  user: {
    id: 'test-user-123',
    aud: 'authenticated',
    role: 'authenticated',
    email: '',
    phone: '',
    confirmation_sent_at: '',
    app_metadata: {},
    user_metadata: {},
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  access_token: 'test-access-token',
  refresh_token: 'test-refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
} as Session;

describe('useRoster', () => {
  let mockLoadFromDB: Mock<(userId: string) => Promise<LoadedRoster<TestTracked>>>;
  let mockInsertEntity: Mock<(userId: string, entityId: string) => Promise<string | null>>;
  let mockDeleteEntity: Mock<(dbId: string) => Promise<void>>;
  let mockRestoreEntity: Mock<(dbId: string) => Promise<void>>;
  let config: RosterConfig<TestBase, TestTracked>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockLoadFromDB = vi
      .fn<(userId: string) => Promise<LoadedRoster<TestTracked>>>()
      .mockResolvedValue({ live: [], removed: [] });
    mockInsertEntity = vi
      .fn<(userId: string, entityId: string) => Promise<string | null>>()
      .mockResolvedValue('generated-db-id');
    mockDeleteEntity = vi.fn<(dbId: string) => Promise<void>>().mockResolvedValue(undefined);
    mockRestoreEntity = vi.fn<(dbId: string) => Promise<void>>().mockResolvedValue(undefined);

    config = {
      allEntities: [
        { id: 'char-1', name: 'Char One' },
        { id: 'char-2', name: 'Char Two' },
      ],
      loadFromDB: mockLoadFromDB,
      insertEntity: mockInsertEntity,
      deleteEntity: mockDeleteEntity,
      restoreEntity: mockRestoreEntity,
      createTracked: (base) => ({
        id: base.id,
        name: base.name,
        isFavorited: false,
        extraValue: 0,
      }),
      nounSingular: 'test item',
      nounPlural: 'test items',
      fuseKeys: ['name'],
    };
  });

  describe('initial load', () => {
    it('loads roster from DB when session is present', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [{ id: 'char-1', name: 'Char One', isFavorited: true, dbId: 'db-id-1' }],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      expect(mockLoadFromDB).toHaveBeenCalledWith('test-user-123');
      expect(result.current.trackedEntities).toHaveLength(1);
      expect(result.current.trackedEntities[0]).toEqual({
        id: 'char-1',
        name: 'Char One',
        isFavorited: true,
        dbId: 'db-id-1',
      });
    });

    it('clears state when session is null', async () => {
      const { result, rerender } = renderHook(({ session }) => useRoster(session, false, config), {
        initialProps: { session: mockSession as Session | null },
      });

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      rerender({ session: null });

      expect(result.current.trackedEntities).toHaveLength(0);
    });

    it('does not load while auth is loading', () => {
      renderHook(() => useRoster(null, true, config));
      expect(mockLoadFromDB).not.toHaveBeenCalled();
    });

    it('sets isLoadError on DB fetch throw', async () => {
      mockLoadFromDB.mockRejectedValue(new Error('Fetch failed'));

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      expect(result.current.isLoadError).toBe(true);
      expect(result.current.trackedEntities).toHaveLength(0);
    });

    it('clears load error and reloads on retryLoad', async () => {
      mockLoadFromDB.mockRejectedValueOnce(new Error('Fetch failed')).mockResolvedValueOnce({
        live: [{ id: 'char-1', name: 'Char One', isFavorited: false }],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isLoadError).toBe(true);
      });

      act(() => {
        result.current.retryLoad();
      });

      await waitFor(() => {
        expect(result.current.isLoadError).toBe(false);
        expect(result.current.trackedEntities).toHaveLength(1);
      });
    });
  });

  describe('addEntity', () => {
    beforeEach(() => {
      vi.spyOn(toastUtils, 'addToast').mockImplementation(() => 'toast-id');
    });

    it('adds entity optimistically and resolves DB insert', async () => {
      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      await act(async () => {
        await result.current.addEntity({ id: 'char-1', name: 'Char One' });
      });

      expect(result.current.trackedEntities).toHaveLength(1);
      expect(result.current.trackedEntities[0]).toEqual({
        id: 'char-1',
        name: 'Char One',
        isFavorited: false,
        dbId: 'generated-db-id',
        extraValue: 0,
      });
      expect(mockInsertEntity).toHaveBeenCalledWith('test-user-123', 'char-1');
    });

    it('does not add duplicate entity already in state', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [{ id: 'char-1', name: 'Char One', isFavorited: false, dbId: 'db-1' }],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      await act(async () => {
        await result.current.addEntity({ id: 'char-1', name: 'Char One' });
      });

      expect(result.current.trackedEntities).toHaveLength(1);
      expect(mockInsertEntity).not.toHaveBeenCalled();
    });

    it('prevents concurrent double adds on same entity (race condition guard)', async () => {
      mockInsertEntity.mockImplementation(
        () => new Promise<string>((resolve) => setTimeout(() => resolve('gen-db-id'), 100)),
      );

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      await act(async () => {
        const promise1 = result.current.addEntity({ id: 'char-1', name: 'Char One' });
        const promise2 = result.current.addEntity({ id: 'char-1', name: 'Char One' });
        await Promise.all([promise1, promise2]);
      });

      expect(result.current.trackedEntities).toHaveLength(1);
      expect(mockInsertEntity).toHaveBeenCalledTimes(1);
    });

    it('shows toast when session is null', async () => {
      const { result } = renderHook(() => useRoster(null, false, config));

      await act(async () => {
        await result.current.addEntity({ id: 'char-1', name: 'Char One' });
      });

      expect(toastUtils.addToast).toHaveBeenCalledWith(
        'Please log in to add test items.',
        'warning',
      );
    });

    it('reverts optimistic add on DB error', async () => {
      mockInsertEntity.mockRejectedValue(new Error('Insert error'));

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      await act(async () => {
        await result.current.addEntity({ id: 'char-1', name: 'Char One' });
      });

      expect(result.current.trackedEntities).toHaveLength(0);
      expect(toastUtils.addToast).toHaveBeenCalledWith(
        'Failed to add test item. Please try again.',
        'error',
      );
    });
  });

  describe('removeEntity', () => {
    beforeEach(() => {
      vi.spyOn(toastUtils, 'addToast').mockImplementation(() => 'toast-id');
    });

    it('removes entity optimistically and invokes DB delete', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [{ id: 'char-1', name: 'Char One', isFavorited: false, dbId: 'db-id-1' }],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      await act(async () => {
        await result.current.removeEntity('char-1', {
          stopPropagation: vi.fn(),
        } as any);
      });

      expect(result.current.trackedEntities).toHaveLength(0);
      expect(mockDeleteEntity).toHaveBeenCalledWith('db-id-1');
    });

    it('reverts optimistic remove on DB delete error', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [{ id: 'char-1', name: 'Char One', isFavorited: false, dbId: 'db-id-1' }],
        removed: [],
      });
      mockDeleteEntity.mockRejectedValue(new Error('Delete error'));

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      await act(async () => {
        await result.current.removeEntity('char-1', {
          stopPropagation: vi.fn(),
        } as any);
      });

      expect(result.current.trackedEntities).toHaveLength(1);
      expect(toastUtils.addToast).toHaveBeenCalledWith(
        'Failed to remove test item. Please try again.',
        'error',
      );
    });
  });

  describe('soft remove, restore, and Undo', () => {
    const event = { stopPropagation: vi.fn() } as any;
    const built = {
      id: 'char-1',
      name: 'Char One',
      isFavorited: true,
      dbId: 'db-id-1',
      extraValue: 7,
    };

    beforeEach(() => {
      vi.spyOn(toastUtils, 'addToast').mockImplementation(() => 'toast-id');
      vi.spyOn(toastUtils, 'removeToast').mockImplementation(() => {});
    });

    async function renderLoaded(roster: LoadedRoster<TestTracked>) {
      mockLoadFromDB.mockResolvedValue(roster);
      const hook = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(hook.result.current.isInitialLoad).toBe(false));
      return hook;
    }

    function undoAction() {
      const call = vi
        .mocked(toastUtils.addToast)
        .mock.calls.find(([message]) => message === 'Removed Char One');
      const options = call?.[2];
      if (!options || typeof options === 'number' || !options.action) throw new Error('no Undo');
      return options.action;
    }

    it('exposes the removed entities loaded with the roster', async () => {
      const { result } = await renderLoaded({ live: [], removed: [built] });
      expect(result.current.trackedEntities).toEqual([]);
      expect(result.current.removedEntities).toEqual([built]);
    });

    it('moves a removed entity, build intact, into the removed entities', async () => {
      const { result } = await renderLoaded({ live: [built], removed: [] });

      await act(async () => {
        await result.current.removeEntity('char-1', event);
      });

      expect(result.current.trackedEntities).toEqual([]);
      expect(result.current.removedEntities).toEqual([built]);
      expect(mockDeleteEntity).toHaveBeenCalledWith('db-id-1');
    });

    it('shows "Removed {name}" with an Undo action that restores the entity', async () => {
      const { result } = await renderLoaded({ live: [built], removed: [] });
      await act(async () => {
        await result.current.removeEntity('char-1', event);
      });

      const action = undoAction();
      expect(action.label).toBe('Undo');
      expect(toastUtils.addToast).toHaveBeenCalledWith('Removed Char One', 'info', {
        durationMs: UNDO_TOAST_MS,
        action,
      });

      await act(async () => {
        action.onClick();
      });

      await waitFor(() => expect(result.current.trackedEntities).toEqual([built]));
      expect(result.current.removedEntities).toEqual([]);
      expect(mockRestoreEntity).toHaveBeenCalledWith('db-id-1');
    });

    it('restores the old build instead of inserting when a removed entity is re-added', async () => {
      const { result } = await renderLoaded({ live: [], removed: [built] });

      await act(async () => {
        await result.current.addEntity({ id: 'char-1', name: 'Char One' });
      });

      expect(result.current.trackedEntities).toEqual([built]);
      expect(result.current.removedEntities).toEqual([]);
      expect(mockRestoreEntity).toHaveBeenCalledWith('db-id-1');
      expect(mockInsertEntity).not.toHaveBeenCalled();
    });

    it('ignores a second restore while the first is in flight', async () => {
      let resolve!: () => void;
      mockRestoreEntity.mockReturnValue(new Promise<void>((r) => (resolve = r)));
      const { result } = await renderLoaded({ live: [], removed: [built] });

      await act(async () => {
        void result.current.addEntity({ id: 'char-1', name: 'Char One' });
        void result.current.restoreEntity('char-1');
      });
      await act(async () => resolve());

      expect(mockRestoreEntity).toHaveBeenCalledTimes(1);
      expect(result.current.trackedEntities).toEqual([built]);
    });

    it('puts the entity back into the removed entities when the restore fails', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      mockRestoreEntity.mockRejectedValue(new Error('Restore error'));
      const { result } = await renderLoaded({ live: [], removed: [built] });

      await act(async () => {
        await result.current.addEntity({ id: 'char-1', name: 'Char One' });
      });

      expect(result.current.trackedEntities).toEqual([]);
      expect(result.current.removedEntities).toEqual([built]);
      expect(mockInsertEntity).not.toHaveBeenCalled();
      expect(toastUtils.addToast).toHaveBeenCalledWith(
        'Failed to restore test item. Please try again.',
        'error',
      );
    });

    it('waits for an in-flight remove before restoring, so the writes stay in order', async () => {
      let resolveRemove!: () => void;
      mockDeleteEntity.mockReturnValue(new Promise<void>((r) => (resolveRemove = r)));
      const { result } = await renderLoaded({ live: [built], removed: [] });

      await act(async () => {
        void result.current.removeEntity('char-1', event);
      });
      await act(async () => {
        undoAction().onClick();
      });
      expect(mockRestoreEntity).not.toHaveBeenCalled();

      await act(async () => resolveRemove());

      await waitFor(() => expect(mockRestoreEntity).toHaveBeenCalledWith('db-id-1'));
      expect(result.current.trackedEntities).toEqual([built]);
    });

    it('drops an entity with no dbId locally: no write, no Undo, not kept', async () => {
      const { result } = await renderLoaded({
        live: [{ id: 'char-1', name: 'Char One', isFavorited: false }],
        removed: [],
      });

      await act(async () => {
        await result.current.removeEntity('char-1', event);
      });

      expect(result.current.trackedEntities).toEqual([]);
      expect(result.current.removedEntities).toEqual([]);
      expect(mockDeleteEntity).not.toHaveBeenCalled();
      expect(toastUtils.addToast).not.toHaveBeenCalled();
    });

    it('takes the entity back out of the removed entities when the remove fails', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      mockDeleteEntity.mockRejectedValue(new Error('Delete error'));
      const { result } = await renderLoaded({ live: [built], removed: [] });

      await act(async () => {
        await result.current.removeEntity('char-1', event);
      });

      expect(result.current.trackedEntities).toEqual([built]);
      expect(result.current.removedEntities).toEqual([]);
      expect(toastUtils.removeToast).toHaveBeenCalledWith('toast-id');
    });
  });

  describe('applyPatch / makeFieldUpdater', () => {
    let mockUpdateEntity: Mock<(dbId: string, patch: Partial<TestTracked>) => Promise<void>>;

    beforeEach(() => {
      mockUpdateEntity = vi
        .fn<(dbId: string, patch: Partial<TestTracked>) => Promise<void>>()
        .mockResolvedValue(undefined);
      config.updateEntity = mockUpdateEntity;
      mockLoadFromDB.mockResolvedValue({
        live: [
          { id: 'char-1', name: 'Char One', isFavorited: false, dbId: 'db-id-1', extraValue: 0 },
          { id: 'char-2', name: 'Char Two', isFavorited: false, extraValue: 0 }, // no dbId yet
        ],
        removed: [],
      });
    });

    it('applies patch optimistically and flushes it to updateEntity', async () => {
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      act(() => {
        result.current.applyPatch('char-1', { extraValue: 42, isFavorited: true });
      });

      expect(result.current.trackedEntities[0]).toMatchObject({
        extraValue: 42,
        isFavorited: true,
      });
      expect(mockUpdateEntity).toHaveBeenCalledWith('db-id-1', {
        extraValue: 42,
        isFavorited: true,
      });
    });

    it('rolls back the failed payload fields to their pre-edit values on write failure', async () => {
      mockUpdateEntity.mockRejectedValue(new Error('Update failed'));
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      act(() => {
        result.current.applyPatch('char-1', { extraValue: 42, isFavorited: true });
      });

      await waitFor(() => {
        expect(result.current.trackedEntities[0]).toMatchObject({
          extraValue: 0,
          isFavorited: false,
        });
      });
      expect(mockUpdateEntity).toHaveBeenCalledWith('db-id-1', {
        extraValue: 42,
        isFavorited: true,
      });
    });

    it('keeps a later patch to an unrelated field when an earlier write fails', async () => {
      // First flush rejects, second succeeds — with the synchronous queue mock
      // each applyPatch flushes its own payload immediately.
      mockUpdateEntity
        .mockRejectedValueOnce(new Error('Update failed'))
        .mockResolvedValueOnce(undefined);
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      act(() => {
        result.current.applyPatch('char-1', { extraValue: 42 });
        result.current.applyPatch('char-1', { isFavorited: true });
      });

      await waitFor(() => {
        expect(result.current.trackedEntities[0]).toMatchObject({ extraValue: 0 });
      });
      expect(result.current.trackedEntities[0]).toMatchObject({ isFavorited: true });
    });

    it('releases the snapshot on a successful write so a later failure restores the saved value', async () => {
      mockUpdateEntity
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('Update failed'));
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      act(() => {
        result.current.applyPatch('char-1', { extraValue: 10 });
      });
      await waitFor(() => expect(mockUpdateEntity).toHaveBeenCalledTimes(1));
      act(() => {
        result.current.applyPatch('char-1', { extraValue: 20 });
      });

      await waitFor(() => {
        expect(result.current.trackedEntities[0]).toMatchObject({ extraValue: 10 });
      });
    });

    it('updates locally but skips the DB write when the row has no dbId', async () => {
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      act(() => {
        result.current.applyPatch('char-2', { extraValue: 7 });
      });

      expect(result.current.trackedEntities[1].extraValue).toBe(7);
      expect(mockUpdateEntity).not.toHaveBeenCalled();
    });

    it('updates locally but skips the DB write when updateEntity is not configured', async () => {
      delete config.updateEntity;
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      act(() => {
        result.current.applyPatch('char-1', { extraValue: 9 });
      });

      expect(result.current.trackedEntities[0].extraValue).toBe(9);
      expect(mockUpdateEntity).not.toHaveBeenCalled();
    });

    it('makeFieldUpdater clamps numeric values to the configured bounds', async () => {
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      const updateExtra = result.current.makeFieldUpdater('extraValue', { clamp: [1, 80] });
      act(() => updateExtra('char-1', 999));
      expect(result.current.trackedEntities[0].extraValue).toBe(80);
      expect(mockUpdateEntity).toHaveBeenLastCalledWith('db-id-1', { extraValue: 80 });

      act(() => updateExtra('char-1', -5));
      expect(result.current.trackedEntities[0].extraValue).toBe(1);
    });

    it('makeFieldUpdater applies the configured transform before saving', async () => {
      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      const updateName = result.current.makeFieldUpdater('name', {
        transform: (value) => value.trim(),
      });
      act(() => updateName('char-1', '  Padded  '));

      expect(result.current.trackedEntities[0].name).toBe('Padded');
      expect(mockUpdateEntity).toHaveBeenCalledWith('db-id-1', { name: 'Padded' });
    });
  });

  describe('Load Cache', () => {
    const cachedChar: TestTracked = {
      id: 'char-1',
      dbId: 'db-1',
      name: 'Cached',
      isFavorited: false,
    };
    const freshChar: TestTracked = {
      id: 'char-1',
      dbId: 'db-1',
      name: 'Fresh',
      isFavorited: false,
    };
    const cached = (at = 1000) => ({ data: { live: [cachedChar], removed: [] }, at });

    it('paints the cached copy at once, read-only, then swaps in the fetched roster', async () => {
      let resolve!: (r: LoadedRoster<TestTracked>) => void;
      mockLoadFromDB.mockReturnValue(new Promise((r) => (resolve = r)));
      const readCached = vi.fn(() => cached());
      const { result } = renderHook(() => useRoster(mockSession, false, { ...config, readCached }));

      expect(readCached).toHaveBeenCalledWith('test-user-123');
      expect(result.current.isInitialLoad).toBe(false);
      expect(result.current.trackedEntities).toEqual([cachedChar]);
      expect(result.current.freshness).toEqual({ status: 'cached', updatedAt: 1000 });

      await act(async () => resolve({ live: [freshChar], removed: [] }));
      expect(result.current.trackedEntities).toEqual([freshChar]);
      expect(result.current.freshness.status).toBe('fresh');
    });

    it('keeps the cached copy and offers Retry when the refetch fails', async () => {
      mockLoadFromDB.mockRejectedValueOnce(new Error('down'));
      const { result } = renderHook(() =>
        useRoster(mockSession, false, { ...config, readCached: () => cached() }),
      );
      await waitFor(() => expect(result.current.freshness.status).toBe('cached-error'));
      expect(result.current.isLoadError).toBe(false);
      expect(result.current.trackedEntities).toEqual([cachedChar]);

      mockLoadFromDB.mockResolvedValueOnce({ live: [freshChar], removed: [] });
      act(() => result.current.retryLoad());
      expect(result.current.freshness.status).toBe('cached');
      expect(result.current.isInitialLoad).toBe(false);
      await waitFor(() => expect(result.current.freshness.status).toBe('fresh'));
      expect(result.current.trackedEntities).toEqual([freshChar]);
    });

    it('ignores every mutation while the cached copy is shown', async () => {
      mockLoadFromDB.mockReturnValue(new Promise(() => {}));
      const updateEntity = vi.fn().mockResolvedValue(undefined);
      const { result } = renderHook(() =>
        useRoster(mockSession, false, { ...config, updateEntity, readCached: () => cached() }),
      );

      await act(async () => {
        await result.current.addEntity({ id: 'char-2', name: 'Char Two' });
        await result.current.removeEntity('char-1', { stopPropagation: vi.fn() } as any);
        result.current.applyPatch('char-1', { name: 'Edited' } as any);
        result.current.queueAction('k', vi.fn());
      });

      expect(mockInsertEntity).not.toHaveBeenCalled();
      expect(mockDeleteEntity).not.toHaveBeenCalled();
      expect(updateEntity).not.toHaveBeenCalled();
      expect(result.current.trackedEntities).toEqual([cachedChar]);
    });

    it('refreshes the Load Cache after writes drain', async () => {
      mockLoadFromDB.mockResolvedValue({ live: [freshChar], removed: [] });
      const refreshCache = vi.fn().mockResolvedValue(undefined);
      const { result } = renderHook(() =>
        useRoster(mockSession, false, {
          ...config,
          updateEntity: vi.fn().mockResolvedValue(undefined),
          refreshCache,
        }),
      );
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
      expect(refreshCache).not.toHaveBeenCalled();

      act(() => result.current.applyPatch('char-1', { name: 'Edited' } as any));
      await waitFor(() => expect(refreshCache).toHaveBeenCalledWith('test-user-123'));
    });

    it('reads and requests nothing until auth settles, persisted session or not', () => {
      const readCached = vi.fn(() => cached());
      renderHook(() => useRoster(null, true, { ...config, readCached }));
      renderHook(() => useRoster(mockSession, true, { ...config, readCached }));
      expect(readCached).not.toHaveBeenCalled();
      expect(mockLoadFromDB).not.toHaveBeenCalled();
    });

    it('paints the cached copy only once auth settles on the user', async () => {
      mockLoadFromDB.mockReturnValue(new Promise(() => {}));
      const readCached = vi.fn(() => cached());
      const { result, rerender } = renderHook(
        ({ session, loading }) => useRoster(session, loading, { ...config, readCached }),
        { initialProps: { session: mockSession as Session | null, loading: true } },
      );
      expect(result.current.trackedEntities).toEqual([]);
      rerender({ session: mockSession, loading: false });
      expect(readCached).toHaveBeenCalledWith('test-user-123');
      expect(result.current.trackedEntities).toEqual([cachedChar]);
      expect(result.current.freshness.status).toBe('cached');
    });

    it('never reads the cache when auth settles signed out', () => {
      const readCached = vi.fn(() => cached());
      const { result, rerender } = renderHook(
        ({ session, loading }) => useRoster(session, loading, { ...config, readCached }),
        { initialProps: { session: null as Session | null, loading: true } },
      );
      rerender({ session: null, loading: false });
      expect(readCached).not.toHaveBeenCalled();
      expect(result.current.trackedEntities).toEqual([]);
    });
  });

  describe('filterRoster', () => {
    it('filters elements via Fuse.js search', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [
          { id: 'char-1', name: 'Char One', isFavorited: false },
          { id: 'char-2', name: 'Char Two', isFavorited: false },
        ],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      const filtered = result.current.filterRoster('Two');
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe('char-2');
    });

    it('sorts favorited items first, then alphabetically', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [
          { id: 'char-1', name: 'Beta', isFavorited: false },
          { id: 'char-2', name: 'Gamma', isFavorited: true },
          { id: 'char-3', name: 'Alpha', isFavorited: false },
        ],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      const sorted = result.current.filterRoster('');
      expect(sorted[0].name).toBe('Gamma'); // Favorited
      expect(sorted[1].name).toBe('Alpha'); // Alphabetical tiebreak
      expect(sorted[2].name).toBe('Beta');
    });

    it('respects secondary sorting compare function', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [
          { id: 'char-1', name: 'Beta', isFavorited: false, extraValue: 10 },
          { id: 'char-2', name: 'Alpha', isFavorited: false, extraValue: 20 },
        ],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));

      await waitFor(() => {
        expect(result.current.isInitialLoad).toBe(false);
      });

      // Sort by extraValue descending
      const sorted = result.current.filterRoster(
        '',
        (a, b) => (b.extraValue ?? 0) - (a.extraValue ?? 0),
      );
      expect(sorted[0].name).toBe('Alpha'); // 20
      expect(sorted[1].name).toBe('Beta'); // 10
    });

    it('is referentially stable across entity edits', async () => {
      config.updateEntity = vi.fn().mockResolvedValue(undefined);
      mockLoadFromDB.mockResolvedValue({
        live: [
          { id: 'char-1', name: 'Char One', isFavorited: false, dbId: 'db-id-1', extraValue: 0 },
        ],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      const before = result.current.filterRoster;
      act(() => {
        result.current.applyPatch('char-1', { extraValue: 42 });
      });

      expect(result.current.filterRoster).toBe(before);
      // Live data is still visible through the stable callback (ref-backed)
      expect(result.current.filterRoster('')[0].extraValue).toBe(42);
    });

    it('projects over the entities override instead of live state when given', async () => {
      mockLoadFromDB.mockResolvedValue({
        live: [
          { id: 'char-1', name: 'Beta', isFavorited: false },
          { id: 'char-2', name: 'Alpha', isFavorited: false },
        ],
        removed: [],
      });

      const { result } = renderHook(() => useRoster(mockSession, false, config));
      await waitFor(() => expect(result.current.isInitialLoad).toBe(false));

      const basis: TestTracked[] = [{ id: 'char-9', name: 'Snapshot', isFavorited: false }];
      const projected = result.current.filterRoster('', undefined, basis);
      expect(projected).toHaveLength(1);
      expect(projected[0].id).toBe('char-9');

      // Search runs against the override too
      expect(result.current.filterRoster('Snapshot', undefined, basis)).toHaveLength(1);
      expect(result.current.filterRoster('Alpha', undefined, basis)).toHaveLength(0);
    });
  });
});
