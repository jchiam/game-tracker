# Spec Delta

## MODIFIED Requirements

### Requirement: Release points refresh the basis

An entity's basis snapshot SHALL be refreshed to its live data at these release points: the card's edit-mode commit (collapsing edit mode), the card sheet for that entity closing (see `shared-compact-roster`), an equipment-editor modal for that entity closing, and the favorite toggle firing for that entity. All entities' bases SHALL be refreshed when the projection changes (applying the filter editor, removing a summary pill or clearing filters from the summary bar, search term, sort mode), when the roster view is re-entered (view switch or navigation), and when the roster reloads from the DB. Applying the filter editor SHALL be exactly one refresh-all release point however many chips the draft changed; cancelling or dismissing the editor SHALL NOT be a release point.

#### Scenario: Edit commit releases the card

- **WHEN** the user collapses a held card's edit mode via the edit toggle
- **THEN** the entity's basis is refreshed and, if it no longer matches the active projection, the card exits the grid

#### Scenario: Card sheet close releases the tile

- **WHEN** the user closes the card sheet of an entity whose edits changed its match against the active projection
- **THEN** the entity's basis is refreshed once and, if it no longer matches, its tile exits the grid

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
