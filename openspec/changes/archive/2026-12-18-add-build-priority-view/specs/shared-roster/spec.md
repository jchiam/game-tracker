# Spec Delta

## ADDED Requirements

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

The shared view-state hook SHALL provide an operation that opens one tracked entity in the roster: it switches to the roster view, sets the search term to the entity's name, and marks that entity as the one whose card opens edit mode by itself (see `shared-card-collapse`). Pages SHALL use this operation and SHALL NOT hand-write the view switch, search update, or mark.

#### Scenario: Opening an entity

- **WHEN** the operation is called for an entity while another view is active
- **THEN** the roster view is active, the search term equals the entity's name, and only that entity id is reported as marked

#### Scenario: Opening is a projection change

- **WHEN** the operation is called while a card is held by projection stability
- **THEN** all bases refresh and the roster is re-projected against live data, as for any search or view change

### Requirement: Open-entity mark is dropped on the next navigation

The hook SHALL report, per entity id, whether that entity is marked to open edit mode by itself. The mark SHALL be dropped when the user edits the search term or switches away from the roster view, so a card rendered again later does not open by itself.

#### Scenario: Search edit drops the mark

- **WHEN** the user changes the search term after an entity was opened
- **THEN** no entity id is reported as marked

#### Scenario: Leaving the roster drops the mark

- **WHEN** the user switches to another view and back after an entity was opened
- **THEN** no entity id is reported as marked
