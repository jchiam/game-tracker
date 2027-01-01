import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FRESH } from '@/lib/freshness';
import { mockMatchMedia } from '@/test/mocks/matchMedia';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { HsrPage } from '@/pages/honkai-star-rail/HsrPage';
import { renderWithProviders, createMockSession } from '@/test/utils';
import type { HsrTrackedCharacter, Party } from '@/types';

vi.mock('@/hooks/honkai-star-rail/useCharacters', () => ({
  useCharacters: vi.fn(),
  emptyRelic: { setId: null, mainStat: null, subStats: [] },
}));

vi.mock('@/hooks/honkai-star-rail/useParties', () => ({
  useParties: vi.fn(),
}));

import { useCharacters } from '@/hooks/honkai-star-rail/useCharacters';
import { useParties } from '@/hooks/honkai-star-rail/useParties';

const emptyPrefs: HsrTrackedCharacter['buildPreferences'] = {
  mainStats: { body: [], feet: [], sphere: [], rope: [] },
  subStats: [],
};

function makeChar(id: string, name: string): HsrTrackedCharacter {
  return {
    id,
    name,
    element: 'Thunder',
    path: 'Nihility',
    imageUrl: `/assets/${id}.webp`,
    isFavorited: false,
    level: 60,
    tracesAttained: false,
    useAltPortrait: false,
    lightConeId: null,
    lightConeLevel: 1,
    eidolon: 0,
    lightConeSuperimposition: 1,
    lightConePreferences: [],
    relics: { head: null, hands: null, body: null, feet: null, sphere: null, rope: null },
    buildPreferences: emptyPrefs,
  };
}

function makeParty(id: string, name: string): Party {
  return {
    id,
    profileId: 'user-1',
    name,
    notes: null,
    members: [],
    createdAt: new Date().toISOString(),
  };
}

