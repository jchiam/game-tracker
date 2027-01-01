# Spec Delta

## MODIFIED Requirements

### Requirement: Completion weights for N2E and P5X

The weights SHALL be:

- N2E: level 25, abilities 20, modules 10, arc level 10, arc match 10, cartridge level 10, cartridge score 15
- P5X: level 20, skill progress 20, mindscape progress 15, Mindscape Core 10 (only thieves that have one), weapon level 10, revelation score 25

#### Scenario: Perfect cards on a level 1 thief

- **WHEN** a P5X thief with a Mindscape Core has a revelation score of 100 and every other field at its starting value
- **THEN** its completion is 25, not 100

#### Scenario: N2E basics only

- **WHEN** an N2E character has level 90, abilities maxed, modules configured, and nothing equipped
- **THEN** its completion is 55

#### Scenario: N2E character with no ranked Arcs

- **WHEN** an N2E character has every other part at its target, including a level 80 Arc, and no preferred Arcs
- **THEN** its completion is 90 and its card shows `No Arc target`

### Requirement: Match parts score rank in the target list

HSR, ZZZ, CZN, AE, and N2E match parts SHALL score the equipped item's rank in the preference list: 1 for #1, 0.25 less per rank, at least 0.25, and 0 when off-build. The SP set match SHALL score a complete #1 set 1, #2 0.75, any lower preferred set 0.5, an incomplete set 0.5 × its best preferred count ÷ 4, and an off-build set 0.

#### Scenario: Second-choice weapon

- **WHEN** an AE operator has its #2 preferred weapon equipped
- **THEN** its weapon match part scores 0.75

#### Scenario: Completing a lower choice never loses points

- **WHEN** an SP character goes from three to four pieces of its #3 preferred set
- **THEN** its set match part rises from 0.375 to 0.5
