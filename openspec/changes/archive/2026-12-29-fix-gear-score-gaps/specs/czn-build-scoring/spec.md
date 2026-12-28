# Spec Delta

## MODIFIED Requirements

### Requirement: Blended combatant build score

The system SHALL compute an overall CZN build score blending the unchanged fragment score with a Partner preference-rank term: when both sides are active, `0.25 × partnerTerm + 0.75 × (fragmentScore / 100)`, scaled to 0–100. An empty Partner preference list is don't-care (fragment score passes through unchanged), and with a non-empty preference list a `-1` fragment score counts as 0 at its full weight, so the Partner term contributes at most 25. The function SHALL return `-1` only when both sides are inactive. The fragment scorer SHALL NOT be modified by the blend.

#### Scenario: Both sides active

- **WHEN** a combatant has a non-empty Partner preference list and a fragment score of 80, with the ranked #1 Partner equipped
- **THEN** the build score is `(0.25 × 1.0 + 0.75 × 0.8) × 100 = 85`

#### Scenario: Empty preference list is don't-care

- **WHEN** a combatant has no Partner preferences and a fragment score of 72
- **THEN** the build score is exactly 72

#### Scenario: Partner side alone

- **WHEN** a combatant has Partner preferences but the fragment score is `-1`
- **THEN** the build score is the Partner term × 25 (25 for the ranked #1 choice, never 100)

#### Scenario: Both sides inactive

- **WHEN** a combatant has no Partner preferences and a `-1` fragment score
- **THEN** the build score is `-1`
