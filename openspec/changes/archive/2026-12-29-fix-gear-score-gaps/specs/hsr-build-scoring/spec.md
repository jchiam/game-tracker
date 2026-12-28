# Spec Delta

## MODIFIED Requirements

### Requirement: Blended build score composition

The system SHALL compute an overall HSR build score in 0–100 as a weighted blend of two sides: a cone term (weight 0.25) derived from the equipped Light Cone's rank in the character's Light Cone preference list, and the relic score (weight 0.75) as defined by hsr-relic-scoring, unchanged. With no Light Cone preferences the relic score alone SHALL determine the score; with them, a `-1` relic score SHALL count as 0 at full weight. The relic score formula itself and the shared scoring core (see shared-equipment-scoring) SHALL NOT change.

#### Scenario: Both sides active

- **WHEN** a character has Light Cone preferences and relic preferences, an equipped cone ranked #1, and a relic score of 80
- **THEN** the build score is `(0.25 × 1.0 + 0.75 × 0.80) × 100 = 85`

#### Scenario: Relic side only (cone don't-care)

- **WHEN** a character has an empty Light Cone preference list and a relic score of 80
- **THEN** the build score is 80 — identical to the relic score, regardless of any equipped cone

#### Scenario: Cone side only

- **WHEN** a character has Light Cone preferences and an equipped #1 cone but the relic score is `-1` (no relic preferences or no relics)
- **THEN** the build score is 25: the cone term at its own weight, and 0 for relics

### Requirement: Insufficient-data sentinel

The build score SHALL be `-1` only when both sides are insufficient: the relic score is `-1` (per hsr-relic-scoring) and the Light Cone preference list is empty. A character with only Light Cone preferences SHALL receive a numeric score of at most 25, from the cone term at its own weight.

#### Scenario: Neither side active

- **WHEN** a character has no relic preferences, no relics, and an empty Light Cone preference list
- **THEN** the build score is `-1` and the score badge hides

#### Scenario: Cone preferences declared, gear misses

- **WHEN** a character has Light Cone preferences, an off-build or absent cone, and a `-1` relic score
- **THEN** the build score is 0 (not `-1`)
