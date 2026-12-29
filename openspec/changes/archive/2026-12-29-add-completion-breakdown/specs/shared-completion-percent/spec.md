# Spec Delta

## ADDED Requirements

### Requirement: Completion breakdown in the edit view

Every roster card's edit view SHALL begin with a control showing the entity's completion percentage. It SHALL be collapsed each time editing starts and, when activated, SHALL list the parts of that completion in declaration order. It SHALL work by touch and keyboard and expose its expanded state to assistive technology. It SHALL NOT appear while the card is not in edit mode, nor on collection-modality cards.

#### Scenario: Expanding the breakdown

- **WHEN** the user activates the completion control in an HSR card's edit view
- **THEN** the card lists level, traces, Light Cone level, Light Cone match, and relic score, and no content below the list is cut off

#### Scenario: Editing again

- **WHEN** the user expands the breakdown, leaves edit mode, and enters it again
- **THEN** the breakdown is collapsed

#### Scenario: Card sheet

- **WHEN** a phone user opens a card sheet
- **THEN** the collapsed completion control is the first item of the edit view

#### Scenario: Live update

- **WHEN** the user changes the level while the breakdown is expanded
- **THEN** the level row and the percentage update without closing the breakdown

### Requirement: Breakdown shows points per part

Each row SHALL show the part's display label, the points it earns, and the points it can earn, out of 100 for the whole entity. Points SHALL be shown to at most one decimal, rounded down. A part that does not apply SHALL have no row, and the remaining rows SHALL show their rescaled points.

#### Scenario: Partly earned part

- **WHEN** an HSR character has a relic score of 80
- **THEN** its relic score row reads `30 / 37.5`

#### Scenario: Almost full part

- **WHEN** a part has earned 19.97 of 20 points
- **THEN** its row reads `19.9 / 20`

#### Scenario: Part that does not apply

- **WHEN** a P5X thief has no Mindscape Core
- **THEN** no Mindscape Core row is shown, and a full level row reads `22.2 / 22.2`

### Requirement: Breakdown marks the largest remaining part

The row with the most unearned points SHALL carry a visible `Most to gain` mark; on a tie, the first such row. No row SHALL carry it when completion is 100%.

#### Scenario: Traces not attained

- **WHEN** an HSR character lacks only traces and part of its relic score of 80
- **THEN** the traces row carries the mark

#### Scenario: Finished build

- **WHEN** every part is full
- **THEN** no row carries the mark

### Requirement: Breakdown names unset targets

The row of a part whose target is not set SHALL read `No target` beside its zero points.

#### Scenario: Weapon preferences missing

- **WHEN** an AE operator has no preferred weapons
- **THEN** its weapon match row shows `No target` and `0 / 10`
