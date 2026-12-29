# Spec Delta

## MODIFIED Requirements

### Requirement: Completion shown beside the equipment score

Every roster card SHALL show completion in its header, in one panel with the equipment score badge where the game has one: completion first, the badge below it. It SHALL carry the visible label `Complete` and be a whole percentage, rounded down, coloured by the shared investment gradient. It SHALL be the only percentage in the header, and SHALL carry no letter grade.

#### Scenario: Scored game shows two numbers

- **WHEN** an HSR card has a build score of 85 and a completion of 92.5
- **THEN** the header panel reads `Complete 92%` and, below it, `Gear A 85`

#### Scenario: Unscored game

- **WHEN** an R1999 card is rendered
- **THEN** its header shows completion and no score badge

#### Scenario: Not quite finished

- **WHEN** an entity's completion is 99.8
- **THEN** the card shows 99%, not 100%

#### Scenario: Calculation error does not hide a finished build

- **WHEN** every part is at its target and the computed sum falls short of 100 only by floating-point error
- **THEN** the card shows 100%

### Requirement: No-target marker

A card whose entity has a match or gear score part with no target set SHALL show a no-target marker below completion in the header panel. In a game with an equipment score, when that score cannot be computed and none of the entity's targets is set, the marker SHALL read `Gear` `No target` in the badge's place. Otherwise it SHALL name each missing target in visible text, as `No {target} target`. The marker SHALL name every missing target in its accessible text.

#### Scenario: Relic target missing

- **WHEN** an HSR character has Light Cone preferences and no relic preferences
- **THEN** its card shows the score badge and the visible text `No relic target`, and the marker does not mention the Light Cone

#### Scenario: Nothing to score against

- **WHEN** an HSR character has neither relic nor Light Cone preferences
- **THEN** its card shows `Gear` `No target` in place of the score badge, and the accessible text names relic and Light Cone

#### Scenario: Unscored game

- **WHEN** an AE operator has no preferred weapons
- **THEN** its card shows `No weapon target` and no `Gear` label

#### Scenario: Target set but nothing equipped

- **WHEN** a P5X thief has revelation preferences and no revelation cards
- **THEN** its card shows completion only, with no marker and no score badge

#### Scenario: All targets set

- **WHEN** every match and gear score part has a target
- **THEN** no marker is shown
