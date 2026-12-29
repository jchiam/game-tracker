import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { COMPACT_ROSTER_QUERY } from '@/config/layout';

export interface RosterSortMode<SortKey extends string> {
  /** Key passed to `filterRoster` while this mode is active. */
  key: SortKey;
  /** Short label shown on the sort button while active — e.g. "AZ", "Lv", "Gear". */
  label: string;
  /** Phrase completing "Sorted …" / "click to sort …" — e.g. "alphabetically", "by Level". */
  described: string;
}

/**
 * The roster page's view switch: the roster grid, the second view (Lineups /
 * Completion), and the optional third view (Priority).
 */
export type RosterViewKey = 'roster' | 'second' | 'third';

/** Minimum shape the view hook needs from a tracked entity. */
export interface RosterViewEntity {
  id: string;
}

/**
 * One predicate-filter chip, declared as data by a game page
 * (`roster-predicate-filter`). The hook derives everything else from the
 * list: chip state, the AND-composed predicate, the held-card ghost-tag copy
 * (`no longer matches {label}`), the no-match message, and the rendered row.
 */
export interface RosterFilterChip<TEntity> {
  /** Stable key — chip state and React keys. */
  key: string;
  /** Chip text; also the ghost-tag suffix on a held card. */
  label: string;
  /**
   * Decorative image URL led before the label in the editor chip and its
   * summary pill. Never enters composed text (pill name, ghost tag, no-match).
   */
  icon?: string;
  /** Entities the chip keeps. Pure over the entity. */
  predicate: (entity: TEntity) => boolean;
  /** Tooltip while the chip is inactive — e.g. "Show only rose-gated thieves". */
  onTitle: string;
  /** Tooltip while active; defaults to `Show all {nounPlural}`. */
  offTitle?: string;
  /**
   * No-match copy when this is the only active chip; defaults to the generic
   * `No {nounPlural} match the active filters.`
   */
  noMatch?: string;
  /**
   * Inside an `any` facet: mutually exclusive with every sibling — activating
   * it deactivates them, activating any sibling deactivates it, while the
   * non-exclusive siblings still intersect (`None equipped │ Under Lv 60 ·
   * Under A5`). Ignored for bare chips and in `one` facets, whose members
   * are all exclusive already.
   */
  exclusive?: boolean;
}

/**
 * A labelled filter dimension nesting its chips (Chip Facet in CONTEXT.md).
 * `one` facets are radio-exclusive: activating a member deactivates its
 * siblings, clicking the active member clears the facet. `any` facets are
 * independent toggles, except for chips marked `exclusive`. The layout
 * renders a facet as one matrix row — label column (shown only when the facet
 * holds two or more chips) plus its chips, joined into one segmented pill for
 * `one`.
 */
export interface RosterFilterFacet<TEntity> {
  /** Stable key — row React key. */
  key: string;
  /** Row label, e.g. "Mindscape"; also the ghost-tag prefix of its chips. */
  label: string;
  mode: 'any' | 'one';
  chips: RosterFilterChip<TEntity>[];
}

/** One entry of a game's filter declaration: a bare chip or a facet. */
export type RosterFilterEntry<TEntity> = RosterFilterChip<TEntity> | RosterFilterFacet<TEntity>;

function isFacet<T>(entry: RosterFilterEntry<T>): entry is RosterFilterFacet<T> {
  return 'chips' in entry;
}

/** One rendered chip of the `filters` descriptor. */
export interface RosterViewFilterChip {
  key: string;
  label: string;
  /** Facet-composed label (`Mindscape · No Inner`), or the label for bare chips. */
  fullLabel: string;
  /** Decorative image URL led before the label. */
  icon?: string;
  active: boolean;
  /** Exclusive member of an `any` facet — the layout divides it from its siblings. */
  exclusive: boolean;
  title: string;
  toggle: () => void;
}

/** An applied chip as the summary bar shows it — one removable pill per chip. */
export interface RosterViewActiveChip {
  key: string;
  /** Facet-composed label — the bar shows no facet rows to carry the facet label. */
  label: string;
  /** Decorative image URL led before the label. */
  icon?: string;
  /** Deactivates the chip immediately (a projection change). */
  remove: () => void;
}

/** One matrix row of the `filters` descriptor: a facet, or a run of bare chips. */
export interface RosterViewFilterRow {
  key: string;
  /** Facet label; absent for bare-chip rows and single-chip facets. */
  label?: string;
  mode: 'any' | 'one';
  chips: RosterViewFilterChip[];
}

