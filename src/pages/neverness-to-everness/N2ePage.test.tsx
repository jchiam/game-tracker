import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FRESH } from '@/lib/freshness';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { N2ePage } from '@/pages/neverness-to-everness/N2ePage';
import { renderWithProviders, createMockSession } from '@/test/utils';
import type { N2ETrackedCharacter, Party } from '@/types';

vi.mock('@/hooks/neverness-to-everness/useCharacters', () => ({
  useCharacters: vi.fn(),
}));

vi.mock('@/hooks/neverness-to-everness/useParties', () => ({
  useParties: vi.fn(),
}));

import { useCharacters } from '@/hooks/neverness-to-everness/useCharacters';
import { useParties } from '@/hooks/neverness-to-everness/useParties';

const emptyPrefs: N2ETrackedCharacter['cartridgePreferences'] = {
  cartridgeId: null,
  mainStats: [],
  subStats: [],
  comments: '',
};

function makeChar(id: string, name: string): N2ETrackedCharacter {
  return {
    id,
    sourceId: id,
    name,
    rarity: 'S',
    esperType: 'Incantation',
    arcType: 'Burst',
    roles: ['DPS'],
    imageUrl: `/assets/neverness-to-everness/characters/${id}.webp`,
    isFavorited: false,
    level: 60,
    modulesConfigured: false,
    abilitiesMaxed: false,
    awakening: [false, false, false, false, false, false],
    arcId: null,
    arcLevel: 1,
    arcTier: 1,
    arcPreferences: [],
    cartridgeId: null,
    cartridgeRarity: null,
    cartridgeLevel: 0,
    cartridgeMainStat: null,
    cartridgeSubStats: [],
    cartridgePreferences: emptyPrefs,
  };
}

function makeParty(id: string, name: string): Party {
  return {
    id,
    profileId: 'user-1',
    name,
    notes: null,
    tier: null,
    isFavorited: false,
    members: [],
    createdAt: new Date().toISOString(),
  };
}

const defaultCharactersHook = {
  removedCharacters: [],
  availableCharacters: [],
  trackedCharacters: [],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  freshness: FRESH,
  pendingSaveCount: 0,
  addCharacter: vi.fn(),
  removeCharacter: vi.fn(),
  updateCharacterLevel: vi.fn(),
  toggleModulesConfigured: vi.fn(),
  toggleAbilitiesMaxed: vi.fn(),
  toggleAwakeningSlot: vi.fn(),
  updateArc: vi.fn(),
  updateArcPreferences: vi.fn(),
  updateCartridge: vi.fn(),
  saveCartridgePreferences: vi.fn(),
  toggleFavoriteCharacter: vi.fn(),
  getFilteredRoster: vi.fn().mockReturnValue([]),
};

const defaultPartiesHook = {
  parties: [],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  saveParty: vi.fn().mockResolvedValue({ partyId: null }),
  deleteParty: vi.fn().mockResolvedValue(true),
  toggleFavoriteParty: vi.fn(),
  refreshParties: vi.fn(),
  freshness: FRESH,
};

