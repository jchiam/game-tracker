# Spec Delta

## MODIFIED Requirements

### Requirement: Completion weights for R1999, AE, and SP

The weights SHALL be:

- R1999: level 35, resonance 30, euphoria 10 (only arcanists that have it), psychube equipped 5, psychube level 20
- AE: level 35, skills 30, weapon equipped 5, weapon level 20, weapon match 10
- SP: level 30, Method progress 15, Motive equipped 5, Motive level 15, Implement slots filled 15, Implement set match 20

#### Scenario: AE operator with no weapon

- **WHEN** an AE operator has level 90, skills maxed, and no weapon
- **THEN** its completion is 65

#### Scenario: SP character without Implements

- **WHEN** an SP character has level 80, Methods at Lv 10, a level 80 Motive, and no Implements
- **THEN** its completion is 65

### Requirement: Gate-item rungs earn most of their ladder

A ladder whose last rung waits on a Gate Item, or on rare items the app does not name, SHALL give that rung a small share. ZZZ skill progress and SP Method progress SHALL score 0, 0.8, 1 across their rungs. P5X skill progress SHALL score 0, 0.75, 1, and P5X mindscape progress SHALL score 0, 0.4, 0.8, 1.

#### Scenario: Waiting on Hamster Cage Passes

- **WHEN** an otherwise fully built ZZZ agent's skills sit at the pass-gated rung
- **THEN** its completion is 97

#### Scenario: SP Methods gated at Lv 9

- **WHEN** an otherwise fully built SP character's Methods sit at the gated rung
- **THEN** its completion is 97
