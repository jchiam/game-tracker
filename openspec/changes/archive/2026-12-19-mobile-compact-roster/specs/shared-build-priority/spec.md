# Spec Delta

## MODIFIED Requirements

### Requirement: Priority view is read-only

The Priority view SHALL NOT change any tracked entity or party. Activating a row SHALL switch to the roster view with the search term set to that entity's name, where that entity's card is shown collapsed and then expands into edit mode on its own. In the compact layout (see `shared-compact-roster`), activating a row SHALL instead open the card sheet for that entity over the Priority view. The row SHALL be reachable and activatable by keyboard.

#### Scenario: Row opens the entity in the roster

- **WHEN** the user activates a row
- **THEN** the roster view is shown with the search field holding that entity's name, and no save is queued

#### Scenario: Opened card expands by itself

- **WHEN** the user activates a row and the roster view appears
- **THEN** that entity's card is first shown collapsed, then expands into edit mode without further input, and any other card the search matches stays collapsed

#### Scenario: Row opens the card sheet in the compact layout

- **WHEN** the user activates a row in the compact layout
- **THEN** the card sheet opens for that entity in edit mode, the Priority view stays active behind it, and no save is queued

#### Scenario: No edit controls

- **WHEN** the Priority view is rendered
- **THEN** it contains no control that edits a level, equipment, tier, or favorite
