# Spec Delta

## ADDED Requirements

### Requirement: Removing a relic empties its slot

Removing a relic SHALL leave the slot in the same state as a slot that never held one, at once and without a reload. An emptied slot SHALL NOT count as equipped gear in any score, chip, or gap.

#### Scenario: Last relic removed

- **WHEN** a character has relic preferences and the user removes its only equipped relic
- **THEN** its relic score is the insufficient-data sentinel immediately, the same as after a reload
