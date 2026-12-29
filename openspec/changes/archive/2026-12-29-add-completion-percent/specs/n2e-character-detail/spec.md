# Spec Delta

## MODIFIED Requirements

### Requirement: N2E card collapsed summary composition

The N2E character card's collapsed summary (`.game-card-static-summary`) SHALL contain exactly two child blocks: a stat chips row and a one-line equipment digest. No editing affordances (buttons, clickable slots) SHALL appear in the collapsed summary. The header `ScoreBadge` SHALL be the only cartridge-score display (completion has its own header readout, see `shared-completion-percent`) — the summary SHALL NOT include a cartridge-score chip.

#### Scenario: Stat chips row displays investment progress

- **WHEN** the card is in collapsed (non-editing) state
- **THEN** `.game-card-static-stats` renders `Lv {level}` and `A {awakeningCount}/6` chips colored by `getProgressStyle`, and no `Cart {score}%` chip is present

#### Scenario: Equipment one-liner shows arc and cartridge digest

- **WHEN** the card is in collapsed state and arc and/or cartridge are equipped
- **THEN** `.game-card-static-line` shows arc name (teal) and/or cartridge name + rarity + Lv (teal), separated by `·`

#### Scenario: No equipment shows dash placeholder

- **WHEN** the card is in collapsed state and neither arc nor cartridge is equipped
- **THEN** `.game-card-static-line` shows `—` with the `.no-equip` class
