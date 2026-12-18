import type { CSSProperties, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import type {
  RosterViewFilterChip,
  RosterViewFilterRow,
  RosterViewFilters,
  RosterViewKey,
} from '@/hooks/useRosterView';
import { AuthGate } from '@/components/AuthGate';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { Modal } from '@/components/Modal';
import { SavingToast } from '@/components/SavingToast';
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

interface RosterPageLayoutProps {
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
  /** The mapped roster cards (rendered only when there are matches). */
  cards: ReactNode;
  /** The second-view content — parties/lineups for roster games, completion for collections. */
  secondView: ReactNode;
  /**
   * Optional third view (Priority for roster-modality games). The tab renders
   * only when both the label and the content are given.
   */
  thirdViewLabel?: string;
  thirdView?: ReactNode;
  pendingSaveCount: number;
  /** Extra overlays the page owns — add modal, equipment editor modal, etc. */
  children?: ReactNode;
}

/**
 * Shared shell for the per-game roster pages. Concentrates the header, view
 * selector, search/sort controls, the auth/load/empty/no-match render ladder,
 * and the saving toast. Each game stays a thin wrapper that owns its search and
 * sort state, builds its own cards, and passes them in as slots — the layout is
 * controlled and presentational.
 */
export function RosterPageLayout({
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
  cards,
  secondView,
  thirdViewLabel,
  thirdView,
  pendingSaveCount,
  children,
}: RosterPageLayoutProps) {
  const editor = filters?.editor;
  const hasThirdView = thirdViewLabel !== undefined && thirdView !== undefined;
  // The brief belongs to the settled, unnarrowed roster: any load state, an
  // empty roster, a search term, or an active filter hides it.
  const showBrief =
    view === 'roster' &&
    !!session &&
    !isAuthLoading &&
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

        {view === 'roster' && session && (
          <div className="roster-toolbar">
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

      {showBrief && brief}

      {view === 'roster' ? (
        <section className="roster-grid">
          {isAuthLoading ? (
            <LoadingState label="Checking sign-in…" />
          ) : isInitialLoad && session ? (
            <LoadingState label="Loading your roster…" />
          ) : isLoadError ? (
            <ErrorState message="Couldn't load your roster." onRetry={onRetry} />
          ) : !session ? (
            <AuthGate onSignIn={onSignIn} />
          ) : !hasTracked ? (
            <div className="empty-state">
              <p>{emptyMessage}</p>
            </div>
          ) : !hasMatches ? (
            <div className="empty-state">
              <p>{noMatchMessage}</p>
            </div>
          ) : (
            cards
          )}
        </section>
      ) : view === 'third' && hasThirdView ? (
        thirdView
      ) : (
        secondView
      )}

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
      {children}
    </main>
  );
}
