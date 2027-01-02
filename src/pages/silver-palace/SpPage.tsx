import { useCallback, useState } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useCharacters } from '@/hooks/silver-palace/useCharacters';
import { useParties } from '@/hooks/silver-palace/useParties';
import { useRosterView, type RosterFilterChip } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { CharacterCard } from '@/pages/silver-palace/components/CharacterCard';
import { AddCharacterModal } from '@/pages/silver-palace/components/AddCharacterModal';
import { ImplementEditorModal } from '@/pages/silver-palace/components/ImplementEditorModal';
import { PartiesTab } from '@/pages/silver-palace/components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { SP_COMPLETION_PARTS } from '@/pages/silver-palace/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { SP_PRIORITY_CONFIG } from '@/pages/silver-palace/priorityGaps';
import type { Session } from '@supabase/supabase-js';
import type { SpTrackedCharacter } from '@/types';
import type { SpImplementSlot } from '@/data/silver-palace/implements';
import '@/pages/silver-palace/SpPage.css';

/** Roster filter chips — the Method-gate bottleneck (roster-predicate-filter). */
const FILTER_CHIPS: RosterFilterChip<SpTrackedCharacter>[] = [
  {
    key: 'method',
    label: 'Method-gated',
    predicate: (c) => c.methodProgress === 1,
    onTitle: 'Show only characters whose Methods wait at Lv 9 on rare items',
    noMatch: 'No Method-gated characters found.',
  },
];

interface SpPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function SpPage({ session, isAuthLoading, onSignIn }: SpPageProps) {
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

  // The Implement editor: which character, and the slot it opened on.
  const [editingImplements, setEditingImplements] = useState<{
    characterId: string;
    anchorSlot: SpImplementSlot;
  } | null>(null);
  const editingCharacter = editingImplements
    ? trackedCharacters.find((c) => c.id === editingImplements.characterId)
    : undefined;

  // Roster Retry recovers both data sets after a shared outage; the parties
  // tab's own Retry (passed below) touches only parties.
  const retryAll = () => {
    retryLoad();
    retryParties();
  };

  // Closes over nothing chip-related: the hook injects the composed predicate,
  // so this identity stays stable across chip toggles and entity edits.
  const filterRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'ALPHA' | 'LEVEL' | 'COMPLETION',
      predicate: ((c: SpTrackedCharacter) => boolean) | undefined,
      entities?: SpTrackedCharacter[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(
            getFilteredRoster(searchTerm, 'ALPHA', predicate, entities),
            SP_COMPLETION_PARTS,
          )
        : getFilteredRoster(searchTerm, sortBy, predicate, entities),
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
    filters,
    noMatchMessage,
    projection,
    openEntity,
    cardView,
  } = useRosterView({
    sortModes: [
      { key: 'ALPHA', label: 'AZ', described: 'alphabetically' },
      { key: 'LEVEL', label: 'Lv', described: 'by Level' },
      { key: 'COMPLETION', label: '%', described: 'by Completion' },
    ],
    searchPlaceholder: 'Search by name, attribute, or identity...',
    addTitle: 'Add Character',
    addDisabled: isLoadError,
    nounPlural: 'characters',
    filterChips: FILTER_CHIPS,
    filterAccent: 'var(--color-sp-rarity5)',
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
      title="Silver Palace"
      subtitle="Track your characters and build parties."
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
      emptyMessage="No characters tracked yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      search={search}
      sort={sort}
      add={add}
      filters={filters}
      cardView={cardView}
      tileConfig={SP_PRIORITY_CONFIG}
      renderCard={(character, shell) => (
        <CharacterCard
          key={character.id}
          {...shell}
          character={character}
          onRemove={removeCharacter}
          onUpdateLevel={updateLevel}
          onUpdatePsyche={updatePsyche}
          onUpdateMethodProgress={updateMethodProgress}
          onUpdateAvatarVariant={updateAvatarVariant}
          onUpdateMotive={updateMotive}
          onUpdateMotivePreferences={updateMotivePreferences}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavorite(id, value);
            projection.refreshBasis(id);
          }}
          onOpenImplements={(id, slot) =>
            setEditingImplements({ characterId: id, anchorSlot: slot })
          }
        />
      )}
      secondView={
        <PartiesTab
          isInitialLoad={isPartiesInitialLoad}
          isLoadError={isPartiesLoadError}
          onRetry={retryParties}
          parties={parties}
          availableCharacters={availableCharacters}
          trackedCharacters={trackedCharacters}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={SP_PRIORITY_CONFIG}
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
          config={SP_PRIORITY_CONFIG}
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
      {editingImplements && editingCharacter && (
        <ImplementEditorModal
          character={editingCharacter}
          anchorSlot={editingImplements.anchorSlot}
          onUpdateSlot={(slot, setId) => updateImplementSlot(editingCharacter.id, slot, setId)}
          onFillSet={(setId) => fillImplementSet(editingCharacter.id, setId)}
          onUpdateSetPreferences={(prefs) =>
            updateImplementSetPreferences(editingCharacter.id, prefs)
          }
          onUpdateComments={(comments) => updateImplementComments(editingCharacter.id, comments)}
          onClose={() => {
            // Equipment-modal close is a release point
            projection.refreshBasis(editingCharacter.id);
            setEditingImplements(null);
          }}
        />
      )}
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
