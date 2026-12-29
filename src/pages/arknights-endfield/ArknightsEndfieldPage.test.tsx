import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FRESH } from '@/lib/freshness';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { ArknightsEndfieldPage } from './ArknightsEndfieldPage';
import { renderWithProviders, createMockSession } from '@/test/utils';
import type { AeTrackedOperator, Party } from '@/types';

vi.mock('@/hooks/arknights-endfield/useOperators', () => ({
  useOperators: vi.fn(),
}));

vi.mock('@/hooks/arknights-endfield/useParties', () => ({
  useParties: vi.fn(),
}));

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: (path: string) => path,
  getAvatarUrl: (path: string) => path,
}));

import { useOperators } from '@/hooks/arknights-endfield/useOperators';
import { useParties } from '@/hooks/arknights-endfield/useParties';

function makeOperator(id: string, name: string): AeTrackedOperator {
  return {
    id,
    name,
    rarity: 6,
    class: 'Defender',
    element: 'Heat',
    weapon: 'Greatsword',
    imageUrl: `/assets/arknights-endfield/operators/${id}.webp`,
    dbId: `db-${id}`,
    isFavorited: false,
    level: 45,
    phase: 3,
    skillsMaxed: false,
    weaponName: null,
    weaponLevel: 1,
    weaponPreferences: [],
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

const defaultOperatorsHook = {
  removedOperators: [],
  availableOperators: [],
  trackedOperators: [] as AeTrackedOperator[],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  freshness: FRESH,
  pendingSaveCount: 0,
  addOperator: vi.fn(),
  removeOperator: vi.fn(),
  updateLevel: vi.fn(),
  updatePhase: vi.fn(),
  updateSkillsMaxed: vi.fn(),
  updateWeapon: vi.fn(),
  updateWeaponPreferences: vi.fn(),
  toggleFavorite: vi.fn(),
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

describe('ArknightsEndfieldPage', () => {
  beforeEach(() => {
    vi.mocked(useOperators).mockReturnValue(defaultOperatorsHook);
    vi.mocked(useParties).mockReturnValue(defaultPartiesHook);
  });

  it('offers a completion sort last, highest first within favorites', () => {
    const roster = [
      { ...makeOperator('low', 'Low'), level: 10 },
      { ...makeOperator('high', 'High'), level: 50 },
      { ...makeOperator('fav', 'Fav'), level: 5, isFavorited: true },
    ];
    const getFilteredRoster = vi.fn().mockReturnValue(roster);
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: roster,
      getFilteredRoster,
    });
    const { container } = renderWithProviders(
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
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
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      freshness: { status: 'cached', updatedAt: Date.now() - 60_000 },
    });
    renderWithProviders(
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );
    expect(screen.queryByText(/loading your roster/i)).not.toBeInTheDocument();
    expect(document.querySelector('.freshness-bar')).toHaveTextContent('Refreshing…');
    expect(document.querySelector('.roster-toolbar')).toHaveAttribute('inert');
  });

  it('shows sign-in check while auth is loading', () => {
    renderWithProviders(
      <ArknightsEndfieldPage session={null} isAuthLoading={true} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
  });

  it('shows AuthGate when there is no session', () => {
    renderWithProviders(
      <ArknightsEndfieldPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument();
  });

  it('shows roster loading state during initial load with session', () => {
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      isInitialLoad: true,
    });
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/loading your roster/i)).toBeInTheDocument();
  });

  it('shows load error state when isLoadError is true', () => {
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      isLoadError: true,
    });
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/couldn.t load your roster/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('disables the add operator button when isLoadError is true', () => {
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      isLoadError: true,
    });
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByTitle('Add Operator')).toBeDisabled();
  });

  it('calls retryLoad when Retry button is clicked', () => {
    const retryLoad = vi.fn();
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      isLoadError: true,
      retryLoad,
    });
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
  });

  it('shows empty state when no operators are tracked', () => {
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/no operators tracked yet/i)).toBeInTheDocument();
  });

  it('renders operator cards when operators are tracked', () => {
    const session = createMockSession();
    const ops = [makeOperator('ember', 'Ember'), makeOperator('chen', 'Chen')];
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: ops,
      getFilteredRoster: vi.fn().mockReturnValue(ops),
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText('Ember')).toBeInTheDocument();
    expect(screen.getByText('Chen')).toBeInTheDocument();
  });

  it('shows "no operators match" when search filters all out', () => {
    const session = createMockSession();
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: [makeOperator('ember', 'Ember')],
      getFilteredRoster: vi.fn().mockReturnValue([]),
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/no operators match your search/i)).toBeInTheDocument();
  });

  it('shows the add operator button when session exists', () => {
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByTitle('Add Operator')).toBeInTheDocument();
  });

  it('opens AddOperatorModal when add button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Add Operator'));
    expect(screen.getByRole('heading', { name: /add operator/i })).toBeInTheDocument();
  });

  it('switches to Squads tab when Squads button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /squads/i }));
    expect(screen.getByText(/no squads configured/i)).toBeInTheDocument();
  });

  it('shows parties in the Squads tab when they exist', () => {
    const session = createMockSession();
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      parties: [makeParty('p1', 'Alpha Squad'), makeParty('p2', 'Beta Squad')],
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /squads/i }));
    expect(screen.getByText('Alpha Squad')).toBeInTheDocument();
    expect(screen.getByText('Beta Squad')).toBeInTheDocument();
  });

  it('shows SavingToast when pendingSaveCount > 0', () => {
    const session = createMockSession();
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      pendingSaveCount: 2,
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders the page title', () => {
    renderWithProviders(
      <ArknightsEndfieldPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: /arknights: endfield/i })).toBeInTheDocument();
  });

  it('does not show search or sort controls when no operators are tracked', () => {
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(
      screen.queryByPlaceholderText(/search by name, class, element/i),
    ).not.toBeInTheDocument();
  });

  it('shows search and sort controls when operators are tracked', () => {
    const session = createMockSession();
    const ops = [makeOperator('ember', 'Ember')];
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: ops,
      getFilteredRoster: vi.fn().mockReturnValue(ops),
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByPlaceholderText(/search by name, class, element/i)).toBeInTheDocument();
  });

  it('sort button toggles between AZ and Lv', () => {
    const session = createMockSession();
    const ops = [makeOperator('ember', 'Ember')];
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: ops,
      getFilteredRoster: vi.fn().mockReturnValue(ops),
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    const sortBtn = screen.getByTitle(/sorted alphabetically/i);
    expect(sortBtn).toHaveTextContent('AZ');
    fireEvent.click(sortBtn);
    expect(screen.getByTitle(/sorted by level/i)).toHaveTextContent('Lv');
  });

  it('Roster tab button has active class by default', () => {
    renderWithProviders(
      <ArknightsEndfieldPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: /roster/i })).toHaveClass('active');
    expect(screen.getByRole('button', { name: /squads/i })).not.toHaveClass('active');
  });

  it('Squads tab button gets active class when clicked', () => {
    const session = createMockSession();
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /squads/i }));
    expect(screen.getByRole('button', { name: /squads/i })).toHaveClass('active');
    expect(screen.getByRole('button', { name: /roster/i })).not.toHaveClass('active');
  });

  it('switches back to roster after visiting the Squads tab', () => {
    const session = createMockSession();
    const ops = [makeOperator('ember', 'Ember')];
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: ops,
      getFilteredRoster: vi.fn().mockReturnValue(ops),
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /squads/i }));
    fireEvent.click(screen.getByRole('button', { name: /roster/i }));
    expect(screen.getByText('Ember')).toBeInTheDocument();
  });

  it('closes AddOperatorModal after an operator is added', async () => {
    const session = createMockSession();
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      availableOperators: [
        {
          id: 'ember',
          name: 'Ember',
          rarity: 6,
          class: 'Defender',
          element: 'Heat',
          weapon: 'Greatsword',
          imageUrl: '/ember.webp',
        },
      ],
      addOperator: vi.fn(),
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Add Operator'));
    expect(screen.getByRole('heading', { name: /add operator/i })).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ember'));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add operator/i })).not.toBeInTheDocument();
    });
  });

  // --- Projection stability: order holds mid-edit, re-sorts on ✓ commit ---
  it('LEVEL sort does not reorder mid-edit, reorders on commit', () => {
    const session = createMockSession();
    const live = {
      current: [
        { ...makeOperator('ember', 'Ember'), level: 10 },
        { ...makeOperator('perlica', 'Perlica'), level: 20 },
      ],
    };
    // Identity must stay stable across rerenders (new identity = refresh-all)
    const filter = vi.fn((term: string, sortBy: string, entities?: AeTrackedOperator[]) => {
      let list = entities ?? live.current;
      if (term.trim()) list = list.filter((o) => o.name.includes(term));
      return [...list].sort(
        sortBy === 'LEVEL' ? (a, b) => b.level - a.level : (a, b) => a.name.localeCompare(b.name),
      );
    });
    const mock = () =>
      vi.mocked(useOperators).mockReturnValue({
        ...defaultOperatorsHook,
        trackedOperators: live.current,
        getFilteredRoster: filter,
      });
    mock();
    const { rerender, container } = renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i)); // LEVEL sort
    const names = () =>
      [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    expect(names()).toEqual(['Perlica', 'Ember']);

    fireEvent.click(screen.getAllByTitle('Edit')[1]); // Ember's card
    live.current = [
      { ...makeOperator('ember', 'Ember'), level: 80 },
      { ...makeOperator('perlica', 'Perlica'), level: 20 },
    ];
    mock();
    rerender(<ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(names()).toEqual(['Perlica', 'Ember']); // order held mid-edit

    fireEvent.click(screen.getByTitle('Done editing'));
    expect(names()).toEqual(['Ember', 'Perlica']); // released: re-sorted
  });

  it('favorite toggle releases immediately (completed intent)', () => {
    const session = createMockSession();
    const toggleFavorite = vi.fn();
    const operators = [makeOperator('ember', 'Ember')];
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: operators,
      getFilteredRoster: vi.fn().mockReturnValue(operators),
      toggleFavorite,
    });
    renderWithProviders(
      <ArknightsEndfieldPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Favorite Operator'));
    expect(toggleFavorite).toHaveBeenCalledWith('ember', true);
  });
});

