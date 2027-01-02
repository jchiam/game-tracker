import { useCallback } from 'react';
import { type Session } from '@supabase/supabase-js';
import { ALL_SP_CHARACTERS, type SpCharacter } from '@/data/silver-palace/characters';
import type { SpCharacterPatch, SpMotivePatch, SpTrackedCharacter } from '@/types';
import {
  loadCharactersFromDB,
  insertCharacter,
  deleteCharacter,
  restoreCharacter,
  updateCharacter,
  readCachedRoster,
  refreshRosterCache,
} from '@/services/silver-palace/characterService';
import { useRoster } from '@/hooks/useRoster';
import {
  SP_IMPLEMENT_SLOTS,
  SP_IMPLEMENT_SLOT_FIELDS,
  type SpImplementSlot,
} from '@/data/silver-palace/implements';
import {
  SP_MAX_LEVEL,
  SP_MAX_METHOD_PROGRESS,
  SP_MAX_PSYCHE,
  SP_MOTIVE_MAX_LEVEL,
  SP_MOTIVE_MAX_RANK,
  SP_MOTIVE_MIN_RANK,
} from '@/hooks/silver-palace/characterLimits';

export {
  SP_MAX_LEVEL,
  SP_MAX_METHOD_PROGRESS,
  SP_MAX_PSYCHE,
  SP_MOTIVE_MAX_LEVEL,
  SP_MOTIVE_MAX_RANK,
  SP_MOTIVE_MIN_RANK,
};

export type SpSortKey = 'ALPHA' | 'LEVEL';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function createTrackedCharacter(character: SpCharacter): SpTrackedCharacter {
  return {
    ...character,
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
  };
}

export function useCharacters(session: Session | null, isAuthLoading: boolean) {
  const {
    availableEntities: availableCharacters,
    trackedEntities: trackedCharacters,
    removedEntities: removedCharacters,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addEntity: addCharacter,
    removeEntity: removeCharacter,
    makeFieldUpdater,
    applyPatch,
    filterRoster,
  } = useRoster<SpCharacter, SpTrackedCharacter, SpCharacterPatch>(session, isAuthLoading, {
    allEntities: ALL_SP_CHARACTERS,
    loadFromDB: loadCharactersFromDB,
    readCached: readCachedRoster,
    refreshCache: refreshRosterCache,
    insertEntity: insertCharacter,
    deleteEntity: deleteCharacter,
    restoreEntity: restoreCharacter,
    updateEntity: updateCharacter,
    createTracked: createTrackedCharacter,
    nounSingular: 'character',
    nounPlural: 'characters',
    fuseKeys: ['name', 'attribute', 'identity'],
  });

  const updateLevel = makeFieldUpdater('level', { clamp: [1, SP_MAX_LEVEL] });
  const updatePsyche = makeFieldUpdater('psyche', { clamp: [0, SP_MAX_PSYCHE] });
  const updateMethodProgress = makeFieldUpdater('methodProgress', {
    clamp: [0, SP_MAX_METHOD_PROGRESS],
  });
  // The id is stored as given: the variant vocabulary is catalog data, and a
  // stale id resolves to the first variant at render time.
  const updateAvatarVariant = makeFieldUpdater('avatarVariant');
  const toggleFavorite = makeFieldUpdater('isFavorited');
  const updateMotivePreferences = makeFieldUpdater('motivePreferences', {
    // A Motive id may appear at most once; keep first occurrence, preserve order.
    transform: (preferences) => preferences.filter((m, i) => preferences.indexOf(m) === i),
  });

  // Picker, level slider, and rank rung share one callback so the three Motive
  // columns ride a single debounced write.
  const updateMotive = (id: string, patch: SpMotivePatch) => {
    const normalized: SpMotivePatch = { ...patch };
    if (normalized.motiveLevel !== undefined) {
      normalized.motiveLevel = clamp(normalized.motiveLevel, 1, SP_MOTIVE_MAX_LEVEL);
    }
    if (normalized.motiveRank !== undefined) {
      normalized.motiveRank = clamp(normalized.motiveRank, SP_MOTIVE_MIN_RANK, SP_MOTIVE_MAX_RANK);
    }
    applyPatch(id, normalized);
  };

  // Set ids are stored as given: the set vocabulary is catalog data, and a stale
  // id is kept and shown raw.
  const updateImplementSlot = (id: string, slot: SpImplementSlot, setId: string | null) =>
    applyPatch(id, { [SP_IMPLEMENT_SLOT_FIELDS[slot]]: setId });
  const updateImplementSetPreferences = makeFieldUpdater('implementSetPreferences', {
    // A set id may appear at most once; keep first occurrence, preserve order.
    transform: (preferences) => preferences.filter((s, i) => preferences.indexOf(s) === i),
  });
  const updateImplementComments = makeFieldUpdater('implementComments');

  // Set Fill: every slot to one set as a single patch, so the four columns ride
  // one debounced write. A no-op when that set is already the complete set.
  const fillImplementSet = (id: string, setId: string) => {
    const character = trackedCharacters.find((c) => c.id === id);
    if (!character) return;
    if (SP_IMPLEMENT_SLOTS.every((slot) => character[SP_IMPLEMENT_SLOT_FIELDS[slot]] === setId)) {
      return;
    }
    const patch: SpCharacterPatch = {};
    for (const slot of SP_IMPLEMENT_SLOTS) patch[SP_IMPLEMENT_SLOT_FIELDS[slot]] = setId;
    applyPatch(id, patch);
  };

  const getFilteredRoster = useCallback(
    (
      searchTerm: string,
      sortBy: SpSortKey,
      predicate?: (c: SpTrackedCharacter) => boolean,
      entities?: SpTrackedCharacter[],
    ) => {
      const sorted = filterRoster(
        searchTerm,
        sortBy === 'LEVEL' ? (a, b) => b.level - a.level : undefined,
        entities,
      );
      return predicate ? sorted.filter(predicate) : sorted;
    },
    [filterRoster],
  );

  return {
    availableCharacters,
    trackedCharacters,
    removedCharacters,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addCharacter,
    removeCharacter,
    updateLevel,
    updatePsyche,
    updateMethodProgress,
    updateAvatarVariant,
    toggleFavorite,
    updateMotive,
    updateMotivePreferences,
    updateImplementSlot,
    updateImplementSetPreferences,
    updateImplementComments,
    fillImplementSet,
    getFilteredRoster,
  };
}

/** The roster API the Silver Palace page and its components are built against. */
export type UseSpCharactersResult = ReturnType<typeof useCharacters>;
