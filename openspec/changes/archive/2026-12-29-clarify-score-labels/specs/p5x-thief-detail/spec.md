# Spec Delta

## MODIFIED Requirements

### Requirement: Revelation score header badge

The Thief card SHALL render a revelation-score badge in `GameCardShell`'s `headerExtra` slot
when `calculateRevelationScore(thief)` returns a non-negative score, through the shared score
badge (`shared-score-badge`). The badge SHALL display the score as a whole number and carry a
grade class derived from the score. When the score is `-1` (insufficient data), no badge is
rendered.

Grade thresholds SHALL match the shared `getScoreGrade` scale (S ≥ 90, A ≥ 70, B ≥ 50, C ≥ 30,
else D).

#### Scenario: Badge shown when a score is computed

- **WHEN** a Thief has revelation preferences and at least one equipped card, yielding a score ≥ 0
- **THEN** a score badge is rendered in the card header showing the score as a whole number with its grade class

#### Scenario: Grade class reflects the score

- **WHEN** the computed score is 82
- **THEN** the badge carries the A grade class (score ≥ 70 and < 90)

#### Scenario: No badge on insufficient data

- **WHEN** `calculateRevelationScore(thief)` returns `-1`
- **THEN** no score badge is rendered in the card header
