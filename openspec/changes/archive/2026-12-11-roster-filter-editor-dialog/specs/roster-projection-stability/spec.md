## MODIFIED Requirements

### Requirement: Edit-versus-projection principle

Roster grid changes SHALL be classified by their cause. A change caused by the user adjusting the projection (applying the filter editor, removing or clearing filters from the filter summary bar, typing a search term, cycling the sort mode) SHALL apply to the grid immediately. Toggling chips inside the filter editor only changes its draft and is not a projection change. A change caused by the user editing an entity's data (sliders, steppers, selects, equipment edits) SHALL NOT evict or reorder that entity's card until a release point.

#### Scenario: Entity edit does not evict mid-gesture

- **WHEN** a predicate filter is active and the user edits a card's field such that the entity no longer matches the predicate
- **THEN** the card remains in the grid at its current position

#### Scenario: Chip toggle evicts immediately

- **WHEN** the user applies the filter editor with a changed chip selection, or removes a summary pill
- **THEN** the grid immediately reflects the new predicate against current entity data, including cards previously held

#### Scenario: Draft toggles leave the grid untouched

- **WHEN** the filter editor is open and the user toggles chips in it
- **THEN** the grid, every basis, and every held card are unchanged until the draft is applied

#### Scenario: Search typing evicts immediately

- **WHEN** the user types a search term while a card is in edit mode and the card does not match the term
- **THEN** the card leaves the grid immediately (edit state is lost with the unmount)

### Requirement: Release points refresh the basis

An entity's basis snapshot SHALL be refreshed to its live data at these release points: the card's edit-mode commit (collapsing edit mode), an equipment-editor modal for that entity closing, and the favorite toggle firing for that entity. All entities' bases SHALL be refreshed when the projection changes (applying the filter editor, removing a summary pill or clearing filters from the summary bar, search term, sort mode), when the roster view is re-entered (view switch or navigation), and when the roster reloads from the DB. Applying the filter editor SHALL be exactly one refresh-all release point however many chips the draft changed; cancelling or dismissing the editor SHALL NOT be a release point.

#### Scenario: Edit commit releases the card

- **WHEN** the user collapses a held card's edit mode via the edit toggle
- **THEN** the entity's basis is refreshed and, if it no longer matches the active projection, the card exits the grid

#### Scenario: Equipment modal close releases the card

- **WHEN** an equipment-editor modal is closed after edits that changed the entity's match against the active projection
- **THEN** the entity's basis is refreshed and the grid re-projects that entity

#### Scenario: Favorite toggle is a completed intent

- **WHEN** the user toggles a card's favorite star
- **THEN** the entity's basis is refreshed immediately and the favorited-first reorder happens without waiting for any other release point

#### Scenario: Applying a multi-chip draft is one release

- **WHEN** the user toggles three chips in the filter editor and applies
- **THEN** every basis is refreshed once and the grid re-projects once

#### Scenario: Cancelling the editor releases nothing

- **WHEN** a card is held, the user opens the filter editor, toggles chips, and cancels
- **THEN** the card is still held and no basis has changed
