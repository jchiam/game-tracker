import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { Session } from '@supabase/supabase-js';
import { createMockSession } from '@/test/mocks/supabase';
import type { SpTrackedCharacter } from '@/types';

// The catalog is replaced with a fixture so the generated data file can change freely.
const { catalog } = vi.hoisted(() => ({
  catalog: [
    {
      id: 'test-hero',
      name: 'Aster',
      rarity: 5 as const,
      attribute: 'Ignis',
      identity: 'Hero',
      combatStyle: null,
      imageUrl: '/assets/silver-palace/characters/test-hero.webp',
      variants: [
        {
          id: 'male',
          label: 'Male',
          imageUrl: '/assets/silver-palace/characters/test-hero--male.webp',
        },
        {
          id: 'female',
          label: 'Female',
          imageUrl: '/assets/silver-palace/characters/test-hero--female.webp',
        },
      ],
    },
    {
      id: 'test-guardian',
      name: 'Brann',
      rarity: 4 as const,
      attribute: 'Glacies',
      identity: 'Guardian',
      combatStyle: null,
      imageUrl: '/assets/silver-palace/characters/test-guardian.webp',
      variants: null,
    },
  ],
}));

vi.mock('@/data/silver-palace/characters', () => ({ ALL_SP_CHARACTERS: catalog }));

vi.mock('@/services/silver-palace/characterService', () => ({
  readCachedRoster: vi.fn(() => null),
  refreshRosterCache: vi.fn(() => Promise.resolve()),
  loadCharactersFromDB: vi.fn(),
  insertCharacter: vi.fn(),
  deleteCharacter: vi.fn(),
  restoreCharacter: vi.fn(),
  updateCharacter: vi.fn(),
}));

// Flushes immediately; a rejected write is reported through the flush-error
// callback, as the real debouncer does.
vi.mock('@/hooks/usePendingSaves', () => ({
  usePendingSaves: (_delay?: number, onFlushError?: () => void) => ({
    pendingSaveCount: 0,
    queueUpdate: vi.fn(
      (
        _key: string,
        updates: Record<string, any>,
        flushFn: (p: Record<string, any>) => Promise<void>,
      ) => flushFn(updates).catch(() => onFlushError?.()),
    ),
    queueAction: vi.fn((_key: string, action: () => Promise<void>) => action()),
  }),
}));

vi.mock('@/utils/toast', () => ({
  addToast: vi.fn(),
  removeToast: vi.fn(),
}));

import {
  useCharacters,
  SP_MAX_LEVEL,
  SP_MAX_PSYCHE,
  SP_MOTIVE_MAX_LEVEL,
  SP_MOTIVE_MAX_RANK,
  SP_MOTIVE_MIN_RANK,
} from '@/hooks/silver-palace/useCharacters';
import * as characterService from '@/services/silver-palace/characterService';
import * as toastUtils from '@/utils/toast';

const mockLoad = vi.mocked(characterService.loadCharactersFromDB);
const mockInsert = vi.mocked(characterService.insertCharacter);
const mockDelete = vi.mocked(characterService.deleteCharacter);
const mockUpdate = vi.mocked(characterService.updateCharacter);
const mockAddToast = vi.mocked(toastUtils.addToast);

const mockSession = createMockSession();
const first = catalog[0];
const second = catalog[1];

function trackedFixture(index: number, overrides: Record<string, unknown>) {
  return {
    ...catalog[index],
    isFavorited: false,
    level: 1,
    psyche: 0,
    methodProgress: 0,
    avatarVariant: null,
    motiveId: null,
    motiveLevel: 1,
    motiveRank: 1,
    motivePreferences: [],
    implementHead: null,
    implementNeck: null,
    implementSecondary: null,
    implementAccessory: null,
    implementSetPreferences: [],
    implementComments: '',
    ...overrides,
  };
}