describe('ArknightsEndfieldPage error surfaces and party load wiring', () => {
  const partiesHook = defaultPartiesHook;

  it('roster Retry retries both the roster and the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      isLoadError: true,
      retryLoad,
    });
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, retryLoad: retryParties });
    renderWithProviders(
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
    expect(retryParties).toHaveBeenCalledTimes(1);
  });

  it('renders the roster error in the error box, not the empty box', () => {
    vi.mocked(useOperators).mockReturnValue({ ...defaultOperatorsHook, isLoadError: true });
    renderWithProviders(
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert')).toHaveClass('error-state');
    expect(document.querySelector('.empty-state')).toBeNull();
  });

  it('parties tab reflects the party hook load state, not the roster load state', () => {
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, isInitialLoad: true });
    renderWithProviders(
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /squads/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading your squads…');
    expect(screen.queryByText(/no squads configured yet/i)).not.toBeInTheDocument();
  });

  it('parties tab Retry retries only the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useOperators).mockReturnValue({ ...defaultOperatorsHook, retryLoad });
    vi.mocked(useParties).mockReturnValue({
      ...partiesHook,
      isLoadError: true,
      retryLoad: retryParties,
    });
    renderWithProviders(
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /squads/i }));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your squads.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryParties).toHaveBeenCalledTimes(1);
    expect(retryLoad).not.toHaveBeenCalled();
  });
});

