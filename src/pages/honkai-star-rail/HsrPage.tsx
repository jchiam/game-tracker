import { useState, useCallback, useMemo } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useCharacters, emptyRelic } from '@/hooks/honkai-star-rail/useCharacters';
import { useParties } from '@/hooks/honkai-star-rail/useParties';
import { useRosterView } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { calculateBuildScore } from '@/utils/buildScore';
import { CharacterCard } from './components/CharacterCard';
import { RelicEditorModal } from './components/RelicEditorModal';
import { LightConeEditorModal } from './components/LightConeEditorModal';
import { AddCharacterModal } from './components/AddCharacterModal';
import { PartiesTab } from './components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { HSR_COMPLETION_PARTS } from '@/pages/honkai-star-rail/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { HSR_PRIORITY_CONFIG } from '@/pages/honkai-star-rail/priorityGaps';
import type { HsrTrackedCharacter } from '@/types';
import type { Session } from '@supabase/supabase-js';

interface HsrPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function HsrPage({ session, isAuthLoading, onSignIn }: HsrPageProps) {
  const {
    availableCharacters,
    availableRelicSets,
    trackedCharacters,
    removedCharacters,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addCharacter,
    removeCharacter,
    updateCharacterLevel,
    updateEidolon,
    toggleCharacterTraces,
    toggleFavoriteCharacter,
    updateUseAltPortrait,
    updateLightCone,
    updateLightConeLevel,
    updateLightConeSuperimposition,
    updateLightConePreferences,
    saveRelicData,
    removeRelicData,
    saveBuildPreferences,
    getFilteredRoster,
  } = useCharacters(session, isAuthLoading);

  const {
    parties,
    isInitialLoad: isPartiesInitialLoad,
    isLoadError: isPartiesLoadError,
    retryLoad: retryParties,
    freshness: partiesFreshness,
    saveParty,
    deleteParty,
    toggleFavoriteParty,
  } = useParties(session, isAuthLoading);

  // Roster Retry recovers both data sets after a shared outage; the parties
  // tab's own Retry (passed below) touches only parties.
  const retryAll = () => {
    retryLoad();
    retryParties();
  };

  // Party avatars follow the tracked display-portrait choice (Trailblazer forms);
  // untracked forms keep the default (Stelle) portrait.
  const partyCharacters = useMemo(
    () =>
      availableCharacters.map((c) => {
        if (!c.altImageUrl) return c;
        const tracked = trackedCharacters.find((t) => t.id === c.id);
        return tracked?.useAltPortrait ? { ...c, imageUrl: c.altImageUrl } : c;
      }),
    [availableCharacters, trackedCharacters],
  );

  const filterRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'SCORE' | 'ALPHA' | 'COMPLETION',
      _predicate: ((c: HsrTrackedCharacter) => boolean) | undefined,
      entities?: HsrTrackedCharacter[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(
            getFilteredRoster(searchTerm, 'ALPHA', calculateBuildScore, entities),
            HSR_COMPLETION_PARTS,
          )
        : getFilteredRoster(searchTerm, sortBy, calculateBuildScore, entities),
    [getFilteredRoster],
  );

  const {
    view,
    setView,
    filteredRoster,
    isAddModalOpen,
    closeAddModal,
    search,
    sort,
    add,
    noMatchMessage,
    projection,
    openEntity,
    cardView,
  } = useRosterView({
    sortModes: [
      { key: 'SCORE', label: 'Gear', described: 'by Gear Score' },
      { key: 'ALPHA', label: 'AZ', described: 'alphabetically' },
      { key: 'COMPLETION', label: '%', described: 'by Completion' },
    ],
    searchPlaceholder: 'Search by name, element, or path...',
    addTitle: 'Add Character',
    addDisabled: isLoadError,
    nounPlural: 'characters',
    filterRoster,
    trackedEntities: trackedCharacters,
    compactTiles: true,
  });

  useDeepLink({
    ready: !!session && !isInitialLoad && !isPartiesInitialLoad,
    trackedEntities: trackedCharacters,
    openEntity,
    openPriority: () => setView('third'),
  });

  const [editingRelic, setEditingRelic] = useState<{
    charId: string;
    anchorSlot: keyof HsrTrackedCharacter['relics'];
  } | null>(null);
  const [editingConePrefsCharId, setEditingConePrefsCharId] = useState<string | null>(null);

