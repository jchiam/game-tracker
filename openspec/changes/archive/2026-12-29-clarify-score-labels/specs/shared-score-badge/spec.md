# Spec Delta

## ADDED Requirements

### Requirement: Labelled gear score badge

The system SHALL provide one shared score badge for every game. It SHALL render nothing when the score is negative (insufficient data), and otherwise the visible label `Gear`, the grade letter from the shared grade scale, and the score rounded to a whole number (data font role, tabular numerals) without a percent sign. It SHALL NOT render a rail or other progress bar. It SHALL carry a `grade-{s..d}` class.

#### Scenario: Scored entity shows a labelled score

- **WHEN** the badge receives a score of 58
- **THEN** it reads `Gear`, `B`, and `58` in that order, with no percent sign, under a `grade-b` class

#### Scenario: No progress bar

- **WHEN** the badge renders any score
- **THEN** it contains no rail or marker

#### Scenario: Insufficient data renders nothing

- **WHEN** the badge receives a negative score
- **THEN** it renders nothing

### Requirement: One grade-color token ramp

The system SHALL define one game-agnostic grade-color token ramp (`--color-score-grade-{s..d}`) used by the shared badge for all games. Per-game score-color tokens SHALL NOT be defined. The badge's score number SHALL be coloured by `--color-score-grade-{grade}`.

#### Scenario: Readout colours from the shared ramp

- **WHEN** the badge renders any grade
- **THEN** the score number's colour derives from `--color-score-grade-{grade}` with no per-game score token

#### Scenario: Single badge class system

- **WHEN** any game renders a score badge
- **THEN** it uses the shared `.score-badge` class with a `grade-{s..d}` modifier and no game-specific badge class

## REMOVED Requirements

### Requirement: Shared score badge component

**Reason**: The badge no longer renders a percentage or a rail, so its rail scenarios no longer hold.

**Migration**: Replaced by "Labelled gear score badge", which keeps the shared component, the sentinel, and the grade class.

### Requirement: Unified grade-color token ramp

**Reason**: The rail it also described is removed.

**Migration**: Replaced by "One grade-color token ramp", which keeps the tokens and the single badge class.
