import { useCallback } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useCharacters } from '@/hooks/neverness-to-everness/useCharacters';
import { useParties } from '@/hooks/neverness-to-everness/useParties';
import { useRosterView } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { CharacterCard } from './components/CharacterCard';
import { AddCharacterModal } from './components/AddCharacterModal';
import { PartiesTab } from './components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { N2E_COMPLETION_PARTS } from '@/pages/neverness-to-everness/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { N2E_PRIORITY_CONFIG } from '@/pages/neverness-to-everness/priorityGaps';
import type { Session } from '@supabase/supabase-js';
import type { N2ETrackedCharacter } from '@/types';

interface N2ePageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function N2ePage({ session, isAuthLoading, onSignIn }: N2ePageProps) {
  const {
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
    updateCharacterLevel,
    toggleModulesConfigured,
    toggleAbilitiesMaxed,
    toggleAwakeningSlot,
    updateArc,
    updateArcPreferences,
    updateCartridge,
    saveCartridgePreferences,
    toggleFavoriteCharacter,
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

  // No chips — the predicate slot is unused; the adapter keeps the arity the
  // view hook expects while staying referentially stable.
  const filterRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'ALPHA' | 'LEVEL' | 'SCORE' | 'COMPLETION',
      _predicate: ((c: N2ETrackedCharacter) => boolean) | undefined,
      entities?: N2ETrackedCharacter[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(getFilteredRoster(searchTerm, 'ALPHA', entities), N2E_COMPLETION_PARTS)
        : getFilteredRoster(searchTerm, sortBy, entities),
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
      { key: 'ALPHA', label: 'AZ', described: 'alphabetically' },
      { key: 'LEVEL', label: 'Lv', described: 'by Level' },
      { key: 'SCORE', label: 'Gear', described: 'by Gear Score' },
      { key: 'COMPLETION', label: '%', described: 'by Completion' },
    ],
    searchPlaceholder: 'Search by name, esper type, or role...',
    addTitle: 'Add Character',
    addDisabled: isLoadError,
    nounPlural: 'espers',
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

  return (
    <RosterPageLayout
      title="Neverness to Everness"
      subtitle="Track your espers and build progress."
      secondViewLabel="Lineups"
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
      emptyMessage="No espers tracked yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      tileConfig={N2E_PRIORITY_CONFIG}
      renderCard={(character, shell) => (
        <CharacterCard
          key={character.id!}
          {...shell}
          character={character}
          onRemove={removeCharacter}
          onUpdateLevel={updateCharacterLevel}
          onToggleModules={toggleModulesConfigured}
          onToggleAbilities={toggleAbilitiesMaxed}
          onToggleAwakening={toggleAwakeningSlot}
          onUpdateArc={updateArc}
          onUpdateArcPreferences={updateArcPreferences}
          onUpdateCartridge={updateCartridge}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavoriteCharacter(id, value);
            projection.refreshBasis(id);
          }}
          onSaveCartridgePreferences={saveCartridgePreferences}
        />
      )}
      secondView={
        <PartiesTab
          isInitialLoad={isPartiesInitialLoad}
          isLoadError={isPartiesLoadError}
          onRetry={retryParties}
          parties={parties}
          availableCharacters={availableCharacters}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={N2E_PRIORITY_CONFIG}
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
          config={N2E_PRIORITY_CONFIG}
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
      {isAddModalOpen && session && (
        <AddCharacterModal
          availableCharacters={availableCharacters}
          trackedCharacters={trackedCharacters}
          removedCharacters={removedCharacters}
          onAddCharacter={(character) => {
            addCharacter(character);
            closeAddModal();
          }}
          onClose={closeAddModal}
        />
      )}
    </RosterPageLayout>
  );
}
