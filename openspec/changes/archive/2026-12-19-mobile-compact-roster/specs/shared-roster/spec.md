# Spec Delta

## MODIFIED Requirements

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
