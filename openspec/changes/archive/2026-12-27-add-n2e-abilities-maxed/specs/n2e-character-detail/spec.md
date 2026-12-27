## ADDED Requirements

### Requirement: Abilities maxed flag

The system SHALL track a single boolean `abilitiesMaxed` per character, defaulting to `false` on add.
It records whether all four combat abilities (Basic Attack, Redirect Skill, Ultimate, Support Skill)
are at their maximum level. Per-ability levels, passive skills and Life Skills are not modelled. The
flag is toggled from the character card and persisted through the debounced save queue.

#### Scenario: Default abilities-maxed state

- **WHEN** a character is added to the roster
- **THEN** `abilitiesMaxed` is `false`

#### Scenario: Abilities marked maxed

- **WHEN** user toggles the Abilities Maxed control to true
- **THEN** `abilitiesMaxed` is set to true in local state immediately and queued for DB write via
  debounced save

#### Scenario: Abilities marked not maxed

- **WHEN** user toggles the Abilities Maxed control to false
- **THEN** `abilitiesMaxed` is set to false in local state immediately and queued for DB write

#### Scenario: Flag persists across reload

- **WHEN** a character's `abilitiesMaxed` has been saved as true and the roster is loaded again
- **THEN** the character loads with `abilitiesMaxed` true

#### Scenario: Flag shown in card summary

- **WHEN** a character card renders its summary row
- **THEN** an Abilities chip shows `✓` when `abilitiesMaxed` is true and `✗` when false

### Requirement: Abilities section placement

The character card edit body SHALL render an **Abilities** section holding the Abilities Maxed
toggle, positioned after the Awakening section and before the Arc section. The Abilities section
SHALL NOT render inside the Console group.

#### Scenario: Abilities renders between Awakening and Arc

- **WHEN** the card is expanded (editing state)
- **THEN** the edit body sections appear in the order Level, Awakening, Abilities, Arc, Console

#### Scenario: Abilities is not part of Console

- **WHEN** the Console group renders
- **THEN** it contains no Abilities toggle
