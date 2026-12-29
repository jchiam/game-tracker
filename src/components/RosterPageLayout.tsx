import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import type {
  RosterCardProps,
  RosterCardView,
  RosterViewFilterChip,
  RosterViewFilterRow,
  RosterViewFilters,
  RosterViewKey,
} from '@/hooks/useRosterView';
import type { PriorityViewConfig } from '@/components/priority/PriorityView';
import { resolveGlance, type PriorityEntity } from '@/utils/buildPriority';
import { calculateCompletion } from '@/utils/completion';
import { RosterTile } from '@/components/RosterTile';
import { AuthGate } from '@/components/AuthGate';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { Modal } from '@/components/Modal';
import { SavingToast } from '@/components/SavingToast';
import { FreshnessBar } from '@/components/FreshnessBar';
import { FRESH, type Freshness } from '@/lib/freshness';
import './RosterPageLayout.css';

type RenderableChip = RosterViewFilterChip;
type RenderableRow = RosterViewFilterRow;

/** Per-game chip accent for the summary bar and the editor matrix. */
const accentStyle = (accent: string) => ({ '--filter-chip-accent': accent }) as CSSProperties;

function renderChip(chip: RenderableChip) {
  return (
    <button
      key={chip.key}
      className={`filter-chip ${chip.active ? 'active' : ''}`}
      onClick={chip.toggle}
      title={chip.title}
      aria-pressed={chip.active}
    >
      {chip.icon && <img className="filter-chip-icon" src={chip.icon} alt="" />}
      {chip.label}
    </button>
  );
}

/**
 * One matrix row of the filter editor (Chip Facet in CONTEXT.md): a labelled
 * facet (`role="group"`) or an unlabelled run of bare chips. `one` rows join
 * their chips into a single segmented pill; in an `any` row a divider stands
 * between the exclusive chips and the siblings they cannot combine with.
 */
function renderRow(row: RenderableRow) {
  const labelled = row.label !== undefined;
  const chips: ReactNode[] = [];
  row.chips.forEach((chip, i) => {
    const prev = row.chips[i - 1];
    if (prev && prev.exclusive !== chip.exclusive) {
      chips.push(
        <span
          key={`${chip.key}:divider`}
          className="filter-facet-divider"
          role="separator"
          aria-orientation="vertical"
        />,
      );
    }
    chips.push(renderChip(chip));
  });
  return (
    <div
      key={row.key}
      className={`filter-facet ${labelled ? '' : 'is-unlabelled'}`}
      {...(labelled ? { role: 'group', 'aria-label': row.label } : {})}
    >
      {labelled && (
        <span className="filter-facet-label" aria-hidden="true">
          {row.label}
        </span>
      )}
      <div className={`filter-facet-chips mode-${row.mode}`}>{chips}</div>
    </div>
  );
}

export interface RosterPageLayoutProps<E extends PriorityEntity> {
  title: string;
  subtitle: string;
  /** Label for the second view tab — e.g. "Lineups" or "Parties". */
  secondViewLabel: string;
  view: RosterViewKey;
  onViewChange: (view: RosterViewKey) => void;

  // Auth / load lifecycle flags driving the roster render ladder
  session: Session | null;
  isAuthLoading: boolean;
  isInitialLoad: boolean;
  isLoadError: boolean;
  onRetry: () => void;
  onSignIn: () => void;

  hasTracked: boolean;
  hasMatches: boolean;
  emptyMessage: string;
  noMatchMessage: string;

  // Roster controls (shown only on the roster view when signed in)
  search: { value: string; placeholder: string; onChange: (value: string) => void };
  sort: { active: boolean; label: string; title: string; onToggle: () => void };
  add: { title: string; onClick: () => void; disabled: boolean };

  /**
   * Predicate-filter descriptor from `useRosterView`; the layout renders the
   * `.filter-bar` summary below the controls and the `.filter-row` matrix in
   * the filter editor dialog. Omit for games without chips.
   */
  filters?: RosterViewFilters;
  /**
   * Optional strip above the roster grid — the Grind Brief (CONTEXT.md). The
   * layout shows it only on the loaded, signed-in roster view with tracked
   * entities and no active search or filter; the page passes nothing while its
   * parties are loading or failed.
   */
  brief?: ReactNode;
  /**
   * The roster as the view hook projects it (`useRosterView`'s `cardView`):
   * entities, shell wiring, and the compact roster's sheet state. The layout
   * renders each entity through `renderCard` — as a grid card, or, in the
   * compact roster, inside the card sheet.
   */
  cardView: RosterCardView<E>;
  /** Builds one entity's full roster card, spreading `shell` onto it. */
  renderCard: (entity: E, shell: RosterCardProps) => ReactNode;
  /**
   * The game's priority config, whose `glance` block drives the compact
   * roster's tiles (`shared-compact-roster`). Omit to keep cards at every
   * width (collection-modality trackers).
   */
  tileConfig?: PriorityViewConfig<E>;
  /** The second-view content — parties/lineups for roster games, completion for collections. */
  secondView: ReactNode;
  /**
   * Optional third view (Priority for roster-modality games). The tab renders
   * only when both the label and the content are given.
   */
  thirdViewLabel?: string;
  thirdView?: ReactNode;
  pendingSaveCount: number;
  /**
   * Freshness of the roster and parties on screen (`combineFreshness`). While a
   * Load Cache copy is shown, its content is inert (read-only) and the header
   * shows the freshness line. Defaults to fresh.
   */
  freshness?: Freshness;
  /** Retry from the freshness line after a failed refresh. */
  onRefreshRetry?: () => void;
  /** Extra overlays the page owns — add modal, equipment editor modal, etc. */
  children?: ReactNode;
}

