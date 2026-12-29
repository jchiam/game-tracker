import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FRESH } from '@/lib/freshness';
import { screen, fireEvent, act, waitFor } from '@testing-library/react';
import { P5xPage } from './P5xPage';
import { renderWithProviders, createMockSession } from '@/test/utils';
import type { P5xTrackedThief, Party } from '@/types';
import { calculateRevelationScore } from '@/utils/revelationScoring';
import {
  applyEditor,
  applyFilters,
  cancelEditor,
  editorChip,
  filterEditor,
  filtersButton,
  isFilterEditorOpen,
  openFilters,
  toggleDraft,
} from '@/test/filters';

vi.mock('@/hooks/persona-5-phantom-x/useThieves', () => ({
  useThieves: vi.fn(),
}));

vi.mock('@/hooks/persona-5-phantom-x/useParties', () => ({
  useParties: vi.fn(),
}));

vi.mock('@/lib/imagekit', () => ({
  getMugshotUrl: (path: string) => path,
  getAvatarUrl: (path: string) => path,
  getItemIconUrl: (path: string) => path,
}));

import { useThieves } from '@/hooks/persona-5-phantom-x/useThieves';
import { useParties } from '@/hooks/persona-5-phantom-x/useParties';

function makeThief(id: string, name: string): P5xTrackedThief {
  return {
    id,
    name,
    codename: name,
    personaName: 'Carmen',
    rarity: 5,
    role: 'Multi-target',
    element: 'Fire',
    imageUrl: `/assets/persona-5-phantom-x/thieves/${id}.webp`,
    hasMindscapeCore: false,
    dbId: `db-${id}`,
    isFavorited: false,
    level: 45,
    awareness: 3,
    skillProgress: 0,
    mindscapeProgress: 0,
    mindscapeCoreProgress: 0,
    weaponRarity: 2,
    weaponLevel: 1,
    weaponForge: 0,
    revelations: { sun: null, moon: null, star: null, sky: null, space: null },
    revelationPreferences: {
      heavensSetId: null,
      spaceSetId: null,
      mainStats: { moon: [], star: [], sky: [] },
      subStats: [],
      comments: '',
    },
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

const defaultThievesHook = {
  removedThieves: [],
  availableThieves: [],
  trackedThieves: [] as P5xTrackedThief[],
  isInitialLoad: false,
  isLoadError: false,
  retryLoad: vi.fn(),
  freshness: FRESH,
  pendingSaveCount: 0,
  addThief: vi.fn(),
  removeThief: vi.fn(),
  updateLevel: vi.fn(),
  updateAwareness: vi.fn(),
  updateSkillProgress: vi.fn(),
  toggleFavorite: vi.fn(),
  updateMindscapeProgress: vi.fn(),
  updateMindscapeCoreProgress: vi.fn(),
  updateWeaponRarity: vi.fn(),
  updateWeaponLevel: vi.fn(),
  updateWeaponForge: vi.fn(),
  updateRevelationSlot: vi.fn(),
  updateRevelationPreferences: vi.fn(),
  getFilteredRoster: vi.fn().mockReturnValue([]),
} as any;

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

describe('P5xPage', () => {
  beforeEach(() => {
    vi.mocked(useThieves).mockReturnValue(defaultThievesHook);
    vi.mocked(useParties).mockReturnValue(defaultPartiesHook);
  });

  it('offers a completion sort last, highest first within favorites', () => {
    const roster = [
      { ...makeThief('low', 'Low'), level: 10 },
      { ...makeThief('high', 'High'), level: 50 },
      { ...makeThief('fav', 'Fav'), level: 5, isFavorited: true },
    ];
    const getFilteredRoster = vi.fn().mockReturnValue(roster);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: roster,
      getFilteredRoster,
    });
    const { container } = renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      freshness: { status: 'cached', updatedAt: Date.now() - 60_000 },
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.queryByText(/loading your roster/i)).not.toBeInTheDocument();
    expect(document.querySelector('.freshness-bar')).toHaveTextContent('Refreshing…');
    expect(document.querySelector('.roster-toolbar')).toHaveAttribute('inert');
  });

  it('shows sign-in check while auth is loading', () => {
    renderWithProviders(<P5xPage session={null} isAuthLoading={true} onSignIn={vi.fn()} />);
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
  });

  it('shows AuthGate when there is no session', () => {
    renderWithProviders(<P5xPage session={null} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument();
  });

  it('shows roster loading state during initial load with session', () => {
    vi.mocked(useThieves).mockReturnValue({ ...defaultThievesHook, isInitialLoad: true });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/loading your roster/i)).toBeInTheDocument();
  });

  it('shows load error state when isLoadError is true', () => {
    vi.mocked(useThieves).mockReturnValue({ ...defaultThievesHook, isLoadError: true });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/couldn.t load your roster/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('renders tracked thief cards from the filtered roster', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki'), makeThief('lufel', 'Lufel')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue(thieves),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();
    expect(screen.getByText('Lufel')).toBeInTheDocument();
  });

  it('shows the empty message when nothing is tracked', () => {
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByText(/no phantom thieves tracked yet/i)).toBeInTheDocument();
  });

  it('switches to the Parties view', () => {
    vi.mocked(useParties).mockReturnValue({
      ...defaultPartiesHook,
      parties: [makeParty('p1', 'Party Alpha')],
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Parties' }));
    expect(screen.getByText('Your Parties')).toBeInTheDocument();
    expect(screen.getByText('Party Alpha')).toBeInTheDocument();
  });

  it('opens the add modal from the add button', () => {
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Add Phantom Thief'));
    expect(screen.getByRole('heading', { name: /add phantom thief/i })).toBeInTheDocument();
  });

  it('renders the rose-gated filter chip', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue(thieves),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    openFilters();
    expect(editorChip('Rose-gated')).toBeInTheDocument();
  });

  it('sort button reads Gear when sorted by revelation score', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue(thieves),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i));
    fireEvent.click(screen.getByTitle(/sorted by level/i));
    expect(screen.getByTitle(/^sorted by gear score/i)).toHaveTextContent('Gear');
  });

  it('chip composes with search and LEVEL sort, and deactivating restores the roster', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue(thieves);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Sub-5★');
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i)); // → LEVEL
    fireEvent.change(screen.getByPlaceholderText(/search by name/i), { target: { value: 'fire' } });
    const [term, sortBy, predicate] = mockGetFiltered.mock.calls.at(-1)!;
    expect(term).toBe('fire');
    expect(sortBy).toBe('LEVEL');
    expect(
      (predicate as (t: P5xTrackedThief) => boolean)({ ...makeThief('a', 'A'), weaponRarity: 3 }),
    ).toBe(true);
    expect(
      (predicate as (t: P5xTrackedThief) => boolean)({ ...makeThief('b', 'B'), weaponRarity: 5 }),
    ).toBe(false);

    // Deactivate: search and sort survive, predicate is gone
    applyFilters('Sub-5★');
    expect(mockGetFiltered).toHaveBeenLastCalledWith('fire', 'LEVEL', undefined, expect.any(Array));
    openFilters();
    expect(editorChip('Sub-5★')).toHaveAttribute('aria-pressed', 'false');
  });

  it('activating filter chip calls getFilteredRoster with predicate', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue(thieves);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Rose-gated');
    const lastCall = mockGetFiltered.mock.calls[mockGetFiltered.mock.calls.length - 1];
    expect(lastCall[2]).toBeInstanceOf(Function);
  });

  it('shows contextual empty message when filter active with no matches', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue([]);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Rose-gated');
    expect(screen.getByText(/no rose-gated thieves found/i)).toBeInTheDocument();
  });

  it('shows weapon-specific empty message when only the weapon filter is active', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue([]),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Sub-5★');
    expect(screen.getByText(/no thieves with a sub-5★ weapon/i)).toBeInTheDocument();
  });

  it('renders the Sub-5★ weapon filter chip', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue(thieves),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    openFilters();
    expect(editorChip('Sub-5★')).toBeInTheDocument();
  });

  it('weapon filter predicate keeps sub-5★ weapons and drops 5★', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue(thieves);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Sub-5★');
    const predicate = mockGetFiltered.mock.calls.at(-1)![2] as (t: P5xTrackedThief) => boolean;
    expect(predicate({ ...makeThief('a', 'A'), weaponRarity: 4 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), weaponRarity: 2 })).toBe(true);
    expect(predicate({ ...makeThief('c', 'C'), weaponRarity: 5 })).toBe(false);
  });

  it('both chips active compose as logical AND', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue(thieves);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Rose-gated', 'Sub-5★');
    const predicate = mockGetFiltered.mock.calls.at(-1)![2] as (t: P5xTrackedThief) => boolean;
    // rose-gated (skillProgress === 1) AND weapon < 5
    expect(predicate({ ...makeThief('a', 'A'), skillProgress: 1, weaponRarity: 3 })).toBe(true);
    // weak weapon but not rose-gated → excluded
    expect(predicate({ ...makeThief('b', 'B'), skillProgress: 0, weaponRarity: 3 })).toBe(false);
    // rose-gated but 5★ weapon → excluded
    expect(predicate({ ...makeThief('c', 'C'), skillProgress: 1, weaponRarity: 5 })).toBe(false);
  });

  // --- Mindscape / Revelations / Skills / weapon-level chips ---

  const fullRevelations = {
    sun: { setId: 'power', mainStat: null, subStats: [] },
    moon: { setId: 'power', mainStat: null, subStats: [] },
    star: { setId: 'power', mainStat: null, subStats: [] },
    sky: { setId: 'power', mainStat: null, subStats: [] },
    space: { setId: 'meditation', mainStat: null, subStats: [] },
  };

  it('wires a Core stage pick on the card to the hook updater', () => {
    const thieves = [{ ...makeThief('ann-takamaki', 'Ann Takamaki'), hasMindscapeCore: true }];
    const updateMindscapeCoreProgress = vi.fn();
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue(thieves),
      updateMindscapeCoreProgress,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Edit'));
    fireEvent.click(screen.getByRole('button', { name: 'Increase Level Cap 1' }));
    expect(updateMindscapeCoreProgress).toHaveBeenCalledWith('ann-takamaki', 2);
  });

  it('renders five facet rows in card-summary order with their chips', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue(thieves),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    openFilters();
    const editor = filterEditor();
    const rows = [...editor.querySelectorAll('.filter-facet')];
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual([
      'Weapon',
      'Mindscape',
      'Core',
      'Revelations',
      'Skills',
    ]);
    expect(rows.every((r) => r.getAttribute('role') === 'group')).toBe(true);
    expect(rows.map((r) => r.querySelector('.filter-facet-label')?.textContent)).toEqual([
      'Weapon',
      'Mindscape',
      'Core',
      'Revelations',
      'Skills',
    ]);
    expect(
      rows.map((r) => [...r.querySelectorAll('.filter-chip')].map((b) => b.textContent)),
    ).toEqual([
      ['Sub-5★', 'Under Lv 80'],
      ['No Outer', 'Inner pending', 'Venus-gated'],
      ['Not activated', 'Unfinished'],
      ['Open slots', 'No build'],
      ['Under Lv 8', 'Rose-gated'],
    ]);
    // Joined pill only on the one-mode facets
    expect(rows.map((r) => r.querySelector('.filter-facet-chips')?.className)).toEqual([
      'filter-facet-chips mode-any',
      'filter-facet-chips mode-one',
      'filter-facet-chips mode-one',
      'filter-facet-chips mode-any',
      'filter-facet-chips mode-one',
    ]);
    expect(editor.querySelectorAll('.filter-chip[aria-pressed="false"]')).toHaveLength(11);
  });

  it('No Outer predicate keeps thieves without Outer Mindscape and drops every later stage', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue(thieves);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('No Outer');
    const predicate = mockGetFiltered.mock.calls.at(-1)![2] as (t: P5xTrackedThief) => boolean;
    expect(predicate({ ...makeThief('a', 'A'), mindscapeProgress: 0 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), mindscapeProgress: 1 })).toBe(false);
    expect(predicate({ ...makeThief('c', 'C'), mindscapeProgress: 2 })).toBe(false);
    expect(predicate({ ...makeThief('d', 'D'), mindscapeProgress: 3 })).toBe(false);
  });

  it('Open slots predicate keeps open slots, treats a set-less card as empty, drops a full loadout', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue(thieves);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Open slots');
    const predicate = mockGetFiltered.mock.calls.at(-1)![2] as (t: P5xTrackedThief) => boolean;
    expect(predicate(makeThief('a', 'A'))).toBe(true); // no cards
    expect(
      predicate({
        ...makeThief('b', 'B'),
        revelations: { ...fullRevelations, space: null },
      }),
    ).toBe(true); // four cards
    expect(
      predicate({
        ...makeThief('c', 'C'),
        revelations: {
          ...fullRevelations,
          space: { setId: null, mainStat: 'attack', subStats: [] },
        },
      }),
    ).toBe(true); // five entries, one without a set
    expect(predicate({ ...makeThief('d', 'D'), revelations: fullRevelations })).toBe(false);
  });

  it('shows each new chip’s own empty copy when it is the only active chip', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue([]),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('No Outer');
    expect(screen.getByText('No thieves without Outer Mindscape.')).toBeInTheDocument();
    applyFilters('No Outer', 'Open slots');
    expect(screen.getByText('No thieves with open revelation slots.')).toBeInTheDocument();
  });

  it('chips across groups compose as AND and share the generic empty copy', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    const mockGetFiltered = vi.fn().mockReturnValue([]);
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: mockGetFiltered,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Rose-gated', 'Sub-5★', 'No Outer', 'Open slots');
    expect(screen.getByText('No thieves match the active filters.')).toBeInTheDocument();
    const predicate = mockGetFiltered.mock.calls.at(-1)![2] as (t: P5xTrackedThief) => boolean;
    const passing = { ...makeThief('a', 'A'), skillProgress: 1, weaponRarity: 3 };
    expect(predicate(passing)).toBe(true);
    expect(predicate({ ...passing, mindscapeProgress: 1 })).toBe(false);
    expect(predicate({ ...passing, revelations: fullRevelations })).toBe(false);
    expect(predicate({ ...passing, weaponRarity: 5 })).toBe(false);
    expect(predicate({ ...passing, skillProgress: 2 })).toBe(false);
  });

  function renderChips(getFilteredRoster = vi.fn().mockReturnValue([])) {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster,
    });
    return renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
  }
  const lastPredicate = (mock: ReturnType<typeof vi.fn>) =>
    mock.mock.calls.at(-1)![2] as (t: P5xTrackedThief) => boolean;

  it('Under Lv 80 predicate keeps weapons below Lv 80 regardless of rarity', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    applyFilters('Under Lv 80');
    const predicate = lastPredicate(mock);
    expect(predicate({ ...makeThief('a', 'A'), weaponRarity: 5, weaponLevel: 79 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), weaponRarity: 2, weaponLevel: 80 })).toBe(false);
    expect(screen.getByText('No thieves with a weapon below Lv 80.')).toBeInTheDocument();
  });

  it('Inner pending predicate keeps only thieves stuck at Outer', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    applyFilters('Inner pending');
    const predicate = lastPredicate(mock);
    expect(predicate({ ...makeThief('a', 'A'), mindscapeProgress: 0 })).toBe(false);
    expect(predicate({ ...makeThief('b', 'B'), mindscapeProgress: 1 })).toBe(true);
    expect(predicate({ ...makeThief('c', 'C'), mindscapeProgress: 2 })).toBe(false);
    expect(predicate({ ...makeThief('d', 'D'), mindscapeProgress: 3 })).toBe(false);
    expect(screen.getByText('No thieves with Outer done and Inner pending.')).toBeInTheDocument();
  });

  it('Venus-gated predicate keeps only thieves waiting on the Venus Gem', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    applyFilters('Venus-gated');
    const predicate = lastPredicate(mock);
    expect(
      [0, 1, 2, 3].map((n) => predicate({ ...makeThief('a', 'A'), mindscapeProgress: n })),
    ).toEqual([false, false, true, false]);
    expect(screen.getByText('No Venus-gated thieves found.')).toBeInTheDocument();
  });

  it('gate chips lead with their item icons in the editor and the summary pill', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    openFilters();
    const icon = (el: HTMLElement) => el.querySelector('img.filter-chip-icon');
    expect(icon(editorChip('Venus-gated'))).toHaveAttribute(
      'src',
      '/assets/persona-5-phantom-x/items/venus-gem.webp',
    );
    expect(icon(editorChip('Rose-gated'))).toHaveAttribute(
      'src',
      '/assets/persona-5-phantom-x/items/everlasting-incense.webp',
    );
    expect(icon(editorChip('Rose-gated'))).toHaveAttribute('alt', '');
    expect(icon(editorChip('No Outer'))).toBeNull();
    expect(editorChip('Rose-gated')).toHaveAttribute(
      'title',
      'Show only thieves waiting on Everlasting Incense',
    );
    cancelEditor();

    applyFilters('Rose-gated');
    const pill = screen.getByRole('button', { name: 'Remove filter Skills · Rose-gated' });
    expect(icon(pill)).toHaveAttribute(
      'src',
      '/assets/persona-5-phantom-x/items/everlasting-incense.webp',
    );
  });

  it('Not activated keeps only eligible thieves at stage 0', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    applyFilters('Not activated');
    const predicate = lastPredicate(mock);
    const eligible = { ...makeThief('a', 'A'), hasMindscapeCore: true };
    expect(predicate({ ...eligible, mindscapeCoreProgress: 0 })).toBe(true);
    expect(predicate({ ...eligible, mindscapeCoreProgress: 1 })).toBe(false);
    expect(predicate({ ...makeThief('b', 'B'), hasMindscapeCore: false })).toBe(false);
    expect(
      screen.getByText('No eligible thieves without Mindscape Core activated.'),
    ).toBeInTheDocument();
  });

  it('Unfinished keeps eligible thieves at stages 1–4; ineligible thieves never match', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    applyFilters('Unfinished');
    const predicate = lastPredicate(mock);
    const eligible = { ...makeThief('a', 'A'), hasMindscapeCore: true };
    expect(
      [0, 1, 2, 3, 4, 5].map((n) => predicate({ ...eligible, mindscapeCoreProgress: n })),
    ).toEqual([false, true, true, true, true, false]);
    expect(
      predicate({ ...makeThief('b', 'B'), hasMindscapeCore: false, mindscapeCoreProgress: 2 }),
    ).toBe(false);
    expect(screen.getByText('No thieves with Mindscape Core unfinished.')).toBeInTheDocument();
  });

  it('Core chips are mutually exclusive', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    openFilters();
    toggleDraft('Not activated', 'Unfinished');
    expect(editorChip('Not activated')).toHaveAttribute('aria-pressed', 'false');
    expect(editorChip('Unfinished')).toHaveAttribute('aria-pressed', 'true');
    applyEditor();
    const predicate = lastPredicate(mock);
    expect(
      predicate({ ...makeThief('a', 'A'), hasMindscapeCore: true, mindscapeCoreProgress: 2 }),
    ).toBe(true);
  });

  it('No build predicate matches the scorer insufficient-data sentinel', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    applyFilters('No build');
    const predicate = lastPredicate(mock);
    const bare = makeThief('a', 'A');
    expect(predicate(bare)).toBe(true); // no prefs, no cards
    const noPrefsWithCards = { ...makeThief('b', 'B'), revelations: fullRevelations };
    expect(predicate(noPrefsWithCards)).toBe(true);
    expect(calculateRevelationScore(noPrefsWithCards)).toBe(-1);
    const withHeavens = {
      ...makeThief('c', 'C'),
      revelationPreferences: { ...bare.revelationPreferences, heavensSetId: 'power' },
    };
    expect(predicate(withHeavens)).toBe(false);
    const withSub = {
      ...makeThief('d', 'D'),
      revelationPreferences: {
        ...bare.revelationPreferences,
        subStats: [{ stat: 'attack', operator: null, orderIndex: 0 }],
      },
    };
    expect(predicate(withSub)).toBe(false);
    expect(screen.getByText('No thieves without a revelation Target Build.')).toBeInTheDocument();
  });

  it('Under Lv 8 predicate keeps only thieves who have not started skills', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    applyFilters('Under Lv 8');
    const predicate = lastPredicate(mock);
    expect(predicate({ ...makeThief('a', 'A'), skillProgress: 0 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), skillProgress: 1 })).toBe(false);
    expect(predicate({ ...makeThief('c', 'C'), skillProgress: 2 })).toBe(false);
    expect(screen.getByText('No thieves with skills below Lv8.')).toBeInTheDocument();
  });

  it('Mindscape chips are mutually exclusive: a sibling click swaps, a repeat click clears', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    openFilters();
    toggleDraft('No Outer');
    expect(editorChip('No Outer')).toHaveAttribute('aria-pressed', 'true');
    toggleDraft('Venus-gated');
    expect(editorChip('No Outer')).toHaveAttribute('aria-pressed', 'false');
    expect(editorChip('Inner pending')).toHaveAttribute('aria-pressed', 'false');
    expect(editorChip('Venus-gated')).toHaveAttribute('aria-pressed', 'true');
    toggleDraft('Inner pending');
    expect(editorChip('Venus-gated')).toHaveAttribute('aria-pressed', 'false');
    expect(editorChip('Inner pending')).toHaveAttribute('aria-pressed', 'true');
    applyEditor();
    const predicate = lastPredicate(mock);
    expect(predicate({ ...makeThief('a', 'A'), mindscapeProgress: 1 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), mindscapeProgress: 0 })).toBe(false);
    openFilters();
    toggleDraft('Inner pending');
    expect(editorChip('Inner pending')).toHaveAttribute('aria-pressed', 'false');
    applyEditor();
    expect(mock.mock.calls.at(-1)![2]).toBeUndefined();
  });

  it('Skills chips are mutually exclusive and compose with ungrouped chips', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    openFilters();
    toggleDraft('Rose-gated', 'Under Lv 8', 'Sub-5★');
    expect(editorChip('Rose-gated')).toHaveAttribute('aria-pressed', 'false');
    applyEditor();
    const predicate = lastPredicate(mock);
    expect(predicate({ ...makeThief('a', 'A'), skillProgress: 0, weaponRarity: 3 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), skillProgress: 1, weaponRarity: 3 })).toBe(false);
    expect(predicate({ ...makeThief('c', 'C'), skillProgress: 0, weaponRarity: 5 })).toBe(false);
    expect(screen.getByText('No thieves match the active filters.')).toBeInTheDocument();
  });

  // --- Filter bar + editor dialog (reference page for the layout contract) ---

  it('renders the summary bar with the Filters button and no matrix until opened', () => {
    const { container } = renderChips();
    expect(container.querySelector('.filter-bar')).not.toBeNull();
    const button = filtersButton();
    expect(button).toHaveClass('filter-chip', 'filter-open-btn');
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveTextContent(/^Filters$/);
    expect(document.querySelector('.filter-row')).toBeNull();
    expect(document.querySelector('.filter-facet')).toBeNull();
    expect(container.querySelector('.filter-open-count')).toBeNull();
    expect(container.querySelector('.filter-summary')).toBeNull();
    expect(container.querySelector('.filter-clear-btn')).toBeNull();
    expect(isFilterEditorOpen()).toBe(false);
  });

  it('opens the Filters dialog with the matrix and an N of N match footer', () => {
    const thieves = [makeThief('ann-takamaki', 'Ann Takamaki'), makeThief('lufel', 'Lufel')];
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: thieves,
      getFilteredRoster: vi.fn().mockReturnValue(thieves),
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    openFilters();
    expect(isFilterEditorOpen()).toBe(true);
    const editor = filterEditor();
    expect(editor).toHaveClass('filter-editor');
    expect(editor.querySelector('.filter-row')).not.toBeNull();
    expect(editor.querySelectorAll('.filter-facet')).toHaveLength(5);
    expect(editor.querySelector('.filter-editor-count')).toHaveTextContent('2 of 2 match');
  });

  it('draft toggles leave the roster and bar alone; Cancel and Escape discard', () => {
    const live = {
      current: [
        { ...makeThief('ann', 'Ann Takamaki'), weaponRarity: 3 },
        { ...makeThief('ren', 'Ren Amamiya'), weaponRarity: 5 },
      ],
    };
    mockRoster(live, projectionFilter(live));
    const { container } = renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    const names = () =>
      [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    const barUnchanged = () => {
      const bar = container.querySelector('.filter-bar')!;
      expect(bar.querySelector('.filter-summary')).toBeNull();
      expect(bar.querySelector('.filter-open-count')).toBeNull();
      expect(bar.querySelector('.filter-clear-btn')).toBeNull();
    };

    openFilters();
    toggleDraft('Sub-5★');
    expect(editorChip('Sub-5★')).toHaveAttribute('aria-pressed', 'true');
    // The footer previews the draft; the roster behind the dialog does not move
    expect(filterEditor().querySelector('.filter-editor-count')).toHaveTextContent('1 of 2 match');
    expect(names()).toEqual(['Ann Takamaki', 'Ren Amamiya']);
    barUnchanged();

    cancelEditor();
    expect(isFilterEditorOpen()).toBe(false);
    expect(names()).toEqual(['Ann Takamaki', 'Ren Amamiya']);
    barUnchanged();
    openFilters();
    expect(editorChip('Sub-5★')).toHaveAttribute('aria-pressed', 'false');

    toggleDraft('Sub-5★');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(isFilterEditorOpen()).toBe(false);
    expect(names()).toEqual(['Ann Takamaki', 'Ren Amamiya']);
    barUnchanged();
    openFilters();
    expect(editorChip('Sub-5★')).toHaveAttribute('aria-pressed', 'false');

    toggleDraft('Sub-5★');
    fireEvent.mouseDown(document.querySelector('.modal-overlay')!);
    expect(isFilterEditorOpen()).toBe(false);
    expect(names()).toEqual(['Ann Takamaki', 'Ren Amamiya']);
    barUnchanged();
  });

  it('Apply stays enabled for a draft that matches nothing and shows the no-match copy', () => {
    const live = {
      current: [
        { ...makeThief('ann', 'Ann Takamaki'), weaponRarity: 5 },
        { ...makeThief('ren', 'Ren Amamiya'), weaponRarity: 5 },
      ],
    };
    mockRoster(live, projectionFilter(live));
    const { container } = renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    openFilters();
    toggleDraft('Sub-5★');
    expect(filterEditor().querySelector('.filter-editor-count')).toHaveTextContent('0 of 2 match');
    const apply = screen.getByRole('button', { name: 'Apply' });
    expect(apply).toBeEnabled();

    applyEditor();
    expect(isFilterEditorOpen()).toBe(false);
    expect(container.querySelectorAll('.game-card-name')).toHaveLength(0);
    expect(screen.getByText('No thieves with a sub-5★ weapon.')).toBeInTheDocument();
  });

  it('two chips applied in the any-mode Weapon facet show two facet-labelled pills', () => {
    const { container } = renderChips();
    applyFilters(['Weapon', 'Sub-5★'], ['Weapon', 'Under Lv 80']);
    expect(isFilterEditorOpen()).toBe(false);
    const pills = [...container.querySelectorAll('.filter-chip.active.filter-summary')];
    expect(pills.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Remove filter Weapon · Sub-5★',
      'Remove filter Weapon · Under Lv 80',
    ]);
    expect(container.querySelector('.filter-open-count')).toHaveTextContent('2');
    expect(filtersButton()).toHaveTextContent('Filters2');
  });

  it('removing a pill clears only that chip and re-projects without opening the dialog', () => {
    const mock = vi.fn().mockReturnValue([]);
    const { container } = renderChips(mock);
    applyFilters('No Outer', 'Sub-5★');
    expect(
      [...container.querySelectorAll('.filter-summary')].map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Remove filter Weapon · Sub-5★', 'Remove filter Mindscape · No Outer']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Mindscape · No Outer' }));
    expect(isFilterEditorOpen()).toBe(false);
    expect(container.querySelectorAll('.filter-summary')).toHaveLength(1);
    expect(container.querySelector('.filter-open-count')).toHaveTextContent('1');
    const predicate = lastPredicate(mock);
    expect(predicate({ ...makeThief('a', 'A'), weaponRarity: 3, mindscapeProgress: 2 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), weaponRarity: 5, mindscapeProgress: 0 })).toBe(
      false,
    );

    openFilters();
    expect(editorChip('No Outer')).toHaveAttribute('aria-pressed', 'false');
    expect(editorChip('Sub-5★')).toHaveAttribute('aria-pressed', 'true');
  });

  it('Clear empties the bar: no pills, no Clear button, no count', () => {
    const mock = vi.fn().mockReturnValue([]);
    const { container } = renderChips(mock);
    applyFilters('No Outer', 'Sub-5★');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(isFilterEditorOpen()).toBe(false);
    expect(container.querySelector('.filter-summary')).toBeNull();
    expect(container.querySelector('.filter-clear-btn')).toBeNull();
    expect(container.querySelector('.filter-open-count')).toBeNull();
    expect(filtersButton()).toHaveTextContent(/^Filters$/);
    expect(mock.mock.calls.at(-1)![2]).toBeUndefined();
  });

  it('Weapon chips toggle independently (any facet) and AND together', () => {
    const mock = vi.fn().mockReturnValue([]);
    renderChips(mock);
    openFilters();
    toggleDraft('Sub-5★', 'Under Lv 80');
    expect(editorChip('Sub-5★')).toHaveAttribute('aria-pressed', 'true');
    expect(editorChip('Under Lv 80')).toHaveAttribute('aria-pressed', 'true');
    applyEditor();
    const predicate = lastPredicate(mock);
    expect(predicate({ ...makeThief('a', 'A'), weaponRarity: 4, weaponLevel: 50 })).toBe(true);
    expect(predicate({ ...makeThief('b', 'B'), weaponRarity: 5, weaponLevel: 50 })).toBe(false);
    expect(predicate({ ...makeThief('c', 'C'), weaponRarity: 4, weaponLevel: 80 })).toBe(false);
  });

  // --- Projection stability (deferred eviction / reorder) ---

  /** Filter honouring predicate, entities override, and LEVEL sort. */
  function projectionFilter(live: { current: P5xTrackedThief[] }) {
    return vi.fn(
      (
        term: string,
        sortBy: string,
        predicate?: (t: P5xTrackedThief) => boolean,
        entities?: P5xTrackedThief[],
      ) => {
        let list = entities ?? live.current;
        if (predicate) list = list.filter(predicate);
        if (term.trim()) list = list.filter((t) => t.name.includes(term));
        return [...list].sort(
          sortBy === 'LEVEL' ? (a, b) => b.level - a.level : (a, b) => a.name.localeCompare(b.name),
        );
      },
    );
  }

  /** Keep getFilteredRoster identity stable across rerenders — a new identity is the chip-toggle signal. */
  function mockRoster(
    live: { current: P5xTrackedThief[] },
    filter: ReturnType<typeof projectionFilter>,
  ) {
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: live.current,
      getFilteredRoster: filter,
    });
  }

  it('holds a card that stops matching the rose gate until edit commit', () => {
    const session = createMockSession();
    const live = { current: [{ ...makeThief('ann', 'Ann Takamaki'), skillProgress: 1 }] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Rose-gated');
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();

    // "Complete the gated skill": live data stops matching mid-edit
    fireEvent.click(screen.getByTitle('Edit'));
    live.current = [{ ...makeThief('ann', 'Ann Takamaki'), skillProgress: 2 }];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();
    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Skills · Rose-gated/)).toBeInTheDocument();

    // ✓ commit releases via the exit animation (fallback timer in jsdom)
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByTitle('Done editing'));
      expect(container.querySelector('.game-card.is-exiting')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.queryByText('Ann Takamaki')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('LEVEL sort does not reorder mid-edit, reorders on commit', () => {
    const session = createMockSession();
    const live = {
      current: [
        { ...makeThief('ann', 'Ann Takamaki'), level: 10 },
        { ...makeThief('ren', 'Ren Amamiya'), level: 20 },
      ],
    };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle(/sorted alphabetically/i)); // LEVEL sort
    const names = () =>
      [...container.querySelectorAll('.game-card-name')].map((n) => n.textContent);
    expect(names()).toEqual(['Ren Amamiya', 'Ann Takamaki']);

    fireEvent.click(screen.getAllByTitle('Edit')[1]); // Ann's card
    live.current = [
      { ...makeThief('ann', 'Ann Takamaki'), level: 60 },
      { ...makeThief('ren', 'Ren Amamiya'), level: 20 },
    ];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(names()).toEqual(['Ren Amamiya', 'Ann Takamaki']); // order held

    fireEvent.click(screen.getByTitle('Done editing'));
    expect(names()).toEqual(['Ann Takamaki', 'Ren Amamiya']); // released: re-sorted
  });

  it('holds a card that stops matching the weapon gate with the ⚔ ghost tag', () => {
    const session = createMockSession();
    const live = { current: [{ ...makeThief('ann', 'Ann Takamaki'), weaponRarity: 4 }] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Sub-5★');
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();

    // "Upgrade to a 5★ weapon" mid-edit: live data stops matching
    fireEvent.click(screen.getByTitle('Edit'));
    live.current = [{ ...makeThief('ann', 'Ann Takamaki'), weaponRarity: 5 }];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Weapon · Sub-5★/)).toBeInTheDocument();
  });

  it('a held card survives opening and cancelling the filter editor', () => {
    const session = createMockSession();
    const live = { current: [makeThief('ann', 'Ann Takamaki')] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('No Outer');
    fireEvent.click(screen.getByTitle('Edit'));
    live.current = [{ ...makeThief('ann', 'Ann Takamaki'), mindscapeProgress: 1 }];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    expect(container.querySelector('.game-card.is-held')).not.toBeNull();

    openFilters();
    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    cancelEditor();
    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Mindscape · No Outer/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Remove filter Mindscape · No Outer' }),
    ).toBeInTheDocument();
  });

  it('holds a card that completes Outer Mindscape with the Mindscape · No Outer ghost tag until edit commit', () => {
    const session = createMockSession();
    const live = { current: [makeThief('ann', 'Ann Takamaki')] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('No Outer');
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();

    // "Finish Outer" mid-edit: live data stops matching
    fireEvent.click(screen.getByTitle('Edit'));
    live.current = [{ ...makeThief('ann', 'Ann Takamaki'), mindscapeProgress: 1 }];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Mindscape · No Outer/)).toBeInTheDocument();

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByTitle('Done editing'));
      expect(container.querySelector('.game-card.is-exiting')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.queryByText('Ann Takamaki')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('holds a card that fills its fifth slot with the Revelations · Open slots ghost tag until the editor closes', () => {
    const session = createMockSession();
    const live: { current: P5xTrackedThief[] } = {
      current: [
        { ...makeThief('ann', 'Ann Takamaki'), revelations: { ...fullRevelations, space: null } },
      ],
    };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Open slots');
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();

    // Open the editor, then "equip the fifth card": live data stops matching
    fireEvent.click(screen.getByTitle('Space'));
    live.current = [{ ...makeThief('ann', 'Ann Takamaki'), revelations: fullRevelations }];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Revelations · Open slots/)).toBeInTheDocument();

    // Editor close is the release point — the card plays its exit animation
    vi.useFakeTimers();
    try {
      fireEvent.click(document.querySelector('.close-btn')!);
      expect(container.querySelector('.game-card.is-exiting')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.queryByText('Ann Takamaki')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('holds a card that reaches the Venus gate with the Mindscape · Inner pending ghost tag until edit commit', () => {
    const session = createMockSession();
    const live = { current: [{ ...makeThief('ann', 'Ann Takamaki'), mindscapeProgress: 1 }] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Inner pending');
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Edit'));
    live.current = [{ ...makeThief('ann', 'Ann Takamaki'), mindscapeProgress: 2 }];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Mindscape · Inner pending/)).toBeInTheDocument();

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByTitle('Done editing'));
      expect(container.querySelector('.game-card.is-exiting')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.queryByText('Ann Takamaki')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('holds a card that spends the Venus Gem with the Mindscape · Venus-gated ghost tag until edit commit', () => {
    const session = createMockSession();
    const live = { current: [{ ...makeThief('ann', 'Ann Takamaki'), mindscapeProgress: 2 }] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('Venus-gated');
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Edit'));
    live.current = [{ ...makeThief('ann', 'Ann Takamaki'), mindscapeProgress: 3 }];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Mindscape · Venus-gated/)).toBeInTheDocument();

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByTitle('Done editing'));
      expect(container.querySelector('.game-card.is-exiting')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.queryByText('Ann Takamaki')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('holds a card that gains a Target Build with the Revelations · No build ghost tag until the editor closes', () => {
    const session = createMockSession();
    const live: { current: P5xTrackedThief[] } = { current: [makeThief('ann', 'Ann Takamaki')] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    const { rerender, container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    applyFilters('No build');
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();

    // Open the editor, then "save a Heavens set": live data stops matching
    fireEvent.click(screen.getByTitle('Space'));
    const base = makeThief('ann', 'Ann Takamaki');
    live.current = [
      {
        ...base,
        revelationPreferences: { ...base.revelationPreferences, heavensSetId: 'power' },
      },
    ];
    mockRoster(live, filter);
    rerender(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);

    expect(container.querySelector('.game-card.is-held')).not.toBeNull();
    expect(screen.getByText(/no longer matches Revelations · No build/)).toBeInTheDocument();

    vi.useFakeTimers();
    try {
      fireEvent.click(document.querySelector('.close-btn')!);
      expect(container.querySelector('.game-card.is-exiting')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(screen.queryByText('Ann Takamaki')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('favorite toggle releases immediately (completed intent)', () => {
    const session = createMockSession();
    const toggleFavorite = vi.fn();
    const live = { current: [makeThief('ann', 'Ann Takamaki')] };
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: live.current,
      getFilteredRoster: projectionFilter(live),
      toggleFavorite,
    });
    renderWithProviders(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Favorite Phantom Thief'));
    expect(toggleFavorite).toHaveBeenCalledWith('ann', true);
  });

  it('opens the revelation editor from a slot and closing it releases the card', () => {
    const session = createMockSession();
    const live = { current: [makeThief('ann', 'Ann Takamaki')] };
    const filter = projectionFilter(live);
    mockRoster(live, filter);
    renderWithProviders(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Sun'));
    expect(screen.getByText('Revelations — Ann Takamaki')).toBeInTheDocument();
    fireEvent.click(document.querySelector('.close-btn')!);
    expect(screen.queryByText('Revelations — Ann Takamaki')).not.toBeInTheDocument();
    // Modal close is a release point — the card stays a normal member
    expect(screen.getByText('Ann Takamaki')).toBeInTheDocument();
  });

  it('wires revelation slot and preference edits from the revelation modal', () => {
    const session = createMockSession();
    const updateRevelationSlot = vi.fn();
    const updateRevelationPreferences = vi.fn();
    const live = { current: [makeThief('ann', 'Ann Takamaki')] };
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: live.current,
      getFilteredRoster: projectionFilter(live),
      updateRevelationSlot,
      updateRevelationPreferences,
    });
    const { container } = renderWithProviders(
      <P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByTitle('Sun'));

    const setSelect = container.querySelector('select[name="rev-sun-set"]') as HTMLSelectElement;
    const firstSet = setSelect.options[1].value;
    fireEvent.change(setSelect, { target: { value: firstSet } });
    expect(updateRevelationSlot).toHaveBeenCalledWith(
      'ann',
      'sun',
      expect.objectContaining({ setId: firstSet }),
    );

    fireEvent.click(screen.getByRole('button', { name: /preferences/i }));
    const spaceSelect = container.querySelector(
      'select[name="rev-pref-space"]',
    ) as HTMLSelectElement;
    const firstSpace = spaceSelect.options[1].value;
    fireEvent.change(spaceSelect, { target: { value: firstSpace } });
    expect(updateRevelationPreferences).toHaveBeenCalledWith(
      'ann',
      expect.objectContaining({ spaceSetId: firstSpace }),
    );
  });

  it('closes the add modal after a thief is added', () => {
    const session = createMockSession();
    const addThief = vi.fn();
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      availableThieves: [
        {
          id: 'ann-takamaki',
          name: 'Ann Takamaki',
          codename: 'Panther',
          personaName: 'Carmen',
          rarity: 5,
          role: 'Multi-target',
          element: 'Fire',
          imageUrl: '/ann.webp',
        },
      ],
      addThief,
    });
    renderWithProviders(<P5xPage session={session} isAuthLoading={false} onSignIn={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Add Phantom Thief'));
    fireEvent.click(screen.getByText('Ann Takamaki'));
    expect(addThief).toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: /add phantom thief/i })).not.toBeInTheDocument();
  });
});

describe('P5xPage error surfaces and party load wiring', () => {
  const partiesHook = defaultPartiesHook;

  it('roster Retry retries both the roster and the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useThieves).mockReturnValue({ ...defaultThievesHook, isLoadError: true, retryLoad });
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, retryLoad: retryParties });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retryLoad).toHaveBeenCalledTimes(1);
    expect(retryParties).toHaveBeenCalledTimes(1);
  });

  it('renders the roster error in the error box, not the empty box', () => {
    vi.mocked(useThieves).mockReturnValue({ ...defaultThievesHook, isLoadError: true });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    expect(screen.getByRole('alert')).toHaveClass('error-state');
    expect(document.querySelector('.empty-state')).toBeNull();
  });

  it('parties tab reflects the party hook load state, not the roster load state', () => {
    vi.mocked(useParties).mockReturnValue({ ...partiesHook, isInitialLoad: true });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading your parties…');
    expect(screen.queryByText(/no parties configured yet/i)).not.toBeInTheDocument();
  });

  it('parties tab Retry retries only the parties load', () => {
    const retryLoad = vi.fn();
    const retryParties = vi.fn();
    vi.mocked(useThieves).mockReturnValue({ ...defaultThievesHook, retryLoad });
    vi.mocked(useParties).mockReturnValue({
      ...partiesHook,
      isLoadError: true,
      retryLoad: retryParties,
    });
    renderWithProviders(
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /parties/i }));
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load your parties.");
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryParties).toHaveBeenCalledTimes(1);
    expect(retryLoad).not.toHaveBeenCalled();
  });
});

