## MODIFIED Requirements

### Requirement: GameCardShell confirms remove with a second activation

`GameCardShell`'s remove control SHALL NOT remove on its first activation. The first activation SHALL enter a confirm state in the danger treatment; only a second activation in that state SHALL invoke `onRemove`. The armed control SHALL say it is asking to remove; the scenarios give each placement's wording. The confirm state SHALL end without removing on a press elsewhere, on Escape, or after about three seconds. Its treatments SHALL be defined once in the shared card stylesheet from tokens.

#### Scenario: First activation asks for confirmation

- **WHEN** the user activates a grid card's header remove control once
- **THEN** the control reads "Remove?" with the danger treatment, its accessible name changes from `Remove {entityNoun}` to `Confirm remove {entityNoun}`, and `onRemove` is not called

#### Scenario: Second activation removes

- **WHEN** the user activates the remove control again while it is in the confirm state
- **THEN** `onRemove` is called once

#### Scenario: Confirm state times out

- **WHEN** the control is in the confirm state and about three seconds pass with no second activation
- **THEN** the control returns to its resting state and `onRemove` is not called

#### Scenario: Pressing elsewhere cancels

- **WHEN** the control is in the confirm state and the user presses elsewhere on the page or presses Escape
- **THEN** the control returns to its resting state and `onRemove` is not called

#### Scenario: Confirm in the card sheet

- **WHEN** the card is shown in the card sheet and the user activates the remove control at the end of its edit body once
- **THEN** the control reads "Remove {name}?", its accessible name changes from `Remove {entityNoun}` to `Confirm remove {entityNoun}`, the sheet stays open, and the entity is not removed until the control is activated again
