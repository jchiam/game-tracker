import { useCallback } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useArcanists } from '@/hooks/reverse1999/useArcanists';
import { useParties } from '@/hooks/reverse1999/useParties';
import { useRosterView, type RosterFilterEntry } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { ArcanistCard } from './components/ArcanistCard';
import { AddArcanistModal } from './components/AddArcanistModal';
import { PartiesTab } from './components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { R1999_COMPLETION_PARTS } from '@/pages/reverse1999/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { R1999_PSYCHUBE_MAX_AMPLIFICATION } from '@/hooks/reverse1999/arcanistLimits';
import { R1999_PRIORITY_CONFIG } from '@/pages/reverse1999/priorityGaps';
import type { Session } from '@supabase/supabase-js';
import type { R1999TrackedArcanist } from '@/types';

/**
 * Roster filter facets (roster-predicate-filter) — every grindable bottleneck,
 * in the card's Resonance → Euphoria → Psychube section order. Portrait is
 * dupe-bound and Level has the Lv sort, so neither gets a chip. Resonance and
 * Euphoria are counters with disjoint "not started" / "in progress" states, so
 * each is a `one` facet. `None equipped` is exclusive with the other Psychube
 * chips (a level or amplification needs an equipped psychube); those two
 * intersect freely.
 */
const FILTER_FACETS: RosterFilterEntry<R1999TrackedArcanist>[] = [
  {
    key: 'resonance',
    label: 'Resonance',
    mode: 'one',
    chips: [
      {
        key: 'resonanceNotStarted',
        label: 'Not started',
        predicate: (a) => a.resonanceLevel === 0,
        onTitle: 'Show only arcanists who have not started resonance',
        noMatch: 'No arcanists without resonance started.',
      },
      {
        key: 'resonanceInProgress',
        label: 'In progress',
        predicate: (a) => a.resonanceLevel > 0 && a.resonanceLevel < 15,
        onTitle: 'Show only arcanists with resonance in progress',
        noMatch: 'No arcanists with resonance in progress.',
      },
    ],
  },
  {
    key: 'euphoria',
    label: 'Euphoria',
    mode: 'one',
    chips: [
      {
        key: 'euphoriaNotStarted',
        label: 'Not started',
        predicate: (a) => a.hasEuphoria && a.euphoriaStage === 0,
        onTitle: 'Show only Euphoria arcanists who have not started Euphoria',
        noMatch: 'No Euphoria arcanists without Euphoria started.',
      },
      {
        key: 'euphoriaInProgress',
        label: 'In progress',
        predicate: (a) => a.hasEuphoria && a.euphoriaStage > 0 && a.euphoriaStage < 4,
        onTitle: 'Show only Euphoria arcanists with Euphoria in progress',
        noMatch: 'No Euphoria arcanists with Euphoria in progress.',
      },
    ],
  },
  {
    key: 'psychube',
    label: 'Psychube',
    mode: 'any',
    chips: [
      {
        key: 'psychubeNone',
        label: 'None equipped',
        exclusive: true,
        predicate: (a) => a.psychubeName === null,
        onTitle: 'Show only arcanists with no psychube equipped',
        noMatch: 'No arcanists without a psychube.',
      },
      {
        key: 'psychubeLevel',
        label: 'Under Lv 60',
        predicate: (a) => a.psychubeName !== null && a.psychubeLevel < 60,
        onTitle: 'Show only arcanists with an equipped psychube below Lv 60',
        noMatch: 'No arcanists with a psychube below Lv 60.',
      },
      {
        key: 'psychubeAmp',
        label: 'Under A5',
        predicate: (a) =>
          a.psychubeName !== null && a.psychubeAmplification < R1999_PSYCHUBE_MAX_AMPLIFICATION,
        onTitle: 'Show only arcanists with an equipped psychube below A5',
        noMatch: 'No arcanists with un-maxed psychube amplification.',
      },
    ],
  },
];

interface Reverse1999PageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function Reverse1999Page({ session, isAuthLoading, onSignIn }: Reverse1999PageProps) {
  const {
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
  } = useArcanists(session, isAuthLoading);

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

  // Closes over nothing chip-related: the hook injects the composed predicate,
  // so this identity stays stable across chip toggles and entity edits.
  const filterRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'ALPHA' | 'LEVEL' | 'COMPLETION',
      predicate: ((a: R1999TrackedArcanist) => boolean) | undefined,
      entities?: R1999TrackedArcanist[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(
            getFilteredRoster(searchTerm, 'ALPHA', predicate, entities),
            R1999_COMPLETION_PARTS,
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
    searchPlaceholder: 'Search by name, afflatus, or damage type...',
    addTitle: 'Add Arcanist',
    addDisabled: isLoadError,
    nounPlural: 'arcanists',
    filterChips: FILTER_FACETS,
    filterAccent: 'var(--color-r1999-accent)',
    filterRoster,
    trackedEntities: trackedArcanists,
    compactTiles: true,
  });

  useDeepLink({
    ready: !!session && !isInitialLoad && !isPartiesInitialLoad,
    trackedEntities: trackedArcanists,
    openEntity,
    openPriority: () => setView('third'),
  });

  return (
    <RosterPageLayout
      title="Reverse: 1999 Arcanists"
      subtitle="Track your arcanists and build progress."
      secondViewLabel="Lineups"
      view={view}
      onViewChange={setView}
      session={session}
      isAuthLoading={isAuthLoading}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={retryAll}
      onSignIn={onSignIn}
      hasTracked={trackedArcanists.length > 0}
      hasMatches={filteredRoster.length > 0}
      emptyMessage="No arcanists tracked yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      filters={filters}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      tileConfig={R1999_PRIORITY_CONFIG}
      renderCard={(arcanist, shell) => (
        <ArcanistCard
          key={arcanist.id!}
          {...shell}
          arcanist={arcanist}
          onRemove={removeArcanist}
          onUpdateLevel={updateArcanistLevel}
          onUpdatePortrait={updatePortraitLevel}
          onUpdateResonance={updateResonanceLevel}
          onUpdateEuphoriaStage={updateEuphoriaStage}
          onUpdatePsychube={updatePsychube}
          onUpdatePsychubeAmplification={updatePsychubeAmplification}
          onUpdatePsychubePreferences={updatePsychubePreferences}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavoriteArcanist(id, value);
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
          availableArcanists={availableArcanists}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={R1999_PRIORITY_CONFIG}
            parties={parties}
            entities={trackedArcanists}
            onOpenEntity={openEntity}
            onOpenPriority={() => setView('third')}
          />
        )
      }
      thirdViewLabel="Priority"
      thirdView={
        <PriorityView
          config={R1999_PRIORITY_CONFIG}
          parties={parties}
          entities={trackedArcanists}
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
        <AddArcanistModal
          availableArcanists={availableArcanists}
          trackedArcanists={trackedArcanists}
          removedArcanists={removedArcanists}
          onAddArcanist={(arcanist) => {
            addArcanist(arcanist);
            closeAddModal();
          }}
          onClose={closeAddModal}
        />
      )}
    </RosterPageLayout>
  );
}
