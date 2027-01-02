# Spec Delta

## MODIFIED Requirements

### Requirement: Glance order per game

The glance orders SHALL be:

- HSR: traces, relic slots, relics
- ZZZ: skills, core skill, disc slots, discs
- R1999: resonance, euphoria
- P5X: skills, Mindscape, Mindscape Core, revelation card slots, revelations
- AE: skills
- N2E: abilities, modules, cartridge score
- CZN: potential, fragment slots, fragments
- SP: Methods, implements, implement set

#### Scenario: R1999 shows resonance before euphoria

- **WHEN** an R1999 arcanist with euphoria has resonance below its target and euphoria open
- **THEN** its tile shows the resonance ladder

#### Scenario: SP shows slots before set

- **WHEN** an SP character has Methods at Lv 10 and three of four Implement slots filled
- **THEN** its tile shows the implements ladder

#### Scenario: N2E shows abilities before modules

- **WHEN** an N2E character has abilities not maxed and modules not configured
- **THEN** its tile shows the abilities ladder

#### Scenario: SP shows Methods before Implements

- **WHEN** an SP character has Methods below Lv 10 and three of four Implement slots filled
- **THEN** its tile shows the Methods ladder, labelled "Methods gated" and without an icon when they are gated
