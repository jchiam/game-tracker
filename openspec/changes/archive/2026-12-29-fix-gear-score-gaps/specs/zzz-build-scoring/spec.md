# Spec Delta

## MODIFIED Requirements

### Requirement: Blended agent build score

The system SHALL compute an overall ZZZ build score in `src/utils/zzzBuildScore.ts` blending the unchanged disc score with a W-Engine preference-rank term: when both sides are active, `0.25 × engineTerm + 0.75 × (discScore / 100)`, scaled to 0–100. An empty W-Engine preference list is don't-care (disc score passes through unchanged), and with a non-empty preference list a `-1` disc score counts as 0 at its full weight, so the engine term contributes at most 25. The function SHALL return `-1` only when both sides are inactive. The disc scorer (`discScoring.ts`) SHALL NOT be modified by the blend.

#### Scenario: Both sides active

- **WHEN** an agent has a non-empty W-Engine preference list and a disc score of 80, with the ranked #1 engine equipped
- **THEN** the build score is `(0.25 × 1.0 + 0.75 × 0.8) × 100 = 85`

#### Scenario: Empty preference list is don't-care

- **WHEN** an agent has no W-Engine preferences and a disc score of 72
- **THEN** the build score is exactly 72

#### Scenario: Engine side alone

- **WHEN** an agent has W-Engine preferences but the disc score is `-1`
- **THEN** the build score is the engine term × 25 (25 for the ranked #1 choice, never 100)

#### Scenario: Both sides inactive

- **WHEN** an agent has no W-Engine preferences and a `-1` disc score
- **THEN** the build score is `-1`
