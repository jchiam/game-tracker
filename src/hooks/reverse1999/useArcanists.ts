import {
  R1999_MAX_EUPHORIA,
  R1999_MAX_LEVEL,
  R1999_MAX_RESONANCE,
  R1999_PSYCHUBE_MAX_AMPLIFICATION,
} from '@/hooks/reverse1999/arcanistLimits';
import { useCallback } from 'react';
import { type Session } from '@supabase/supabase-js';
import { ALL_ARCANISTS, type Arcanist } from '@/data/reverse1999/arcanists';
import type { R1999ArcanistPatch, R1999TrackedArcanist } from '@/types';
import {
  loadArcanistsFromDB,
  insertArcanist,
  deleteArcanist,
  restoreArcanist,
  updateArcanist,
  readCachedRoster,
  refreshRosterCache,
} from '@/services/reverse1999/arcanistService';
import { useRoster } from '@/hooks/useRoster';

function createTrackedArcanist(arcanist: Arcanist): R1999TrackedArcanist {
  return {
    ...arcanist,
    isFavorited: false,
    level: 1,
    portraitLevel: 0,
    resonanceLevel: 0,
    euphoriaStage: 0,
    psychubeName: null,
    psychubeLevel: 1,
    psychubeAmplification: 1,
    psychubePreferences: [],
  };
}

export function useArcanists(session: Session | null, isAuthLoading: boolean) {
  const {
    availableEntities: availableArcanists,
    trackedEntities: trackedArcanists,
    removedEntities: removedArcanists,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addEntity: addArcanist,
    removeEntity: removeArcanist,
    applyPatch,
    makeFieldUpdater,
    filterRoster,
  } = useRoster<Arcanist, R1999TrackedArcanist, R1999ArcanistPatch>(session, isAuthLoading, {
    allEntities: ALL_ARCANISTS,
    loadFromDB: loadArcanistsFromDB,
    readCached: readCachedRoster,
    refreshCache: refreshRosterCache,
    insertEntity: insertArcanist,
    deleteEntity: deleteArcanist,
    restoreEntity: restoreArcanist,
    updateEntity: updateArcanist,
    createTracked: createTrackedArcanist,
    nounSingular: 'arcanist',
    nounPlural: 'arcanists',
    fuseKeys: ['name', 'afflatus', 'damageType'],
  });

  const updateArcanistLevel = makeFieldUpdater('level', { clamp: [1, R1999_MAX_LEVEL] });
  const updatePortraitLevel = makeFieldUpdater('portraitLevel');
  const updateResonanceLevel = makeFieldUpdater('resonanceLevel', {
    clamp: [0, R1999_MAX_RESONANCE],
  });
  const updateEuphoriaStage = makeFieldUpdater('euphoriaStage', { clamp: [0, R1999_MAX_EUPHORIA] });
  const updatePsychubeAmplification = makeFieldUpdater('psychubeAmplification', {
    clamp: [1, R1999_PSYCHUBE_MAX_AMPLIFICATION],
  });
  const updatePsychubePreferences = makeFieldUpdater('psychubePreferences', {
    transform: (preferences) => preferences.filter((p, i) => preferences.indexOf(p) === i),
  });
  const toggleFavoriteArcanist = makeFieldUpdater('isFavorited');

  const updatePsychube = (id: string, psychubeName: string | null, psychubeLevel: number) =>
    applyPatch(id, { psychubeName, psychubeLevel });

  const getFilteredRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'ALPHA' | 'LEVEL',
      predicate?: (a: R1999TrackedArcanist) => boolean,
      entities?: R1999TrackedArcanist[],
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
    availableArcanists,
    trackedArcanists,
    removedArcanists,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addArcanist,
    removeArcanist,
    updateArcanistLevel,
    updatePortraitLevel,
    updateResonanceLevel,
    updateEuphoriaStage,
    updatePsychube,
    updatePsychubeAmplification,
    updatePsychubePreferences,
    toggleFavoriteArcanist,
    getFilteredRoster,
  };
}
