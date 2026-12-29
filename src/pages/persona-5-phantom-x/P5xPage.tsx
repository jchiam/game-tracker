import { useCallback, useState } from 'react';
import { combineFreshness } from '@/lib/freshness';
import { useThieves } from '@/hooks/persona-5-phantom-x/useThieves';
import { useParties } from '@/hooks/persona-5-phantom-x/useParties';
import { useRosterView, type RosterFilterEntry } from '@/hooks/useRosterView';
import { useDeepLink } from '@/hooks/useDeepLink';
import { ThiefCard } from './components/ThiefCard';
import { AddThiefModal } from './components/AddThiefModal';
import { RevelationEditorModal } from './components/RevelationEditorModal';
import { PartiesTab } from './components/PartiesTab';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { GrindBrief } from '@/components/priority/GrindBrief';
import { PriorityView } from '@/components/priority/PriorityView';
import { P5X_COMPLETION_PARTS } from '@/pages/persona-5-phantom-x/completionWeights';
import { sortByCompletion } from '@/utils/completion';
import { P5X_PRIORITY_CONFIG } from '@/pages/persona-5-phantom-x/priorityGaps';
import {
  countEquippedRevelations,
  type RevelationSlot,
} from '@/data/persona-5-phantom-x/revelations';
import { hasRevelationPreferences } from '@/utils/revelationScoring';
import { gateItemIconUrl } from '@/lib/gateItems';
import { GATE_ITEMS } from '@/pages/persona-5-phantom-x/gateItems';
import type { P5xTrackedThief } from '@/types';
import type { Session } from '@supabase/supabase-js';

/**
 * Roster filter facets — every grindable progression bottleneck, one labelled
 * facet per card-summary dimension in Weapon → Mindscape → Revelations →
 * Skills order (roster-predicate-filter). Mindscape (0–3) and Skills (0–2) are
 * milestone fields whose per-milestone states are disjoint, so those facets are
 * `one` (radio-exclusive). Each ends on a rare-item gate chip led by that item's
 * in-game icon — Venus-gated (Inner waits on the Venus Gem) and Rose-gated
 * (skills wait on Everlasting Incense, drawn as a rose). Chip labels name the
 * missing progression; the facet label supplies the dimension.
 */
const FILTER_FACETS: RosterFilterEntry<P5xTrackedThief>[] = [
  {
    key: 'weapon',
    label: 'Weapon',
    mode: 'any',
    chips: [
      {
        key: 'weapon',
        label: 'Sub-5★',
        predicate: (t) => t.weaponRarity < 5,
        onTitle: 'Show only thieves with a sub-5★ weapon',
        noMatch: 'No thieves with a sub-5★ weapon.',
      },
      {
        key: 'weaponLevel',
        label: 'Under Lv 80',
        predicate: (t) => t.weaponLevel < 80,
        onTitle: 'Show only thieves with a weapon below Lv 80',
        noMatch: 'No thieves with a weapon below Lv 80.',
      },
    ],
  },
  {
    key: 'mindscape',
    label: 'Mindscape',
    mode: 'one',
    chips: [
      {
        key: 'mindscapeOuter',
        label: 'No Outer',
        predicate: (t) => t.mindscapeProgress === 0,
        onTitle: 'Show only thieves without Outer Mindscape',
        noMatch: 'No thieves without Outer Mindscape.',
      },
      {
        key: 'mindscapeInner',
        label: 'Inner pending',
        predicate: (t) => t.mindscapeProgress === 1,
        onTitle: 'Show only thieves with Outer Mindscape done and Inner pending',
        noMatch: 'No thieves with Outer done and Inner pending.',
      },
      {
        key: 'venus',
        label: 'Venus-gated',
        icon: gateItemIconUrl(GATE_ITEMS.venusGem),
        predicate: (t) => t.mindscapeProgress === 2,
        onTitle: 'Show only thieves whose Inner Mindscape waits on a Venus Gem',
        noMatch: 'No Venus-gated thieves found.',
      },
    ],
  },
  {
    // Only eligible thieves can lack a Core, so both chips require the catalog flag.
    key: 'mindscapeCore',
    label: 'Core',
    mode: 'one',
    chips: [
      {
        key: 'coreNone',
        label: 'Not activated',
        predicate: (t) => t.hasMindscapeCore && t.mindscapeCoreProgress === 0,
        onTitle: 'Show only eligible thieves without Mindscape Core activated',
        noMatch: 'No eligible thieves without Mindscape Core activated.',
      },
      {
        key: 'coreUnfinished',
        label: 'Unfinished',
        predicate: (t) =>
          t.hasMindscapeCore && t.mindscapeCoreProgress >= 1 && t.mindscapeCoreProgress <= 4,
        onTitle: 'Show only thieves with Mindscape Core started but not finished',
        noMatch: 'No thieves with Mindscape Core unfinished.',
      },
    ],
  },
  {
    key: 'revelations',
    label: 'Revelations',
    mode: 'any',
    chips: [
      {
        key: 'revelations',
        label: 'Open slots',
        predicate: (t) => countEquippedRevelations(t.revelations) < 5,
        onTitle: 'Show only thieves with open revelation slots',
        noMatch: 'No thieves with open revelation slots.',
      },
      {
        key: 'revelationPrefs',
        label: 'No build',
        predicate: (t) => !hasRevelationPreferences(t.revelationPreferences),
        onTitle: 'Show only thieves with no revelation Target Build set',
        noMatch: 'No thieves without a revelation Target Build.',
      },
    ],
  },
  {
    key: 'skills',
    label: 'Skills',
    mode: 'one',
    chips: [
      {
        key: 'skillsBase',
        label: 'Under Lv 8',
        predicate: (t) => t.skillProgress === 0,
        onTitle: 'Show only thieves whose skills are below the Lv8 incense cap',
        noMatch: 'No thieves with skills below Lv8.',
      },
      {
        key: 'rose',
        label: 'Rose-gated',
        icon: gateItemIconUrl(GATE_ITEMS.everlastingIncense),
        predicate: (t) => t.skillProgress === 1,
        onTitle: 'Show only thieves waiting on Everlasting Incense',
        noMatch: 'No rose-gated thieves found.',
      },
    ],
  },
];

