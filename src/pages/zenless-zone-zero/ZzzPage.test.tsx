import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FRESH } from '@/lib/freshness';
import { screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ZzzPage } from './ZzzPage';
import { renderWithProviders, createMockSession } from '@/test/utils';
import type { ZzzTrackedAgent, Party } from '@/types';
import {
  applyFilters,
  cancelEditor,
  editorChip,
  filterEditor,
  filtersButton,
  openFilters,
} from '@/test/filters';

vi.mock('@/hooks/zenless-zone-zero/useAgents', () => ({
  useAgents: vi.fn(),
}));

vi.mock('@/hooks/zenless-zone-zero/useParties', () => ({
  useParties: vi.fn(),
}));

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: (path: string) => path,
  getAvatarUrl: (path: string) => path,
  getZzzAgentMugshotUrl: (path: string) => path,
  getZzzAgentAvatarUrl: (path: string) => path,
  getZzzDiscSuitIconUrl: (path: string) => path,
  getZzzWEngineIconUrl: (path: string) => path,
  getItemIconUrl: (path: string) => path,
}));

import { useAgents } from '@/hooks/zenless-zone-zero/useAgents';
import { useParties } from '@/hooks/zenless-zone-zero/useParties';

function makeAgent(id: string, name: string): ZzzTrackedAgent {
  return {
    id,
    name,
    rarity: 4,
    specialty: 'Attack',
    element: 'Fire',
    imageUrl: `/assets/zenless-zone-zero/agents/${id}.webp`,
    dbId: `db-${id}`,
    isFavorited: false,
    level: 45,
    mindscape: 2,
    coreSkill: 3,
    skillProgress: 0,
    discs: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
    buildPreferences: { mainStats: { 4: [], 5: [], 6: [] }, subStats: [] },
    wEngineId: null,
    wEngineLevel: 0,
    wEnginePhase: 1,
    wEnginePreferences: [],
  };
}

function makeParty(id: string, name: string): Party {
  return {
    id,
    profileId: 'user-1',
    name,
    notes: null,
    members: [],
    createdAt: '2026-01-01T00:00:00Z',
  };
}

const defaultAgentsHook = {
  removedAgents: [],
  availableAgents: [],
  trackedAgents: [] as ZzzTrackedAgent[],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  freshness: FRESH,
  pendingSaveCount: 0,
  addAgent: vi.fn(),
  removeAgent: vi.fn(),
  updateLevel: vi.fn(),
  updateMindscape: vi.fn(),
  updateCoreSkill: vi.fn(),
  updateSkillProgress: vi.fn(),
  toggleFavorite: vi.fn(),
  saveDiscData: vi.fn(),
  removeDiscData: vi.fn(),
  saveDiscPreferences: vi.fn(),
  updateWEngine: vi.fn(),
  updateWEngineLevel: vi.fn(),
  updateWEnginePhase: vi.fn(),
  updateWEnginePreferences: vi.fn(),
  getFilteredRoster: vi.fn().mockReturnValue([]),
};

const defaultPartiesHook = {
  parties: [] as Party[],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  saveParty: vi.fn().mockResolvedValue({ partyId: null }),
  deleteParty: vi.fn().mockResolvedValue(true),
  toggleFavoriteParty: vi.fn(),
  refreshParties: vi.fn(),
  freshness: FRESH,
};

