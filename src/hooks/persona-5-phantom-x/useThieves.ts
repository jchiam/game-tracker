import {
  P5X_MAX_CORE_PROGRESS,
  P5X_MAX_MINDSCAPE_PROGRESS,
  P5X_MAX_SKILL_PROGRESS,
  P5X_WEAPON_MAX_LEVEL,
} from '@/hooks/persona-5-phantom-x/thiefLimits';
import { useCallback } from 'react';
import { type Session } from '@supabase/supabase-js';
import { ALL_THIEVES, type P5xThief } from '@/data/persona-5-phantom-x/thieves';
import type { EquippedRevelation, RevelationSlot } from '@/data/persona-5-phantom-x/revelations';
import type { P5xThiefPatch, P5xTrackedThief, P5xRevelationPreferences } from '@/types';
import { calculateRevelationScore } from '@/utils/revelationScoring';
import {
  loadThievesFromDB,
  insertThief,
  deleteThief,
  restoreThief,
  updateThief,
  upsertRevelationCard,
  deleteRevelationCard,
  saveRevelationPreferences,
  readCachedRoster,
  refreshRosterCache,
} from '@/services/persona-5-phantom-x/thiefService';
import { useRoster } from '@/hooks/useRoster';

function createTrackedThief(thief: P5xThief): P5xTrackedThief {
  return {
    ...thief,
    isFavorited: false,
    level: 1,
    awareness: 0,
    skillProgress: 0,
    mindscapeProgress: 0,
    mindscapeCoreProgress: 0,
    weaponRarity: 2,
    weaponLevel: 1,
    weaponForge: 0,
    revelations: { sun: null, moon: null, star: null, sky: null, space: null },
    revelationPreferences: {
      heavensSetId: null,
      spaceSetId: null,
      mainStats: { moon: [], star: [], sky: [] },
      subStats: [],
      comments: '',
    },
  };
}

export function useThieves(session: Session | null, isAuthLoading: boolean) {
  const {
    availableEntities: availableThieves,
    trackedEntities: trackedThieves,
    removedEntities: removedThieves,
    setTrackedEntities: setTrackedThieves,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    trackedRef: trackedThievesRef,
    queueAction,
    addEntity: addThief,
    removeEntity: removeThief,
    makeFieldUpdater,
    filterRoster,
  } = useRoster<P5xThief, P5xTrackedThief, P5xThiefPatch>(session, isAuthLoading, {
    allEntities: ALL_THIEVES,
    loadFromDB: loadThievesFromDB,
    readCached: readCachedRoster,
    refreshCache: refreshRosterCache,
    insertEntity: insertThief,
    deleteEntity: deleteThief,
    restoreEntity: restoreThief,
    updateEntity: updateThief,
    createTracked: createTrackedThief,
    nounSingular: 'thief',
    nounPlural: 'thieves',
    fuseKeys: ['name', 'codename', 'personaName', 'role', 'element'],
  });

  const updateLevel = makeFieldUpdater('level', { clamp: [1, 100] }); // absolute range; the live cap (p5xLevelCap) never clamps
  const updateAwareness = makeFieldUpdater('awareness', { clamp: [0, 6] });
  const toggleFavorite = makeFieldUpdater('isFavorited');
  const updateMindscapeProgress = makeFieldUpdater('mindscapeProgress', {
    clamp: [0, P5X_MAX_MINDSCAPE_PROGRESS],
  });
  const updateMindscapeCoreProgress = makeFieldUpdater('mindscapeCoreProgress', {
    clamp: [0, P5X_MAX_CORE_PROGRESS],
  });
  const updateWeaponRarity = makeFieldUpdater('weaponRarity');
  const updateWeaponLevel = makeFieldUpdater('weaponLevel', { clamp: [1, P5X_WEAPON_MAX_LEVEL] });
  const updateWeaponForge = makeFieldUpdater('weaponForge', { clamp: [0, 6] });
  const updateSkillProgress = makeFieldUpdater('skillProgress', {
    clamp: [0, P5X_MAX_SKILL_PROGRESS],
  });

  const updateRevelationSlot = (
    id: string,
    slot: RevelationSlot,
    data: EquippedRevelation | null,
  ) => {
    setTrackedThieves((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, revelations: { ...t.revelations, [slot]: data } } : t,
      ),
    );
    const thief = trackedThievesRef.current.find((t) => t.id === id);
    if (thief?.dbId) {
      if (data) {
        queueAction(`${thief.dbId}-rev-${slot}`, () =>
          upsertRevelationCard(thief.dbId!, slot, data),
        );
      } else {
        queueAction(`${thief.dbId}-rev-${slot}-del`, () => deleteRevelationCard(thief.dbId!, slot));
      }
    }
  };

  const updateRevelationPreferences = (id: string, prefs: P5xRevelationPreferences) => {
    setTrackedThieves((prev) =>
      prev.map((t) => (t.id === id ? { ...t, revelationPreferences: prefs } : t)),
    );
    const thief = trackedThievesRef.current.find((t) => t.id === id);
    if (thief?.dbId) {
      queueAction(`${thief.dbId}-rev-prefs`, () => saveRevelationPreferences(thief.dbId!, prefs));
    }
  };

  const getFilteredRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'ALPHA' | 'LEVEL' | 'SCORE',
      predicate?: (t: P5xTrackedThief) => boolean,
      entities?: P5xTrackedThief[],
    ) => {
      let compare: ((a: P5xTrackedThief, b: P5xTrackedThief) => number) | undefined;
      if (sortBy === 'LEVEL') compare = (a, b) => b.level - a.level;
      // Descending score; insufficient-data (-1) sorts last among non-favorites.
      else if (sortBy === 'SCORE')
        compare = (a, b) => calculateRevelationScore(b) - calculateRevelationScore(a);
      const sorted = filterRoster(searchTerm, compare, entities);
      return predicate ? sorted.filter(predicate) : sorted;
    },
    [filterRoster],
  );

  return {
    availableThieves,
    trackedThieves,
    removedThieves,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addThief,
    removeThief,
    updateLevel,
    updateAwareness,
    updateSkillProgress,
    toggleFavorite,
    updateMindscapeProgress,
    updateMindscapeCoreProgress,
    updateWeaponRarity,
    updateWeaponLevel,
    updateWeaponForge,
    updateRevelationSlot,
    updateRevelationPreferences,
    getFilteredRoster,
  };
}
