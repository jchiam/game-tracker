# Delta: hsr-character-detail

## ADDED Requirements

### Requirement: Eidolon rank field

The system SHALL track a character's Eidolon rank as an integer 0–6, defaulting to 0 on add and displayed as `E0`–`E6`. Updates SHALL be clamped to this range, show immediately, and persist through the debounced save queue. The edit control SHALL be a single-select row with one option per rank.

#### Scenario: Default on add

- **WHEN** a character is added to the roster
- **THEN** its Eidolon rank is 0 and its card shows `E0`

#### Scenario: Eidolon updated

- **WHEN** user selects an Eidolon rank from `E0` to `E6`
- **THEN** the rank updates immediately and is queued for DB write

#### Scenario: Out-of-range rank clamped

- **WHEN** an update sets the rank below 0 or above 6
- **THEN** it is clamped to 0 or 6 before update

#### Scenario: Rank survives a reload

- **WHEN** user sets a character to E2 and reloads the roster after the save completes
- **THEN** the character is at E2

#### Scenario: Eidolon does not affect scores

- **WHEN** two characters differ only in Eidolon rank
- **THEN** their completion, build score, and open gaps are the same

## MODIFIED Requirements

### Requirement: Collapsed summary composition

The collapsed summary SHALL contain four gradient-colored stat chips in this order, colored via the shared investment gradient (`getProgressStyle`): a level chip `Lv {level}` (gradient over 1–80), an Eidolon chip `E{rank}` (gradient over 0–6, shown at every rank including `E0`), a traces indicator chip showing attained/not (gradient: attained = complete/teal, not = uninvested/rust), and a relic slot-fill chip `Relics {n}/6` where `n` is the count of slots holding a relic with a non-null `setId` (gradient over 0–6). The score badge SHALL remain in the card-image overlay with its existing tier logic and SHALL NOT move into the summary; it displays the blended build score defined in hsr-build-scoring.

#### Scenario: Eidolon chip reflects the rank

- **WHEN** a character is at Eidolon rank 2
- **THEN** the summary shows an `E2` chip directly after the level chip, whose color is the gradient value for 2 out of 6

#### Scenario: Relic slot-fill count reflects equipped slots

- **WHEN** a character has relics with a non-null `setId` in 4 of the 6 slots
- **THEN** the summary shows a `Relics 4/6` chip whose color is the gradient value for 4 out of 6

#### Scenario: Traces indicator reflects attainment

- **WHEN** a character's `tracesAttained` is true
- **THEN** the traces chip renders in the complete (teal) end of the gradient; when false, it renders in the uninvested (rust) end

#### Scenario: Score badge stays in the overlay

- **WHEN** a character has build or Light Cone preferences and a calculated build score
- **THEN** the score badge renders in the card-image overlay (not in the body summary), showing the blended build score

### Requirement: Card equipment section clustering

The HSR character card's edit body SHALL cluster equipment concerns into two labeled section groups using the canonical shared group pattern (`.card-section-group` + `.card-section-group-header`, N2E Console precedent): a "Light Cone" group containing the cone equip section and the preference-dialog launcher, and a "Relics" group containing the relic slot grid and the Target Build readout. Character progression sections (Level, Eidolons, Traces, in that order) SHALL remain ungrouped above them. Groups use the neutral shared styling — no per-game accent.

#### Scenario: Light Cone group composition

- **WHEN** the card is in edit view
- **THEN** a section group labeled "Light Cone" contains the equip controls and the Light Cone preferences launcher, in that order

#### Scenario: Relics group composition

- **WHEN** the card is in edit view
- **THEN** a section group labeled "Relics" contains the relic slot grid and, when present, the Target Build readout

#### Scenario: Progression sections stay ungrouped

- **WHEN** the card is in edit view
- **THEN** the Level, Eidolons, and Traces sections render in that order before the two groups and inside neither
