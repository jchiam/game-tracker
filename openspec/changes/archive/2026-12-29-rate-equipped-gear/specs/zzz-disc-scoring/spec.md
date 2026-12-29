# Spec Delta

## MODIFIED Requirements

### Requirement: Disc equipment-match score

The system SHALL compute a 0–100 disc equipment-match score per tracked agent from a gear config (`src/utils/discScoring.ts`) passed to the shared `defineGear`, weighting set match 0.35, main-stat match 0.30, and substat match 0.35. The score SHALL return the `-1` sentinel when the agent has no build preferences set or no discs equipped, which hides the score badge.

#### Scenario: No preferences

- **WHEN** an agent has discs equipped but no suit picks, no main-stat chains, and no substat chain
- **THEN** the score is `-1` and no badge renders

#### Scenario: No equipment

- **WHEN** an agent has preferences set but all six disc slots are empty
- **THEN** the score is `-1` and no badge renders

#### Scenario: Perfect match

- **WHEN** all equipped discs match the preferred suits, every variable-slot main stat best-matches its chain head, and substats cover the achievable top matches
- **THEN** the score is 100 and the badge shows grade S
