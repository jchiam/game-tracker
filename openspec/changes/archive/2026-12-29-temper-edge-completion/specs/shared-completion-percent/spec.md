# Spec Delta

## MODIFIED Requirements

### Requirement: Completion does not change gaps or the equipment score

Completion SHALL NOT be an input to any gap rule, the Priority view, the Grind Brief, the equipment score, or its grade.

#### Scenario: Low level with perfect relics

- **WHEN** an HSR character is at level 20 with a relic score of 100
- **THEN** its relic score gap is closed and its level gap is open

## ADDED Requirements

### Requirement: Completion colours the card edge

The temper edge of every roster card and tile SHALL show completion on the shared investment gradient. The equipment score SHALL NOT affect it.

#### Scenario: Good gear on a low-level character

- **WHEN** an HSR character has a build score of 95 and a completion of 45
- **THEN** its edge has the gradient colour for 45, not 95

#### Scenario: Game without an equipment score

- **WHEN** an SP character card is rendered
- **THEN** it has an edge in its completion colour