describe('ArknightsEndfieldPage Priority view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists a tiered party member with open gaps and opens it in the roster', async () => {
    const entity = makeOperator('priority-entity', 'Priority Entity');
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: [entity],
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
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );

    // Third tab, after the roster and the party tab.
    const tabs = [...document.querySelectorAll('.view-btn')].map((b) => b.textContent);
    expect(tabs).toEqual(['Roster', 'Squads', 'Priority']);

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
    const entity = makeOperator('priority-entity', 'Priority Entity');
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: [entity],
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
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief while the parties are loading', () => {
    const entity = makeOperator('priority-entity', 'Priority Entity');
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: [entity],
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
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief when the parties failed to load', () => {
    const entity = makeOperator('priority-entity', 'Priority Entity');
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: [entity],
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
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens the Priority view from the Grind Brief', () => {
    const entity = makeOperator('priority-entity', 'Priority Entity');
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: [entity],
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
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'All priorities' }));
    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('opens the Priority view from a ?view=priority link', () => {
    const entity = makeOperator('priority-entity', 'Priority Entity');
    vi.mocked(useOperators).mockReturnValue({
      ...defaultOperatorsHook,
      trackedOperators: [entity],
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
      <ArknightsEndfieldPage
        session={createMockSession()}
        isAuthLoading={false}
        onSignIn={vi.fn()}
      />,
      { route: '/?view=priority' },
    );

    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });
});
