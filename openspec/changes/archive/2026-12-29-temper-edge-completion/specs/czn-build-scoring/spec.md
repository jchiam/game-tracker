# Spec Delta

## MODIFIED Requirements

### Requirement: Score badge on combatant card

The combatant card SHALL render the blended build score via the shared score badge in the card header extra slot (hidden on the `-1` sentinel) with the grade derived from the shared grade bands. The score value SHALL appear nowhere else on the card as text.

#### Scenario: Badge grade

- **WHEN** a combatant's build score computes to 72
- **THEN** the header badge renders grade A with the score value

#### Scenario: Badge hidden

- **WHEN** a combatant's build score is `-1`
- **THEN** no score badge renders
