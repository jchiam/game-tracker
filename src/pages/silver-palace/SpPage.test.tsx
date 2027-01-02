import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FRESH } from '@/lib/freshness';

// A fixed Implement set catalog: the generated one is free to change under the tests.
vi.mock('@/data/silver-palace/implementSets', async () => ({
  ALL_SP_IMPLEMENT_SETS: (await import('@/test/spImplementSets')).SP_IMPLEMENT_SETS_FIXTURE,
}));
import { screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SpPage } from '@/pages/silver-palace/SpPage';
import { renderWithProviders, createMockSession } from '@/test/utils';
import { applyFilters } from '@/test/filters';
import type { Party, SpTrackedCharacter } from '@/types';

vi.mock('@/hooks/silver-palace/useCharacters', () => ({
  useCharacters: vi.fn(),
}));

vi.mock('@/hooks/silver-palace/useParties', () => ({
  useParties: vi.fn(),
}));

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: (path: string) => path,
  getAvatarUrl: (path: string) => path,
  getSpCharacterAvatarUrl: (path: string) => path,
  getSpImplementSetIconUrl: (path: string) => path,
}));

// A fixed Motive catalog: the generated one is free to change under the tests.
vi.mock('@/data/silver-palace/motives', () => ({
  ALL_SP_MOTIVES: [
    {
      id: 'aurora',
      name: 'Aurora',
      rarity: 5,
      identity: 'Hero',
      imageUrl: '/assets/silver-palace/motives/aurora.webp',
    },
    {
      id: 'bulwark',
      name: 'Bulwark',
      rarity: 5,
      identity: 'Guardian',
      imageUrl: '/assets/silver-palace/motives/bulwark.webp',
    },
  ],
}));

import { useCharacters } from '@/hooks/silver-palace/useCharacters';
import { useParties } from '@/hooks/silver-palace/useParties';

function makeCharacter(id: string, name: string): SpTrackedCharacter {
  return {
    id,
    name,
    rarity: 5,
    attribute: 'Fulmen',
    identity: 'Hero',
    combatStyle: null,
    imageUrl: `/assets/silver-palace/characters/${id}.webp`,
    variants: null,
    dbId: `db-${id}`,
    isFavorited: false,
    level: 45,
    psyche: 2,
    methodProgress: 0,
    avatarVariant: null,
    motiveId: null,
    motiveLevel: 1,
    motiveRank: 1,
    motivePreferences: [],
    implementHead: null,
    implementNeck: null,
    implementSecondary: null,
    implementAccessory: null,
    implementSetPreferences: [],
    implementComments: '',
  };
}