/**
 * Shared shell for the per-game roster pages. Concentrates the header, view
 * selector, search/sort controls, the auth/load/empty/no-match render ladder,
 * and the saving toast. Each game stays a thin wrapper that owns its search and
 * sort state, and passes a `renderCard` builder — the layout maps the view
 * hook's projected entities to cards, or, at phone width, to tiles with the
 * card sheet (`shared-compact-roster`). The layout stays controlled and
 * presentational.
 */
export function RosterPageLayout<E extends PriorityEntity>({
  title,
  subtitle,
  secondViewLabel,
  view,
  onViewChange,
  session,
  isAuthLoading,
  isInitialLoad,
  isLoadError,
  onRetry,
  onSignIn,
  hasTracked,
  hasMatches,
  emptyMessage,
  noMatchMessage,
  search,
  sort,
  add,
  filters,
  brief,
  cardView,
  renderCard,
  tileConfig,
  secondView,
  thirdViewLabel,
  thirdView,
  pendingSaveCount,
  freshness = FRESH,
  onRefreshRetry = onRetry,
  children,
}: RosterPageLayoutProps<E>) {
  // A cached copy (shown only for a session auth confirmed) is read-only until
  // fresh data replaces it (`shared-load-cache`).
  const showingCached = freshness.status !== 'fresh';
  const signedIn = !!session;
  const authLoading = isAuthLoading;
  const editor = filters?.editor;
  const glance = tileConfig?.glance;
  const isCompact = cardView.isCompact && glance !== undefined;
  const sheetEntity = isCompact ? cardView.sheetEntity : null;

  // Return focus to the tile that opened the sheet once it closes, if that
  // tile is still in the grid.
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  const openSheetId = useRef<string | null>(null);
  const sheetId = sheetEntity?.id ?? null;
  useEffect(() => {
    if (sheetId !== null) openSheetId.current = sheetId;
    else if (openSheetId.current !== null) {
      tileRefs.current.get(openSheetId.current)?.focus();
      openSheetId.current = null;
    }
  }, [sheetId]);
  const hasThirdView = thirdViewLabel !== undefined && thirdView !== undefined;
  // The brief belongs to the settled, unnarrowed roster: any load state, an
  // empty roster, a search term, or an active filter hides it.
  const showBrief =
    view === 'roster' &&
    signedIn &&
    !authLoading &&
    !isInitialLoad &&
    !isLoadError &&
    hasTracked &&
    search.value === '' &&
    (filters?.activeCount ?? 0) === 0;
  return (
    <main className="main-content">
      <header className="hero">
        <h1 className="title">{title}</h1>
        <p className="subtitle">{subtitle}</p>

        <div className="view-selector">
          <button
            className={`view-btn ${view === 'roster' ? 'active' : ''}`}
            onClick={() => onViewChange('roster')}
          >
            Roster
          </button>
          <button
            className={`view-btn ${view === 'second' ? 'active' : ''}`}
            onClick={() => onViewChange('second')}
          >
            {secondViewLabel}
          </button>
          {hasThirdView && (
            <button
              className={`view-btn ${view === 'third' ? 'active' : ''}`}
              onClick={() => onViewChange('third')}
            >
              {thirdViewLabel}
            </button>
          )}
        </div>

        {signedIn && <FreshnessBar freshness={freshness} onRetry={onRefreshRetry} />}

        {view === 'roster' && signedIn && (
          <div className="roster-toolbar" inert={showingCached}>
            <div className="roster-controls">
              {hasTracked && (
                <>
                  <input
                    type="text"
                    name="roster-search"
                    className="search-input"
                    placeholder={search.placeholder}
                    value={search.value}
                    onChange={(e) => search.onChange(e.target.value)}
                  />
                  <button
                    className={`sort-btn ${sort.active ? 'active' : ''}`}
                    onClick={sort.onToggle}
                    title={sort.title}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2 3h10M2 7h6M2 11h3" />
                      <path d="M10 6v6M10 12l-2-2M10 12l2-2" />
                    </svg>
                    <span className="sort-btn-label">{sort.label}</span>
                  </button>
                </>
              )}
              <button
                className="roster-add-btn"
                onClick={add.onClick}
                title={add.title}
                disabled={add.disabled}
              >
                +
              </button>
            </div>
            {hasTracked && filters && (
              <div className="filter-bar" style={accentStyle(filters.accent)}>
                <button
                  className="filter-chip filter-open-btn"
                  aria-haspopup="dialog"
                  onClick={filters.open}
                >
                  Filters
                  {filters.activeCount > 0 && (
                    <span className="filter-open-count">{filters.activeCount}</span>
                  )}
                </button>
                {filters.active.map((chip) => (
                  <button
                    key={chip.key}
                    className="filter-chip active filter-summary"
                    aria-label={`Remove filter ${chip.label}`}
                    onClick={chip.remove}
                  >
                    {chip.icon && <img className="filter-chip-icon" src={chip.icon} alt="" />}
                    {chip.label}
                    <span className="filter-summary-x" aria-hidden="true">
                      ×
                    </span>
                  </button>
                ))}
                {filters.activeCount > 0 && (
                  <button className="filter-clear-btn" onClick={filters.clear}>
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      <div className="read-only-region" inert={showingCached}>
        {showBrief && brief}

        {view === 'roster' ? (
          <section className={`roster-grid${isCompact ? ' is-compact' : ''}`}>
            {authLoading ? (
              <LoadingState label="Checking sign-in…" />
            ) : isInitialLoad && signedIn ? (
              <LoadingState label="Loading your roster…" />
            ) : isLoadError ? (
              <ErrorState message="Couldn't load your roster." onRetry={onRetry} />
            ) : !signedIn ? (
              <AuthGate onSignIn={onSignIn} />
            ) : !hasTracked ? (
              <div className="empty-state">
                <p>{emptyMessage}</p>
              </div>
            ) : !hasMatches ? (
              <div className="empty-state">
                <p>{noMatchMessage}</p>
              </div>
            ) : isCompact ? (
              cardView.entities.map((entity) => {
                const shell = cardView.cardProps(entity.id);
                return (
                  <RosterTile
                    key={entity.id}
                    ref={(node) => {
                      if (node) tileRefs.current.set(entity.id, node);
                      else tileRefs.current.delete(entity.id);
                    }}
                    name={entity.name}
                    imageUrl={tileConfig!.resolveImage(entity)}
                    level={glance!.level(entity)}
                    ladder={resolveGlance(entity, tileConfig!.rules, glance!.order)}
                    score={glance!.score?.(entity)}
                    completion={
                      tileConfig!.completion &&
                      calculateCompletion(entity, tileConfig!.completion).percent
                    }
                    heldReason={shell.heldReason}
                    isExiting={shell.isExiting}
                    onExitEnd={shell.onExitEnd}
                    onOpen={() => cardView.openSheet(entity.id)}
                  />
                );
              })
            ) : (
              cardView.entities.map((entity) => renderCard(entity, cardView.cardProps(entity.id)))
            )}
          </section>
        ) : view === 'third' && hasThirdView ? (
          thirdView
        ) : (
          secondView
        )}
      </div>

      <SavingToast visible={pendingSaveCount > 0} />
      {filters && editor && (
        <Modal
          title="Filters"
          className="filter-editor"
          bodyClassName="modal-body filter-editor-body"
          onClose={editor.cancel}
          footer={
            <div className="filter-editor-footer">
              <span className="filter-editor-count" aria-live="polite">
                {editor.matchCount} of {editor.total} match
              </span>
              <button className="filter-clear-btn" onClick={editor.reset}>
                Reset
              </button>
              <button className="btn secondary-action" onClick={editor.cancel}>
                Cancel
              </button>
              <button className="btn primary-action" onClick={editor.apply}>
                Apply
              </button>
            </div>
          }
        >
          <div className="filter-row" style={accentStyle(filters.accent)}>
            {editor.rows.map(renderRow)}
          </div>
        </Modal>
      )}
      {/* The card sheet sits outside the view branch (rows of the Priority view
          and the Grind Brief open it over their view) and before `children`, so
          a page-level equipment editor opened from the card paints above it. */}
      {sheetEntity && (
        <Modal
          variant="sheet"
          title={sheetEntity.name}
          className="card-sheet"
          bodyClassName="modal-body card-sheet-body"
          onClose={cardView.closeSheet}
        >
          {renderCard(sheetEntity, cardView.cardProps(sheetEntity.id, true))}
        </Modal>
      )}
      {children}
    </main>
  );
}