const defaultCharactersHook = {
  removedCharacters: [],
  availableCharacters: [],
  availableRelicSets: [],
  trackedCharacters: [],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  freshness: FRESH,
  pendingSaveCount: 0,
  addCharacter: vi.fn(),
  removeCharacter: vi.fn(),
  updateCharacterLevel: vi.fn(),
  updateEidolon: vi.fn(),
  toggleCharacterTraces: vi.fn(),
  toggleFavoriteCharacter: vi.fn(),
  updateUseAltPortrait: vi.fn(),
  updateLightCone: vi.fn(),
  updateLightConeLevel: vi.fn(),
  updateLightConeSuperimposition: vi.fn(),
  updateLightConePreferences: vi.fn(),
  saveRelicData: vi.fn(),
  removeRelicData: vi.fn(),
  saveBuildPreferences: vi.fn(),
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

describe('HsrPage', () => {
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    const sortBtn = container.querySelector('.sort-btn')!;
    const initial = sortBtn.getAttribute('title')!;
    expect(initial).toMatch(/^sorted by gear score/i);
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.queryByText(/loading your roster/i)).not.toBeInTheDocument();
    expect(document.querySelector('.freshness-bar')).toHaveTextContent('Refreshing…');
    expect(document.querySelector('.roster-toolbar')).toHaveAttribute('inert');
  });

  it('shows sign-in check while auth is loading', () => {
    renderWithProviders(<HsrPage session={null} isAuthLoading={true} onSignIn={vi.fn()} />);
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
  });

  it('shows AuthGate when there is no session', () => {
    renderWithProviders(<HsrPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument();
  });

  it('shows roster loading state during initial load with session', () => {
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isInitialLoad: true,
    });
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/loading your roster/i)).toBeInTheDocument();
  });

  it('shows load error state when isLoadError is true', () => {
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
    });
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/couldn.t load your roster/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('disables the add character button when isLoadError is true', () => {
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
    });
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByTitle('Add Character')).toBeDisabled();
  });

  it('roster Retry retries both the roster and the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      isLoadError: true,
      retryLoad,
    });
    vi.mocked(useParties).mockReturnValue({ ...defaultPartiesHook, retryLoad: retryParties });
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
    expect(retryParties).toHaveBeenCalledTimes(1);
  });

  it('renders the roster error in the error box, not the empty box', () => {
    vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, isLoadError: true });
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveClass('error-state');
    expect(document.querySelector('.empty-state')).toBeNull();
  });

  it('parties tab reflects the party hook load state, not the roster load state', () => {
    vi.mocked(useParties).mockReturnValue({ ...defaultPartiesHook, isInitialLoad: true });
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading your parties…');
    expect(screen.queryByText(/no parties configured yet/i)).not.toBeInTheDocument();
  });

  it('parties tab Retry retries only the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, retryLoad });
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      isLoadError: true,
      retryLoad: retryParties,
    });
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your parties.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryParties).toHaveBeenCalledTimes(1);
    expect(retryLoad).not.toHaveBeenCalled();
  });

  it('Priority tab Retry reloads both the roster and the parties', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({ ...defaultCharactersHook, retryLoad });
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      isLoadError: true,
      retryLoad: retryParties,
    });
    renderWithProviders(
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Priority' }));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your priorities.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryParties).toHaveBeenCalledTimes(1);
    expect(retryLoad).toHaveBeenCalledTimes(1);
  });

  it('shows empty state when no characters are tracked', () => {
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/no characters tracked yet/i)).toBeInTheDocument();
  });

  it('renders character cards when characters are tracked', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron'), makeChar('blade', 'Blade')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText('Acheron')).toBeInTheDocument();
    expect(screen.getByText('Blade')).toBeInTheDocument();
  });

  it('shows "no characters match your search" when search filters all out', () => {
    const session = createMockSession();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: [makeChar('acheron', 'Acheron')],
      getFilteredRoster: vi.fn().mockReturnValue([]), // search filters all out
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByText(/no characters match your search/i)).toBeInTheDocument();
  });

  it('shows the add character button when session exists', () => {
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByTitle('Add Character')).toBeInTheDocument();
  });

  it('opens AddCharacterModal when add button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Add Character'));
    expect(screen.getByRole('heading', { name: /add character/i })).toBeInTheDocument();
  });

  it('switches to Parties tab when Parties button is clicked', () => {
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    // PartiesTab is now visible (shows empty parties state)
    expect(screen.getByText(/no parties configured/i)).toBeInTheDocument();
  });

  it('shows parties in the Parties tab when they exist', () => {
    const session = createMockSession();
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      parties: [makeParty('p1', 'Alpha Team'), makeParty('p2', 'Beta Team')],
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByText('Alpha Team')).toBeInTheDocument();
    expect(screen.getByText('Beta Team')).toBeInTheDocument();
  });

  it('party avatars use the alternate portrait when the tracked form is toggled', () => {
    const session = createMockSession();
    const tbCatalog = {
      id: 'trailblazer_harmony',
      name: 'Trailblazer (Harmony)',
      element: 'Imaginary',
      path: 'Harmony',
      imageUrl: '/assets/trailblazer_harmony.webp',
      altImageUrl: '/assets/trailblazer_harmony_alt.webp',
    };
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      availableCharacters: [tbCatalog],
      trackedCharacters: [
        {
          ...makeChar('trailblazer_harmony', 'Trailblazer (Harmony)'),
          altImageUrl: tbCatalog.altImageUrl,
          useAltPortrait: true,
        },
      ],
    });
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      parties: [
        {
          ...makeParty('p1', 'TB Team'),
          members: [{ entityId: 'trailblazer_harmony', slotIndex: 0 }],
        },
      ],
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    // getMugshotUrl may prefix the CDN endpoint — assert on the resolved file path
    expect(screen.getByAltText('Trailblazer (Harmony)').getAttribute('src')).toContain(
      'trailblazer_harmony_alt.webp',
    );
  });

  it('shows SavingToast when pendingSaveCount > 0', () => {
    const session = createMockSession();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      pendingSaveCount: 2,
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders the page title', () => {
    renderWithProviders(<HsrPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /honkai star rail tracker/i })).toBeInTheDocument();
  });

  // --- Search input wiring ---

  it('passes the typed search term to getFilteredRoster', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    const getFilteredRoster = vi.fn().mockReturnValue(chars);
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster,
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/search by name, element, or path/i), {
      target: { value: 'Blade' },
    });
    expect(getFilteredRoster).toHaveBeenCalledWith(
      'Blade',
      expect.any(String),
      expect.any(Function),
      expect.any(Array),
    );
  });

  // --- Relic editor modal integration ---

  it('opens RelicEditorModal when a relic slot on a character card is clicked', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle(/^Head/));
    expect(screen.getByRole('heading', { name: /relics — acheron/i })).toBeInTheDocument();
  });

  // --- Tab active classes ---

  it('Roster tab button has active class by default', () => {
    renderWithProviders(<HsrPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('button', { name: /roster/i })).toHaveClass('active');
    expect(screen.getByRole('button', { name: /parties/i })).not.toHaveClass('active');
  });

  it('Parties tab button gets active class when clicked', () => {
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByRole('button', { name: /parties/i })).toHaveClass('active');
    expect(screen.getByRole('button', { name: /roster/i })).not.toHaveClass('active');
  });

  // --- Search / sort controls visibility ---

  it('does not show search or sort controls when no characters are tracked', () => {
    const session = createMockSession();
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.queryByPlaceholderText(/search by name/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/sorted by gear score/i)).not.toBeInTheDocument();
  });

  it('shows search and sort controls when characters are tracked', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    const { container } = renderWithProviders(
      <HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByPlaceholderText(/search by name/i)).toBeInTheDocument();
    expect(screen.getByTitle(/sorted by gear score/i)).toBeInTheDocument();
    // HSR declares no filter chips — the shared layout renders no filter bar or Filters button
    expect(container.querySelector('.filter-bar')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Filters/ })).toBeNull();
    expect(container.querySelector('.filter-row')).toBeNull();
  });

  // --- Sort button toggle ---

  it('sort button has active class and Gear label in default SCORE mode', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    const sortBtn = screen.getByTitle(/sorted by gear score/i);
    expect(sortBtn).toHaveClass('active');
    expect(sortBtn).toHaveTextContent('Gear');
  });

  it('sort button loses active class and shows AZ label after toggling to ALPHA', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle(/sorted by gear score/i));
    const sortBtn = screen.getByTitle(/sorted alphabetically/i);
    expect(sortBtn).not.toHaveClass('active');
    expect(sortBtn).toHaveTextContent('AZ');
  });

  it('passes ALPHA to getFilteredRoster after toggling sort', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    const getFilteredRoster = vi.fn().mockReturnValue(chars);
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster,
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle(/sorted by gear score/i));
    expect(getFilteredRoster).toHaveBeenCalledWith(
      '',
      'ALPHA',
      expect.any(Function),
      expect.any(Array),
    );
  });

  // --- AddCharacterModal: adding closes the modal ---

  it('closes AddCharacterModal after a character is added', async () => {
    const session = createMockSession();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      availableCharacters: [
        {
          id: 'acheron',
          name: 'Acheron',
          element: 'Thunder',
          path: 'Nihility',
          imageUrl: '/acheron.webp',
        },
      ],
      addCharacter: vi.fn().mockResolvedValue(undefined),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Add Character'));
    expect(screen.getByRole('heading', { name: /add character/i })).toBeInTheDocument();
    fireEvent.click(screen.getByText('Acheron'));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /add character/i })).not.toBeInTheDocument();
    });
  });

  it('tags a removed character "Restores build" in the add picker', () => {
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      availableCharacters: [
        {
          id: 'acheron',
          name: 'Acheron',
          element: 'Thunder',
          path: 'Nihility',
          imageUrl: '/a.webp',
        },
        { id: 'seele', name: 'Seele', element: 'Quantum', path: 'The Hunt', imageUrl: '/s.webp' },
      ],
      removedCharacters: [makeChar('acheron', 'Acheron')],
    });
    renderWithProviders(
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Add Character'));

    const tags = screen.getAllByText('Restores build');
    expect(tags).toHaveLength(1);
    expect(tags[0].closest('.modal-list-item')).toHaveTextContent('Acheron');
  });

  // --- RelicEditorModal: close button dismisses the modal ---

  it('closes RelicEditorModal when the close button is clicked', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle(/^Head/));
    expect(screen.getByRole('heading', { name: /relics — acheron/i })).toBeInTheDocument();
    fireEvent.click(document.querySelector('.close-btn')!);
    expect(screen.queryByRole('heading', { name: /relics — acheron/i })).not.toBeInTheDocument();
  });

  // --- Compact roster: card sheet + stacked equipment editor ---

  it('opens the relic editor above the card sheet, and Escape closes only the editor', () => {
    const media = mockMatchMedia(true);
    try {
      const session = createMockSession();
      const chars = [makeChar('acheron', 'Acheron')];
      vi.mocked(useCharacters).mockReturnValue({
        ...defaultCharactersHook,
        trackedCharacters: chars,
        getFilteredRoster: vi.fn().mockReturnValue(chars),
      });
      renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
      fireEvent.click(screen.getByRole('button', { name: /^Acheron, Level/ }));
      const sheet = screen.getByRole('dialog', { name: 'Acheron' });
      fireEvent.click(screen.getByTitle(/^Head/));
      const editor = screen
        .getByRole('heading', { name: /relics — acheron/i })
        .closest('.modal-overlay')!;
      // DOM order is paint order at equal z-index: the editor follows the sheet.
      expect(sheet.closest('.modal-overlay')!.compareDocumentPosition(editor)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('heading', { name: /relics — acheron/i })).not.toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Acheron' })).toBeInTheDocument();
    } finally {
      media.restore();
    }
  });

  // --- LightConeEditorModal integration ---

  it('opens the Light Cone dialog from the card and wires edits to updateLightConePreferences', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    const updateLightConePreferences = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
      updateLightConePreferences,
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: /edit preferences/i }));
    expect(screen.getByText('Light Cones — Acheron')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '+ Add Light Cone' }));
    expect(updateLightConePreferences).toHaveBeenCalledWith('acheron', [expect.any(String)]);
  });

  it('closes the Light Cone dialog via its Done button', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: /edit preferences/i }));
    expect(screen.getByText('Light Cones — Acheron')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('Light Cones — Acheron')).not.toBeInTheDocument();
  });

  // --- Tab toggle round-trip ---

  it('switches back to the character roster after visiting the Parties tab', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByText(/no parties configured/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /roster/i }));
    expect(screen.getByText('Acheron')).toBeInTheDocument();
  });

  // --- Projection stability: order holds mid-edit, re-sorts on ✓ commit ---
  it('SCORE sort does not reorder mid-edit, reorders on commit', () => {
    const session = createMockSession();
    const live = {
      current: [
        { ...makeChar('acheron', 'Acheron'), level: 10 },
        { ...makeChar('blade', 'Blade'), level: 20 },
      ],
    };
    // Stands in for the SCORE comparator — only basis-vs-live ordering is under
    // test, so level doubles as the score. Identity must stay stable across
    // rerenders (a new identity is the refresh-all signal).
    const filter = vi.fn(
      (term: string, _sortBy: string, _scoreFor: unknown, entities?: HsrTrackedCharacter[]) => {
        let list = entities ?? live.current;
        if (term.trim()) list = list.filter((c) => c.name.includes(term));
        return [...list].sort((a, b) => b.level - a.level);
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
      <HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    const names = () =>
      [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    expect(names()).toEqual(['Blade', 'Acheron']);

    fireEvent.click(screen.getAllByTitle('Edit')[1]); // Acheron's card
    live.current = [
      { ...makeChar('acheron', 'Acheron'), level: 50 },
      { ...makeChar('blade', 'Blade'), level: 20 },
    ];
    mock();
    rerender(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(names()).toEqual(['Blade', 'Acheron']); // order held mid-edit

    fireEvent.click(screen.getByTitle('Done editing'));
    expect(names()).toEqual(['Acheron', 'Blade']); // released: re-sorted
  });

  it('favorite toggle releases immediately (completed intent)', () => {
    const session = createMockSession();
    const toggleFavoriteCharacter = vi.fn();
    const chars = [makeChar('acheron', 'Acheron')];
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
      toggleFavoriteCharacter,
    });
    renderWithProviders(<HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Favorite Character'));
    expect(toggleFavoriteCharacter).toHaveBeenCalledWith('acheron', true);
  });

  it('wires relic save, remove, and build-preference edits from the relic modal', () => {
    const session = createMockSession();
    const chars = [makeChar('acheron', 'Acheron')];
    const saveRelicData = vi.fn();
    const removeRelicData = vi.fn();
    const saveBuildPreferences = vi.fn();
    vi.mocked(useCharacters).mockReturnValue({
      ...defaultCharactersHook,
      trackedCharacters: chars,
      getFilteredRoster: vi.fn().mockReturnValue(chars),
      availableRelicSets: [
        { id: '101', name: 'Musketeer', icon: '/101.webp' },
        { id: '301', name: 'Space Station', icon: '/301.webp' },
      ],
      saveRelicData,
      removeRelicData,
      saveBuildPreferences,
    });
    const { container } = renderWithProviders(
      <HsrPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/^Head/));

    const headSet = container.querySelector('select[name="relic-head-set"]')!;
    fireEvent.change(headSet, { target: { value: '101' } });
    expect(saveRelicData).toHaveBeenCalledWith(
      { charId: 'acheron', slot: 'head' },
      expect.objectContaining({ setId: '101' }),
    );
    fireEvent.change(headSet, { target: { value: '' } });
    expect(removeRelicData).toHaveBeenCalledWith({ charId: 'acheron', slot: 'head' });

    fireEvent.click(screen.getByRole('button', { name: /preferences/i }));
    fireEvent.change(container.querySelector('select[name="pref-relic-set"]')!, {
      target: { value: '101' },
    });
    expect(saveBuildPreferences).toHaveBeenCalledWith(
      'acheron',
      expect.objectContaining({ relicSetId: '101' }),
    );
  });
});

describe('HsrPage Priority view', () => {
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
      <HsrPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
      { route: '/?view=priority' },
    );

    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });
});
