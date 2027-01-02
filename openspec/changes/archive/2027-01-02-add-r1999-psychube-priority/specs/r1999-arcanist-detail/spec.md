# Spec Delta

## ADDED Requirements

### Requirement: Preferred Psychubes list

The system SHALL track an ordered list of preferred Psychubes per arcanist: Psychube catalog names, first choice first, with no duplicates and no comparison operators, empty on add. Changes SHALL show immediately and persist through the debounced save queue. The list SHALL be edited as a ranked list in a **Preferred Psychubes** section directly after the Psychube section, and SHALL offer every Psychube in the catalog. Amplification SHALL NOT affect it.

#### Scenario: Default on add

- **WHEN** an arcanist is added to the roster
- **THEN** its preferred Psychubes list is empty

#### Scenario: Ranking Psychubes

- **WHEN** user adds, reorders, or removes a preferred Psychube
- **THEN** the list updates immediately in the new order and is queued for DB write

#### Scenario: Ranking survives a reload

- **WHEN** user ranks two Psychubes and reloads the roster after the save completes
- **THEN** the same two Psychubes are listed in the same order

#### Scenario: Duplicates removed

- **WHEN** an update contains the same Psychube twice
- **THEN** only its first, higher-ranked occurrence is kept

### Requirement: Psychube match badge

When an arcanist has a Psychube equipped and at least one preferred Psychube, the collapsed card SHALL show a match badge at the end of the Psychube line: `#n` for the Psychube's rank in the list, or `Off-build` when it is not listed. Otherwise no badge SHALL be shown. When the line is too long for the card, the Psychube's name SHALL be cut short and the level, Amplification, and badge SHALL stay fully visible.

#### Scenario: Second choice equipped

- **WHEN** the equipped Psychube is second in the preferred list
- **THEN** the badge reads `#2`

#### Scenario: Unlisted Psychube equipped

- **WHEN** the equipped Psychube is not in a non-empty preferred list
- **THEN** the badge reads `Off-build`

#### Scenario: Nothing to compare

- **WHEN** no Psychube is equipped, or the preferred list is empty
- **THEN** no badge is shown

#### Scenario: Long name on a narrow card

- **WHEN** the card is too narrow for a long Psychube name and its badge
- **THEN** the name ends in an ellipsis and the badge is fully visible
