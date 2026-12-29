## Purpose

Shared entity tracking lifecycle used by all game modules via `useRoster`. Covers loading from DB, optimistic add/remove with dedup guards, Fuse.js fuzzy search, and favorited-first sort. Also covers the shared roster-page view state (`useRosterView`): view switch, search term, sort toggle, add-modal visibility, and the memoized filtered roster consumed by `RosterPageLayout`.

## Requirements

### Requirement: Load roster from DB on session change

The system SHALL load tracked entities from the DB when a user session becomes available, and clear the roster when the session is lost. When a cached copy exists for the user, the roster SHALL render it at once, read-only, and replace it with the fetched entities when they arrive.

#### Scenario: Session available on mount

- **WHEN** a valid user session is present and auth loading is complete
- **THEN** tracked entities are fetched from DB and stored in roster state

#### Scenario: Cached copy on mount

- **WHEN** the user opens a game page and a cached copy of its roster exists
- **THEN** the roster renders the cached entities with no loading indicator, read-only, and the fetched entities replace them when they arrive

#### Scenario: Session lost

- **WHEN** the user session becomes null
- **THEN** roster state is cleared to an empty array and initial load is marked complete

#### Scenario: DB load fails

- **WHEN** the DB fetch rejects
- **THEN** `isLoadError` is set to true and `isInitialLoad` is set to false

#### Scenario: DB load fails with a cached copy shown

- **WHEN** the DB fetch rejects while the cached roster is shown
- **THEN** the cached roster stays on screen, read-only, and the freshness line offers Retry instead of the page error state

### Requirement: Retry on load failure

The system SHALL allow the user to retry a failed roster load without reloading the page. The roster page's Retry SHALL also retry the parties load, so one action recovers both data sets after a shared outage.

#### Scenario: Retry triggered

- **WHEN** user triggers a retry after a load error
- **THEN** `isLoadError` resets to false, `isInitialLoad` resets to true, and the DB fetch is attempted again

#### Scenario: Retry reaches parties

- **WHEN** user triggers the roster Retry
- **THEN** the parties load is retried as well, clearing any parties load error

### Requirement: Add entity to roster

The system SHALL add a tracked entity to the roster optimistically and persist it to the DB. Duplicate adds and in-flight adds for the same entity SHALL be no-ops. Adding an entity that was removed SHALL restore it with the build it had when it was removed, instead of inserting a new row.

#### Scenario: Successful add

- **WHEN** authenticated user adds an entity not already in the roster and never removed
- **THEN** entity appears in roster immediately (optimistic), DB insert fires in background, and `dbId` is set on the entity once the insert resolves

#### Scenario: Re-adding a removed entity restores its build

- **WHEN** authenticated user adds an entity that was removed earlier
- **THEN** the entity appears in the roster immediately with the level, ranks, equipment, preferences, and notes it had when it was removed, the DB restore fires in background, and no new row is inserted

#### Scenario: Duplicate add ignored

- **WHEN** user adds an entity already present in `trackedEntities`
- **THEN** no state change and no DB insert

#### Scenario: In-flight add ignored

- **WHEN** user adds an entity whose insert or restore is already in flight
- **THEN** no state change and no duplicate DB write

#### Scenario: Add fails

- **WHEN** the DB insert rejects after optimistic add
- **THEN** entity is removed from roster and an error toast is shown

#### Scenario: Add while unauthenticated

- **WHEN** user attempts to add an entity with no active session
- **THEN** a warning toast is shown and no state change occurs

### Requirement: Remove entity from roster

The system SHALL remove a tracked entity from the roster optimistically and soft-delete it in the DB, keeping its build. The roster hook SHALL expose the removed entities. A successful remove SHALL show a toast naming the entity with an Undo action, and Undo SHALL restore the entity exactly as re-adding it does.

#### Scenario: Successful remove

- **WHEN** user removes an entity with a `dbId`
- **THEN** entity leaves the roster immediately and joins the removed entities, the DB soft delete fires in background, and a toast "Removed {name}" with an Undo action is shown

