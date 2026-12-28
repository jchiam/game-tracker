# Spec Delta

## MODIFIED Requirements

### Requirement: Glance ladder is the first open ladder

Each roster-modality game SHALL declare a glance order: an ordered list of its Gap Rules. A tile's glance ladder SHALL be the first rule in that order whose gap is open for the entity. Rules that do not apply to the entity SHALL be skipped. The ladder SHALL be shown with the same label, value, and gate-item icon its gap chip shows in the Grind Brief.

#### Scenario: First open ladder shown

- **WHEN** a P5X thief has skills maxed and Mindscape open
- **THEN** its tile shows the Mindscape ladder

#### Scenario: Earlier ladder takes precedence

- **WHEN** a P5X thief has skills open and Mindscape open
- **THEN** its tile shows the skills ladder

#### Scenario: Inapplicable rule skipped

- **WHEN** a P5X thief without a Mindscape Core has skills and Mindscape maxed, all five revelation cards equipped, and an open revelation score gap
- **THEN** its tile shows the revelations ladder

#### Scenario: Gated ladder carries its gate icon

- **WHEN** a ZZZ agent's skills ladder is pass-gated
- **THEN** its tile shows the skills ladder with the Hamster Cage Pass icon

### Requirement: Built marker when every ladder is closed

A tile SHALL show `Built ✓` only when the entity has no open gap at all. When no rule in its glance order is open but another gap is, the tile SHALL show the first open gap in rule order, with the same label its Priority chip shows.

#### Scenario: All ladders closed

- **WHEN** an HSR character has traces attained and six relics at or above the pass grade, level 80, and a level 80 Light Cone
- **THEN** its tile shows `Built ✓`

#### Scenario: Ladders closed but equipment missing

- **WHEN** the same character has no Light Cone
- **THEN** its tile shows `No Light Cone`, not `Built ✓`

#### Scenario: Ladders closed but level low

- **WHEN** an N2E character at level 1 has every ladder in its glance order closed
- **THEN** its tile shows its level gap, not `Built ✓`

### Requirement: Glance orders hold only grindable ladders

A glance order SHALL contain only Gap Rules for ranks raised by grinding. Level, equipment-presence gaps, and equipment level gaps SHALL NOT be in it (a tile shows them only as the fallback when every ladder in the order is closed), and dupe-gated ranks have no Gap Rule to include.

#### Scenario: Equipment presence never shown

- **WHEN** a CZN combatant has no Partner, potential attained, and an open fragments ladder
- **THEN** its tile shows the fragments ladder, not "No Partner"

### Requirement: Glance order per game

The glance orders SHALL be:

- HSR: traces, relic slots, relics
- ZZZ: skills, core skill, disc slots, discs
- R1999: resonance, euphoria
- P5X: skills, Mindscape, Mindscape Core, revelation card slots, revelations
- AE: skills
- N2E: abilities, modules, cartridge score
- CZN: potential, fragment slots, fragments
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
