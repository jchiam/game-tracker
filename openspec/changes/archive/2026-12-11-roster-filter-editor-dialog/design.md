# Design

## Context

Filter state lives in `useRosterView` (`src/hooks/useRosterView.ts`): `activeKeys` is a `ReadonlySet<string>`, and `toggleChip` applies facet exclusivity in one `setActiveKeys` update. The projection memo compares `activeKeys` by identity, so every new Set is one refresh-all release point (Projection Stability). The hook derives a `filters` descriptor (`accent`, `rows`, `collapsible`, `open`, `toggleOpen`, `activeCount`, `active[]`). `RosterPageLayout` renders it inline as `.filter-block`: a `Filters` disclosure plus summary pills while collapsed, and the `.filter-row` matrix while open. The default open state comes from `FILTER_BLOCK_OPEN_QUERY` (`(min-width: 600px)`). Single-row games (ZZZ) get no disclosure; HSR, AE, N2E and DGM declare no chips.

`filterRoster(searchTerm, sortBy, predicate, entities?)` is the page's referentially stable adapter. When given `entities`, it runs over them instead of the basis.

For the reasons behind this change, see proposal.md. Behaviour is defined in `specs/roster-predicate-filter` and `specs/roster-projection-stability`.

## Goals / Non-Goals

**Goals:**

- Hold the draft and its exclusivity in the hook, next to the applied state, so pages and the layout stay declarative.
- Applying the editor is one `activeKeys` identity change, so the existing projection memo needs no new release-point plumbing.
- Reuse the matrix rendering (`renderRow`, `.filter-row` and facet CSS) unchanged inside the dialog.

**Non-Goals:**

- Persisting filters (they stay page-local).
- Changing chip declarations, facet semantics, held-card copy, or no-match copy.
- Moving search or sort into the dialog.
- Live preview of the grid behind the dialog. The match count is the preview.

## Decisions

### D1. Draft lives in `useRosterView` as a second key set

Add `draftKeys: ReadonlySet<string> | null`. `null` means the editor is closed, so "open" is derived from it and no separate boolean is needed.

| Operation          | Effect                                                  |
| ------------------ | ------------------------------------------------------- |
| `filters.open`     | `draftKeys = new Set(activeKeys)`                       |
| `toggleDraft(key)` | Same exclusivity rules as today, applied to `draftKeys` |
| `editor.reset`     | `draftKeys = new Set()`                                 |
| `editor.apply`     | `activeKeys = draftKeys; draftKeys = null`              |
| `editor.cancel`    | `draftKeys = null`                                      |

Extract the body of today's `toggleChip` into a pure `toggleKey(prev, key, facetOf)`. Both `toggleDraft` and the summary-pill removal use it, so exclusivity has one implementation.

`apply` must keep `activeKeys` identity when the draft equals the applied set (same size, same members). Otherwise an Apply with no changes would be a spurious refresh-all, releasing held cards for no reason.

_Alternative considered:_ keep the draft inside the layout as component state. Rejected for three reasons. It would split chip logic across two modules. Exclusivity would need re-implementing or exporting. And the match count needs the chips' predicates, which only the hook has.

### D2. Match count via `filterRoster` over live entities

`matchCount = filterRoster(searchTerm, sortBy, draftPredicate, trackedEntities).length`. It is computed inline on each render while the editor is open, and not at all while it is closed. It is not memoized: the predicate list comes from the per-render chip array, and reading `chipsRef` inside a `useMemo` trips `react-hooks/refs`. The editor only re-renders on draft, search or roster changes, so the cost is one projection per change.

It runs over live entities, not the basis. Applying refreshes all bases to live, so the count equals the grid that Apply will produce, with search and the game's own `getFilteredRoster` rules included. Sorting the result is wasted work, but rosters are small (≤ ~200), so it is acceptable. The `sortBy` argument is passed only to satisfy the signature.

_Alternative considered:_ a predicate-only count that ignores search. Rejected because the number would disagree with the grid after Apply.

### D3. Reshaped `filters` descriptor

```ts
filters: {
  accent;
  activeCount;
  active: { key; label; remove }[];   // summary pills (applied)
  clear: () => void;                  // applied → empty, one Set
  editor: null | {                    // non-null while open
    rows;                             // built from draftKeys
    matchCount; total;
    reset; apply; cancel;
  };
  open: () => void;
}
```

`rows` are built only for the editor, with chips' `active` / `toggle` bound to the draft. `collapsible` and `toggleOpen` are removed, along with the old `open` boolean, `isFilterBlockOpen`, `defaultFilterBlockOpen` and `FILTER_BLOCK_OPEN_QUERY`.

### D4. Layout: summary bar inline, matrix in `Modal`

`.filter-block` becomes `.filter-bar` (a flex row that wraps) inside `.roster-toolbar`, holding:

- `Filters` (`.filter-chip.filter-open-btn` + `.filter-open-count`),
- the pills (`.filter-chip.active.filter-summary` + `.filter-summary-x`, both kept),
- `Clear` (`.filter-clear-btn`, a text-style button).

The editor is `<Modal title="Filters" bodyClassName="modal-body filter-editor-body" footer={…} onClose={cancel}>`. It wraps the existing `.filter-row` / `renderRow`. The footer holds `{n} of {total} match`, then `Reset`, `Cancel`, and `btn primary-action` Apply. The accent custom property is set on both `.filter-bar` and the editor's `.filter-row`, because the dialog renders outside the toolbar subtree. Cancel is `btn secondary-action`.

Clicking the backdrop and pressing Esc both route to `cancel` through `Modal`'s `onClose`.

_Alternative considered:_ an anchored popover or bottom sheet. Rejected because batched editing does not need the grid visible, and `Modal` already provides focus handling, Esc handling and body conventions.

### D5. Pill overflow

Pills wrap onto further lines. The bar grows only when the applied selection changes, which is a projection change the user caused, never because the editor opened. That satisfies "does not push on edit". Truncating pills into `+N` is deferred (see Open Questions).

## Risks / Trade-offs

- [Every chip-using page test and e2e test that clicks chips inline breaks] → Add a shared test helper, `applyFilters(...refs)` (open, toggle, Apply), in `src/test/`. Update the tests in the same task as the layout change.
- [Users lose one-click filtering for single-row games (two clicks plus Apply)] → Accepted for consistency, as decided by the user. Removing a pill is still one click.
- [Apply with an unchanged draft releasing held cards] → The D1 equality check, with a hook test.
- [Modal stacks with other modals] → The editor opens only from the toolbar, while no card modal is open. No change needed.
- [Wide matrices (P5X: 5 facets) on narrow viewports] → `.modal-body` scrolls. Facet label column is kept; at the narrowest width, verify that labels stay aligned without horizontal overflow.

## Migration Plan

UI-only, so there is no data migration. Ship in one PR. Rollback is a revert.

## Open Questions

- Should the bar cap visible pills (`+N` overflow) on phones? Defer until real usage with P5X's 5 facets shows the bar wrapping badly.