#### Scenario: Undo restores the entity

- **WHEN** user activates Undo on the remove toast
- **THEN** the entity returns to the roster with its full build, leaves the removed entities, and the DB restore fires in background

#### Scenario: Remove entity without dbId

- **WHEN** user removes an entity that has no `dbId` (insert never resolved)
- **THEN** entity is removed from local roster only; no DB write is attempted, it does not join the removed entities, and no Undo is offered

#### Scenario: Remove fails

- **WHEN** the DB soft delete rejects
- **THEN** entity is restored to roster, leaves the removed entities, and an error toast is shown

### Requirement: Fuzzy search roster

The system SHALL filter the roster using Fuse.js fuzzy search when a non-empty search term is provided.

#### Scenario: Search with term

- **WHEN** a non-empty search term is provided
- **THEN** roster is filtered using Fuse.js with threshold 0.3 against the configured search keys

#### Scenario: Empty search term

- **WHEN** search term is empty or whitespace-only
- **THEN** full roster is returned without filtering

### Requirement: Sort roster favorited-first

The system SHALL sort the filtered roster with favorited entities first, an optional game-specific secondary comparator second, and alphabetical by name as the final tiebreak.

#### Scenario: Favorited entities sorted first

- **WHEN** roster contains a mix of favorited and non-favorited entities
- **THEN** favorited entities appear before non-favorited entities regardless of name

#### Scenario: Secondary comparator applied within same favorite group

- **WHEN** a secondary comparator is provided and two entities have the same favorite status
- **THEN** secondary comparator result determines their relative order

#### Scenario: Alphabetical tiebreak

- **WHEN** two entities have the same favorite status and secondary comparator returns 0
- **THEN** entities are ordered alphabetically by name

### Requirement: Roster-page view state provided by the shared view hook

Roster-page view state SHALL be provided by the single shared `useRosterView` hook: the roster/second view switch, the search term, a sort toggle that cycles the configured sort modes (two or more; the first configured mode is the default), the add-modal visibility, the filter-chip state, and the filtered roster memoized over the configured filter function. The hook SHALL generate the `search` / `sort` / `add` / `filters` descriptors consumed by `RosterPageLayout` from its config (sort modes with key/label/described phrase, search placeholder, add title, add disabled flag, the plural entity noun, and the optional filter-chip list with its accent colour), composing the sort button title as `Sorted {active} — click to sort {next}` where `{next}` is the mode the toggle advances to. From the declared chips the hook SHALL derive the AND-composed predicate it passes to the configured filter function, the flat chip list behind any declared facets, the facet exclusivity semantics (a `one` member or an exclusive `any` member deactivates its siblings; any `any` member deactivates the exclusive ones), the held-card description (composing a labelled facet's label), the no-match message, the row descriptors the layout renders (one per facet or run of bare chips), the block's open/closed disclosure state with its active-chip summary, and each chip's active flag, tooltip, and toggle (see `roster-predicate-filter`). Game pages SHALL pass config only and SHALL NOT hand-write the view-state fields, descriptor objects, chip state, predicate composition, facet exclusivity, disclosure state, or no-match selection; state that is genuinely game-specific (e.g. HSR's relic-editor target) stays in the page.

The filtered roster SHALL be basis-aware (see `roster-projection-stability`): membership and order are evaluated against per-entity basis snapshots, while each returned entity object is the live tracked entity. Entity edits therefore do not immediately re-project the grid; projection changes (search term, sort mode, chip toggle) and other release points refresh bases and re-project immediately. The hook SHALL expose the release operations pages wire to their release points (per-entity basis refresh, refresh-all).

#### Scenario: Default view state

- **WHEN** a game page mounts
- **THEN** the hook starts on the roster view with an empty search term, the first configured sort mode active, every filter chip inactive, and the add modal closed

#### Scenario: Sort toggle cycles the configured modes

