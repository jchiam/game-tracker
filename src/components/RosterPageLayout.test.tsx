import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCallback, useState, type ComponentProps } from 'react';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import { createMockSession } from '@/test/mocks/supabase';
import { mockMatchMedia } from '@/test/mocks/matchMedia';
import { useRosterView } from '@/hooks/useRosterView';
import { flagGap, levelGap } from '@/utils/buildPriority';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';

type LayoutProps = ComponentProps<typeof RosterPageLayout>;

function renderLayout(overrides: Partial<LayoutProps> = {}) {
  const props: LayoutProps = {
    title: 'Game',
    subtitle: 'Sub',
    secondViewLabel: 'Lineups',
    view: 'roster',
    onViewChange: vi.fn(),
    session: createMockSession(),
    isAuthLoading: false,
    isInitialLoad: false,
    isLoadError: false,
    onRetry: vi.fn(),
    onSignIn: vi.fn(),
    hasTracked: true,
    hasMatches: true,
    emptyMessage: 'Empty',
    noMatchMessage: 'No match',
    search: { value: '', placeholder: 'Search...', onChange: vi.fn() },
    sort: { active: true, label: 'AZ', title: 'Sorted', onToggle: vi.fn() },
    add: { title: 'Add Thing', onClick: vi.fn(), disabled: false },
    cardView: {
      entities: [{ id: 'x', name: 'X', isFavorited: false }],
      isCompact: false,
      cardProps: () => ({
        autoEdit: false,
        onEditCommit: vi.fn(),
        heldReason: null,
        isExiting: false,
        onExitEnd: vi.fn(),
        inSheet: false,
      }),
      openSheet: vi.fn(),
      sheetEntity: null,
      closeSheet: vi.fn(),
    },
    renderCard: (entity) => <div key={entity.id}>roster cards</div>,
    secondView: <div>second content</div>,
    pendingSaveCount: 0,
    ...overrides,
  };
  return { props, ...render(<RosterPageLayout {...props} />) };
}

const tabs = () => screen.getAllByRole('button').filter((b) => b.classList.contains('view-btn'));

describe('RosterPageLayout third view', () => {
  it('shows two tabs and no third-view content when no third view is passed', () => {
    renderLayout();
    expect(tabs().map((t) => t.textContent)).toEqual(['Roster', 'Lineups']);
    expect(screen.getByText('roster cards')).toBeInTheDocument();
  });

  it('renders the third tab after the second when label and content are given', () => {
    renderLayout({ thirdViewLabel: 'Priority', thirdView: <div>third content</div> });
    expect(tabs().map((t) => t.textContent)).toEqual(['Roster', 'Lineups', 'Priority']);
    expect(screen.queryByText('third content')).not.toBeInTheDocument();
  });

  it('omits the third tab when only the label is given', () => {
    renderLayout({ thirdViewLabel: 'Priority' });
    expect(tabs()).toHaveLength(2);
  });

  it('requests the third view when its tab is clicked', async () => {
    const { props } = renderLayout({ thirdViewLabel: 'Priority', thirdView: <div>third</div> });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Priority' }));
    expect(props.onViewChange).toHaveBeenCalledWith('third');
  });

  it('renders the third view in place of the grid and hides the roster controls', () => {
    renderLayout({
      view: 'third',
      thirdViewLabel: 'Priority',
      thirdView: <div>third content</div>,
    });
    expect(screen.getByText('third content')).toBeInTheDocument();
    expect(screen.queryByText('roster cards')).not.toBeInTheDocument();
    expect(screen.queryByText('second content')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Add Thing')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Priority' })).toHaveClass('active');
  });

  it('still renders the second view when it is active', () => {
    renderLayout({
      view: 'second',
      thirdViewLabel: 'Priority',
      thirdView: <div>third content</div>,
    });
    expect(screen.getByText('second content')).toBeInTheDocument();
    expect(screen.queryByText('third content')).not.toBeInTheDocument();
  });
});