/**
 * The open filter editor: the matrix bound to a draft copy of the chip state.
 * Draft toggles never re-project the roster; only `apply` does.
 */
export interface RosterViewFilterEditor {
  /** Matrix rows whose chips' `active` / `toggle` act on the draft. */
  rows: RosterViewFilterRow[];
  /** Tracked entities whose live data satisfies the draft and the search term. */
  matchCount: number;
  /** Tracked entity count. */
  total: number;
  /** Clears every chip in the draft; the editor stays open. */
  reset: () => void;
  /** Makes the draft the applied selection (one projection change) and closes. */
  apply: () => void;
  /** Discards the draft and closes. */
  cancel: () => void;
}

/** Filter descriptor rendered by `RosterPageLayout`: summary bar + editor dialog. */
export interface RosterViewFilters {
  /** CSS value for `--filter-chip-accent` on the bar and the editor. */
  accent: string;
  /** Applied chip count, shown on the `Filters` button. */
  activeCount: number;
  /** Applied chips in declaration order, one summary pill each. */
  active: RosterViewActiveChip[];
  /** Removes every applied chip immediately. */
  clear: () => void;
  /** Opens the editor with a draft copied from the applied selection. */
  open: () => void;
  /** The open editor, or null while closed. */
  editor: RosterViewFilterEditor | null;
}

/**
 * Facet exclusivity applied to one toggle, yielding a fresh Set: a `one`
 * member or an exclusive `any` member drops every sibling; any other `any`
 * member drops only the exclusive siblings. Shared by the applied selection
 * (pill removal) and the editor draft.
 */
function toggleKey<T>(
  prev: ReadonlySet<string>,
  key: string,
  facetOf: Map<string, RosterFilterFacet<T>>,
): Set<string> {
  const next = new Set(prev);
  if (next.has(key)) {
    next.delete(key);
    return next;
  }
  const facet = facetOf.get(key);
  if (facet) {
    const clearAll = facet.mode === 'one' || facet.chips.some((c) => c.key === key && c.exclusive);
    for (const c of facet.chips) if (clearAll || c.exclusive) next.delete(c.key);
  }
  next.add(key);
  return next;
}

const sameKeys = (a: ReadonlySet<string>, b: ReadonlySet<string>) =>
  a.size === b.size && [...a].every((k) => b.has(k));

/** A facet's label is rendered (and composed into copy) only at two or more chips. */
const facetLabelOf = <T>(facet: RosterFilterFacet<T> | undefined): string | undefined =>
  facet && facet.chips.length >= 2 ? facet.label : undefined;

/** Ghost-tag text: `{facet label} · {chip label}` inside a labelled facet, else the chip label. */
function heldLabel<T>(chip: RosterFilterChip<T>, facet: RosterFilterFacet<T> | undefined): string {
  const facetLabel = facetLabelOf(facet);
  return facetLabel !== undefined ? `${facetLabel} · ${chip.label}` : chip.label;
}

/**
 * Flatten a declaration into the chip list the hook's state runs over, plus
 * the facet each chip belongs to. Declaration order is preserved.
 */
function flattenEntries<T>(entries: RosterFilterEntry<T>[]) {
  const allChips: RosterFilterChip<T>[] = [];
  const facetOf = new Map<string, RosterFilterFacet<T>>();
  for (const entry of entries) {
    if (isFacet(entry)) {
      for (const chip of entry.chips) {
        allChips.push(chip);
        facetOf.set(chip.key, entry);
      }
    } else {
      allChips.push(entry);
    }
  }
  return { allChips, facetOf };
}