- **WHEN** the sort descriptor's `onToggle` fires
- **THEN** the active sort key advances to the next configured mode, wrapping to the first after the last, the descriptor's `active` flag reflects whether the default (first) mode is active, and its label and title are regenerated from the newly active mode

#### Scenario: Filtered roster tracks search and sort

- **WHEN** the search term, sort mode, or a chip's active state changes
- **THEN** the filtered roster is recomputed immediately (all bases refreshed) via the configured filter function with the current term, sort key, and composed predicate, and is not recomputed when unrelated view state (e.g. the add modal) changes

#### Scenario: Chip toggle is a projection change

- **WHEN** a chip's toggle fires while an entity is held
- **THEN** every basis is refreshed and the held state clears — the grid re-projects against live data

#### Scenario: Facet swap is one projection change

- **WHEN** a `one`-facet member's toggle fires while a sibling in the same facet is active
- **THEN** the sibling deactivates and the member activates in a single active-key update, and the filtered roster is recomputed once with the member's predicate in place of the sibling's

#### Scenario: Exclusive chip swap is one projection change

- **WHEN** an exclusive `any`-facet chip's toggle fires while two non-exclusive siblings are active
- **THEN** both siblings deactivate and the chip activates in a single active-key update, and the filtered roster is recomputed once with the chip's predicate alone

#### Scenario: Entity edit does not re-project

- **WHEN** a tracked entity's data changes without any release point firing
- **THEN** the filtered roster keeps its previous membership and order, but the entity objects it yields reflect the live edit

#### Scenario: Per-entity basis refresh re-projects that entity

- **WHEN** a page fires the per-entity basis refresh (edit commit, modal close, favorite toggle)
- **THEN** that entity's membership and position are re-evaluated against its live data while other entities' bases are untouched

#### Scenario: Pages contain no duplicated view-state code

- **WHEN** the game pages are searched for local view/search/sort/add-modal/chip `useState`, hand-built sort-descriptor objects, predicate ladders, facet-exclusivity handlers, or no-match ternaries
- **THEN** none exists; every page derives them from `useRosterView` config

#### Scenario: Games without chips are unaffected

- **WHEN** a game passes no filter-chip list
- **THEN** the `filters` descriptor is absent, no predicate is passed to the filter function, and the no-match message is the game's default

#### Scenario: Disclosure toggle leaves the projection alone

- **WHEN** the filters descriptor's `toggleOpen` fires while an entity is held
- **THEN** the filtered roster, its bases, and the held state are unchanged

#### Scenario: Bare chips yield one unlabelled row

- **WHEN** a game passes only bare chips (no facet entries)
- **THEN** the `filters` descriptor holds exactly one row with no label holding those chips in declaration order

### Requirement: Roster page layout second-view slot is modality-neutral

`RosterPageLayout` SHALL accept its second-view content through a `secondView` prop (paired with the existing `secondViewLabel`), rendered when `view === 'second'`. The slot is modality-neutral: roster-modality pages pass their parties/lineups tab, collection-modality pages pass their completion view. No prop named `partiesTab` SHALL remain on the layout.

#### Scenario: Second view renders the slot content

- **WHEN** the layout is rendered with `view="second"` and a `secondView` node
- **THEN** that node renders in place of the roster grid and the tab button shows `secondViewLabel`

#### Scenario: No parties-specific slot name remains

- **WHEN** the codebase is searched for `partiesTab=` on `RosterPageLayout` usages
- **THEN** no occurrence exists; all six roster-modality pages and the layout stories pass `secondView`

### Requirement: Roster page layout optional third-view slot

`RosterPageLayout` SHALL accept an optional third view: content plus a tab label. When both are given, the view selector SHALL show a third tab after the second, and selecting it SHALL render the third-view content in place of the roster grid with the roster controls hidden. When they are omitted the layout SHALL render exactly as it does with two views. The shared view-state hook SHALL carry the third view as a value of its view switch.

#### Scenario: Third tab rendered when provided

