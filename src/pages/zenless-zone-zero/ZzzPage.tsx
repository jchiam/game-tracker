import { useCallback, useState } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useAgents } from '@/hooks/zenless-zone-zero/useAgents';
import { useParties } from '@/hooks/zenless-zone-zero/useParties';
import { useRosterView, type RosterFilterChip } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { AgentCard } from './components/AgentCard';
import { AddAgentModal } from './components/AddAgentModal';
import { DiscEditorModal } from './components/DiscEditorModal';
import { WEngineEditorModal } from './components/WEngineEditorModal';
import { PartiesTab } from './components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { ZZZ_COMPLETION_PARTS } from '@/pages/zenless-zone-zero/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { ZZZ_PRIORITY_CONFIG } from '@/pages/zenless-zone-zero/priorityGaps';
import { gateItemIconUrl } from '@/lib/gateItems';
import { GATE_ITEMS } from '@/pages/zenless-zone-zero/gateItems';
import { calculateZzzBuildScore } from '@/utils/zzzBuildScore';
import type { ZzzDiscSlot } from '@/data/zenless-zone-zero/discs';
import type { ZzzTrackedAgent } from '@/types';
import type { Session } from '@supabase/supabase-js';
import './ZzzPage.css';

/** Roster filter chips — the Pass-gate bottleneck (roster-predicate-filter). */
const FILTER_CHIPS: RosterFilterChip<ZzzTrackedAgent>[] = [
  {
    key: 'pass',
    label: 'Pass-gated',
    icon: gateItemIconUrl(GATE_ITEMS.hamsterCagePass),
    predicate: (a) => a.skillProgress === 1,
    onTitle: 'Show only agents waiting on Hamster Cage Passes',
    noMatch: 'No Pass-gated agents found.',
  },
];

interface ZzzPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function ZzzPage({ session, isAuthLoading, onSignIn }: ZzzPageProps) {
  const {
    availableAgents,
    trackedAgents,
    removedAgents,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addAgent,
    removeAgent,
    updateLevel,
    updateMindscape,
    updateCoreSkill,
    updateSkillProgress,
    toggleFavorite,
    saveDiscData,
    removeDiscData,
    saveDiscPreferences,
    updateWEngine,
    updateWEngineLevel,
    updateWEnginePhase,
    updateWEnginePreferences,
    getFilteredRoster,
  } = useAgents(session, isAuthLoading);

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
      sortBy: 'ALPHA' | 'LEVEL' | 'SCORE' | 'COMPLETION',
      predicate: ((a: ZzzTrackedAgent) => boolean) | undefined,
      entities?: ZzzTrackedAgent[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(
            getFilteredRoster(searchTerm, 'ALPHA', calculateZzzBuildScore, predicate, entities),
            ZZZ_COMPLETION_PARTS,
          )
        : getFilteredRoster(searchTerm, sortBy, calculateZzzBuildScore, predicate, entities),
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
    searchPlaceholder: 'Search by name, specialty, or element...',
    addTitle: 'Add Agent',
    addDisabled: isLoadError,
    nounPlural: 'agents',
    filterChips: FILTER_CHIPS,
    filterAccent: 'var(--color-zzz-rarity-s)',
    filterRoster,
    trackedEntities: trackedAgents,
    compactTiles: true,
  });

  useDeepLink({
    ready: !!session && !isInitialLoad && !isPartiesInitialLoad,
    trackedEntities: trackedAgents,
    openEntity,
    openPriority: () => setView('third'),
  });

  const [editingDisc, setEditingDisc] = useState<{
    agentId: string;
    anchorSlot: ZzzDiscSlot;
  } | null>(null);

  const editingAgent = editingDisc
    ? trackedAgents.find((a) => a.id === editingDisc.agentId)
    : undefined;

  const [editingWEnginePrefsFor, setEditingWEnginePrefsFor] = useState<string | null>(null);
  const wenginePrefsAgent = editingWEnginePrefsFor
    ? trackedAgents.find((a) => a.id === editingWEnginePrefsFor)
    : undefined;

  return (
    <RosterPageLayout
      title="Zenless Zone Zero"
      subtitle="Track your agents and build parties."
      secondViewLabel="Parties"
      view={view}
      onViewChange={setView}
      session={session}
      isAuthLoading={isAuthLoading}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={retryAll}
      onSignIn={onSignIn}
      hasTracked={trackedAgents.length > 0}
      hasMatches={filteredRoster.length > 0}
      emptyMessage="No agents tracked yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      filters={filters}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      tileConfig={ZZZ_PRIORITY_CONFIG}
      renderCard={(agent, shell) => (
        <AgentCard
          key={agent.id}
          {...shell}
          agent={agent}
          onRemove={removeAgent}
          onUpdateLevel={updateLevel}
          onUpdateMindscape={updateMindscape}
          onUpdateCoreSkill={updateCoreSkill}
          onUpdateSkillProgress={updateSkillProgress}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavorite(id, value);
            projection.refreshBasis(id);
          }}
          onToggleDisc={(id, slot) => setEditingDisc({ agentId: id, anchorSlot: slot })}
          onUpdateWEngine={updateWEngine}
          onUpdateWEngineLevel={updateWEngineLevel}
          onUpdateWEnginePhase={updateWEnginePhase}
          onEditWEnginePrefs={setEditingWEnginePrefsFor}
        />
      )}
      secondView={
        <PartiesTab
          isInitialLoad={isPartiesInitialLoad}
          isLoadError={isPartiesLoadError}
          onRetry={retryParties}
          parties={parties}
          availableAgents={availableAgents}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={ZZZ_PRIORITY_CONFIG}
            parties={parties}
            entities={trackedAgents}
            onOpenEntity={openEntity}
            onOpenPriority={() => setView('third')}
          />
        )
      }
      thirdViewLabel="Priority"
      thirdView={
        <PriorityView
          config={ZZZ_PRIORITY_CONFIG}
          parties={parties}
          entities={trackedAgents}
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
      {editingDisc && editingAgent && (
        <DiscEditorModal
          agent={editingAgent}
          anchorSlot={editingDisc.anchorSlot}
          onSaveDisc={(slot, discData) =>
            saveDiscData({ agentId: editingAgent.id, slot }, discData)
          }
          onRemoveDisc={(slot) => removeDiscData({ agentId: editingAgent.id, slot })}
          onUpdateBuildPreferences={(newPrefs) => saveDiscPreferences(editingAgent.id, newPrefs)}
          onClose={() => {
            // Equipment-modal close is a release point
            projection.refreshBasis(editingAgent.id);
            setEditingDisc(null);
          }}
        />
      )}

      {wenginePrefsAgent && (
        <WEngineEditorModal
          agent={wenginePrefsAgent}
          onUpdatePreferences={(prefs) => updateWEnginePreferences(wenginePrefsAgent.id, prefs)}
          onClose={() => setEditingWEnginePrefsFor(null)}
        />
      )}

      {isAddModalOpen && session && (
        <AddAgentModal
          availableAgents={availableAgents}
          trackedAgents={trackedAgents}
          removedAgents={removedAgents}
          onAddAgent={(agent) => {
            addAgent(agent);
            closeAddModal();
          }}
          onClose={closeAddModal}
        />
      )}
    </RosterPageLayout>
  );
}
