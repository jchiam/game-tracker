## MODIFIED Requirements

### Requirement: Card sheet holds the full card in edit mode

The card sheet SHALL show the entity's full roster card, the same card the wider layout renders, already in edit mode. Every edit, equipment editor, favorite, and remove action the card offers SHALL work in the sheet and SHALL save as it does in the grid. At most one card sheet SHALL be open. In the sheet, the card's remove control SHALL sit at the end of the card's edit body as a labeled, full-width control. It SHALL NOT appear in the card header beside the sheet's close control.

#### Scenario: Sheet opens in edit mode

- **WHEN** the card sheet opens
- **THEN** the card's edit controls are visible without further input

#### Scenario: Quick level update

- **WHEN** the user raises the level in the sheet and closes it
- **THEN** the tile shows the new level and the change is saved

#### Scenario: Equipment editor from the sheet

- **WHEN** the user opens an equipment editor from the card in the sheet
- **THEN** the editor opens above the sheet, and closing it returns to the sheet

#### Scenario: Remove from the sheet

- **WHEN** the user removes the entity from the card in the sheet
- **THEN** the sheet closes and the entity's tile leaves the grid

#### Scenario: Remove sits away from the sheet's close control

- **WHEN** the card sheet is open
- **THEN** the card header shows no remove control, and the card's remove control reads "Remove {name}" after the last edit section

#### Scenario: Grid card keeps its header remove

- **WHEN** a card is shown in the grid rather than the sheet
- **THEN** its remove control is the header ✕, and no remove control appears in its edit body