describe('N2ePage', () => {
  beforeEach(() => {
    vi.mocked(useCharacters).mockReturnValue(defaultCharactersHook);
    vi.mocked(useParties).mockReturnValue(defaultPartiesHook);
  });

  it('offers a completion sort last, highest first within favorites', () => {
    const roster = [
      { ...makeChar('low', 'Low'), level: 10 },
      { ...makeChar('high', 'High'), level: 50 },
      { ...makeChar('fav', 'Fav'), level: 5, isFavorited: true },
    ];
    const getFilteredRoster = vi.fn().mockReturnValue(roster);
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: roster,
      getFilteredRoster,
    });
    const { container } = renderWithProviders(
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      freshness: { status: 'cached', updatedAt: Date.now() - 60_000 },
    });
    renderWithProviders(
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.queryByText(/loading your roster/i)).not.toBeInTheDocument();
    expect(document.querySelector('.freshness-bar')).toHaveTextContent('Refreshing…');
    expect(document.querySelector('.roster-toolbar')).toHaveAttribute('inert');
  });

  it('shows sign-in check while auth is loading', () => {
    renderWithProviders(<N2ePage session={null} isAuthLoading={true} onSignIn={vi.fn()} />);
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
  });

  it('shows AuthGate when there is no session', () => {
    renderWithProviders(<N2ePage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument();
  });

  it('shows roster loading state during initial load with session', () => {
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isInitialLoad: true,
    });
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/loading your roster/i)).toBeInTheDocument();
  });

  it('shows load error state when isLoadError is true', () => {
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
    });
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/couldn.t load your roster/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('disables the add character button when isLoadError is true', () => {
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
    });
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByTitle('Add Character')).toBeDisabled();
  });

  it('calls retryLoad when Retry button is clicked', () => {
    const retryLoad = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
      retryLoad,
    });
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
  });

  it('shows empty state when no espers are tracked', () => {
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/no espers tracked yet/i)).toBeInTheDocument();
  });

  it('renders character cards when characters are tracked', () => {
    const session = createMockSession();
    const chars = [makeChar('baicang', 'Baicang'), makeChar('jade', 'Jade')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText('Baicang')).toBeInTheDocument();
    expect(screen.getByText('Jade')).toBeInTheDocument();
  });

  it('shows "no espers match your search" when search filters all out', () => {
    const session = createMockSession();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [makeChar('baicang', 'Baicang')],
      getFilteredRoster: vi.fn().mockReturnValue([]),
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/no espers match your search/i)).toBeInTheDocument();
  });

  it('shows the add character button when session exists', () => {
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByTitle('Add Character')).toBeInTheDocument();
  });

  it('opens AddCharacterModal when add button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Add Character'));
    expect(screen.getByRole('heading', { name: /add esper/i })).toBeInTheDocument();
  });

  it('switches to Lineups tab when Lineups button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /lineups/i }));
    expect(screen.getByText(/no lineups configured/i)).toBeInTheDocument();
  });

  it('shows parties in Lineups tab when they exist', () => {
    const session = createMockSession();
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      parties: [makeParty('p1', 'Alpha Team'), makeParty('p2', 'Beta Team')],
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /lineups/i }));
    expect(screen.getByText('Alpha Team')).toBeInTheDocument();
    expect(screen.getByText('Beta Team')).toBeInTheDocument();
  });

  it('shows SavingToast when pendingSaveCount > 0', () => {
    const session = createMockSession();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      pendingSaveCount: 2,
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders the page title', () => {
    renderWithProviders(<N2ePage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /neverness to everness/i })).toBeInTheDocument();
  });

  it('passes the typed search term to getFilteredRoster', () => {
    const session = createMockSession();
    const chars = [makeChar('baicang', 'Baicang')];
    const getFilteredRoster = vi.fn().mockReturnValue(chars);
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster,
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), {
      target: { value: 'Jade' },
    });
    expect(getFilteredRoster).toHaveBeenCalledWith('Jade', expect.any(String), expect.any(Array));
  });

  it('Roster tab button has active class by default', () => {
    renderWithProviders(<N2ePage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('button', { name: /roster/i })).toHaveClass('active');
    expect(screen.getByRole('button', { name: /lineups/i })).not.toHaveClass('active');
  });

  it('Lineups tab button gets active class when clicked', () => {
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /lineups/i }));
    expect(screen.getByRole('button', { name: /lineups/i })).toHaveClass('active');
    expect(screen.getByRole('button', { name: /roster/i })).not.toHaveClass('active');
  });

  it('does not show search or sort controls when no characters are tracked', () => {
    const session = createMockSession();
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.queryByPlaceholderText(/search by name/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/sorted/i)).not.toBeInTheDocument();
  });

  it('shows search and sort controls when characters are tracked', () => {
    const session = createMockSession();
    const chars = [makeChar('baicang', 'Baicang')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByPlaceholderText(/search by name/i)).toBeInTheDocument();
    expect(screen.getByTitle(/sorted alphabetically/i)).toBeInTheDocument();
  });

  it('sort button has active class in default ALPHA mode', () => {
    const session = createMockSession();
    const chars = [makeChar('baicang', 'Baicang')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    const sortBtn = screen.getByTitle(/sorted alphabetically/i);
    expect(sortBtn).toHaveClass('active');
    expect(sortBtn).toHaveTextContent('AZ');
  });

  it('sort button shows Lv label after toggling to LEVEL', () => {
    const session = createMockSession();
    const chars = [makeChar('baicang', 'Baicang')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i));
    const sortBtn = screen.getByTitle(/sorted by level/i);
    expect(sortBtn).not.toHaveClass('active');
    expect(sortBtn).toHaveTextContent('Lv');
  });

  it('sort button reads Gear when sorted by cartridge score', () => {
    const chars = [makeChar('baicang', 'Baicang')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i));
    fireEvent.click(screen.getByTitle(/sorted by level/i));
    expect(screen.getByTitle(/^sorted by gear score/i)).toHaveTextContent('Gear');
  });

  it('closes AddCharacterModal after a character is added', async () => {
    const session = createMockSession();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      availableCharacters: [
        {
          id: 'baicang',
          sourceId: 'baicang',
          name: 'Baicang',
          rarity: 'S',
          esperType: 'Incantation',
          arcType: 'Burst',
          roles: ['DPS'],
          imageUrl: '/assets/neverness-to-everness/characters/baicang.webp',
        },
      ],
      addCharacter: vi.fn().mockResolvedValue(undefined),
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Add Character'));
    expect(screen.getByRole('heading', { name: /add esper/i })).toBeInTheDocument();
    fireEvent.click(screen.getByText('Baicang'));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add esper/i })).not.toBeInTheDocument();
    });
  });

  it('switches back to roster after visiting Lineups tab', () => {
    const session = createMockSession();
    const chars = [makeChar('baicang', 'Baicang')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /lineups/i }));
    expect(screen.getByText(/no lineups configured/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /roster/i }));
    expect(screen.getByText('Baicang')).toBeInTheDocument();
  });

  // --- Projection stability: order holds mid-edit, re-sorts on ✓ commit ---
  it('LEVEL sort does not reorder mid-edit, reorders on commit', () => {
    const session = createMockSession();
    const live = {
      current: [
        { ...makeChar('jade', 'Jade'), level: 10 },
        { ...makeChar('baicang', 'Baicang'), level: 20 },
      ],
    };
    // Identity must stay stable across rerenders (new identity = refresh-all)
    const filter = vi.fn((term: string, sortBy: string, entities?: N2ETrackedCharacter[]) => {
      let list = entities ?? live.current;
      if (term.trim()) list = list.filter((c) => c.name.includes(term));
      return [...list].sort(
        sortBy === 'LEVEL' ? (a, b) => b.level - a.level : (a, b) => a.name.localeCompare(b.name),
      );
    });
    const mock = () =>
      vi.mocked(useCharacters).mockReturnValue({
        ...defaultCharactersHook,
        trackedCharacters: live.current,
        getFilteredRoster: filter,
      });
    mock();
    const { rerender, container } = renderWithProviders(
      <N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i)); // LEVEL sort
    const names = () =>
      [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    expect(names()).toEqual(['Baicang', 'Jade']);

    fireEvent.click(screen.getAllByTitle('Edit')[1]); // Jade's card
    live.current = [
      { ...makeChar('jade', 'Jade'), level: 60 },
      { ...makeChar('baicang', 'Baicang'), level: 20 },
    ];
    mock();
    rerender(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(names()).toEqual(['Baicang', 'Jade']); // order held mid-edit

    fireEvent.click(screen.getByTitle('Done editing'));
    expect(names()).toEqual(['Jade', 'Baicang']); // released: re-sorted
  });

  it('favorite toggle releases immediately (completed intent)', () => {
    const session = createMockSession();
    const toggleFavoriteCharacter = vi.fn();
    const chars = [makeChar('jade', 'Jade')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
      toggleFavoriteCharacter,
    });
    renderWithProviders(<N2ePage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Favorite Character'));
    expect(toggleFavoriteCharacter).toHaveBeenCalledWith('jade', true);
  });
});

