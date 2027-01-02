# Spec Delta

## MODIFIED Requirements

### Requirement: Dupe-gated ranks are gaps only when they need no pulls

No gap rule SHALL depend on a rank that is raised by obtaining duplicate copies, for the entity or for its equipment, unless the game lets players raise that rank to its maximum without pulling for copies. R1999 psychube amplification is the only rank that qualifies. The ranks raised by duplicate copies are at least: R1999 portrait and psychube amplification; N2E awakening and arc tier; ZZZ mindscape and W-Engine phase; CZN ego and Partner ego; P5X awareness, weapon forge, and weapon rarity; SP psyche and Motive rank; HSR Eidolons and Light Cone superimposition; AE Potential.

#### Scenario: AE Potential does not open a gap

- **WHEN** an AE operator is at Potential 0 and every other investment is maxed
- **THEN** the operator has no open gaps

#### Scenario: Low dupe rank does not open a gap

- **WHEN** a ZZZ agent is at mindscape 0 and every non-dupe investment is maxed
- **THEN** the agent has no open gaps

#### Scenario: Low equipment dupe rank does not open a gap

- **WHEN** an HSR character's Light Cone is level 80 at superimposition 1
- **THEN** no gap is open for the Light Cone

#### Scenario: Low Eidolon rank does not open a gap

- **WHEN** an HSR character is at Eidolon rank 0 and every other investment is maxed
- **THEN** the character has no open gaps

#### Scenario: Arcanist portrait does not open a gap

- **WHEN** an R1999 arcanist is at portrait 0 and every other investment is maxed
- **THEN** the arcanist has no open gaps

### Requirement: Gap sets for R1999, AE, and SP

The gap rules SHALL cover these investments. R1999: level, resonance, euphoria (only for arcanists that have it), psychube equipped, psychube level, psychube amplification. AE: level, skills, weapon equipped, weapon level. SP: level, Method progress, Motive equipped, Motive level, Implements equipped, Implement set.

#### Scenario: Fully invested entity has no gaps

- **WHEN** an SP character is at max level with Methods at Lv 10, a max-level Motive equipped, all four Implement slots filled, and a complete set equal to its first preferred set (or no preferred sets)
- **THEN** it has no open gaps regardless of psyche and Motive rank

#### Scenario: Arcanist without euphoria

- **WHEN** an R1999 arcanist has no euphoria upgrade
- **THEN** no euphoria gap is open for it

#### Scenario: AE skills pending

- **WHEN** an AE operator is otherwise maxed and skills are not maxed
- **THEN** exactly one gap, skills, is open

#### Scenario: SP Methods below the gate

- **WHEN** an SP character is otherwise maxed and its Method progress is `0`
- **THEN** exactly one gap, labelled "Methods", is open

#### Scenario: SP gated rung is still a gap

- **WHEN** an SP character's Methods sit at the gated rung, all at Lv 9
- **THEN** the Method gap is open, labelled "Methods gated", and its chip carries no icon

#### Scenario: Psychube below A5

- **WHEN** an R1999 arcanist has a level 60 Psychube at A1
- **THEN** its amplification gap is open with kind `finite` and reads `Amplify 1/5`

#### Scenario: No Psychube equipped

- **WHEN** an R1999 arcanist has no Psychube equipped
- **THEN** its Psychube equipped gap is open, and neither its Psychube level gap nor its amplification gap is

## RENAMED Requirements

- FROM: `### Requirement: Dupe-gated ranks are never gaps`
- TO: `### Requirement: Dupe-gated ranks are gaps only when they need no pulls`
