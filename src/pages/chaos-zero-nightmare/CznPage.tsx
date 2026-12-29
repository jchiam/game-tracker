import { useCallback, useState } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useCombatants } from '@/hooks/chaos-zero-nightmare/useCombatants';
import { useParties } from '@/hooks/chaos-zero-nightmare/useParties';
import { useRosterView, type RosterFilterEntry } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { CombatantCard } from './components/CombatantCard';
import { AddCombatantModal } from './components/AddCombatantModal';
import { FragmentEditorModal } from './components/FragmentEditorModal';
import { PartiesTab } from './components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { CZN_COMPLETION_PARTS } from '@/pages/chaos-zero-nightmare/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { CZN_PRIORITY_CONFIG } from '@/pages/chaos-zero-nightmare/priorityGaps';
import { calculateCznBuildScore } from '@/utils/cznBuildScore';
import { hasFragmentPreferences } from '@/utils/fragmentScoring';
import { CZN_FRAGMENT_SLOTS, type CznFragmentSlot } from '@/data/chaos-zero-nightmare/fragments';
import type { CznTrackedCombatant } from '@/types';
import type { Session } from '@supabase/supabase-js';
import './CznPage.css';

/**
 * Roster filter facets (roster-predicate-filter) — every grindable bottleneck,
 * in the card's Level → Potential → Partner → Fragments order. Level splits the
 * base cap (60) from Unconscious Awakening (60–61 → 62) as disjoint stages, so
 * it is `one`. Partner `None equipped` is exclusive: level and build questions
 * presume an equipped Partner. `Off-build` means the equipped Partner is absent
 * from a non-empty preference list — the same test the build score uses.
 * Manifest Ego ranks are dupe-bound and taxonomy is searchable, so neither has
 * a chip.
 */
const FILTER_FACETS: RosterFilterEntry<CznTrackedCombatant>[] = [
  {
    key: 'level',
    label: 'Level',
    mode: 'one',
    chips: [
      {
        key: 'levelBase',
        label: 'Under Lv 60',
        predicate: (c) => c.level < 60,
        onTitle: 'Show only combatants below Lv 60',
        noMatch: 'No combatants below Lv 60.',
      },
      {
        key: 'levelAwakening',
        label: 'Awakening',
        predicate: (c) => c.level >= 60 && c.level < 62,
        onTitle: 'Show only combatants at Lv 60–61 with Unconscious Awakening pending',
        noMatch: 'No combatants with Awakening pending.',
      },
    ],
  },
  {
    key: 'potential',
    label: 'Not attained',
    predicate: (c) => !c.potentialAttained,
    onTitle: 'Show only combatants with Potential not attained',
    noMatch: 'No combatants with Potential pending.',
  },
  {
    key: 'partner',
    label: 'Partner',
    mode: 'any',
    chips: [
      {
        key: 'partnerNone',
        label: 'None equipped',
        exclusive: true,
        predicate: (c) => c.partnerId === null,
        onTitle: 'Show only combatants with no Partner equipped',
        noMatch: 'No combatants without a Partner.',
      },
      {
        key: 'partnerLevel',
        label: 'Under Lv 60',
        predicate: (c) => c.partnerId !== null && c.partnerLevel < 60,
        onTitle: 'Show only combatants with an equipped Partner below Lv 60',
        noMatch: 'No combatants with a Partner below Lv 60.',
      },
      {
        key: 'partnerOffBuild',
        label: 'Off-build',
        predicate: (c) =>
          c.partnerId !== null &&
          c.partnerPreferences.length > 0 &&
          !c.partnerPreferences.includes(c.partnerId),
        onTitle: 'Show only combatants whose equipped Partner is not in their preferred list',
        noMatch: 'No combatants with an off-build Partner.',
      },
    ],
  },
  {
    key: 'fragments',
    label: 'Fragments',
    mode: 'any',
    chips: [
      {
        key: 'fragmentSlots',
        label: 'Open slots',
        predicate: (c) => CZN_FRAGMENT_SLOTS.some((s) => c.fragments[s] == null),
        onTitle: 'Show only combatants with open Memory Fragment slots',
        noMatch: 'No combatants with open fragment slots.',
      },
      {
        key: 'fragmentPrefs',
        label: 'No build',
        predicate: (c) => !hasFragmentPreferences(c.fragmentPreferences),
        onTitle: 'Show only combatants with no fragment Target Build set',
        noMatch: 'No combatants without a fragment Target Build.',
      },
    ],
  },
];