describe('RosterPageLayout brief slot', () => {
  const brief = <div>grind brief</div>;
  const filters = (activeCount: number) =>
    ({
      accent: 'gold',
      activeCount,
      active: [],
      open: vi.fn(),
      clear: vi.fn(),
      editor: null,
    }) as unknown as LayoutProps['filters'];

  it('renders the brief above the roster cards on the settled roster view', () => {
    renderLayout({ brief });
    const strip = screen.getByText('grind brief');
    const cards = screen.getByText('roster cards');
    expect(strip.compareDocumentPosition(cards) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders no brief when none is passed', () => {
    renderLayout();
    expect(screen.queryByText('grind brief')).toBeNull();
    expect(screen.getByText('roster cards')).toBeInTheDocument();
  });

  it.each([
    ['on the second view', { view: 'second' }],
    ['on the third view', { view: 'third', thirdViewLabel: 'Priority', thirdView: <div>p</div> }],
    ['when signed out', { session: null }],
    ['while auth is resolving', { isAuthLoading: true }],
    ['while the roster is loading', { isInitialLoad: true }],
    ['when the roster failed to load', { isLoadError: true }],
    ['with nothing tracked', { hasTracked: false }],
    [
      'while a search term is set',
      { search: { value: 'kaf', placeholder: '', onChange: vi.fn() } },
    ],
    ['while a filter is active', { filters: filters(1) }],
  ] as [string, Partial<LayoutProps>][])('hides the brief %s', (_label, overrides) => {
    renderLayout({ brief, ...overrides });
    expect(screen.queryByText('grind brief')).toBeNull();
  });

  it('keeps the brief when filters exist but none is active', () => {
    renderLayout({ brief, filters: filters(0) });
    expect(screen.getByText('grind brief')).toBeInTheDocument();
  });

  it('brings the brief back when the search is cleared', () => {
    const { props, rerender } = renderLayout({
      brief,
      search: { value: 'kaf', placeholder: '', onChange: vi.fn() },
    });
    expect(screen.queryByText('grind brief')).toBeNull();
    rerender(<RosterPageLayout {...props} search={{ ...props.search, value: '' }} />);
    expect(screen.getByText('grind brief')).toBeInTheDocument();
  });
});

// --- Cards, tiles, and the card sheet (shared-compact-roster) -------------

interface Unit {
  id: string;
  name: string;
  isFavorited: boolean;
  level: number;
  traces: boolean;
}

const UNITS: Unit[] = [
  { id: 'a', name: 'Alpha', isFavorited: false, level: 80, traces: false },
  { id: 'b', name: 'Beta', isFavorited: false, level: 60, traces: true },
];

const TILE_CONFIG: PriorityViewConfig<Unit> = {
  rules: [
    levelGap('level', 'Lv', (u) => u.level, 80),
    flagGap('traces', 'Traces', (u) => u.traces),
  ],
  glance: { order: ['traces'], level: (u) => u.level },
  completion: [
    { id: 'level', label: 'Level', weight: 50, value: (u) => u.level / 80 },
    { id: 'traces', label: 'Traces', weight: 50, value: (u) => Number(u.traces) },
  ],
  resolveImage: (u) => `/faces/${u.id}.webp`,
  nouns: { partiesLower: 'parties', partiesTab: 'Parties' },
};

/** A page in miniature: the real view hook over a mutable roster, plus the layout. */
function Harness({
  withTiles = true,
  priority = false,
}: {
  withTiles?: boolean;
  priority?: boolean;
}) {
  const [units, setUnits] = useState(UNITS);
  const filterRoster = useCallback(
    (_t: string, _s: 'ALPHA', _p: unknown, entities?: Unit[]) => entities ?? units,
    [units],
  );
  const view = useRosterView<'ALPHA', Unit>({
    sortModes: [{ key: 'ALPHA', label: 'AZ', described: 'alphabetically' }],
    searchPlaceholder: 'Search...',
    addTitle: 'Add',
    addDisabled: false,
    nounPlural: 'units',
    filterRoster,
    trackedEntities: units,
    compactTiles: withTiles,
  });
  return (
    <RosterPageLayout
      title="Game"
      subtitle="Sub"
      secondViewLabel="Lineups"
      view={view.view}
      onViewChange={view.setView}
      session={createMockSession()}
      isAuthLoading={false}
      isInitialLoad={false}
      isLoadError={false}
      onRetry={vi.fn()}
      onSignIn={vi.fn()}
      hasTracked={units.length > 0}
      hasMatches={view.filteredRoster.length > 0}
      emptyMessage="Empty"
      noMatchMessage="No match"
      search={view.search}
      sort={view.sort}
      add={view.add}
      cardView={view.cardView}
      tileConfig={withTiles ? TILE_CONFIG : undefined}
      renderCard={(unit, shell) => (
        <div key={unit.id} data-testid={`card-${unit.id}`} data-editing={String(shell.inSheet)}>
          card {unit.name}
          <button onClick={() => setUnits((prev) => prev.filter((u) => u.id !== unit.id))}>
            Remove {unit.name}
          </button>
          <button onClick={shell.onEditCommit}>Done {unit.name}</button>
        </div>
      )}
      secondView={<div>second</div>}
      thirdViewLabel="Priority"
      thirdView={
        priority ? (
          <button onClick={() => view.openEntity(UNITS[0])}>Open Alpha</button>
        ) : (
          <div>third</div>
        )
      }
      pendingSaveCount={0}
    />
  );
}

describe('RosterPageLayout cards and compact roster', () => {
  let media: ReturnType<typeof mockMatchMedia>;
  afterEach(() => media.restore());

  it('renders full cards through renderCard above the breakpoint', () => {
    media = mockMatchMedia(false);
    render(<Harness />);
    expect(screen.getByTestId('card-a')).toBeInTheDocument();
    expect(document.querySelector('.roster-tile')).toBeNull();
  });

  it('renders tiles at phone width, with level and glance ladder', () => {
    media = mockMatchMedia(true);
    render(<Harness />);
    expect(screen.queryByTestId('card-a')).toBeNull();
    expect(document.querySelector('.roster-grid')).toHaveClass('is-compact');
    expect(
      screen.getByRole('button', { name: 'Alpha, Level 80, 50% complete, Traces' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Beta, Level 60, 87% complete, Lv 60/80' }),
    ).toBeInTheDocument();
  });

  it('keeps cards at phone width when no tile config is given', () => {
    media = mockMatchMedia(true);
    render(<Harness withTiles={false} />);
    expect(screen.getByTestId('card-a')).toBeInTheDocument();
    expect(document.querySelector('.roster-tile')).toBeNull();
  });

  it('opens the card sheet in edit mode from a tile, and Escape closes it', async () => {
    media = mockMatchMedia(true);
    const user = userEvent.setup();
    render(<Harness />);
    const tile = screen.getByRole('button', { name: /^Alpha/ });
    await user.click(tile);
    const sheet = screen.getByRole('dialog', { name: 'Alpha' });
    expect(sheet).toHaveClass('is-sheet');
    expect(screen.getByTestId('card-a')).toHaveAttribute('data-editing', 'true');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(tile).toHaveFocus();
  });

  it('closes the sheet from the card done toggle', async () => {
    media = mockMatchMedia(true);
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: /^Alpha/ }));
    await user.click(screen.getByRole('button', { name: 'Done Alpha' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the sheet and drops the tile when the entity is removed from it', async () => {
    media = mockMatchMedia(true);
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: /^Alpha/ }));
    await user.click(screen.getByRole('button', { name: 'Remove Alpha' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Alpha/ })).toBeNull();
  });

  it('opens the sheet over the Priority view from a row', async () => {
    media = mockMatchMedia(true);
    const user = userEvent.setup();
    render(<Harness priority />);
    await user.click(screen.getByRole('button', { name: 'Priority' }));
    await user.click(screen.getByRole('button', { name: 'Open Alpha' }));
    expect(screen.getByRole('dialog', { name: 'Alpha' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Alpha' })).toBeInTheDocument();
  });
});

describe('RosterPageLayout Load Cache copy', () => {
  const cached = { status: 'cached' as const, updatedAt: Date.now() - 3 * 60_000 };
  const bar = () => document.querySelector('.freshness-bar') as HTMLElement;

  it('shows the freshness line and makes the toolbar and content inert while cached', () => {
    renderLayout({ freshness: cached, brief: <div>the brief</div> });
    expect(bar()).toHaveTextContent('Updated 3 m ago');
    expect(bar()).toHaveTextContent('Refreshing…');
    expect(document.querySelector('.roster-toolbar')).toHaveAttribute('inert');
    expect(screen.getByText('roster cards').closest('.read-only-region')).toHaveAttribute('inert');
    expect(screen.getByText('the brief').closest('.read-only-region')).toHaveAttribute('inert');
    // Switching views stays available: the tabs sit outside the inert regions.
    expect(screen.getByRole('button', { name: 'Lineups' }).closest('[inert]')).toBeNull();
  });

  it('is interactive with an empty freshness line once fresh', () => {
    renderLayout();
    expect(bar()).toBeEmptyDOMElement();
    expect(document.querySelector('.roster-toolbar')).not.toHaveAttribute('inert');
    expect(screen.getByText('roster cards').closest('[inert]')).toBeNull();
  });

  it('never shows a cached copy while auth is still settling', () => {
    renderLayout({ session: null, isAuthLoading: true, freshness: cached });
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
    expect(screen.queryByText('roster cards')).not.toBeInTheDocument();
    expect(bar()).toBeNull();
  });

  it('keeps the auth ladder when nothing is cached', () => {
    renderLayout({ session: null, isAuthLoading: true });
    expect(screen.getByText(/checking sign-in/i)).toBeInTheDocument();
    expect(bar()).toBeNull();
  });

  it('wires Retry on a failed refresh, without the page error state', async () => {
    const onRefreshRetry = vi.fn();
    renderLayout({
      freshness: { status: 'cached-error', updatedAt: Date.now() },
      onRefreshRetry,
    });
    expect(bar()).toHaveTextContent("Couldn't refresh");
    expect(screen.getByText('roster cards')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRefreshRetry).toHaveBeenCalledTimes(1);
  });
});
