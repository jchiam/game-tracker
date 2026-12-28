# Spec Delta

## ADDED Requirements

### Requirement: Gear slot gaps

HSR relics, ZZZ discs, CZN fragments, and P5X revelation cards SHALL each have a gear slot gap, open while any of the game's gear slots is empty and labelled with the filled and total slot counts. It SHALL be evaluated whether or not a Target Build is set, and SHALL have kind `finite`.

#### Scenario: No gear equipped

- **WHEN** a ZZZ agent has its #1 W-Engine equipped, every other ladder maxed, and no discs
- **THEN** its disc slot gap is open, labelled `Discs 0/6`, and the agent stays on the Priority list

#### Scenario: Some slots empty

- **WHEN** an HSR character has relics in four of six slots
- **THEN** its relic slot gap is open, labelled `Relics 4/6`, with kind `finite`

#### Scenario: No Target Build

- **WHEN** a P5X thief has no revelation preferences and no cards
- **THEN** its card slot gap is open and its revelation score gap is closed

### Requirement: Score gaps read the gear score alone

An equipment score gap SHALL be decided and labelled by the score of the named gear alone: relics, discs, fragments, cartridge, or revelations. The equipped Light Cone, W-Engine, or Partner SHALL NOT affect it.

#### Scenario: Off-build Light Cone does not open the relic gap

- **WHEN** an HSR character has a relic score of 90 and a Light Cone outside its preference list
- **THEN** the relic score gap is closed

#### Scenario: Preferred Partner does not close the fragment gap

- **WHEN** a CZN combatant has a fragment score of 60 and its #1 Partner equipped
- **THEN** the fragment score gap is open, labelled with grade B

## MODIFIED Requirements

### Requirement: Dupe-gated ranks are never gaps

No gap rule SHALL depend on a rank that is raised by obtaining duplicate copies, for the entity or for its equipment. This excludes at least: R1999 portrait and psychube amplification; N2E awakening and arc tier; ZZZ mindscape and W-Engine phase; CZN ego and Partner ego; P5X awareness, weapon forge, and weapon rarity; SP psyche and Motive rank; HSR Light Cone superimposition; AE Potential.

#### Scenario: AE Potential does not open a gap

- **WHEN** an AE operator is at Potential 0 and every other investment is maxed
- **THEN** the operator has no open gaps

#### Scenario: Low dupe rank does not open a gap

- **WHEN** a ZZZ agent is at mindscape 0 and every non-dupe investment is maxed
- **THEN** the agent has no open gaps

#### Scenario: Low equipment dupe rank does not open a gap

- **WHEN** an HSR character's Light Cone is level 80 at superimposition 1
- **THEN** no gap is open for the Light Cone

### Requirement: Gap sets for HSR, ZZZ, and CZN

The gap rules SHALL cover these investments. HSR: level, traces, Light Cone equipped, Light Cone level, relic slots filled, relic score. ZZZ: level, core skill, skill progress, W-Engine equipped, W-Engine level, disc slots filled, disc score. CZN: level, potential, Partner equipped, Partner level, fragment slots filled, fragment score.

#### Scenario: HSR character with traces pending

- **WHEN** an HSR character is otherwise maxed and traces are not attained
- **THEN** exactly one gap, traces, is open

#### Scenario: ZZZ item-gated rung is still a gap

- **WHEN** a ZZZ agent's skills sit at the base cap waiting on Hamster Cage Passes
- **THEN** the skill progress gap is open and its chip carries the pass icon

#### Scenario: CZN Partner missing

- **WHEN** a CZN combatant has no Partner equipped
- **THEN** the Partner equipped gap is open

### Requirement: Gap sets for R1999, AE, and SP

The gap rules SHALL cover these investments. R1999: level, resonance, euphoria (only for arcanists that have it), psychube equipped, psychube level. AE: level, skills, weapon equipped, weapon level. SP: level, Motive equipped, Motive level, Implements equipped, Implement set.

#### Scenario: Fully invested entity has no gaps

- **WHEN** an SP character is at max level with a max-level Motive equipped, all four Implement slots filled, and a complete set equal to its first preferred set (or no preferred sets)
- **THEN** it has no open gaps regardless of psyche and Motive rank

#### Scenario: Arcanist without euphoria

- **WHEN** an R1999 arcanist has no euphoria upgrade
- **THEN** no euphoria gap is open for it

#### Scenario: AE skills pending

- **WHEN** an AE operator is otherwise maxed and skills are not maxed
- **THEN** exactly one gap, skills, is open

### Requirement: Gap sets for N2E and P5X

The gap rules SHALL cover these investments. N2E: level, abilities, modules, arc equipped, arc level, cartridge equipped, cartridge level, cartridge score. P5X: level, skill progress, mindscape progress, Mindscape Core (only for thieves that have one), weapon level, revelation card slots filled, revelation score.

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