export interface RosterViewConfig<SortKey extends string, TEntity extends RosterViewEntity> {
  /**
   * Sort modes cycled by the single sort button; the first mode is the default.
   * Two or more modes — the button advances to the next on each click and wraps.
   */
  sortModes: [RosterSortMode<SortKey>, ...RosterSortMode<SortKey>[]];
  searchPlaceholder: string;
  /** Tooltip/title of the add button — e.g. "Add Arcanist". */
  addTitle: string;
  /** Disables the add button — pass the roster hook's `isLoadError`. */
  addDisabled: boolean;
  /** Plural entity noun — "thieves", "arcanists" — for tooltip and no-match copy. */
  nounPlural: string;
  /** No-match copy with no chip active; defaults to `No {nounPlural} match your search.` */
  noMatchMessage?: string;
  /**
   * Predicate-filter chips in display order, bare or nested under a facet.
   * Omit for games without chips.
   */
  filterChips?: RosterFilterEntry<TEntity>[];
  /** CSS value for `--filter-chip-accent`; defaults to the brand colour. */
  filterAccent?: string;
  /**
   * Filter + sort projection — the page's one-line adapter over the roster
   * hook's `getFilteredRoster`. Receives the AND-composed chip predicate
   * (`undefined` when no chip is active) and runs over `entities` when given
   * (the hook passes basis snapshots), otherwise live state. Must be
   * referentially stable across entity edits — close over nothing
   * chip-related; its identity changing is itself a projection change that
   * refreshes all bases.
   */
  filterRoster: (
    searchTerm: string,
    sortBy: SortKey,
    predicate: ((entity: TEntity) => boolean) | undefined,
    entities?: TEntity[],
  ) => TEntity[];
  /**
   * The live tracked roster. Membership and order come from basis snapshots,
   * but every entity this hook yields is looked up live from this array —
   * held cards keep rendering in-progress edits (Basis Snapshot in
   * CONTEXT.md).
   */
  trackedEntities: TEntity[];
  /**
   * Opt into the compact roster (`shared-compact-roster`): at phone width the
   * grid renders tiles and entities open in the card sheet. Roster-modality
   * pages set it; collection-modality pages leave it off and keep cards.
   */
  compactTiles?: boolean;
}

/**
 * Shell wiring for one rendered card (`GameCardShell` props), produced by
 * `useRosterView`'s `cardProps` so pages never hand-write projection wiring.
 */
export interface RosterCardProps {
  autoEdit: boolean;
  onEditCommit: () => void;
  heldReason: string | null;
  isExiting: boolean;
  onExitEnd: () => void;
  /** True for the card shown in the card sheet — it opens straight into edit mode. */
  inSheet: boolean;
}

/**
 * Everything `RosterPageLayout` needs to render the roster as cards or, in
 * the compact roster, as tiles plus the card sheet — produced by
 * `useRosterView` as `cardView`.
 */
export interface RosterCardView<TEntity> {
  /** The filtered roster, in projection order. */
  entities: TEntity[];
  isCompact: boolean;
  cardProps: (id: string, inSheet?: boolean) => RosterCardProps;
  openSheet: (id: string) => void;
  /** The live entity whose card sheet is open, or null. */
  sheetEntity: TEntity | null;
  closeSheet: () => void;
}

/** Fallback removal delay when no `animationend` arrives for an exiting card. */
const EXIT_FALLBACK_MS = 600;

const NO_CHIPS: never[] = [];

/**
 * View state of a roster page: roster/second/third view switch, search term,
 * sort toggle, add-modal visibility, filter-chip state, and the memoized
 * filtered roster. Returns `search` / `sort` / `add` / `filters` descriptors
 * plus the `noMatchMessage`, shaped exactly for `RosterPageLayout`, with the
 * sort button's label and title generated from the configured modes and the
 * chip row, AND-composed predicate, held-card copy, and no-match copy derived
 * from the declared chips. Pages keep only game-specific state (e.g. HSR's
 * relic editor target).
 *
 * The filtered roster is basis-aware (Projection Stability in CONTEXT.md):
 * membership and order are evaluated against per-entity basis snapshots, so
 * editing an entity never evicts or reorders its card mid-gesture. Projection
 * changes (search, sort, filter identity, view re-entry) refresh all bases
 * immediately; `projection.refreshBasis(id)` is the per-entity release point
 * pages wire to edit commits, modal closes, and favorite toggles.
 */