interface CznPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function CznPage({ session, isAuthLoading, onSignIn }: CznPageProps) {
  const {
    availableCombatants,
    trackedCombatants,
    removedCombatants,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addCombatant,
    removeCombatant,
    updateLevel,
    updateEgo,
    togglePotential,
    updatePartner,
    updatePartnerPreferences,
    toggleFavorite,
    saveFragmentData,
    removeFragmentData,
    saveFragmentPreferences,
    getFilteredRoster,
  } = useCombatants(session, isAuthLoading);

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

  // Referentially stable across entity edits — the projection hook relies on it.
  const filterRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'ALPHA' | 'LEVEL' | 'SCORE' | 'COMPLETION',
      predicate: ((c: CznTrackedCombatant) => boolean) | undefined,
      entities?: CznTrackedCombatant[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(
            getFilteredRoster(searchTerm, 'ALPHA', calculateCznBuildScore, predicate, entities),
            CZN_COMPLETION_PARTS,
          )
        : getFilteredRoster(searchTerm, sortBy, calculateCznBuildScore, predicate, entities),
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
      { key: 'SCORE', label: 'Gear', described: 'by Gear Score' },
      { key: 'COMPLETION', label: '%', described: 'by Completion' },
    ],
    searchPlaceholder: 'Search by name, class, or attribute...',
    addTitle: 'Add Combatant',
    addDisabled: isLoadError,
    nounPlural: 'combatants',
    filterChips: FILTER_FACETS,
    filterAccent: 'var(--color-czn-rarity5)',
    filterRoster,
    trackedEntities: trackedCombatants,
    compactTiles: true,
  });

  useDeepLink({
    ready: !!session && !isInitialLoad && !isPartiesInitialLoad,
    trackedEntities: trackedCombatants,
    openEntity,
    openPriority: () => setView('third'),
  });

  const [editingFragment, setEditingFragment] = useState<{
    combatantId: string;
    anchorSlot: CznFragmentSlot;
  } | null>(null);

  const editingCombatant = editingFragment
    ? trackedCombatants.find((c) => c.id === editingFragment.combatantId)
    : undefined;

  return (
    <RosterPageLayout
      title="Chaos Zero Nightmare"
      subtitle="Track your combatants and build parties."
      secondViewLabel="Parties"
      view={view}
      onViewChange={setView}
      session={session}
      isAuthLoading={isAuthLoading}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={retryAll}
      onSignIn={onSignIn}
      hasTracked={trackedCombatants.length > 0}
      hasMatches={filteredRoster.length > 0}
      emptyMessage="No combatants tracked yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      filters={filters}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      tileConfig={CZN_PRIORITY_CONFIG}
      renderCard={(combatant, shell) => (
        <CombatantCard
          key={combatant.id}
          {...shell}
          combatant={combatant}
          onRemove={removeCombatant}
          onUpdateLevel={updateLevel}
          onUpdateEgo={updateEgo}
          onTogglePotential={togglePotential}
          onUpdatePartner={updatePartner}
          onUpdatePartnerPreferences={updatePartnerPreferences}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavorite(id, value);
            projection.refreshBasis(id);
          }}
          onToggleFragment={(id, slot) => setEditingFragment({ combatantId: id, anchorSlot: slot })}
        />
      )}
      secondView={
        <PartiesTab
          isInitialLoad={isPartiesInitialLoad}
          isLoadError={isPartiesLoadError}
          onRetry={retryParties}
          parties={parties}
          availableCombatants={availableCombatants}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={CZN_PRIORITY_CONFIG}
            parties={parties}
            entities={trackedCombatants}
            onOpenEntity={openEntity}
            onOpenPriority={() => setView('third')}
          />
        )
      }
      thirdViewLabel="Priority"
      thirdView={
        <PriorityView
          config={CZN_PRIORITY_CONFIG}
          parties={parties}
          entities={trackedCombatants}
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
      {editingFragment && editingCombatant && (
        <FragmentEditorModal
          combatant={editingCombatant}
          anchorSlot={editingFragment.anchorSlot}
          onSaveFragment={(slot, piece) =>
            saveFragmentData({ combatantId: editingCombatant.id, slot }, piece)
          }
          onRemoveFragment={(slot) =>
            removeFragmentData({ combatantId: editingCombatant.id, slot })
          }
          onUpdateBuildPreferences={(newPrefs) =>
            saveFragmentPreferences(editingCombatant.id, newPrefs)
          }
          onClose={() => {
            // Equipment-modal close is a release point
            projection.refreshBasis(editingCombatant.id);
            setEditingFragment(null);
          }}
        />
      )}

      {isAddModalOpen && session && (
        <AddCombatantModal
          availableCombatants={availableCombatants}
          trackedCombatants={trackedCombatants}
          removedCombatants={removedCombatants}
          onAddCombatant={(combatant) => {
            addCombatant(combatant);
            closeAddModal();
          }}
          onClose={closeAddModal}
        />
      )}
    </RosterPageLayout>
  );
}