function makeDetective(avatarVariant: string | null): SpTrackedCharacter {
  return {
    ...makeCharacter('detective', 'Detective'),
    avatarVariant,
    variants: [
      {
        id: 'male',
        label: 'Male',
        imageUrl: '/assets/silver-palace/characters/detective--male.webp',
      },
      {
        id: 'female',
        label: 'Female',
        imageUrl: '/assets/silver-palace/characters/detective--female.webp',
      },
    ],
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

const defaultCharactersHook = {
  removedCharacters: [],
  availableCharacters: [],
  trackedCharacters: [] as SpTrackedCharacter[],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  freshness: FRESH,
  pendingSaveCount: 0,
  addCharacter: vi.fn(),
  removeCharacter: vi.fn(),
  updateLevel: vi.fn(),
  updatePsyche: vi.fn(),
  updateMethodProgress: vi.fn(),
  updateAvatarVariant: vi.fn(),
  toggleFavorite: vi.fn(),
  updateMotive: vi.fn(),
  updateMotivePreferences: vi.fn(),
  updateImplementSlot: vi.fn(),
  updateImplementSetPreferences: vi.fn(),
  updateImplementComments: vi.fn(),
  fillImplementSet: vi.fn(),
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

const renderPage = (session = createMockSession()) =>
  renderWithProviders(<SpPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

function mockRoster(characters: SpTrackedCharacter[], overrides = {}) {
  vi.mocked(useCharacters).mockReturnValue({
    ...defaultCharactersHook,
    trackedCharacters: characters,
    getFilteredRoster: vi.fn().mockReturnValue(characters),
    ...overrides,
  });
}

describe('SpPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useCharacters).mockReturnValue(defaultCharactersHook);
    vi.mocked(useParties).mockReturnValue(defaultPartiesHook);
  });

  it('offers a completion sort last, highest first within favorites', () => {
    const roster = [
      { ...makeCharacter('low', 'Low'), level: 10 },
      { ...makeCharacter('high', 'High'), level: 50 },
      { ...makeCharacter('fav', 'Fav'), level: 5, isFavorited: true },
    ];
    const getFilteredRoster = vi.fn().mockReturnValue(roster);
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: roster,
      getFilteredRoster,
    });
    const { container } = renderWithProviders(
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.queryByText(/loading your roster/i)).not.toBeInTheDocument();
    expect(document.querySelector('.freshness-bar')).toHaveTextContent('Refreshing…');
    expect(document.querySelector('.roster-toolbar')).toHaveAttribute('inert');
  });

  it('renders the page title', () => {
    renderWithProviders(<SpPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /silver palace/i })).toBeInTheDocument();
  });

  it('shows sign-in check while auth is loading', () => {
    renderWithProviders(<SpPage session={null} isAuthLoading={true} onSignIn={vi.fn()} />);
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
  });

  it('shows AuthGate when there is no session', () => {
    renderWithProviders(<SpPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument();
  });

  it('shows roster loading state during initial load with session', () => {
    vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, isInitialLoad: true });
    renderPage();
    expect(screen.getByText(/loading your roster/i)).toBeInTheDocument();
  });

  it('shows load error state and retries both data sets', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
      retryLoad,
    });
    vi.mocked(useParties).mockReturnValue({ ...defaultPartiesHook, retryLoad: retryParties });
    renderPage();
    expect(screen.getByText(/couldn.t load your roster/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveClass('error-state');
    expect(screen.getByTitle('Add Character')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
    expect(retryParties).toHaveBeenCalledTimes(1);
  });

  it('shows empty state when no characters are tracked', () => {
    renderPage();
    expect(screen.getByText(/no characters tracked yet/i)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/search by name/i)).not.toBeInTheDocument();
  });

  it('renders character cards when characters are tracked', () => {
    mockRoster([makeCharacter('rex', 'Rex'), makeCharacter('mira', 'Mira')]);
    renderPage();
    expect(screen.getByText('Rex')).toBeInTheDocument();
    expect(screen.getByText('Mira')).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Search by name, attribute, or identity...'),
    ).toBeInTheDocument();
  });

  it('shows "no characters match" when search filters all out', () => {
    mockRoster([makeCharacter('rex', 'Rex')], {
      getFilteredRoster: vi.fn().mockReturnValue([]),
    });
    renderPage();
    expect(screen.getByText(/no characters match your search/i)).toBeInTheDocument();
  });

  describe('Method-gated filter', () => {
    const gated = { ...makeCharacter('rex', 'Rex'), methodProgress: 1, level: 10 };
    const gatedToo = { ...makeCharacter('ada', 'Ada'), methodProgress: 1, level: 5 };
    const maxed = { ...makeCharacter('mira', 'Mira'), methodProgress: 2, level: 80 };
    const filtering = () =>
      vi.fn(
        (
          term: string,
          _sort: string,
          predicate?: (c: SpTrackedCharacter) => boolean,
          entities: SpTrackedCharacter[] = [],
        ) => entities.filter((c) => c.name.includes(term) && (!predicate || predicate(c))),
      );
    const names = () => [...document.querySelectorAll('.game-card-name')].map((n) => n.textContent);

    it('narrows the roster to gated characters and restores it', () => {
      mockRoster([gated, maxed], { getFilteredRoster: filtering() });
      renderPage();
      expect(names()).toEqual(['Rex', 'Mira']);
      applyFilters('Method-gated');
      expect(names()).toEqual(['Rex']);
      const pill = screen.getByRole('button', { name: 'Remove filter Method-gated' });
      expect(pill.querySelector('img')).toBeNull();
      fireEvent.click(pill);
      expect(names()).toEqual(['Rex', 'Mira']);
    });

    it('composes with search and the completion sort', () => {
      mockRoster([gatedToo, gated, maxed], { getFilteredRoster: filtering() });
      renderPage();
      applyFilters('Method-gated');
      fireEvent.click(screen.getByTitle(/sorted alphabetically/i));
      fireEvent.click(screen.getByTitle(/sorted by level/i));
      expect(screen.getByTitle(/sorted by completion/i)).toBeInTheDocument();
      expect(names()).toEqual(['Rex', 'Ada']);
      fireEvent.change(document.querySelector('.search-input')!, { target: { value: 'Ada' } });
      expect(names()).toEqual(['Ada']);
    });

    it('shows its own empty message when no character is gated', () => {
      mockRoster([maxed], { getFilteredRoster: filtering() });
      renderPage();
      applyFilters('Method-gated');
      expect(screen.getByText('No Method-gated characters found.')).toBeInTheDocument();
    });
  });

  it('sort button cycles AZ → Lv → % and back', () => {
    mockRoster([makeCharacter('rex', 'Rex')]);
    renderPage();
    const sortBtn = screen.getByTitle(/sorted alphabetically/i);
    expect(sortBtn).toHaveTextContent('AZ');
    fireEvent.click(sortBtn);
    expect(screen.getByTitle(/sorted by level/i)).toHaveTextContent('Lv');
    fireEvent.click(screen.getByTitle(/sorted by level/i));
    expect(screen.getByTitle(/sorted by completion/i)).toHaveTextContent('%');
    fireEvent.click(screen.getByTitle(/sorted by completion/i));
    expect(screen.getByTitle(/sorted alphabetically/i)).toHaveTextContent('AZ');
  });

  it('calls getFilteredRoster with the four-argument shape', () => {
    const getFilteredRoster = vi.fn().mockReturnValue([]);
    mockRoster([makeCharacter('rex', 'Rex')], { getFilteredRoster });
    renderPage();
    expect(getFilteredRoster).toHaveBeenCalledWith('', 'ALPHA', undefined, expect.any(Array));
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i));
    expect(getFilteredRoster).toHaveBeenLastCalledWith('', 'LEVEL', undefined, expect.any(Array));
  });

  it('wires card callbacks to the hook updaters', async () => {
    const user = userEvent.setup();
    mockRoster([makeCharacter('rex', 'Rex')]);
    renderPage();
    await user.click(document.querySelector('.favorite-btn') as HTMLButtonElement);
    expect(defaultCharactersHook.toggleFavorite).toHaveBeenCalledWith('rex', true);
    await user.click(screen.getByTitle('Edit'));
    fireEvent.change(document.querySelector('input[name="level-rex"]')!, {
      target: { value: '80' },
    });
    expect(defaultCharactersHook.updateLevel).toHaveBeenCalledWith('rex', 80);
    await user.click(screen.getByRole('button', { name: 'P6' }));
    expect(defaultCharactersHook.updatePsyche).toHaveBeenCalledWith('rex', 6);
    await user.click(screen.getByRole('button', { name: 'Lv9' }));
    expect(defaultCharactersHook.updateMethodProgress).toHaveBeenCalledWith('rex', 1);
    await user.selectOptions(
      document.querySelector('select[name="motive-rex"]') as HTMLSelectElement,
      'aurora',
    );
    expect(defaultCharactersHook.updateMotive).toHaveBeenCalledWith('rex', { motiveId: 'aurora' });
    await user.click(screen.getByRole('button', { name: 'R5' }));
    expect(defaultCharactersHook.updateMotive).toHaveBeenCalledWith('rex', { motiveRank: 5 });
    await user.click(screen.getByRole('button', { name: '+ Add Motive' }));
    expect(defaultCharactersHook.updateMotivePreferences).toHaveBeenCalledWith('rex', ['aurora']);
    await user.click(screen.getByTitle('Done editing'));
    await user.click(screen.getByTitle('Remove Character'));
    await user.click(screen.getByTitle('Confirm remove Character'));
    expect(defaultCharactersHook.removeCharacter).toHaveBeenCalledWith('rex', expect.any(Object));
  });

  it('wires the Avatar control to updateAvatarVariant', async () => {
    const user = userEvent.setup();
    mockRoster([makeDetective(null)]);
    renderPage();
    await user.click(screen.getByTitle('Edit'));
    await user.click(screen.getByRole('button', { name: 'Female' }));
    expect(defaultCharactersHook.updateAvatarVariant).toHaveBeenCalledWith('detective', 'female');
  });

  it('opens the Add Character modal, adds the picked character, and closes', async () => {
    const user = userEvent.setup();
    const available = [makeCharacter('rex', 'Rex')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      availableCharacters: available,
    });
    renderPage();
    await user.click(screen.getByTitle('Add Character'));
    expect(screen.getByRole('heading', { name: /add character/i })).toBeInTheDocument();
    await user.click(screen.getByText('Rex'));
    expect(defaultCharactersHook.addCharacter).toHaveBeenCalledWith(available[0]);
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add character/i })).not.toBeInTheDocument();
    });
  });

  it('shows SavingToast when pendingSaveCount > 0', () => {
    vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, pendingSaveCount: 2 });
    renderPage();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  // --- Projection stability: order holds mid-edit, re-sorts on ✓ commit ---
  it('LEVEL sort does not reorder mid-edit, reorders on commit', () => {
    const session = createMockSession();
    const live = {
      current: [
        { ...makeCharacter('rex', 'Rex'), level: 10 },
        { ...makeCharacter('mira', 'Mira'), level: 20 },
      ],
    };
    // Identity must stay stable across rerenders (new identity = refresh-all)
    const filter = vi.fn(
      (term: string, sortBy: string, _predicate: unknown, entities?: SpTrackedCharacter[]) => {
        let list = entities ?? live.current;
        if (term.trim()) list = list.filter((c) => c.name.includes(term));
        return [...list].sort(
          sortBy === 'LEVEL' ? (a, b) => b.level - a.level : (a, b) => a.name.localeCompare(b.name),
        );
      },
    );
    const mock = () =>
      vi.mocked(useCharacters).mockReturnValue({
        ...defaultCharactersHook,
        trackedCharacters: live.current,
        getFilteredRoster: filter,
      });
    mock();
    const { rerender, container } = renderWithProviders(
      <SpPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i)); // LEVEL sort
    const names = () =>
      [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    expect(names()).toEqual(['Mira', 'Rex']);

    fireEvent.click(screen.getAllByTitle('Edit')[1]); // Rex's card
    live.current = [
      { ...makeCharacter('rex', 'Rex'), level: 80 },
      { ...makeCharacter('mira', 'Mira'), level: 20 },
    ];
    mock();
    rerender(<SpPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(names()).toEqual(['Mira', 'Rex']); // order held mid-edit

    fireEvent.click(screen.getByTitle('Done editing'));
    expect(names()).toEqual(['Rex', 'Mira']); // released: re-sorted
  });

  describe('Implement editor', () => {
    const openOn = async (user: ReturnType<typeof userEvent.setup>, slot: string) => {
      await user.click(screen.getByTitle('Edit'));
      await user.click(document.querySelector(`.equip-slot-cell[data-slot="${slot}"]`)!);
    };

    it('opens on the clicked slot cell', async () => {
      const user = userEvent.setup();
      const spy = vi.fn();
      const original = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = spy;
      mockRoster([makeCharacter('rex', 'Rex')]);
      renderPage();
      await openOn(user, 'secondary');
      expect(screen.getByText('Implements — Rex')).toBeInTheDocument();
      expect((spy.mock.contexts[0] as HTMLElement).dataset.slot).toBe('secondary');
      Element.prototype.scrollIntoView = original;
    });

    it('routes a set change, Set Fill, preferences and comments to the hook', async () => {
      const user = userEvent.setup();
      mockRoster([
        { ...makeCharacter('rex', 'Rex'), implementSetPreferences: ['embers-and-flame'] },
      ]);
      renderPage();
      await openOn(user, 'neck');
      await user.selectOptions(
        document.querySelector('select[name="implement-neck-set"]') as HTMLSelectElement,
        'elitism',
      );
      expect(defaultCharactersHook.updateImplementSlot).toHaveBeenCalledWith(
        'rex',
        'neck',
        'elitism',
      );
      await user.click(screen.getByRole('button', { name: 'Embers and Flame ×4' }));
      expect(defaultCharactersHook.fillImplementSet).toHaveBeenCalledWith(
        'rex',
        'embers-and-flame',
      );
      await user.click(screen.getByRole('button', { name: 'Build Preferences' }));
      await user.click(screen.getByRole('button', { name: '+ Add Set' }));
      expect(defaultCharactersHook.updateImplementSetPreferences).toHaveBeenCalledWith(
        'rex',
        expect.arrayContaining(['embers-and-flame']),
      );
      fireEvent.change(document.querySelector('.implement-editor textarea')!, {
        target: { value: 'crit' },
      });
      expect(defaultCharactersHook.updateImplementComments).toHaveBeenCalledWith('rex', 'crit');
    });

    it('closes on Done', async () => {
      const user = userEvent.setup();
      mockRoster([makeCharacter('rex', 'Rex')]);
      renderPage();
      await openOn(user, 'head');
      await user.click(screen.getByRole('button', { name: 'Done' }));
      expect(screen.queryByText('Implements — Rex')).toBeNull();
    });
  });

  it('favorite toggle releases immediately (completed intent)', () => {
    const toggleFavorite = vi.fn();
    mockRoster([makeCharacter('rex', 'Rex')], { toggleFavorite });
    renderPage();
    fireEvent.click(screen.getByTitle('Favorite Character'));
    expect(toggleFavorite).toHaveBeenCalledWith('rex', true);
  });

  describe('Parties view', () => {
    const openParties = () => fireEvent.click(screen.getByRole('button', { name: /parties/i }));

    it('is the second view and renders parties', () => {
      vi.mocked(useParties).mockReturnValue({
        ...defaultPartiesHook,
        parties: [makeParty('p1', 'Case Closed')],
      });
      renderPage();
      expect(screen.getByRole('button', { name: /roster/i })).toHaveClass('active');
      openParties();
      expect(screen.getByRole('button', { name: /parties/i })).toHaveClass('active');
      expect(screen.getByText('Case Closed')).toBeInTheDocument();
    });

    it('shows the empty state when no parties exist', () => {
      renderPage();
      openParties();
      expect(screen.getByText(/no parties configured/i)).toBeInTheDocument();
    });

    it('switches back to the roster', () => {
      mockRoster([makeCharacter('rex', 'Rex')]);
      renderPage();
      openParties();
      fireEvent.click(screen.getByRole('button', { name: /roster/i }));
      expect(screen.getByText('Rex')).toBeInTheDocument();
    });

    it('reflects the party hook load state, not the roster load state', () => {
      vi.mocked(useParties).mockReturnValue({ ...defaultPartiesHook, isInitialLoad: true });
      renderPage();
      openParties();
      expect(screen.getByRole('status')).toHaveTextContent('Loading your parties…');
    });

    it('its Retry retries only the parties load', () => {
      const retryLoad = vi.fn();
      const retryParties = vi.fn();
      vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, retryLoad });
      vi.mocked(useParties).mockReturnValue({
        ...defaultPartiesHook,
        isLoadError: true,
        retryLoad: retryParties,
      });
      renderPage();
      openParties();
      expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your parties.");
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(retryParties).toHaveBeenCalledTimes(1);
      expect(retryLoad).not.toHaveBeenCalled();
    });

    it('shows a member with the Avatar Variant chosen on the roster', () => {
      const detective = makeDetective('female');
      vi.mocked(useCharacters).mockReturnValue({
        ...defaultCharactersHook,
        availableCharacters: [detective],
        trackedCharacters: [detective],
        getFilteredRoster: vi.fn().mockReturnValue([detective]),
      });
      vi.mocked(useParties).mockReturnValue({
        ...defaultPartiesHook,
        parties: [
          { ...makeParty('p1', 'Case Closed'), members: [{ entityId: 'detective', slotIndex: 0 }] },
        ],
      });
      renderPage();
      openParties();
      expect(screen.getByAltText('Detective')).toHaveAttribute(
        'src',
        '/assets/silver-palace/characters/detective--female.webp',
      );
      expect(document.querySelectorAll('.party-card .slot-avatar')).toHaveLength(4);
    });
  });
});

describe('SpPage Priority view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists a tiered party member with open gaps and opens it in the roster', async () => {
    const entity = makeCharacter('priority-entity', 'Priority Entity');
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
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
    const entity = makeCharacter('priority-entity', 'Priority Entity');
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
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief while the parties are loading', () => {
    const entity = makeCharacter('priority-entity', 'Priority Entity');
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
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief when the parties failed to load', () => {
    const entity = makeCharacter('priority-entity', 'Priority Entity');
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
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens the Priority view from the Grind Brief', () => {
    const entity = makeCharacter('priority-entity', 'Priority Entity');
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
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'All priorities' }));
    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('opens the Priority view from a ?view=priority link', () => {
    const entity = makeCharacter('priority-entity', 'Priority Entity');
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
      <SpPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
      { route: '/?view=priority' },
    );

    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });
});
