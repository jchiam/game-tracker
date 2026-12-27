## MODIFIED Requirements

### Requirement: Glance order per game

The glance orders SHALL be:

- HSR: traces, relics
- ZZZ: skills, core skill, discs
- R1999: resonance, euphoria
- P5X: skills, Mindscape, Mindscape Core, revelations
- AE: phase, skills
- N2E: abilities, modules, cartridge score
- CZN: potential, fragments
- SP: implements, implement set

#### Scenario: R1999 shows resonance before euphoria

- **WHEN** an R1999 arcanist with euphoria has resonance below its target and euphoria open
- **THEN** its tile shows the resonance ladder

#### Scenario: SP shows slots before set

- **WHEN** an SP character has three of four Implement slots filled
- **THEN** its tile shows the implements ladder

#### Scenario: N2E shows abilities before modules

- **WHEN** an N2E character has abilities not maxed and modules not configured
- **THEN** its tile shows the abilities ladder
