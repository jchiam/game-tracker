## MODIFIED Requirements

### Requirement: Gap sets for N2E and P5X

The gap rules SHALL cover these investments. N2E: level, abilities, modules, arc equipped, arc level, cartridge equipped, cartridge level, cartridge score. P5X: level, skill progress, mindscape progress, Mindscape Core (only for thieves that have one), weapon level, revelation score.

#### Scenario: N2E modules pending

- **WHEN** an N2E character is otherwise maxed and modules are not configured
- **THEN** exactly one gap, modules, is open

#### Scenario: N2E abilities pending

- **WHEN** an N2E character is otherwise maxed and abilities are not maxed
- **THEN** exactly one gap, abilities, is open

#### Scenario: Level cap follows the game's own cap

- **WHEN** a P5X thief's level cap is raised by Mindscape Core progress
- **THEN** the level gap is evaluated against the raised cap

#### Scenario: Item-gated rung is still a gap

- **WHEN** a P5X thief's skills sit at the incense cap waiting on Everlasting Incense
- **THEN** the skill progress gap is open and its chip carries the gate item's icon