export function useRosterView<SortKey extends string, TEntity extends RosterViewEntity>(
  config: RosterViewConfig<SortKey, TEntity>,
) {
  const {
    sortModes,
    searchPlaceholder,
    addTitle,
    addDisabled,
    nounPlural,
    filterAccent,
    filterRoster,
    trackedEntities,
  } = config;
  const entries: RosterFilterEntry<TEntity>[] = config.filterChips ?? NO_CHIPS;
  const { allChips: chips, facetOf } = flattenEntries(entries);
  const defaultMode = sortModes[0];

  const [view, setView] = useState<RosterViewKey>('roster');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>(defaultMode.key);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  // Entity the Priority view asked to open: its roster card expands into edit
  // mode on its own. Cleared when the user leaves the roster view or edits the
  // search, so a later remount of the card never reopens it.
  const [autoEditId, setAutoEditId] = useState<string | null>(null);
  // Compact roster: the viewport decides, for pages that opt in.
  const isCompactWidth = useMediaQuery(COMPACT_ROSTER_QUERY);
  const isCompact = config.compactTiles === true && isCompactWidth;
  // Entity whose card sheet is open (compact roster only).
  const [sheetId, setSheetId] = useState<string | null>(null);
  // Applied chip keys. A change always yields a new Set, so identity doubles
  // as the "projection changed" signal below.
  const [activeKeys, setActiveKeys] = useState<ReadonlySet<string>>(() => new Set());
  // Filter editor draft; null while the editor is closed. Never part of the
  // projection key — draft toggles do not re-project.
  const [draftKeys, setDraftKeys] = useState<ReadonlySet<string> | null>(null);
  // Latest chip list, read inside the projection memo so an inline (per
  // render) chip array never counts as a projection change on its own.
  const chipsRef = useRef(chips);
  // eslint-disable-next-line react-hooks/refs
  chipsRef.current = chips;
  const facetOfRef = useRef(facetOf);
  // eslint-disable-next-line react-hooks/refs
  facetOfRef.current = facetOf;

  // --- Projection stability state ---------------------------------------
  // Basis snapshots: the entity data membership/order is evaluated against.
  const basisRef = useRef<Map<string, TEntity>>(new Map());
  // Ids whose basis a release point asked to refresh. Processed inside the
  // projection memo — never synchronously — so a release fired in the same
  // handler as the state mutation (favorite toggle) sees the fresh live data.
  const pendingRefreshRef = useRef<Set<string>>(new Set());
  // Ids mid exit animation: their (stale) basis is kept so the card stays
  // rendered until `completeExit` commits the eviction.
  const exitingRef = useRef<Set<string>>(new Set());
  const exitTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  // Bumped by release points to re-run the projection after ref mutations.
  const [projectionVersion, setProjectionVersion] = useState(0);
  // Last projection key — a change means the user adjusted the projection
  // itself (chip/search/sort/view), which refreshes all bases immediately.
  const projKeyRef = useRef<{
    filterRoster: typeof filterRoster;
    activeKeys: ReadonlySet<string>;
    searchTerm: string;
    sortBy: SortKey;
    view: RosterViewKey;
  } | null>(null);

  const liveById = useMemo(() => new Map(trackedEntities.map((e) => [e.id, e])), [trackedEntities]);
  const liveByIdRef = useRef(liveById);
  // eslint-disable-next-line react-hooks/refs
  liveByIdRef.current = liveById;
  const membershipIdsRef = useRef<Set<string>>(new Set());

  /* eslint-disable react-hooks/refs --
     Render-time basis bookkeeping is the design (design.md D3/D4): the maps in
     these refs are projection working state, not render inputs. Every mutation
     below is idempotent (StrictMode-safe), and everything that changes the
     memo's output is also in its dependency array — release points bump
     `projectionVersion` to re-run it. */
  const { filteredRoster, heldById } = useMemo(() => {
    const basis = basisRef.current;
    const prev = projKeyRef.current;
    const projectionChanged =
      !prev ||
      prev.filterRoster !== filterRoster ||
      prev.activeKeys !== activeKeys ||
      prev.searchTerm !== searchTerm ||
      prev.sortBy !== sortBy ||
      prev.view !== view;
    projKeyRef.current = { filterRoster, activeKeys, searchTerm, sortBy, view };

    // Active chips compose as a logical AND; no active chip = no predicate,
    // preserving the no-predicate fast path in the game's getFilteredRoster.
    const activeChips = chipsRef.current.filter((c) => activeKeys.has(c.key));
    const predicate = activeChips.length
      ? (entity: TEntity) => activeChips.every((c) => c.predicate(entity))
      : undefined;
    const project = (entities?: TEntity[]) => filterRoster(searchTerm, sortBy, predicate, entities);
    if (projectionChanged) {
      // Refresh-all release point: bases realign to live, held/exiting clear.
      basis.clear();
      exitingRef.current.clear();
      pendingRefreshRef.current.clear();
    }
    // Sync bases with the live id set: auto-enroll new entities as live (adds
    // appear immediately), drop removed ids (removes leave immediately).
    for (const entity of trackedEntities) {
      if (!basis.has(entity.id)) basis.set(entity.id, entity);
    }
    for (const id of [...basis.keys()]) {
      if (!liveById.has(id)) {
        basis.delete(id);
        exitingRef.current.delete(id);
      }
    }

    // Process per-entity releases. An eviction keeps the stale basis and marks
    // the id exiting (the card plays `.is-exiting` until completeExit); every
    // other outcome commits basis = live. Idempotent — safe under StrictMode's
    // double render.
    for (const id of [...pendingRefreshRef.current]) {
      pendingRefreshRef.current.delete(id);
      if (!basis.has(id)) continue;
      const live = liveById.get(id);
      /* v8 ignore next 4 -- defensive: the sync loop above already dropped
         bases whose id left the live set, so a pending id with a basis always
         resolves to a live entity */
      if (!live) {
        basis.delete(id);
        continue;
      }
      const next = new Map(basis);
      next.set(id, live);
      const wouldStay = project([...next.values()]).some((e) => e.id === id);
      if (wouldStay) {
        basis.set(id, live);
        exitingRef.current.delete(id);
      } else if (membershipIdsRef.current.has(id)) {
        exitingRef.current.add(id);
      } else {
        // Not rendered — nothing to animate, commit directly.
        basis.set(id, live);
      }
    }

    // Membership and order from the basis; rendered objects always live.
    const membership = project([...basis.values()]);
    const roster: TEntity[] = [];
    for (const b of membership) {
      const live = liveById.get(b.id);
      if (live) roster.push(live);
    }
    membershipIdsRef.current = new Set(roster.map((e) => e.id));

    // Held detection: in the basis membership but out of the live one. Only
    // runs while a chip is active — with none, the passes can only diverge on
    // order, so the extra projection run is skipped. The ghost tag names the
    // first active chip (declaration order) the live data fails.
    const held = new Map<string, string>();
    if (activeChips.length) {
      const liveMembership = new Set(project().map((e) => e.id));
      for (const entity of roster) {
        if (!liveMembership.has(entity.id)) {
          const failed = activeChips.find((c) => !c.predicate(entity));
          held.set(
            entity.id,
            failed
              ? `no longer matches ${heldLabel(failed, facetOfRef.current.get(failed.key))}`
              : 'No longer matches the active filters',
          );
        }
      }
    }
    return { filteredRoster: roster, heldById: held };
    // projectionVersion is the deliberate re-run trigger for the ref mutations above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filterRoster,
    activeKeys,
    searchTerm,
    sortBy,
    view,
    trackedEntities,
    liveById,
    projectionVersion,
  ]);
  /* eslint-enable react-hooks/refs */

  /** Commit an exiting card's eviction (animationend or fallback timer). */
  const completeExit = useCallback((id: string) => {
    if (!exitingRef.current.has(id)) return;
    exitingRef.current.delete(id);
    const live = liveByIdRef.current.get(id);
    /* v8 ignore else -- defensive: an exiting id whose entity leaves the live
       set is cleared by the projection sync loop before completeExit can
       observe it missing */
    if (live) basisRef.current.set(id, live);
    else basisRef.current.delete(id);
    setProjectionVersion((v) => v + 1);
  }, []);

  /**
   * Per-entity release point (Release Point in CONTEXT.md): refresh the
   * entity's basis to its live data and re-project it. Wire to edit commits
   * (`GameCardShell.onEditCommit`), equipment-modal closes, and favorite
   * toggles. Processed by the projection memo on the next render, so a
   * release fired alongside the mutation itself (favorite toggle) still sees
   * the fresh data. An eviction plays the exit animation first — the basis is
   * held until `completeExit` (animationend, or the fallback timer).
   */
  const refreshBasis = useCallback((id: string) => {
    pendingRefreshRef.current.add(id);
    setProjectionVersion((v) => v + 1);
  }, []);

  /**
   * Close the card sheet — a per-entity release point, run exactly once per
   * close whichever way the sheet was dismissed.
   */
  const closeSheet = () => {
    if (sheetId !== null) refreshBasis(sheetId);
    setSheetId(null);
  };

  // The sheet follows its entity and the viewport (React's adjust-state-
  // during-render pattern): it closes when the entity leaves the tracked
  // roster (removed from inside the sheet — its basis is already dropped), or
  // as a normal release when the viewport widens past the compact breakpoint,
  // so no basis is left stale.
  if (sheetId !== null && (!isCompact || !liveById.has(sheetId))) {
    // refreshBasis only queues the id and bumps projectionVersion; the queue
    // is processed by the projection memo, as for any other release.
    // eslint-disable-next-line react-hooks/refs
    if (liveById.has(sheetId)) refreshBasis(sheetId);
    setSheetId(null);
  }
  const sheetEntity = sheetId !== null ? (liveById.get(sheetId) ?? null) : null;

  // Keep one fallback timer per exiting id, declaratively: ensure a timer for
  // every exiting id, clear timers whose id stopped exiting, all cleared on
  // unmount.
  useEffect(() => {
    for (const id of exitingRef.current) {
      if (!exitTimersRef.current.has(id)) {
        exitTimersRef.current.set(
          id,
          setTimeout(() => completeExit(id), EXIT_FALLBACK_MS),
        );
      }
    }
    for (const [id, timer] of [...exitTimersRef.current]) {
      if (!exitingRef.current.has(id)) {
        clearTimeout(timer);
        exitTimersRef.current.delete(id);
      }
    }
  });
  useEffect(() => {
    const timers = exitTimersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  // Applied-selection toggle (summary-pill removal): one fresh Set, so one
  // projection change.
  const toggleChip = useCallback((key: string) => {
    setActiveKeys((prev) => toggleKey(prev, key, facetOfRef.current));
  }, []);
  // Draft toggle: exclusivity identical to the applied path; no projection change.
  const toggleDraft = useCallback((key: string) => {
    setDraftKeys((prev) => (prev ? toggleKey(prev, key, facetOfRef.current) : prev));
  }, []);
  // Apply keeps the applied Set's identity when nothing changed, so an
  // untouched Apply is not a spurious refresh-all release.
  const applyDraft = useCallback(() => {
    if (draftKeys) setActiveKeys((prev) => (sameKeys(prev, draftKeys) ? prev : draftKeys));
    setDraftKeys(null);
  }, [draftKeys]);

  // Draft preview: what Apply would yield — live data (Apply refreshes every
  // basis to live) through the same adapter, so search is included. Computed
  // only while the editor is open; it re-renders only on draft/search changes.
  const countDraftMatches = (draft: ReadonlySet<string>) => {
    const draftChips = chips.filter((c) => draft.has(c.key));
    const predicate = draftChips.length
      ? (entity: TEntity) => draftChips.every((c) => c.predicate(entity))
      : undefined;
    return filterRoster(searchTerm, sortBy, predicate, trackedEntities).length;
  };

  // No-match copy: no chip → the game's default; one chip → its own copy (or
  // generic); two or more → generic. Stops the 2ⁿ-branch page ternary.
  const activeChipList = chips.filter((c) => activeKeys.has(c.key));
  const genericNoMatch = `No ${nounPlural} match the active filters.`;
  const noMatchMessage =
    activeChipList.length === 0
      ? (config.noMatchMessage ?? `No ${nounPlural} match your search.`)
      : activeChipList.length === 1
        ? (activeChipList[0].noMatch ?? genericNoMatch)
        : genericNoMatch;

  // Editor matrix rows over the draft: one per facet (label only at two or
  // more chips), one per run of consecutive bare chips.
  const buildRows = (draft: ReadonlySet<string>): RosterViewFilterRow[] => {
    const renderChip = (c: RosterFilterChip<TEntity>): RosterViewFilterChip => {
      const active = draft.has(c.key);
      const facet = facetOf.get(c.key);
      return {
        key: c.key,
        label: c.label,
        fullLabel: heldLabel(c, facet),
        ...(c.icon !== undefined ? { icon: c.icon } : {}),
        active,
        exclusive: facet?.mode === 'any' && c.exclusive === true,
        title: active ? (c.offTitle ?? `Show all ${nounPlural}`) : c.onTitle,
        toggle: () => toggleDraft(c.key),
      };
    };
    const rows: RosterViewFilterRow[] = [];
    let bareRun: RosterViewFilterRow | null = null;
    for (const entry of entries) {
      if (isFacet(entry)) {
        const label = facetLabelOf(entry);
        rows.push({
          key: entry.key,
          ...(label !== undefined ? { label } : {}),
          mode: entry.mode,
          chips: entry.chips.map(renderChip),
        });
        bareRun = null;
      } else {
        if (!bareRun) {
          bareRun = { key: `bare:${entry.key}`, mode: 'any', chips: [] };
          rows.push(bareRun);
        }
        bareRun.chips.push(renderChip(entry));
      }
    }
    return rows;
  };
  const filters: RosterViewFilters | undefined = chips.length
    ? {
        accent: filterAccent ?? 'var(--color-brand-primary)',
        activeCount: activeChipList.length,
        active: activeChipList.map((c) => ({
          key: c.key,
          label: heldLabel(c, facetOf.get(c.key)),
          ...(c.icon !== undefined ? { icon: c.icon } : {}),
          remove: () => toggleChip(c.key),
        })),
        clear: () => setActiveKeys((prev) => (prev.size ? new Set() : prev)),
        open: () => setDraftKeys(new Set(activeKeys)),
        editor: draftKeys
          ? {
              rows: buildRows(draftKeys),
              matchCount: countDraftMatches(draftKeys),
              total: trackedEntities.length,
              reset: () => setDraftKeys(new Set()),
              apply: applyDraft,
              cancel: () => setDraftKeys(null),
            }
          : null,
      }
    : undefined;

  const activeIndex = Math.max(
    0,
    sortModes.findIndex((m) => m.key === sortBy),
  );
  const activeMode = sortModes[activeIndex];
  const nextMode = sortModes[(activeIndex + 1) % sortModes.length];

  const cardProps = (id: string, inSheet = false): RosterCardProps => ({
    autoEdit: !inSheet && autoEditId === id,
    onEditCommit: inSheet ? closeSheet : () => refreshBasis(id),
    heldReason: heldById.get(id) ?? null,
    isExiting: exitingRef.current.has(id),
    onExitEnd: () => completeExit(id),
    inSheet,
  });
  const openSheet = (id: string) => setSheetId(id);

  const changeView = (next: RosterViewKey) => {
    if (next !== 'roster') setAutoEditId(null);
    setView(next);
  };

  return {
    view,
    setView: changeView,
    /**
     * Open an entity from another view (the Priority list, the Grind Brief):
     * switch to the roster, search for its name, and flag its card to expand
     * into edit mode. In the compact roster it opens the card sheet over the
     * current view instead, leaving view, search, and marks untouched.
     */
    openEntity: (entity: { id: string; name: string }) => {
      if (isCompact) {
        setSheetId(entity.id);
        return;
      }
      setView('roster');
      setSearchTerm(entity.name);
      setAutoEditId(entity.id);
    },
    /** Whether the compact roster (tiles + card sheet) is active. */
    isCompact,
    /** Open the card sheet for an entity (a tile's activation). */
    openSheet,
    /** The live entity whose card sheet is open, or null. */
    sheetEntity,
    closeSheet,
    /**
     * Shell wiring for a rendered card: the grid card's projection wiring, or
     * — for the card in the sheet — edit mode from the start and a done-toggle
     * that closes the sheet (its single release point).
     */
    cardProps,
    /** Card/tile/sheet descriptor for `RosterPageLayout`. */
    cardView: {
      entities: filteredRoster,
      isCompact,
      cardProps,
      openSheet,
      sheetEntity,
      closeSheet,
    } satisfies RosterCardView<TEntity>,
    filteredRoster,
    isAddModalOpen,
    closeAddModal: () => setIsAddModalOpen(false),
    search: {
      value: searchTerm,
      placeholder: searchPlaceholder,
      onChange: (value: string) => {
        setAutoEditId(null);
        setSearchTerm(value);
      },
    },
    sort: {
      active: sortBy === defaultMode.key,
      label: activeMode.label,
      title: `Sorted ${activeMode.described} — click to sort ${nextMode.described}`,
      onToggle: () => setSortBy(nextMode.key),
    },
    add: {
      title: addTitle,
      onClick: () => setIsAddModalOpen(true),
      disabled: addDisabled,
    },
    /** Filter-row descriptor for `RosterPageLayout`; undefined when the game declares no chips. */
    filters,
    /** No-match copy for `RosterPageLayout`, derived from the active chips. */
    noMatchMessage,
    projection: {
      refreshBasis,
      completeExit,
      /** Ghost-tag copy for a held card, or null when the card is a normal member. */
      heldReason: (id: string) => heldById.get(id) ?? null,
      /** Whether the card should expand into edit mode on its own (see `openEntity`). */
      shouldAutoEdit: (id: string) => autoEditId === id,
      /** Whether the card is playing its exit animation. */
      isExiting: (id: string) => exitingRef.current.has(id),
    },
  };
}
