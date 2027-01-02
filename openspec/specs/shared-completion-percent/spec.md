# shared-completion-percent Specification

## Purpose

Gives every roster-modality entity one percentage for how built it is, weighing level, skills, equipment, and gear match, shown beside the equipment score and usable as a sort.

## Requirements

### Requirement: Completion percentage for every roster entity

Every tracked entity in a roster-modality game SHALL have a completion percentage from 0 to 100: the weighted sum of its game's parts, each scored from 0 (starting value) to 1 (target). It SHALL be derived from loaded data and never stored. Collection-modality trackers SHALL NOT have one.

#### Scenario: Freshly added entity

- **WHEN** an entity is added with every field at its starting value
- **THEN** its completion is 0%

#### Scenario: Fully built entity

- **WHEN** every part that applies to an entity is at its target
- **THEN** its completion is 100%

### Requirement: Ladder parts measure progress from the starting value

A level or rung part SHALL be scored as progress from the field's starting value to its target, clamped to 0–1, so a starting value earns nothing. Flags SHALL score 0 or 1. The target SHALL be the one the game's gap rule uses, except the P5X thief level, whose target is the highest cap that thief can reach.

#### Scenario: Level one earns nothing

- **WHEN** an HSR character is at level 1
- **THEN** its level part scores 0

#### Scenario: Recommended stop counts as full

- **WHEN** an R1999 arcanist's resonance is at or above its recommended target of 10
- **THEN** its resonance part scores 1

#### Scenario: Raising a cap never lowers completion

- **WHEN** a P5X thief at level 80 gains Mindscape Core progress that raises its level cap
- **THEN** its completion does not go down

### Requirement: Completion weights for HSR, ZZZ, and CZN

The weights SHALL be:

- HSR: level 20, traces 20, Light Cone level 10, Light Cone match 12.5, relic score 37.5
- ZZZ: level 20, core skill 20, skill progress 15, W-Engine level 10, W-Engine match 5, disc score 30
- CZN: level 20, Potential 15, Partner level 15, Partner match 10, fragment score 40

#### Scenario: HSR near the end

- **WHEN** an HSR character has level 80, traces attained, its #1 Light Cone at level 80, and a relic score of 80
- **THEN** its completion is 92.5

#### Scenario: Basics without gear

- **WHEN** a CZN combatant has level 60, Potential attained, its #1 Partner at level 60, and no fragments
- **THEN** its completion is 60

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

### Requirement: Gate-item rungs earn most of their ladder

A ladder whose last rung waits on a Gate Item, or on rare items the app does not name, SHALL give that rung a small share. ZZZ skill progress and SP Method progress SHALL score 0, 0.8, 1 across their rungs. P5X skill progress SHALL score 0, 0.75, 1, and P5X mindscape progress SHALL score 0, 0.4, 0.8, 1.

#### Scenario: Waiting on Hamster Cage Passes

- **WHEN** an otherwise fully built ZZZ agent's skills sit at the pass-gated rung
- **THEN** its completion is 97

#### Scenario: SP Methods gated at Lv 9

- **WHEN** an otherwise fully built SP character's Methods sit at the gated rung
- **THEN** its completion is 97

### Requirement: Match parts score rank in the target list

HSR, ZZZ, CZN, AE, N2E, and R1999 match parts SHALL score the equipped item's rank in the preference list: 1 for #1, 0.25 less per rank, at least 0.25, and 0 when off-build. The SP set match SHALL score a complete #1 set 1, #2 0.75, any lower preferred set 0.5, an incomplete set 0.5 × its best preferred count ÷ 4, and an off-build set 0.

#### Scenario: Second-choice weapon

- **WHEN** an AE operator has its #2 preferred weapon equipped
- **THEN** its weapon match part scores 0.75

#### Scenario: Completing a lower choice never loses points

- **WHEN** an SP character goes from three to four pieces of its #3 preferred set
- **THEN** its set match part rises from 0.375 to 0.5

### Requirement: Missing equipment earns nothing

Every part that describes an equipped item SHALL score 0 while that item is not equipped, even when a level from an earlier item is still stored. A gear score that cannot be computed SHALL count as 0.

#### Scenario: Stored level after unequipping

- **WHEN** an SP character's level 80 Motive is unequipped
- **THEN** both Motive parts score 0

### Requirement: Parts that do not apply are dropped

A part an entity can never have SHALL be left out, and the remaining weights SHALL be rescaled to 100. This applies only to R1999 euphoria and P5X Mindscape Core.

#### Scenario: Thief without a Mindscape Core