  const handleAddCharacter = async (char: Parameters<typeof addCharacter>[0]) => {
    await addCharacter(char);
    closeAddModal();
  };

  const editingChar = editingRelic
    ? trackedCharacters.find((c) => c.id === editingRelic.charId)
    : undefined;

  const editingConePrefsChar = editingConePrefsCharId
    ? trackedCharacters.find((c) => c.id === editingConePrefsCharId)
    : undefined;

  return (
    <RosterPageLayout
      title="Honkai Star Rail Tracker"
      subtitle="Manage your character roster and party configurations."
      secondViewLabel="Parties"
      view={view}
      onViewChange={setView}
      session={session}
      isAuthLoading={isAuthLoading}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={retryAll}
      onSignIn={onSignIn}
      hasTracked={trackedCharacters.length > 0}
      hasMatches={filteredRoster.length > 0}
      emptyMessage='No characters tracked yet. Click "Add Character" to begin!'
      noMatchMessage={noMatchMessage}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      tileConfig={HSR_PRIORITY_CONFIG}
      renderCard={(char, shell) => (
        <CharacterCard
          key={char.id}
          {...shell}
          char={char}
          availableRelicSets={availableRelicSets}
          onRemove={removeCharacter}
          onUpdateLevel={updateCharacterLevel}
          onUpdateEidolon={updateEidolon}
          onToggleTraces={toggleCharacterTraces}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavoriteCharacter(id, value);
            projection.refreshBasis(id);
          }}
          onToggleRelic={(id, slot) => setEditingRelic({ charId: id, anchorSlot: slot })}
          onUpdateLightCone={updateLightCone}
          onUpdateLightConeLevel={updateLightConeLevel}
          onUpdateLightConeSuperimposition={updateLightConeSuperimposition}
          onEditLightConePrefs={setEditingConePrefsCharId}
          onUpdateUseAltPortrait={updateUseAltPortrait}
        />
      )}
      secondView={
        <PartiesTab
          isInitialLoad={isPartiesInitialLoad}
          isLoadError={isPartiesLoadError}
          onRetry={retryParties}
          parties={parties}
          availableCharacters={partyCharacters}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={HSR_PRIORITY_CONFIG}
            parties={parties}
            entities={trackedCharacters}
            onOpenEntity={openEntity}
            onOpenPriority={() => setView('third')}
          />
        )
      }
      thirdViewLabel="Priority"
      thirdView={
        <PriorityView
          config={HSR_PRIORITY_CONFIG}
          parties={parties}
          entities={trackedCharacters}
          session={session}
          isAuthLoading={isAuthLoading}
          isLoading={isInitialLoad || isPartiesInitialLoad}
          isLoadError={isLoadError || isPartiesLoadError}
          onRetry={retryAll}
          onSignIn={onSignIn}
          onOpenEntity={openEntity}
        />
      }
      pendingSaveCount={pendingSaveCount}
      freshness={combineFreshness(freshness, partiesFreshness)}
      onRefreshRetry={retryAll}
    >
      {editingRelic && editingChar && (
        <RelicEditorModal
          char={editingChar}
          anchorSlot={editingRelic.anchorSlot}
          availableRelicSets={availableRelicSets}
          emptyRelic={emptyRelic}
          onSaveRelic={(slot, relicData) =>
            saveRelicData({ charId: editingChar.id, slot }, relicData)
          }
          onRemoveRelic={(slot) => removeRelicData({ charId: editingChar.id, slot })}
          onUpdateBuildPreferences={(newPrefs) => saveBuildPreferences(editingChar.id, newPrefs)}
          onClose={() => {
            // Equipment-modal close is a release point
            projection.refreshBasis(editingChar.id);
            setEditingRelic(null);
          }}
        />
      )}

      {editingConePrefsChar && (
        <LightConeEditorModal
          char={editingConePrefsChar}
          onUpdatePreferences={(prefs) =>
            updateLightConePreferences(editingConePrefsChar.id, prefs)
          }
          onClose={() => {
            projection.refreshBasis(editingConePrefsChar.id);
            setEditingConePrefsCharId(null);
          }}
        />
      )}

      {isAddModalOpen && (
        <AddCharacterModal
          availableCharacters={availableCharacters}
          trackedCharacters={trackedCharacters}
          removedCharacters={removedCharacters}
          onAddCharacter={handleAddCharacter}
          onClose={closeAddModal}
        />
      )}
    </RosterPageLayout>
  );
}
