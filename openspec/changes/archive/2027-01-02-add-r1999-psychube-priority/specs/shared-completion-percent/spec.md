# Spec Delta

## MODIFIED Requirements

### Requirement: Completion weights for R1999, AE, and SP

The weights SHALL be:

- R1999: level 35, resonance 30, euphoria 10 (only arcanists that have it), psychube level 10, psychube match 10, psychube amplification 5
- AE: level 35, skills 30, weapon equipped 5, weapon level 20, weapon match 10
- SP: level 30, Method progress 15, Motive equipped 5, Motive level 15, Implement slots filled 15, Implement set match 20

#### Scenario: AE operator with no weapon

- **WHEN** an AE operator has level 90, skills maxed, and no weapon
- **THEN** its completion is 65

#### Scenario: SP character without Implements

- **WHEN** an SP character has level 80, Methods at Lv 10, a level 80 Motive, and no Implements
- **THEN** its completion is 65

#### Scenario: Arcanist with no ranked Psychubes

- **WHEN** an R1999 arcanist with euphoria has every other part at its target, including a level 60 Psychube at A5, and no preferred Psychubes
- **THEN** its completion is 90 and its card shows `No Psychube target`

#### Scenario: Arcanist with neither euphoria nor ranked Psychubes

- **WHEN** an R1999 arcanist that cannot have euphoria has every other part at its target, including a level 60 Psychube at A5, and no preferred Psychubes
- **THEN** its completion shows as 88, because the other weights are rescaled from 90 to 100

### Requirement: Match parts score rank in the target list

HSR, ZZZ, CZN, AE, N2E, and R1999 match parts SHALL score the equipped item's rank in the preference list: 1 for #1, 0.25 less per rank, at least 0.25, and 0 when off-build. The SP set match SHALL score a complete #1 set 1, #2 0.75, any lower preferred set 0.5, an incomplete set 0.5 × its best preferred count ÷ 4, and an off-build set 0.

#### Scenario: Second-choice weapon

- **WHEN** an AE operator has its #2 preferred weapon equipped
- **THEN** its weapon match part scores 0.75

#### Scenario: Completing a lower choice never loses points

- **WHEN** an SP character goes from three to four pieces of its #3 preferred set
- **THEN** its set match part rises from 0.375 to 0.5

### Requirement: Duplicate ranks count only when they need no pulls

A rank raised by duplicate copies, as listed in `shared-build-priority`, SHALL NOT affect completion unless the game lets players raise it to its maximum without pulling for copies. A rank that qualifies SHALL have its own part, scored from its starting value to its maximum, and that part's weight SHALL come from the weight its item already has. R1999 psychube amplification is the only rank that qualifies. Every listed rank SHALL stay visible where the card shows it today.

#### Scenario: Low duplicate rank

- **WHEN** two ZZZ agents differ only in mindscape and W-Engine phase
- **THEN** their completion is identical

#### Scenario: Psychube not amplified

- **WHEN** an R1999 arcanist with euphoria has every other part at its target and its first-choice Psychube at A1
- **THEN** its completion is 95

#### Scenario: Arcanist portrait

- **WHEN** two R1999 arcanists differ only in portrait level
- **THEN** their completion is identical

## ADDED Requirements

### Requirement: A missing target earns no points

A match or gear score part with no target set for it SHALL score 0 and keep its full weight. The other parts SHALL NOT be rescaled to fill it. Level, equipped, and filled-slot parts SHALL NOT depend on a target.

#### Scenario: Maxed character with no targets

- **WHEN** an HSR character has level 80, traces attained, a level 80 Light Cone, six relics, and neither relic nor Light Cone preferences
- **THEN** its completion is 50

#### Scenario: Ranked and fully built

- **WHEN** an R1999 arcanist has every part at its target, including its first-choice Psychube equipped
- **THEN** its completion is 100

## REMOVED Requirements

### Requirement: No target means no match points

**Reason**: Its scenario "Game without target builds" used R1999 as a game with no match part. R1999 now has one, and so does every other game.

**Migration**: The rule itself does not change. It continues as "A missing target earns no points", with that scenario replaced.

## RENAMED Requirements

- FROM: `### Requirement: Duplicate ranks never affect completion`
- TO: `### Requirement: Duplicate ranks count only when they need no pulls`