describe('useCharacters (sp)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoad.mockResolvedValue({ live: [], removed: [] });
    mockInsert.mockResolvedValue('new-db-id');
    mockDelete.mockResolvedValue(undefined);
    mockUpdate.mockResolvedValue(undefined);
  });

  async function setup(session: Session | null = mockSession) {
    const hook = renderHook(() => useCharacters(session, false));
    await waitFor(() => {
      expect(hook.result.current.isInitialLoad).toBe(false);
    });
    return hook;
  }

  async function setupWithCharacter() {
    const hook = await setup();
    await act(async () => {
      await hook.result.current.addCharacter(first);
    });
    return hook;
  }

  it('starts with empty tracked characters', async () => {
    const { result } = await setup();
    expect(result.current.trackedCharacters).toEqual([]);
  });

  it('exposes all available characters', async () => {
    const { result } = await setup();
    expect(result.current.availableCharacters).toEqual(catalog);
  });

  it('loads the tracked roster for the signed-in user', async () => {
    mockLoad.mockResolvedValue({
      live: [trackedFixture(0, { dbId: 'db-1', level: 40 })],
      removed: [],
    });
    const { result } = await setup();
    expect(mockLoad).toHaveBeenCalledWith(mockSession.user.id);
    expect(result.current.trackedCharacters).toHaveLength(1);
    expect(result.current.trackedCharacters[0].level).toBe(40);
  });

  it('adds a character optimistically with tracked defaults', async () => {
    const { result } = await setupWithCharacter();
    expect(result.current.trackedCharacters).toHaveLength(1);
    const tracked = result.current.trackedCharacters[0];
    expect(tracked.id).toBe(first.id);
    expect(tracked.level).toBe(1);
    expect(tracked.psyche).toBe(0);
    expect(tracked.methodProgress).toBe(0);
    expect(tracked.isFavorited).toBe(false);
    expect(tracked.avatarVariant).toBeNull();
    expect(tracked.motiveId).toBeNull();
    expect(tracked.motiveLevel).toBe(1);
    expect(tracked.motiveRank).toBe(1);
    expect(tracked.motivePreferences).toEqual([]);
    expect(tracked.implementHead).toBeNull();
    expect(tracked.implementNeck).toBeNull();
    expect(tracked.implementSecondary).toBeNull();
    expect(tracked.implementAccessory).toBeNull();
    expect(tracked.implementSetPreferences).toEqual([]);
    expect(tracked.implementComments).toBe('');
    expect(mockInsert).toHaveBeenCalledWith(mockSession.user.id, first.id);
  });

  it('gives each added character its own preferences array', async () => {
    const { result } = await setupWithCharacter();
    await act(async () => {
      await result.current.addCharacter(second);
    });
    const [a, b] = result.current.trackedCharacters;
    expect(a.motivePreferences).not.toBe(b.motivePreferences);
  });

  it('removes a character', async () => {
    const { result } = await setupWithCharacter();
    const fakeEvent = { stopPropagation: vi.fn() } as unknown as React.MouseEvent;
    await act(async () => {
      await result.current.removeCharacter(first.id, fakeEvent);
    });
    expect(result.current.trackedCharacters).toHaveLength(0);
    expect(mockDelete).toHaveBeenCalledWith('new-db-id');
  });

  it('updateLevel clamps to 1–80', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.updateLevel(first.id, 100));
    expect(result.current.trackedCharacters[0].level).toBe(SP_MAX_LEVEL);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { level: 80 });

    act(() => result.current.updateLevel(first.id, -5));
    expect(result.current.trackedCharacters[0].level).toBe(1);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { level: 1 });
  });

  it('updatePsyche clamps to 0–6 and queues the patch', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.updatePsyche(first.id, 10));
    expect(result.current.trackedCharacters[0].psyche).toBe(SP_MAX_PSYCHE);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { psyche: 6 });

    act(() => result.current.updatePsyche(first.id, -1));
    expect(result.current.trackedCharacters[0].psyche).toBe(0);

    act(() => result.current.updatePsyche(first.id, 3));
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { psyche: 3 });
  });

  it('updateMethodProgress clamps to 0–2 and queues the patch', async () => {
    const { result } = await setupWithCharacter();
    for (const [value, stored] of [
      [1, 1],
      [2, 2],
      [0, 0],
      [5, 2],
      [-1, 0],
    ]) {
      act(() => result.current.updateMethodProgress(first.id, value));
      expect(result.current.trackedCharacters[0].methodProgress).toBe(stored);
      expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { methodProgress: stored });
    }
  });

  it('getFilteredRoster applies a predicate together with search and sort', async () => {
    mockLoad.mockResolvedValue({
      live: [
        trackedFixture(0, { dbId: 'db-1', level: 10, methodProgress: 1 }),
        trackedFixture(1, { dbId: 'db-2', level: 40, methodProgress: 1 }),
        trackedFixture(1, { dbId: 'db-3', id: 'other', name: 'Brannoc', methodProgress: 2 }),
      ],
      removed: [],
    });
    const { result } = await setup();
    const names = (term: string, sort: 'ALPHA' | 'LEVEL', gated = true) =>
      result.current
        .getFilteredRoster(term, sort, gated ? (c) => c.methodProgress === 1 : undefined)
        .map((c) => c.name);
    expect(names('', 'ALPHA')).toEqual(['Aster', 'Brann']);
    expect(names('', 'LEVEL')).toEqual(['Brann', 'Aster']);
    expect(names('Brann', 'LEVEL')).toEqual(['Brann']);
    expect(names('', 'ALPHA', false)).toEqual(['Aster', 'Brann', 'Brannoc']);
  });

  it('updateAvatarVariant stores the variant id and clears it with null', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.updateAvatarVariant(first.id, 'female'));
    expect(result.current.trackedCharacters[0].avatarVariant).toBe('female');
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { avatarVariant: 'female' });

    act(() => result.current.updateAvatarVariant(first.id, null));
    expect(result.current.trackedCharacters[0].avatarVariant).toBeNull();
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { avatarVariant: null });
  });

  it('updateMotive equips by id and queues a single patch', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.updateMotive(first.id, { motiveId: 'motive-a' }));
    expect(result.current.trackedCharacters[0].motiveId).toBe('motive-a');
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { motiveId: 'motive-a' });
  });

  it('updateMotive unequips with null and keeps level and rank', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.updateMotive(first.id, { motiveId: 'motive-a', motiveLevel: 40 }));
    act(() => result.current.updateMotive(first.id, { motiveRank: 3 }));
    act(() => result.current.updateMotive(first.id, { motiveId: null }));
    const tracked = result.current.trackedCharacters[0];
    expect(tracked.motiveId).toBeNull();
    expect(tracked.motiveLevel).toBe(40);
    expect(tracked.motiveRank).toBe(3);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { motiveId: null });
  });

  it('updateMotive clamps level to 1–80 and rank to 1–5', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.updateMotive(first.id, { motiveLevel: 99, motiveRank: 9 }));
    expect(result.current.trackedCharacters[0].motiveLevel).toBe(SP_MOTIVE_MAX_LEVEL);
    expect(result.current.trackedCharacters[0].motiveRank).toBe(SP_MOTIVE_MAX_RANK);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { motiveLevel: 80, motiveRank: 5 });

    act(() => result.current.updateMotive(first.id, { motiveLevel: 0, motiveRank: 0 }));
    expect(result.current.trackedCharacters[0].motiveLevel).toBe(1);
    expect(result.current.trackedCharacters[0].motiveRank).toBe(SP_MOTIVE_MIN_RANK);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { motiveLevel: 1, motiveRank: 1 });
  });

  it('updateMotivePreferences dedupes while preserving first-occurrence order', async () => {
    const { result } = await setupWithCharacter();
    act(() =>
      result.current.updateMotivePreferences(first.id, [
        'motive-b',
        'motive-a',
        'motive-b',
        'motive-c',
        'motive-a',
      ]),
    );
    expect(result.current.trackedCharacters[0].motivePreferences).toEqual([
      'motive-b',
      'motive-a',
      'motive-c',
    ]);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', {
      motivePreferences: ['motive-b', 'motive-a', 'motive-c'],
    });
  });

  it('updateMotivePreferences reorders the ranking', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.updateMotivePreferences(first.id, ['motive-b', 'motive-a']));
    act(() => result.current.updateMotivePreferences(first.id, ['motive-a', 'motive-b']));
    expect(result.current.trackedCharacters[0].motivePreferences).toEqual(['motive-a', 'motive-b']);
  });

  describe('Implements', () => {
    const slots = (c: SpTrackedCharacter) => [
      c.implementHead,
      c.implementNeck,
      c.implementSecondary,
      c.implementAccessory,
    ];

    it('updateImplementSlot sets one slot and leaves the others unchanged', async () => {
      const { result } = await setupWithCharacter();
      act(() => result.current.updateImplementSlot(first.id, 'neck', 'set-a'));
      expect(slots(result.current.trackedCharacters[0])).toEqual([null, 'set-a', null, null]);
      expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { implementNeck: 'set-a' });
    });

    it('updateImplementSlot clears a slot with null', async () => {
      const { result } = await setupWithCharacter();
      act(() => result.current.updateImplementSlot(first.id, 'head', 'set-a'));
      act(() => result.current.updateImplementSlot(first.id, 'accessory', 'set-b'));
      act(() => result.current.updateImplementSlot(first.id, 'head', null));
      expect(slots(result.current.trackedCharacters[0])).toEqual([null, null, null, 'set-b']);
      expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { implementHead: null });
    });

    it('updateImplementSlot keeps a set id the catalog does not list', async () => {
      const { result } = await setupWithCharacter();
      act(() => result.current.updateImplementSlot(first.id, 'secondary', 'retired-set'));
      expect(result.current.trackedCharacters[0].implementSecondary).toBe('retired-set');
    });

    it('updateImplementSetPreferences appends, reorders and removes', async () => {
      const { result } = await setupWithCharacter();
      act(() => result.current.updateImplementSetPreferences(first.id, ['set-a', 'set-b']));
      expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', {
        implementSetPreferences: ['set-a', 'set-b'],
      });
      act(() => result.current.updateImplementSetPreferences(first.id, ['set-b', 'set-a']));
      expect(result.current.trackedCharacters[0].implementSetPreferences).toEqual([
        'set-b',
        'set-a',
      ]);
      act(() => result.current.updateImplementSetPreferences(first.id, ['set-a']));
      expect(result.current.trackedCharacters[0].implementSetPreferences).toEqual(['set-a']);
    });

    it('updateImplementSetPreferences holds a duplicated id once', async () => {
      const { result } = await setupWithCharacter();
      act(() =>
        result.current.updateImplementSetPreferences(first.id, ['set-a', 'set-b', 'set-a']),
      );
      expect(result.current.trackedCharacters[0].implementSetPreferences).toEqual([
        'set-a',
        'set-b',
      ]);
    });

    it('updateImplementComments saves the text', async () => {
      const { result } = await setupWithCharacter();
      act(() => result.current.updateImplementComments(first.id, 'crit first'));
      expect(result.current.trackedCharacters[0].implementComments).toBe('crit first');
      expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { implementComments: 'crit first' });
    });

    it('fillImplementSet fills empty slots in one write', async () => {
      const { result } = await setupWithCharacter();
      mockUpdate.mockClear();
      act(() => result.current.fillImplementSet(first.id, 'set-a'));
      expect(slots(result.current.trackedCharacters[0])).toEqual([
        'set-a',
        'set-a',
        'set-a',
        'set-a',
      ]);
      expect(mockUpdate).toHaveBeenCalledTimes(1);
      expect(mockUpdate).toHaveBeenCalledWith('new-db-id', {
        implementHead: 'set-a',
        implementNeck: 'set-a',
        implementSecondary: 'set-a',
        implementAccessory: 'set-a',
      });
    });

    it('fillImplementSet replaces mixed slots', async () => {
      const { result } = await setupWithCharacter();
      act(() => result.current.updateImplementSlot(first.id, 'head', 'set-b'));
      act(() => result.current.updateImplementSlot(first.id, 'neck', 'set-c'));
      act(() => result.current.fillImplementSet(first.id, 'set-a'));
      expect(slots(result.current.trackedCharacters[0])).toEqual([
        'set-a',
        'set-a',
        'set-a',
        'set-a',
      ]);
    });

    it('fillImplementSet queues no write when that set is already complete', async () => {
      const { result } = await setupWithCharacter();
      act(() => result.current.fillImplementSet(first.id, 'set-a'));
      mockUpdate.mockClear();
      act(() => result.current.fillImplementSet(first.id, 'set-a'));
      expect(mockUpdate).not.toHaveBeenCalled();
    });
  });

  it('toggleFavorite updates isFavorited', async () => {
    const { result } = await setupWithCharacter();
    act(() => result.current.toggleFavorite(first.id, true));
    expect(result.current.trackedCharacters[0].isFavorited).toBe(true);
    expect(mockUpdate).toHaveBeenLastCalledWith('new-db-id', { isFavorited: true });
  });

  it('edits stay local for a character without a dbId', async () => {
    mockLoad.mockResolvedValue({ live: [trackedFixture(0, {})], removed: [] });
    const { result } = await setup();
    act(() => result.current.updateLevel(first.id, 20));
    act(() => result.current.updateMotive(first.id, { motiveId: 'motive-a' }));
    expect(result.current.trackedCharacters[0].level).toBe(20);
    expect(result.current.trackedCharacters[0].motiveId).toBe('motive-a');
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('rolls a failed write back to the value before the edit and raises a toast', async () => {
    mockLoad.mockResolvedValue({
      live: [trackedFixture(0, { dbId: 'db-1', level: 30, motiveId: 'motive-a', motiveRank: 2 })],
      removed: [],
    });
    const { result } = await setup();
    mockUpdate.mockRejectedValue(new Error('DB down'));

    await act(async () => {
      result.current.updateLevel(first.id, 55);
    });
    expect(result.current.trackedCharacters[0].level).toBe(30);

    await act(async () => {
      result.current.updateMotive(first.id, { motiveId: 'motive-b', motiveRank: 4 });
    });
    expect(result.current.trackedCharacters[0].motiveId).toBe('motive-a');
    expect(result.current.trackedCharacters[0].motiveRank).toBe(2);
    expect(mockAddToast).toHaveBeenCalledWith(expect.stringContaining('Failed to save'), 'error');
  });

  it('getFilteredRoster returns favorites first in level sort', async () => {
    mockLoad.mockResolvedValue({
      live: [
        trackedFixture(0, { dbId: 'db-1', level: 50 }),
        trackedFixture(1, { dbId: 'db-2', isFavorited: true, level: 30 }),
      ],
      removed: [],
    });
    const { result } = await setup();
    const sorted = result.current.getFilteredRoster('', 'LEVEL');
    expect(sorted[0].isFavorited).toBe(true);
  });

  it('getFilteredRoster level sort orders non-favorited characters by level descending', async () => {
    mockLoad.mockResolvedValue({
      live: [
        trackedFixture(0, { dbId: 'db-1', level: 20 }),
        trackedFixture(1, { dbId: 'db-2', level: 55 }),
      ],
      removed: [],
    });
    const { result } = await setup();
    const sorted = result.current.getFilteredRoster('', 'LEVEL');
    expect(sorted.map((c) => c.level)).toEqual([55, 20]);
  });

  it('getFilteredRoster alphabetical sort orders by name', async () => {
    mockLoad.mockResolvedValue({
      live: [
        trackedFixture(1, { dbId: 'db-2', level: 55 }),
        trackedFixture(0, { dbId: 'db-1', level: 20 }),
      ],
      removed: [],
    });
    const { result } = await setup();
    const sorted = result.current.getFilteredRoster('', 'ALPHA');
    expect(sorted.map((c) => c.id)).toEqual([first.id, second.id]);
  });

  it('getFilteredRoster searches by name, attribute and identity', async () => {
    mockLoad.mockResolvedValue({
      live: [trackedFixture(0, { dbId: 'db-1' }), trackedFixture(1, { dbId: 'db-2' })],
      removed: [],
    });
    const { result } = await setup();
    expect(result.current.getFilteredRoster(second.name, 'ALPHA').map((c) => c.id)).toEqual([
      second.id,
    ]);
    expect(result.current.getFilteredRoster(first.attribute, 'ALPHA').map((c) => c.id)).toEqual([
      first.id,
    ]);
    expect(result.current.getFilteredRoster(second.identity, 'ALPHA').map((c) => c.id)).toEqual([
      second.id,
    ]);
  });

  it('getFilteredRoster runs over a supplied entity list instead of the live roster', async () => {
    mockLoad.mockResolvedValue({ live: [trackedFixture(0, { dbId: 'db-1' })], removed: [] });
    const { result } = await setup();
    const basis = [trackedFixture(1, { dbId: 'db-2' })];
    expect(
      result.current.getFilteredRoster('', 'ALPHA', undefined, basis).map((c) => c.id),
    ).toEqual([second.id]);
  });

  it('shows error toast when add fails', async () => {
    mockInsert.mockRejectedValue(new Error('fail'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = await setup();
    await act(async () => {
      await result.current.addCharacter(first);
    });
    expect(result.current.trackedCharacters).toHaveLength(0);
    expect(mockAddToast).toHaveBeenCalledWith(expect.stringContaining('Failed'), 'error');
    spy.mockRestore();
  });

  it('sets error on DB load failure', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockLoad.mockRejectedValue(new Error('DB down'));
    const { result } = renderHook(() => useCharacters(mockSession, false));
    await waitFor(() => expect(result.current.isInitialLoad).toBe(false));
    expect(result.current.isLoadError).toBe(true);
    spy.mockRestore();
  });

  it('returns empty when no session', async () => {
    const { result } = await setup(null);
    expect(result.current.trackedCharacters).toEqual([]);
  });
});