describe('ZzzPage', () => {
  beforeEach(() => {
    vi.mocked(useAgents).mockReturnValue(defaultAgentsHook);
    vi.mocked(useParties).mockReturnValue(defaultPartiesHook);
  });

  it('offers a completion sort last, highest first within favorites', () => {
    const roster = [
      { ...makeAgent('low', 'Low'), level: 10 },
      { ...makeAgent('high', 'High'), level: 50 },
      { ...makeAgent('fav', 'Fav'), level: 5, isFavorited: true },
    ];
    const getFilteredRoster = vi.fn().mockReturnValue(roster);
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: roster,
      getFilteredRoster,
    });
    const { container } = renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    const sortBtn = container.querySelector('.sort-btn')!;
    const initial = sortBtn.getAttribute('title')!;
    expect(initial).toMatch(/^sorted alphabetically/i);
    for (let i = 0; i < 4 && sortBtn.textContent !== '%'; i++) fireEvent.click(sortBtn);
    expect(sortBtn).toHaveAttribute('title', expect.stringMatching(/^sorted by completion/i));
    expect(getFilteredRoster.mock.lastCall![1]).toBe('ALPHA');
    const names = [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    expect(names).toEqual(['Fav', 'High', 'Low']);
    fireEvent.click(sortBtn);
    expect(sortBtn).toHaveAttribute('title', initial);
  });

  it('shows a cached copy read-only, with the freshness line', () => {
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      freshness: { status: 'cached', updatedAt: Date.now() - 60_000 },
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.queryByText(/loading your roster/i)).not.toBeInTheDocument();
    expect(document.querySelector('.freshness-bar')).toHaveTextContent('Refreshing…');
    expect(document.querySelector('.roster-toolbar')).toHaveAttribute('inert');
  });

  it('shows sign-in check while auth is loading', () => {
    renderWithProviders(<ZzzPage session={null} isAuthLoading={true} onSignIn={vi.fn()} />);
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
  });

  it('shows AuthGate when there is no session', () => {
    renderWithProviders(<ZzzPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument();
  });

  it('shows roster loading state during initial load with session', () => {
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      isInitialLoad: true,
    });
    const session = createMockSession();
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/loading your roster/i)).toBeInTheDocument();
  });

  it('shows load error state and retries', () => {
    const retryLoad = vi.fn();
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      isLoadError: true,
      retryLoad,
    });
    const session = createMockSession();
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/couldn.t load your roster/i)).toBeInTheDocument();
    expect(screen.getByTitle('Add Agent')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
  });

  it('shows empty state when no agents are tracked', () => {
    const session = createMockSession();
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/no agents tracked yet/i)).toBeInTheDocument();
  });

  it('renders agent cards when agents are tracked', () => {
    const session = createMockSession();
    const agents = [makeAgent('1191', 'Ellen'), makeAgent('1241', 'Zhu Yuan')];
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: agents,
      getFilteredRoster: vi.fn().mockReturnValue(agents),
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText('Ellen')).toBeInTheDocument();
    expect(screen.getByText('Zhu Yuan')).toBeInTheDocument();
  });

  it('shows "no agents match" when search filters all out', () => {
    const session = createMockSession();
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [makeAgent('1191', 'Ellen')],
      getFilteredRoster: vi.fn().mockReturnValue([]),
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/no agents match your search/i)).toBeInTheDocument();
  });

  it('opens AddAgentModal when add button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Add Agent'));
    expect(screen.getByRole('heading', { name: /add agent/i })).toBeInTheDocument();
  });

  it('switches to Parties tab when Parties button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByText(/no parties configured/i)).toBeInTheDocument();
  });

  it('shows parties in the Parties tab when they exist', () => {
    const session = createMockSession();
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      parties: [makeParty('p1', 'Shiyu Alpha'), makeParty('p2', 'Shiyu Beta')],
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByText('Shiyu Alpha')).toBeInTheDocument();
    expect(screen.getByText('Shiyu Beta')).toBeInTheDocument();
  });

  it('routes skill milestone selections through updateSkillProgress', async () => {
    const user = userEvent.setup();
    const session = createMockSession();
    const agents = [makeAgent('1191', 'Ellen')];
    const updateSkillProgress = vi.fn();
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      updateSkillProgress,
      trackedAgents: agents,
      getFilteredRoster: vi.fn().mockReturnValue(agents),
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    await user.click(screen.getByTitle('Edit'));

    await user.click(screen.getByRole('button', { name: 'Lv11' }));
    expect(updateSkillProgress).toHaveBeenCalledWith('1191', 1);
    await user.click(screen.getByRole('button', { name: 'Pass Lv12 — Hamster Cage Pass' }));
    expect(updateSkillProgress).toHaveBeenLastCalledWith('1191', 2);
  });

  it('shows SavingToast when pendingSaveCount > 0', () => {
    const session = createMockSession();
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      pendingSaveCount: 2,
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders the page title', () => {
    renderWithProviders(<ZzzPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /zenless zone zero/i })).toBeInTheDocument();
  });

  it('sort button cycles AZ → Lv → ★ (Build Score)', () => {
    const session = createMockSession();
    const agents = [makeAgent('1191', 'Ellen')];
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: agents,
      getFilteredRoster: vi.fn().mockReturnValue(agents),
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    const sortBtn = screen.getByTitle(/sorted alphabetically/i);
    expect(sortBtn).toHaveTextContent('AZ');
    fireEvent.click(sortBtn);
    expect(screen.getByTitle(/sorted by level/i)).toHaveTextContent('Lv');
    fireEvent.click(screen.getByTitle(/sorted by level/i));
    expect(screen.getByTitle(/sorted by build score/i)).toHaveTextContent('★');
  });

  it('passes the disc scorer to getFilteredRoster', () => {
    const session = createMockSession();
    const getFilteredRoster = vi.fn().mockReturnValue([]);
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [makeAgent('1191', 'Ellen')],
      getFilteredRoster,
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(getFilteredRoster).toHaveBeenCalledWith(
      '',
      'ALPHA',
      expect.any(Function),
      undefined,
      expect.any(Array),
    );
  });

  it('renders the Pass-gated filter chip and passes the predicate when active', () => {
    const session = createMockSession();
    const gated = { ...makeAgent('1191', 'Ellen'), skillProgress: 1 };
    const maxed = { ...makeAgent('1041', 'Soldier 11'), skillProgress: 2 };
    const getFilteredRoster = vi.fn(
      (
        _term: string,
        _sort: string,
        _score: unknown,
        predicate?: (a: ZzzTrackedAgent) => boolean,
        entities?: ZzzTrackedAgent[],
      ) => (predicate ? (entities ?? []).filter(predicate) : (entities ?? [])),
    );
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [gated, maxed],
      getFilteredRoster,
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    // Summary bar shows the Filters button; the chip matrix lives only in the editor
    expect(filtersButton()).toBeInTheDocument();
    expect(document.querySelector('.filter-row')).toBeNull();
    expect(screen.getByText('Ellen')).toBeInTheDocument();
    expect(screen.getByText('Soldier 11')).toBeInTheDocument();

    // In the editor the chip sits in a bare-chip row with no label or group role
    openFilters();
    const chip = editorChip('Pass-gated');
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(chip).toHaveAttribute('title', 'Show only agents waiting on Hamster Cage Passes');
    // The Hamster Cage Pass icon leads the chip as a decorative image
    const icon = (el: HTMLElement) => el.querySelector('img.filter-chip-icon');
    expect(icon(chip)).toHaveAttribute(
      'src',
      '/assets/zenless-zone-zero/items/hamster-cage-pass.webp',
    );
    expect(icon(chip)).toHaveAttribute('alt', '');
    expect(within(filterEditor()).queryByRole('group')).toBeNull();
    expect(chip.closest('.filter-facet')).toHaveClass('is-unlabelled');
    expect(chip.closest('.filter-facet')!.querySelector('.filter-facet-label')).toBeNull();
    cancelEditor();

    // Applying narrows to the Pass-gated agent
    applyFilters('Pass-gated');
    expect(screen.getByText('Ellen')).toBeInTheDocument();
    expect(screen.queryByText('Soldier 11')).not.toBeInTheDocument();

    // Removing the applied pill restores the full roster
    // The applied pill keeps the icon; its accessible name is the text label alone
    const pill = screen.getByRole('button', { name: 'Remove filter Pass-gated' });
    expect(icon(pill)).toHaveAttribute(
      'src',
      '/assets/zenless-zone-zero/items/hamster-cage-pass.webp',
    );
    fireEvent.click(pill);
    expect(screen.getByText('Soldier 11')).toBeInTheDocument();
  });

  it('shows the filter-specific empty state when no agents are Pass-gated', () => {
    const session = createMockSession();
    const maxed = { ...makeAgent('1041', 'Soldier 11'), skillProgress: 2 };
    const getFilteredRoster = vi.fn(
      (
        _term: string,
        _sort: string,
        _score: unknown,
        predicate?: (a: ZzzTrackedAgent) => boolean,
        entities?: ZzzTrackedAgent[],
      ) => (predicate ? (entities ?? []).filter(predicate) : (entities ?? [])),
    );
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [maxed],
      getFilteredRoster,
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    applyFilters('Pass-gated');
    expect(screen.getByText('No Pass-gated agents found.')).toBeInTheDocument();
  });

  it('holds a card that stops matching the Pass gate until edit commit', () => {
    const session = createMockSession();
    const live = { current: [{ ...makeAgent('1191', 'Ellen'), skillProgress: 1 }] };
    // Identity must stay stable across rerenders (new identity = refresh-all)
    const filter = vi.fn(
      (
        term: string,
        _sortBy: string,
        _scoreFor: unknown,
        predicate?: (a: ZzzTrackedAgent) => boolean,
        entities?: ZzzTrackedAgent[],
      ) => {
        let list = entities ?? live.current;
        if (predicate) list = list.filter(predicate);
        if (term.trim()) list = list.filter((a) => a.name.includes(term));
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      },
    );
    const mock = () =>
      vi.mocked(useAgents).mockReturnValue({
        ...defaultAgentsHook,
        trackedAgents: live.current,
        getFilteredRoster: filter,
      });
    mock();
    const { rerender, container } = renderWithProviders(
      <ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Pass-gated');
    expect(screen.getByText('Ellen')).toBeInTheDocument();

    // "Spend the Passes": live data stops matching mid-edit
    fireEvent.click(screen.getByTitle('Edit'));
    live.current = [{ ...makeAgent('1191', 'Ellen'), skillProgress: 2 }];
    mock();
    rerender(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(screen.getByText('Ellen')).toBeInTheDocument();
    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Pass-gated$/)).toBeInTheDocument();

    // ✓ commit releases via the exit animation (fallback timer in jsdom)
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByTitle('Done editing'));
      expect(container.querySelector('.game-card.is-exiting')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.queryByText('Ellen')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens the disc editor anchored to the clicked slot and wires the hook actions', () => {
    const session = createMockSession();
    const saveDiscData = vi.fn();
    const agents = [makeAgent('1191', 'Ellen')];
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: agents,
      saveDiscData,
      getFilteredRoster: vi.fn().mockReturnValue(agents),
    });
    const { container } = renderWithProviders(
      <ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    // Open edit mode on the card, then click disc slot cell 4 (index 3).
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(container.querySelectorAll('.equip-slot-cell')[3]);
    expect(screen.getByText('Drive Discs — Ellen')).toBeInTheDocument();

    // Selecting a suit in the editor routes through the hook's saveDiscData.
    fireEvent.change(container.querySelector('select[name="disc-4-suit"]')!, {
      target: { value: '31000' },
    });
    expect(saveDiscData).toHaveBeenCalledWith(
      { agentId: '1191', slot: 4 },
      expect.objectContaining({ suitId: '31000' }),
    );
  });

  it('routes editor remove, preference, and close actions through the hook', () => {
    const session = createMockSession();
    const removeDiscData = vi.fn();
    const saveDiscPreferences = vi.fn();
    const agent = {
      ...makeAgent('1191', 'Ellen'),
      discs: {
        1: null,
        2: null,
        3: null,
        4: { suitId: '31000', mainStat: 'CRIT Rate', subStats: [] },
        5: null,
        6: null,
      },
    };
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [agent],
      removeDiscData,
      saveDiscPreferences,
      getFilteredRoster: vi.fn().mockReturnValue([agent]),
    });
    const { container } = renderWithProviders(
      <ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(container.querySelectorAll('.equip-slot-cell')[3]);

    // Clearing the suit routes through removeDiscData.
    fireEvent.change(container.querySelector('select[name="disc-4-suit"]')!, {
      target: { value: '' },
    });
    expect(removeDiscData).toHaveBeenCalledWith({ agentId: '1191', slot: 4 });

    // A preference edit routes through saveDiscPreferences.
    fireEvent.click(screen.getByRole('button', { name: 'Build Preferences' }));
    fireEvent.change(container.querySelector('select[name="pref-suit-4"]')!, {
      target: { value: '31000' },
    });
    expect(saveDiscPreferences).toHaveBeenCalledWith(
      '1191',
      expect.objectContaining({ discSuit4Id: '31000' }),
    );

    // Done unmounts the editor.
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('Drive Discs — Ellen')).toBeNull();
  });

  it('opens the W-Engine editor from the card and wires preference updates', () => {
    const session = createMockSession();
    const updateWEnginePreferences = vi.fn();
    const agents = [makeAgent('1191', 'Ellen')];
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: agents,
      updateWEnginePreferences,
      getFilteredRoster: vi.fn().mockReturnValue(agents),
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Preferences' }));
    expect(screen.getByText('W-Engines — Ellen')).toBeInTheDocument();

    // Adding a ranked engine routes through the hook updater.
    fireEvent.click(screen.getByRole('button', { name: '+ Add W-Engine' }));
    expect(updateWEnginePreferences).toHaveBeenCalledWith('1191', expect.any(Array));

    // Done unmounts the editor.
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('W-Engines — Ellen')).toBeNull();
  });

  it('closes AddAgentModal after an agent is added', async () => {
    const session = createMockSession();
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      availableAgents: [
        {
          id: '1191',
          name: 'Ellen',
          rarity: 4,
          specialty: 'Attack',
          element: 'Ice',
          imageUrl: '/1191.webp',
        },
      ],
      addAgent: vi.fn(),
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Add Agent'));
    expect(screen.getByRole('heading', { name: /add agent/i })).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ellen'));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add agent/i })).not.toBeInTheDocument();
    });
  });

  // --- Projection stability: order holds mid-edit, re-sorts on ✓ commit ---
  it('LEVEL sort does not reorder mid-edit, reorders on commit', () => {
    const session = createMockSession();
    const live = {
      current: [
        { ...makeAgent('ellen', 'Ellen'), level: 10 },
        { ...makeAgent('lycaon', 'Lycaon'), level: 20 },
      ],
    };
    // Identity must stay stable across rerenders (new identity = refresh-all)
    const filter = vi.fn(
      (
        term: string,
        sortBy: string,
        _scoreFor: unknown,
        _predicate?: (a: ZzzTrackedAgent) => boolean,
        entities?: ZzzTrackedAgent[],
      ) => {
        let list = entities ?? live.current;
        if (term.trim()) list = list.filter((a) => a.name.includes(term));
        return [...list].sort(
          sortBy === 'LEVEL' ? (a, b) => b.level - a.level : (a, b) => a.name.localeCompare(b.name),
        );
      },
    );
    const mock = () =>
      vi.mocked(useAgents).mockReturnValue({
        ...defaultAgentsHook,
        trackedAgents: live.current,
        getFilteredRoster: filter,
      });
    mock();
    const { rerender, container } = renderWithProviders(
      <ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i)); // LEVEL sort
    const names = () =>
      [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    expect(names()).toEqual(['Lycaon', 'Ellen']);

    fireEvent.click(screen.getAllByTitle('Edit')[1]); // Ellen's card
    live.current = [
      { ...makeAgent('ellen', 'Ellen'), level: 55 },
      { ...makeAgent('lycaon', 'Lycaon'), level: 20 },
    ];
    mock();
    rerender(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(names()).toEqual(['Lycaon', 'Ellen']); // order held mid-edit

    fireEvent.click(screen.getByTitle('Done editing'));
    expect(names()).toEqual(['Ellen', 'Lycaon']); // released: re-sorted
  });

  it('favorite toggle releases immediately (completed intent)', () => {
    const session = createMockSession();
    const toggleFavorite = vi.fn();
    const agents = [makeAgent('ellen', 'Ellen')];
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: agents,
      getFilteredRoster: vi.fn().mockReturnValue(agents),
      toggleFavorite,
    });
    renderWithProviders(<ZzzPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Favorite Agent'));
    expect(toggleFavorite).toHaveBeenCalledWith('ellen', true);
  });
});