describe('P5xPage Priority view', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists a tiered party member with open gaps and opens it in the roster', async () => {
    const entity = makeThief('priority-entity', 'Priority Entity');
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: [entity],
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
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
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
    const entity = makeThief('priority-entity', 'Priority Entity');
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: [entity],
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
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief while the parties are loading', () => {
    const entity = makeThief('priority-entity', 'Priority Entity');
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: [entity],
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
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('shows no Grind Brief when the parties failed to load', () => {
    const entity = makeThief('priority-entity', 'Priority Entity');
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: [entity],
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
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    expect(document.querySelector('.game-card')).not.toBeNull();
    expect(document.querySelector('.grind-brief')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens the Priority view from the Grind Brief', () => {
    const entity = makeThief('priority-entity', 'Priority Entity');
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: [entity],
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
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'All priorities' }));
    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });

  it('opens the Priority view from a ?view=priority link', () => {
    const entity = makeThief('priority-entity', 'Priority Entity');
    vi.mocked(useThieves).mockReturnValue({
      ...defaultThievesHook,
      trackedThieves: [entity],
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
      <P5xPage session={createMockSession()} isAuthLoading={false} onSignIn={vi.fn()} />,
      { route: '/?view=priority' },
    );

    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
    expect(screen.getByRole('heading', { level: 2, name: 'S' })).toBeInTheDocument();
    expect(document.querySelector('.grind-brief')).toBeNull();
  });
});
