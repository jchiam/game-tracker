import { useCallback } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useOperators } from '@/hooks/arknights-endfield/useOperators';
import { useParties } from '@/hooks/arknights-endfield/useParties';
import { useRosterView } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { OperatorCard } from './components/OperatorCard';
import { AddOperatorModal } from './components/AddOperatorModal';
import { PartiesTab } from './components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { AE_COMPLETION_PARTS } from '@/pages/arknights-endfield/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { AE_PRIORITY_CONFIG } from '@/pages/arknights-endfield/priorityGaps';
import type { Session } from '@supabase/supabase-js';
import type { AeTrackedOperator } from '@/types';

interface ArknightsEndfieldPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function ArknightsEndfieldPage({
  session,
  isAuthLoading,
  onSignIn,
}: ArknightsEndfieldPageProps) {
  const {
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
  } = useOperators(session, isAuthLoading);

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
      sortBy: 'ALPHA' | 'LEVEL' | 'COMPLETION',
      _predicate: ((o: AeTrackedOperator) => boolean) | undefined,
      entities?: AeTrackedOperator[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(getFilteredRoster(searchTerm, 'ALPHA', entities), AE_COMPLETION_PARTS)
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
      { key: 'COMPLETION', label: '%', described: 'by Completion' },
    ],
    searchPlaceholder: 'Search by name, class, element, or weapon...',
    addTitle: 'Add Operator',
    addDisabled: isLoadError,
    nounPlural: 'operators',
    filterRoster,
    trackedEntities: trackedOperators,
    compactTiles: true,
  });

  useDeepLink({
    ready: !!session && !isInitialLoad && !isPartiesInitialLoad,
    trackedEntities: trackedOperators,
    openEntity,
    openPriority: () => setView('third'),
  });

  return (
    <RosterPageLayout
      title="Arknights: Endfield"
      subtitle="Track your operators and build squads."
      secondViewLabel="Squads"
      view={view}
      onViewChange={setView}
      session={session}
      isAuthLoading={isAuthLoading}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={retryAll}
      onSignIn={onSignIn}
      hasTracked={trackedOperators.length > 0}
      hasMatches={filteredRoster.length > 0}
      emptyMessage="No operators tracked yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      tileConfig={AE_PRIORITY_CONFIG}
      renderCard={(operator, shell) => (
        <OperatorCard
          key={operator.id}
          {...shell}
          operator={operator}
          onRemove={removeOperator}
          onUpdateLevel={updateLevel}
          onUpdatePhase={updatePhase}
          onUpdateSkillsMaxed={updateSkillsMaxed}
          onUpdateWeapon={updateWeapon}
          onUpdateWeaponPreferences={updateWeaponPreferences}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavorite(id, value);
            projection.refreshBasis(id);
          }}
        />
      )}
      secondView={
        <PartiesTab
          isInitialLoad={isPartiesInitialLoad}
          isLoadError={isPartiesLoadError}
          onRetry={retryParties}
          parties={parties}
          availableOperators={availableOperators}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={AE_PRIORITY_CONFIG}
            parties={parties}
            entities={trackedOperators}
            onOpenEntity={openEntity}
            onOpenPriority={() => setView('third')}
          />
        )
      }
      thirdViewLabel="Priority"
      thirdView={
        <PriorityView
          config={AE_PRIORITY_CONFIG}
          parties={parties}
          entities={trackedOperators}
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
        <AddOperatorModal
          availableOperators={availableOperators}
          trackedOperators={trackedOperators}
          removedOperators={removedOperators}
          onAddOperator={(operator) => {
            addOperator(operator);
            closeAddModal();
          }}
          onClose={closeAddModal}
        />
      )}
    </RosterPageLayout>
  );
}