describe('ZzzPage error surfaces and party load wiring', () => {
  const partiesHook = defaultPartiesHook;

  it('roster Retry retries both the roster and the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useAgents).mockReturnValue({ ...defaultAgentsHook, isLoadError: true, retryLoad });
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, retryLoad: retryParties });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
    expect(retryParties).toHaveBeenCalledTimes(1);
  });

  it('renders the roster error in the error box, not the empty box', () => {
    vi.mocked(useAgents).mockReturnValue({ ...defaultAgentsHook, isLoadError: true });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByRole('alert')).toHaveClass('error-state');
    expect(document.querySelector('.empty-state')).toBeNull();
  });

  it('parties tab reflects the party hook load state, not the roster load state', () => {
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, isInitialLoad: true });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading your parties…');
    expect(screen.queryByText(/no parties configured yet/i)).not.toBeInTheDocument();
  });

  it('parties tab Retry retries only the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useAgents).mockReturnValue({ ...defaultAgentsHook, retryLoad });
    vi.mocked(useParties).mockReturnValue({
      ...partiesHook,
      isLoadError: true,
      retryLoad: retryParties,
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your parties.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryParties).toHaveBeenCalledTimes(1);
    expect(retryLoad).not.toHaveBeenCalled();
  });
});

describe('ZzzPage Priority view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists a tiered party member with open gaps and opens it in the roster', async () => {
    const entity = makeAgent('priority-entity', 'Priority Entity');
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [entity],
      getFilteredRoster: vi.fn().mockReturnValue([entity]),
    });
    vi.mocked(useParties).mockReturnValue({
      parties: [
        {
          id: 'party-1',
          profileId: 'user-1',
          name: 'Alpha Team',
          notes: null,
          tier: 'S',
          members: [{ entityId: entity.id, slotIndex: 0 }],
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
      isInitialLoad: false,
      isLoadError: false,
      retryLoad: vi.fn(),
      saveParty: vi.fn().mockResolvedValue({ partyId: null }),
      deleteParty: vi.fn().mockResolvedValue(false),
      toggleFavoriteParty: vi.fn(),
      refreshParties: vi.fn().mockResolvedValue(undefined),
      freshness: FRESH,
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    // Third tab, after the roster and the party tab.
    const tabs = [...document.querySelectorAll('.view-btn')].map((b) => b.textContent);
    expect(tabs).toEqual(['Roster', 'Parties', 'Priority']);

    // Landing view: the Grind Brief names the same entity above the roster cards.
    const brief = document.querySelector('.grind-brief')!;
    expect(brief).toHaveTextContent('Priority Entity');
    expect(brief.querySelectorAll('.stat-chip').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Priority' }));
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    const row = screen.getByTitle('Open Priority Entity in the roster');
    expect(row).toHaveTextContent('Alpha Team');
    expect(row.querySelectorAll('.stat-chip').length).toBeGreaterThan(0);

    // Read-only: activating the row only switches view and fills the search.
    fireEvent.click(row);
    expect(screen.getByRole('button', { name: 'Roster' })).toHaveClass('active');
    expect(document.querySelector('.search-input')).toHaveValue('Priority Entity');
    expect(document.querySelector('.grind-brief')).toBeNull();

    // The card is shown collapsed first, then expands into edit mode on its own.
    const card = document.querySelector('.game-card')!;
    expect(card).not.toHaveClass('is-editing');
    await waitFor(() => expect(card).toHaveClass('is-editing'));
    expect(vi.mocked(useParties).mock.results.at(-1)?.value.saveParty).not.toHaveBeenCalled();
  });

  it('shows no Grind Brief on the landing view without parties', () => {
    const entity = makeAgent('priority-entity', 'Priority Entity');
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [entity],
      getFilteredRoster: vi.fn().mockReturnValue([entity]),
    });
    vi.mocked(useParties).mockReturnValue({
      parties: [],
      isInitialLoad: false,
      isLoadError: false,
      retryLoad: vi.fn(),
      saveParty: vi.fn().mockResolvedValue({ partyId: null }),
      deleteParty: vi.fn().mockResolvedValue(false),
      toggleFavoriteParty: vi.fn(),
      refreshParties: vi.fn().mockResolvedValue(undefined),
      freshness: FRESH,
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief while the parties are loading', () => {
    const entity = makeAgent('priority-entity', 'Priority Entity');
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [entity],
      getFilteredRoster: vi.fn().mockReturnValue([entity]),
    });
    vi.mocked(useParties).mockReturnValue({
      parties: [
        {
          id: 'party-1',
          profileId: 'user-1',
          name: 'Alpha Team',
          notes: null,
          tier: 'S',
          members: [{ entityId: entity.id, slotIndex: 0 }],
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
      isInitialLoad: true,
      isLoadError: false,
      retryLoad: vi.fn(),
      saveParty: vi.fn().mockResolvedValue({ partyId: null }),
      deleteParty: vi.fn().mockResolvedValue(false),
      toggleFavoriteParty: vi.fn(),
      refreshParties: vi.fn().mockResolvedValue(undefined),
      freshness: FRESH,
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief when the parties failed to load', () => {
    const entity = makeAgent('priority-entity', 'Priority Entity');
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [entity],
      getFilteredRoster: vi.fn().mockReturnValue([entity]),
    });
    vi.mocked(useParties).mockReturnValue({
      parties: [
        {
          id: 'party-1',
          profileId: 'user-1',
          name: 'Alpha Team',
          notes: null,
          tier: 'S',
          members: [{ entityId: entity.id, slotIndex: 0 }],
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
      isInitialLoad: false,
      isLoadError: true,
      retryLoad: vi.fn(),
      saveParty: vi.fn().mockResolvedValue({ partyId: null }),
      deleteParty: vi.fn().mockResolvedValue(false),
      toggleFavoriteParty: vi.fn(),
      refreshParties: vi.fn().mockResolvedValue(undefined),
      freshness: FRESH,
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens the Priority view from the Grind Brief', () => {
    const entity = makeAgent('priority-entity', 'Priority Entity');
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [entity],
      getFilteredRoster: vi.fn().mockReturnValue([entity]),
    });
    vi.mocked(useParties).mockReturnValue({
      parties: [
        {
          id: 'party-1',
          profileId: 'user-1',
          name: 'Alpha Team',
          notes: null,
          tier: 'S',
          members: [{ entityId: entity.id, slotIndex: 0 }],
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
      isInitialLoad: false,
      isLoadError: false,
      retryLoad: vi.fn(),
      saveParty: vi.fn().mockResolvedValue({ partyId: null }),
      deleteParty: vi.fn().mockResolvedValue(false),
      toggleFavoriteParty: vi.fn(),
      refreshParties: vi.fn().mockResolvedValue(undefined),
      freshness: FRESH,
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'All priorities' }));
    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('opens the Priority view from a ?view=priority link', () => {
    const entity = makeAgent('priority-entity', 'Priority Entity');
    vi.mocked(useAgents).mockReturnValue({
      ...defaultAgentsHook,
      trackedAgents: [entity],
      getFilteredRoster: vi.fn().mockReturnValue([entity]),
    });
    vi.mocked(useParties).mockReturnValue({
      parties: [
        {
          id: 'party-1',
          profileId: 'user-1',
          name: 'Alpha Team',
          notes: null,
          tier: 'S',
          members: [{ entityId: entity.id, slotIndex: 0 }],
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
      isInitialLoad: false,
      isLoadError: false,
      retryLoad: vi.fn(),
      saveParty: vi.fn().mockResolvedValue({ partyId: null }),
      deleteParty: vi.fn().mockResolvedValue(false),
      toggleFavoriteParty: vi.fn(),
      refreshParties: vi.fn().mockResolvedValue(undefined),
      freshness: FRESH,
    });
    renderWithProviders(
      <ZzzPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
      { route: '/?view=priority' },
    );

    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });
});
