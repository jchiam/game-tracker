# Spec Delta

## ADDED Requirements

### Requirement: GameCardShell shows completion on the temper edge

`GameCardShell` SHALL accept an optional `completion` prop (`shared-completion-percent`). When it is given, the shell SHALL set `--temper` inline on the card root to the shared investment gradient colour at the unrounded percentage and add the `has-temper-edge` class. When it is omitted, the shell SHALL set neither. Every roster-modality game SHALL pass it; collection-modality trackers SHALL NOT.

#### Scenario: Card wears its completion colour

- **WHEN** `GameCardShell` receives a completion of 92 percent
- **THEN** the `.game-card` root has the `has-temper-edge` class and an inline `--temper` equal to the shared gradient colour at 92% investment

#### Scenario: Zero completion still has an edge

- **WHEN** `GameCardShell` receives a completion of 0 percent
- **THEN** the root has the `has-temper-edge` class and the gradient's uninvested colour

#### Scenario: Absence falls back neutrally

- **WHEN** `GameCardShell` receives no `completion`
- **THEN** the root has no `has-temper-edge` class and no inline `--temper`, rendering as before the feature existed

#### Scenario: Gear does not affect the edge

- **WHEN** two HSR characters have the same completion and different build scores
- **THEN** their edges have the same colour

#### Scenario: Colour comes from the shared gradient

- **WHEN** the inline `--temper` value is compared with `getProgressStyle(percent, 0, 100).color`
- **THEN** they are identical, so the edge, the completion readout, and the investment sliders all speak the same ramp

## REMOVED Requirements

### Requirement: GameCardShell renders the anodized temper edge

**Reason**: The edge no longer takes an equipment score, and there is no insufficient-data sentinel.

**Migration**: Pass the entity's `completion` instead of `temperScore`; see "GameCardShell shows completion on the temper edge".
