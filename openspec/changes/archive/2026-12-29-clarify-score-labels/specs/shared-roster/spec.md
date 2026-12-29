# Spec Delta

## ADDED Requirements

### Requirement: Gear score sort label

In every game with a sort by equipment score, the sort button SHALL read `Gear` while that sort is active, and its tooltip SHALL describe it as "by Gear Score". The label SHALL NOT be a star, which marks favorites.

#### Scenario: Gear sort active

- **WHEN** the HSR roster is sorted by build score
- **THEN** the sort button reads `Gear` and its tooltip says "Sorted by Gear Score"

#### Scenario: Same wording in every game

- **WHEN** the N2E or P5X roster is sorted by cartridge or revelation score
- **THEN** the sort button and tooltip use the same words as in HSR