interface P5xPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function P5xPage({ session, isAuthLoading, onSignIn }: P5xPageProps) {
  const {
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
  } = useThieves(session, isAuthLoading);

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

  const [editingRev, setEditingRev] = useState<{
    thiefId: string;
    anchorSlot: RevelationSlot;
  } | null>(null);

  const editingRevThief = editingRev
    ? trackedThieves.find((t) => t.id === editingRev.thiefId)
    : null;

  // Closes over nothing chip-related: the hook injects the composed predicate,
  // so this identity stays stable across chip toggles and entity edits.
  const filterRoster = useCallback(
    (
      searchTerm: string,
      sortBy: 'ALPHA' | 'LEVEL' | 'SCORE' | 'COMPLETION',
      predicate: ((t: P5xTrackedThief) => boolean) | undefined,
      entities?: P5xTrackedThief[],
    ) =>
      sortBy === 'COMPLETION'
        ? sortByCompletion(
            getFilteredRoster(searchTerm, 'ALPHA', predicate, entities),
            P5X_COMPLETION_PARTS,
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
      { key: 'SCORE', label: '★', described: 'by Revelation Score' },
      { key: 'COMPLETION', label: '%', described: 'by Completion' },
    ],
    searchPlaceholder: 'Search by name, codename, persona, role, or element...',
    addTitle: 'Add Phantom Thief',
    addDisabled: isLoadError,
    nounPlural: 'thieves',
    noMatchMessage: 'No phantom thieves match your search.',
    filterChips: FILTER_FACETS,
    filterAccent: 'var(--color-p5x-element-fire)',
    filterRoster,
    trackedEntities: trackedThieves,
    compactTiles: true,
  });

  useDeepLink({
    ready: !!session && !isInitialLoad && !isPartiesInitialLoad,
    trackedEntities: trackedThieves,
    openEntity,
    openPriority: () => setView('third'),
  });

  return (
    <RosterPageLayout
      title="Persona 5: The Phantom X"
      subtitle="Track your phantom thieves and build parties."
      secondViewLabel="Parties"
      view={view}
      onViewChange={setView}
      session={session}
      isAuthLoading={isAuthLoading}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={retryAll}
      onSignIn={onSignIn}
      hasTracked={trackedThieves.length > 0}
      hasMatches={filteredRoster.length > 0}
      emptyMessage="No phantom thieves tracked yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      filters={filters}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      tileConfig={P5X_PRIORITY_CONFIG}
      renderCard={(thief, shell) => (
        <ThiefCard
          key={thief.id}
          {...shell}
          thief={thief}
          onRemove={removeThief}
          onUpdateLevel={updateLevel}
          onUpdateAwareness={updateAwareness}
          onUpdateSkillProgress={updateSkillProgress}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavorite(id, value);
            projection.refreshBasis(id);
          }}
          onUpdateMindscapeProgress={updateMindscapeProgress}
          onUpdateMindscapeCoreProgress={updateMindscapeCoreProgress}
          onUpdateWeaponRarity={updateWeaponRarity}
          onUpdateWeaponLevel={updateWeaponLevel}
          onUpdateWeaponForge={updateWeaponForge}
          onOpenRevelations={(id, slot) => setEditingRev({ thiefId: id, anchorSlot: slot })}
        />
      )}
      secondView={
        <PartiesTab
          isInitialLoad={isPartiesInitialLoad}
          isLoadError={isPartiesLoadError}
          onRetry={retryParties}
          parties={parties}
          availableThieves={availableThieves}
          onSaveParty={saveParty}
          onDeleteParty={deleteParty}
          onToggleFavorite={toggleFavoriteParty}
          session={session}
        />
      }
      brief={
        isPartiesInitialLoad || isPartiesLoadError ? undefined : (
          <GrindBrief
            config={P5X_PRIORITY_CONFIG}
            parties={parties}
            entities={trackedThieves}
            onOpenEntity={openEntity}
            onOpenPriority={() => setView('third')}
          />
        )
      }
      thirdViewLabel="Priority"
      thirdView={
        <PriorityView
          config={P5X_PRIORITY_CONFIG}
          parties={parties}
          entities={trackedThieves}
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
        <AddThiefModal
          availableThieves={availableThieves}
          trackedThieves={trackedThieves}
          removedThieves={removedThieves}
          onAddThief={(thief) => {
            addThief(thief);
            closeAddModal();
          }}
          onClose={closeAddModal}
        />
      )}
      {editingRev && editingRevThief && (
        <RevelationEditorModal
          thief={editingRevThief}
          anchorSlot={editingRev.anchorSlot}
          onUpdateSlot={(slot, data) => updateRevelationSlot(editingRevThief.id, slot, data)}
          onSavePreferences={(prefs) => updateRevelationPreferences(editingRevThief.id, prefs)}
          onClose={() => {
            // Equipment-modal close is a release point
            projection.refreshBasis(editingRevThief.id);
            setEditingRev(null);
          }}
        />
      )}
    </RosterPageLayout>
  );
}
