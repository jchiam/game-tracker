# Tasks

## 1. Hook: draft state and reshaped descriptor (`useRosterView`)

- [x] 1.1 Extract `toggleChip`'s exclusivity body into a pure `toggleKey(prev, key, facetOf)`. Rewire the applied-state toggle to use it. Verify: the existing `useRosterView.test.ts` facet and exclusive tests pass unchanged.
- [x] 1.2 Add `draftKeys` (`null` while closed) and the operations `open`, draft toggle, `reset`, `apply` and `cancel` (design D1). `apply` keeps `activeKeys` identity when the draft equals the applied set. Verify with new hook tests:
  - draft toggles leave `filteredRoster` and held cards unchanged;
  - `apply` re-projects once;
  - an unchanged `apply` keeps a held card held;
  - `cancel` discards the draft;
  - reopening starts from the applied set;
  - `reset` empties only the draft;
  - `one`/exclusive rules hold in the draft.
- [x] 1.3 Add `matchCount`/`total` via `filterRoster(searchTerm, sortBy, draftPredicate, trackedEntities)`, computed only while the editor is open (design D2). Verify with hook tests: the count follows draft toggles, respects the search term, and equals the total for an empty draft.
- [x] 1.4 Reshape the `filters` descriptor (design D3): `active`, `activeCount`, `clear`, `open`, and an `editor` with draft-bound `rows`. Remove `collapsible`, `toggleOpen`, the open boolean, `defaultFilterBlockOpen` and `FILTER_BLOCK_OPEN_QUERY`, along with their tests. Verify: a hook test for `clear` (one Set, re-projects); `npx tsc --noEmit` flags no stale consumers outside the layout.

## 2. Layout and styles: summary bar + editor dialog

- [x] 2.1 In `RosterPageLayout.tsx`, replace `.filter-block` with `.filter-bar`: the `Filters` button with its count, one pill per applied chip (`Remove filter {label}`), and `Clear`. Render the editor as `Modal` (`bodyClassName="modal-body filter-editor-body"`) wrapping the existing `renderRow` matrix. The footer holds `{n} of {total} match`, Reset, Cancel, and `btn primary-action` Apply. `onClose` routes to cancel. Verify: `npm run build` typechecks.
- [x] 2.2 In `controls.css`, replace the `.filter-block`/`.filter-header`/`.filter-toggle*` rules with `.filter-bar`, `.filter-open-btn`, `.filter-open-count`, `.filter-clear-btn`, `.filter-editor-body` and editor-footer rules. Keep `.filter-row`/`.filter-facet*`/`.filter-chip`/`.filter-summary*`. Use tokens only, `color-mix` for the accent, and enumerated transitions. Set `--filter-chip-accent` on both the bar and the editor body. Verify: `npm run lint`, and `grep -n "filter-block\|filter-header\|filter-toggle" src` returns nothing.
- [x] 2.3 Add a shared test helper `applyFilters(...refs)` in `src/test/filters.ts` (refs are a label or `[facet, label]`; open, toggle each in the draft, Apply via `fireEvent`), plus `openFilters`, `toggleDraft`, `editorChip`, `applyEditor`, `cancelEditor`, `filterEditor`, `filtersButton`, `isFilterEditorOpen`. Update the page tests that drive chips (P5X, R1999, CZN, ZZZ, HSR, AE, N2E, DGM) to use it. Add layout-level assertions in `P5xPage.test.tsx`:
  - the bar renders, with no inline matrix;
  - the dialog opens with the `Filters` title;
  - Esc and Cancel discard;
  - two chips in one facet give two pills;
  - removing a pill re-projects immediately;
  - `Clear` empties the bar.

  Verify: `npm test` passes.

- [x] 2.4 Update `ControlPatterns.stories.tsx` (FilterChips → summary bar with pills and Clear, plus an editor-body story with the footer count) and `RosterPageLayout.stories.tsx`. Verify: `npm run build:storybook` succeeds.

## 3. Documentation

- [x] 3.1 Rewrite the filter part of the `CONTEXT.md` Roster View entry: summary bar, per-chip pills, batched editor draft, match count, and Apply as one refresh-all release point. Remove the disclosure and 600px text. Update the release-point wording in the Projection Stability entry. Verify: `grep -n "disclosure\|600px" CONTEXT.md` has no filter-block hits.
- [x] 3.2 Update the `CLAUDE.md` `controls.css` row to list the new class names. Verify: the row names `.filter-bar` and `.filter-editor-body`, and no removed class.

## 4. Integration check

- [x] 4.1 Run `npm run format:check && npm run lint && npm test && npm run build && npm run test:e2e`, and `npx openspec validate --all`. Then check in the running app (P5X at 375px and 1280px, plus HSR):
  - opening and closing the editor does not move the grid;
  - Apply with a held card releases it, and Cancel keeps it held;
  - the five-facet matrix scrolls inside the dialog at 375px.
