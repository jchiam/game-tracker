# Spec Delta

## ADDED Requirements

### Requirement: Open gaps carry a gap kind

Every open gap SHALL carry exactly one gap kind: `finite` (closes after a bounded amount of farming), `rng` (farmable but open-ended), or `blocked` (cannot be farmed). The kind SHALL be decided per entity, so one rule can yield different kinds for different entities. The gap kind SHALL NOT change which entities the Priority view lists, their order, or their chips.

#### Scenario: Level gap is finite

- **WHEN** an HSR character is at level 70 of 80
- **THEN** its level gap is open with kind `finite`

#### Scenario: Flag investment is finite

- **WHEN** an HSR character's traces are not attained
- **THEN** its traces gap is open with kind `finite`

#### Scenario: Priority view unaffected

- **WHEN** the Priority view renders a roster whose gaps span all three kinds
- **THEN** it lists the same rows, in the same order, with the same chips as before gap kinds existed

### Requirement: Equipment score gaps are rng

An open equipment-score gap SHALL have kind `rng` in every game that has one (HSR relics, ZZZ discs, CZN fragments, N2E cartridge score, P5X revelations).

#### Scenario: Relic score below top grade

- **WHEN** an HSR character's relic score grades as B
- **THEN** its relic score gap is open with kind `rng`

### Requirement: Implement set gap is rng

The Silver Palace Implement set gap, open while the equipped set is not the first preferred set, SHALL have kind `rng`. The Implements filled gap SHALL have kind `finite`.

#### Scenario: Wrong set equipped

- **WHEN** an SP character has preferred Implement sets and a complete set that is not the first of them
- **THEN** its Implement set gap is open with kind `rng`

#### Scenario: Slots still empty

- **WHEN** an SP character has fewer Implements equipped than slots
- **THEN** its Implements gap is open with kind `finite`

### Requirement: Missing equipment gaps are blocked

An open "equipped" gap, the gap for a slot that holds nothing, SHALL have kind `blocked` in every game: HSR Light Cone, ZZZ W-Engine, CZN Partner, R1999 psychube, AE weapon, SP Motive, N2E arc and cartridge.

#### Scenario: No Light Cone equipped

- **WHEN** an HSR character has no Light Cone equipped
- **THEN** its Light Cone equipped gap is open with kind `blocked`

### Requirement: Gate-item rungs are blocked

A gap that is open at a rung waiting on a Gate Item, the same condition under which its chip carries the gate item's icon, SHALL have kind `blocked`. The same rule at any other rung SHALL have kind `finite`.

#### Scenario: ZZZ skills at the pass-gated rung

- **WHEN** a ZZZ agent's skills sit at the base cap waiting on Hamster Cage Passes
- **THEN** its skill progress gap is open with kind `blocked`

#### Scenario: Same rule below the gated rung

- **WHEN** a ZZZ agent's skills are below the base cap
- **THEN** its skill progress gap is open with kind `finite`

#### Scenario: P5X mindscape at the Venus-gated rung

- **WHEN** a P5X thief's mindscape progress waits on a Venus Gem
- **THEN** its mindscape gap is open with kind `blocked`