- **WHEN** the layout is rendered with a third-view label and content
- **THEN** the view selector shows three tabs and the third carries that label

#### Scenario: Third view replaces the grid

- **WHEN** the third view is active
- **THEN** its content renders in place of the roster grid, and the search, sort, add, and filter controls are not shown

#### Scenario: Two-view pages unchanged

- **WHEN** a page passes no third view
- **THEN** the view selector shows two tabs and no third-view markup exists

#### Scenario: Returning to the roster refreshes the projection

- **WHEN** the user switches from the third view back to the roster view
- **THEN** the filtered roster is re-projected against live data, as on any other view re-entry

### Requirement: View hook opens an entity in the roster

The shared view-state hook SHALL provide an operation that opens one tracked entity in the roster: it switches to the roster view, sets the search term to the entity's name, and marks that entity as the one whose card opens edit mode by itself (see `shared-card-collapse`). In the compact layout (see `shared-compact-roster`) the operation SHALL instead open the card sheet for that entity over the current view, leaving the active view, the search term, and the marks unchanged. Pages SHALL use this operation and SHALL NOT hand-write the view switch, search update, mark, or sheet opening.

#### Scenario: Opening an entity

- **WHEN** the operation is called for an entity while another view is active
- **THEN** the roster view is active, the search term equals the entity's name, and only that entity id is reported as marked

#### Scenario: Opening is a projection change

- **WHEN** the operation is called while a card is held by projection stability
- **THEN** all bases refresh and the roster is re-projected against live data, as for any search or view change

#### Scenario: Opening in the compact layout

- **WHEN** the operation is called for an entity in the compact layout while the Priority view is active
- **THEN** the card sheet opens for that entity, the Priority view stays active, the search term is unchanged, and no entity id is reported as marked

#### Scenario: Closing the sheet returns to the same view

- **WHEN** the user closes a card sheet opened from the Priority view
- **THEN** the Priority view is still the active view, and its rows reflect the edits made in the sheet

### Requirement: Open-entity mark is dropped on the next navigation

The hook SHALL report, per entity id, whether that entity is marked to open edit mode by itself. The mark SHALL be dropped when the user edits the search term or switches away from the roster view, so a card rendered again later does not open by itself.

#### Scenario: Search edit drops the mark

- **WHEN** the user changes the search term after an entity was opened
- **THEN** no entity id is reported as marked

#### Scenario: Leaving the roster drops the mark

- **WHEN** the user switches to another view and back after an entity was opened
- **THEN** no entity id is reported as marked

### Requirement: Roster is read-only until fresh

While the roster shows a cached copy, the roster and party content SHALL be inert. Adding, removing, restoring and field updates SHALL be ignored, and no write SHALL be sent. Editing SHALL become available as soon as fresh entities arrive.

#### Scenario: Interaction during refresh

- **WHEN** the user clicks Add while the cached roster is shown
- **THEN** nothing opens and no request is sent

#### Scenario: Fresh data arrives

- **WHEN** the fetched entities replace the cached copy
- **THEN** the roster and party content accept interaction again

### Requirement: Game page freshness line

The game page header SHALL show the freshness line while its roster or parties show a cached copy.

#### Scenario: Game page opened with a cached copy

- **WHEN** the user opens the ZZZ page with a cached copy and the fetch is in flight
- **THEN** the page header shows the freshness line with the copy's age and "Refreshing…"

### Requirement: Gear score sort label

In every game with a sort by equipment score, the sort button SHALL read `Gear` while that sort is active, and its tooltip SHALL describe it as "by Gear Score". The label SHALL NOT be a star, which marks favorites.

#### Scenario: Gear sort active

- **WHEN** the HSR roster is sorted by build score
- **THEN** the sort button reads `Gear` and its tooltip says "Sorted by Gear Score"

#### Scenario: Same wording in every game

- **WHEN** the N2E or P5X roster is sorted by cartridge or revelation score
- **THEN** the sort button and tooltip use the same words as in HSR
