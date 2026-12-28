# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Operator phase field`
- TO: `### Requirement: Operator Potential field`

## ADDED Requirements

### Requirement: Potential is labelled as a duplicate rank

The operator card SHALL label the field "Potential", with ranks shown as `P0`–`P5`. Potential is raised by duplicate copies and SHALL be treated as a duplicate rank everywhere.

#### Scenario: Potential labelled on the card

- **WHEN** an operator card's edit body is shown
- **THEN** the P0–P5 row is headed "Potential", and "Phase" appears nowhere on the card

## MODIFIED Requirements

### Requirement: Operator Potential field

The system SHALL track an operator's Potential as an integer in the range 0–5,
defaulting to 0 on add. Updates SHALL be clamped to this range before persisting.
Potential 0 is an operator with no duplicate copies spent; Potential 5 is the maximum.

The Potential toggle button row SHALL render buttons with equal width using `flex: 1`.
The row container SHALL NOT use `flex-wrap` — all buttons MUST fit on a single line.
This matches the uniform-stretch pattern used by R1999's portrait-row.

#### Scenario: Phase updated within range

- **WHEN** user sets an operator's Potential to a value between 0 and 5 inclusive
- **THEN** Potential is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Phase clamped below minimum

- **WHEN** user sets an operator's Potential below 0
- **THEN** Potential is clamped to 0 before update

#### Scenario: Phase clamped above maximum

- **WHEN** user sets an operator's Potential above 5
- **THEN** Potential is clamped to 5 before update

#### Scenario: Default phase state

- **WHEN** an operator is added to the roster
- **THEN** Potential is 0

#### Scenario: Toggle buttons stretch uniformly

- **WHEN** the Potential row is rendered
- **THEN** all Potential buttons have equal width via `flex: 1` with no wrapping