- **WHEN** a P5X thief without a Mindscape Core has every other ladder maxed and no revelation cards
- **THEN** its completion is 65 of 90, about 72.2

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

### Requirement: Completion does not change gaps or the equipment score

Completion SHALL NOT be an input to any gap rule, the Priority view, the Grind Brief, the equipment score, or its grade.

#### Scenario: Low level with perfect relics

- **WHEN** an HSR character is at level 20 with a relic score of 100
- **THEN** its relic score gap is closed and its level gap is open

### Requirement: Sort by completion

Every roster-modality game SHALL offer a completion sort after its existing sort modes, ordering by unrounded completion descending with favorites first and name as the tiebreak. Each game's default sort SHALL NOT change.

#### Scenario: Completion sort selected

- **WHEN** the user cycles to the completion sort
- **THEN** entities are ordered by completion descending within the favorite and non-favorite groups

#### Scenario: Default sort kept

- **WHEN** the HSR page opens
- **THEN** the build score sort is active, as before

### Requirement: Completion colours the card edge

The temper edge of every roster card and tile SHALL show completion on the shared investment gradient. The equipment score SHALL NOT affect it.

#### Scenario: Good gear on a low-level character

- **WHEN** an HSR character has a build score of 95 and a completion of 45
- **THEN** its edge has the gradient colour for 45, not 95

#### Scenario: Game without an equipment score

- **WHEN** an SP character card is rendered
- **THEN** it has an edge in its completion colour

### Requirement: Completion breakdown in the edit view

Every roster card's edit view SHALL begin with a control showing the entity's completion percentage. It SHALL be collapsed each time editing starts and, when activated, SHALL list the parts of that completion in declaration order. It SHALL work by touch and keyboard and expose its expanded state to assistive technology. It SHALL NOT appear while the card is not in edit mode, nor on collection-modality cards.

#### Scenario: Expanding the breakdown

- **WHEN** the user activates the completion control in an HSR card's edit view
- **THEN** the card lists level, traces, Light Cone level, Light Cone match, and relic score, and no content below the list is cut off

#### Scenario: Editing again

- **WHEN** the user expands the breakdown, leaves edit mode, and enters it again
- **THEN** the breakdown is collapsed

#### Scenario: Card sheet

- **WHEN** a phone user opens a card sheet
- **THEN** the collapsed completion control is the first item of the edit view

#### Scenario: Live update

- **WHEN** the user changes the level while the breakdown is expanded
- **THEN** the level row and the percentage update without closing the breakdown

### Requirement: Breakdown shows points per part

Each row SHALL show the part's display label, the points it earns, and the points it can earn, out of 100 for the whole entity. Points SHALL be shown to at most one decimal, rounded down. A part that does not apply SHALL have no row, and the remaining rows SHALL show their rescaled points.

#### Scenario: Partly earned part

- **WHEN** an HSR character has a relic score of 80
- **THEN** its relic score row reads `30 / 37.5`

#### Scenario: Almost full part

- **WHEN** a part has earned 19.97 of 20 points
- **THEN** its row reads `19.9 / 20`

#### Scenario: Part that does not apply

- **WHEN** a P5X thief has no Mindscape Core
- **THEN** no Mindscape Core row is shown, and a full level row reads `22.2 / 22.2`

### Requirement: Breakdown marks the largest remaining part

The row with the most unearned points SHALL carry a visible `Most to gain` mark; on a tie, the first such row. No row SHALL carry it when completion is 100%.

#### Scenario: Traces not attained

- **WHEN** an HSR character lacks only traces and part of its relic score of 80
- **THEN** the traces row carries the mark

#### Scenario: Finished build

- **WHEN** every part is full
- **THEN** no row carries the mark

### Requirement: Breakdown names unset targets

The row of a part whose target is not set SHALL read `No target` beside its zero points.

#### Scenario: Weapon preferences missing

- **WHEN** an AE operator has no preferred weapons
- **THEN** its weapon match row shows `No target` and `0 / 10`

### Requirement: A missing target earns no points

A match or gear score part with no target set for it SHALL score 0 and keep its full weight. The other parts SHALL NOT be rescaled to fill it. Level, equipped, and filled-slot parts SHALL NOT depend on a target.

#### Scenario: Maxed character with no targets

- **WHEN** an HSR character has level 80, traces attained, a level 80 Light Cone, six relics, and neither relic nor Light Cone preferences
- **THEN** its completion is 50

#### Scenario: Ranked and fully built

- **WHEN** an R1999 arcanist has every part at its target, including its first-choice Psychube equipped
- **THEN** its completion is 100