describe('N2ePage error surfaces and party load wiring', () => {
  const partiesHook = defaultPartiesHook;

  it('roster Retry retries both the roster and the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
      retryLoad,
    });
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, retryLoad: retryParties });
    renderWithProviders(
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
    expect(retryParties).toHaveBeenCalledTimes(1);
  });

  it('renders the roster error in the error box, not the empty box', () => {
    vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, isLoadError: true });
    renderWithProviders(
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByRole('alert')).toHaveClass('error-state');
    expect(document.querySelector('.empty-state')).toBeNull();
  });

  it('parties tab reflects the party hook load state, not the roster load state', () => {
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, isInitialLoad: true });
    renderWithProviders(
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /lineups/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading your lineups…');
    expect(screen.queryByText(/no lineups configured yet/i)).not.toBeInTheDocument();
  });

  it('parties tab Retry retries only the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, retryLoad });
    vi.mocked(useParties).mockReturnValue({
      ...partiesHook,
      isLoadError: true,
      retryLoad: retryParties,
    });
    renderWithProviders(
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /lineups/i }));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your lineups.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryParties).toHaveBeenCalledTimes(1);
    expect(retryLoad).not.toHaveBeenCalled();
  });
});

describe('N2ePage Priority view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists a tiered party member with open gaps and opens it in the roster', async () => {
    const entity = makeChar('priority-entity', 'Priority Entity');
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [entity],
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
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    // Third tab, after the roster and the party tab.
    const tabs = [...document.querySelectorAll('.view-btn')].map((b) => b.textContent);
    expect(tabs).toEqual(['Roster', 'Lineups', 'Priority']);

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
    const entity = makeChar('priority-entity', 'Priority Entity');
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [entity],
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
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief while the parties are loading', () => {
    const entity = makeChar('priority-entity', 'Priority Entity');
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [entity],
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
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief when the parties failed to load', () => {
    const entity = makeChar('priority-entity', 'Priority Entity');
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [entity],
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
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens the Priority view from the Grind Brief', () => {
    const entity = makeChar('priority-entity', 'Priority Entity');
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [entity],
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
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'All priorities' }));
    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('opens the Priority view from a ?view=priority link', () => {
    const entity = makeChar('priority-entity', 'Priority Entity');
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [entity],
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
      <N2ePage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
      { route: '/?view=priority' },
    );

    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });
});
