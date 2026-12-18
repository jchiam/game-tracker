# Spec Delta

## MODIFIED Requirements

### Requirement: Gap sets for R1999, AE, and SP

The gap rules SHALL cover these investments. R1999: level, resonance, euphoria (only for arcanists that have it), psychube equipped, psychube level. AE: level, phase, skills, weapon equipped, weapon level. SP: level, Motive equipped, Motive level, Implements equipped, Implement set.

#### Scenario: Fully invested entity has no gaps

- **WHEN** an SP character is at max level with a max-level Motive equipped, all four Implement slots filled, and a complete set equal to its first preferred set (or no preferred sets)
- **THEN** it has no open gaps regardless of psyche and Motive rank

#### Scenario: Arcanist without euphoria

- **WHEN** an R1999 arcanist has no euphoria upgrade
- **THEN** no euphoria gap is open for it

#### Scenario: AE skills pending

- **WHEN** an AE operator is otherwise maxed and skills are not maxed
- **THEN** exactly one gap, skills, is open

## ADDED Requirements

### Requirement: SP Implement gaps

The SP Implements-equipped gap SHALL be open while fewer than four Implement slots are filled, labelled `Implements {n}/4`. The SP Implement set gap SHALL be open while the preferred-sets list is non-empty and the Character's complete set is not the first preferred set, labelled with the Implement match badge's text (`Set #{k}`, `Set Off-build`, or `Set {n}/4`). With no preferred sets the set gap SHALL be closed, as the equipment score gap is closed without build preferences.

#### Scenario: Slots missing

- **WHEN** an SP character has two of four Implement slots filled
- **THEN** the `Implements 2/4` gap is open

#### Scenario: Complete first choice

- **WHEN** an SP character's complete set equals its first preferred set
- **THEN** the Implement set gap is closed

#### Scenario: Complete lower choice

- **WHEN** an SP character's complete set is its second preferred set
- **THEN** the Implement set gap is open, labelled `Set #2`

#### Scenario: No preferred sets

- **WHEN** an SP character has an empty preferred-sets list
- **THEN** the Implement set gap is closed, whatever its slots hold
