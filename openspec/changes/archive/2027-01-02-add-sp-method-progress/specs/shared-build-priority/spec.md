# Spec Delta

## MODIFIED Requirements

### Requirement: Gap sets for R1999, AE, and SP

The gap rules SHALL cover these investments. R1999: level, resonance, euphoria (only for arcanists that have it), psychube equipped, psychube level. AE: level, skills, weapon equipped, weapon level. SP: level, Method progress, Motive equipped, Motive level, Implements equipped, Implement set.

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

### Requirement: Gate-item rungs are blocked

A gap that is open at a rung waiting on a Gate Item, the same condition under which its chip carries the gate item's icon, SHALL have kind `blocked`. A rung waiting on rare items the app does not name SHALL also have kind `blocked`, with no icon; the SP Method rung at Lv 9 is the only one. The same rule at any other rung SHALL have kind `finite`.

#### Scenario: ZZZ skills at the pass-gated rung

- **WHEN** a ZZZ agent's skills sit at the base cap waiting on Hamster Cage Passes
- **THEN** its skill progress gap is open with kind `blocked`

#### Scenario: Same rule below the gated rung

- **WHEN** a ZZZ agent's skills are below the base cap
- **THEN** its skill progress gap is open with kind `finite`

#### Scenario: P5X mindscape at the Venus-gated rung

- **WHEN** a P5X thief's mindscape progress waits on a Venus Gem
- **THEN** its mindscape gap is open with kind `blocked`

#### Scenario: SP Methods at the gated rung

- **WHEN** an SP character's Methods sit at the gated rung, all at Lv 9
- **THEN** its Method gap is open with kind `blocked`, and with kind `finite` while its Method progress is `0`
