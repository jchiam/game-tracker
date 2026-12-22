import { AE_MAX_LEVEL, AE_MAX_PHASE } from '@/hooks/arknights-endfield/operatorLimits';
import { useCallback } from 'react';
import { type Session } from '@supabase/supabase-js';
import { ALL_OPERATORS, type AeOperator } from '@/data/arknights-endfield/operators';
import type { AeOperatorPatch, AeWeaponPatch, AeTrackedOperator } from '@/types';
import {
  loadOperatorsFromDB,
  insertOperator,
  deleteOperator,
  restoreOperator,
  updateOperator,
  readCachedRoster,
  refreshRosterCache,
} from '@/services/arknights-endfield/operatorService';
import { useRoster } from '@/hooks/useRoster';

function createTrackedOperator(operator: AeOperator): AeTrackedOperator {
  return {
    ...operator,
    isFavorited: false,
    level: 1,
    phase: 0,
    skillsMaxed: false,
    weaponName: null,
    weaponLevel: 1,
    weaponPreferences: [],
  };
}

export function useOperators(session: Session | null, isAuthLoading: boolean) {
  const {
    availableEntities: availableOperators,
    trackedEntities: trackedOperators,
    removedEntities: removedOperators,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addEntity: addOperator,
    removeEntity: removeOperator,
    applyPatch,
    makeFieldUpdater,
    filterRoster,
  } = useRoster<AeOperator, AeTrackedOperator, AeOperatorPatch>(session, isAuthLoading, {
    allEntities: ALL_OPERATORS,
    loadFromDB: loadOperatorsFromDB,
    readCached: readCachedRoster,
    refreshCache: refreshRosterCache,
    insertEntity: insertOperator,
    deleteEntity: deleteOperator,
    restoreEntity: restoreOperator,
    updateEntity: updateOperator,
    createTracked: createTrackedOperator,
    nounSingular: 'operator',
    nounPlural: 'operators',
    fuseKeys: ['name', 'class', 'element', 'weapon'],
  });

  const updateLevel = makeFieldUpdater('level', { clamp: [1, AE_MAX_LEVEL] });
  const updatePhase = makeFieldUpdater('phase', { clamp: [0, AE_MAX_PHASE] });
  const updateSkillsMaxed = makeFieldUpdater('skillsMaxed');
  const toggleFavorite = makeFieldUpdater('isFavorited');
  const updateWeaponPreferences = makeFieldUpdater('weaponPreferences', {
    // A weapon id may appear at most once; keep first occurrence, preserve order.
    transform: (preferences) => preferences.filter((p, i) => preferences.indexOf(p) === i),
  });

  const updateWeapon = (id: string, patch: AeWeaponPatch) => {
    const normalized: AeWeaponPatch = { ...patch };
    if (normalized.weaponLevel !== undefined) {
      normalized.weaponLevel = Math.min(90, Math.max(1, normalized.weaponLevel));
    }
    applyPatch(id, normalized);
  };

  const getFilteredRoster = useCallback(
    (searchTerm: string, sortBy: 'ALPHA' | 'LEVEL', entities?: AeTrackedOperator[]) =>
      filterRoster(
        searchTerm,
        sortBy === 'LEVEL' ? (a, b) => b.level - a.level : undefined,
        entities,
      ),
    [filterRoster],
  );

  return {
    availableOperators,
    trackedOperators,
    removedOperators,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addOperator,
    removeOperator,
    updateLevel,
    updatePhase,
    updateSkillsMaxed,
    updateWeapon,
    updateWeaponPreferences,
    toggleFavorite,
    getFilteredRoster,
  };
}
