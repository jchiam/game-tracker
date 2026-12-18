# Spec Delta

## MODIFIED Requirements

### Requirement: Character card composition

The character card SHALL be composed from the shared Game Card Shell: header portrait with favorite/remove/edit controls, a rarity indicator (4★/5★), attribute and identity badges, summary chips `Lv {level}` and `P{psyche}`, two summary lines (the Motive line, see `sp-motive-tracking`, then the Implement digest line, see `sp-implement-tracking`), and edit sections in the order Level, Psyche, Avatar (only with variants), Motive, Preferred Motives, Implements. The card SHALL NOT render a combat style badge and SHALL NOT re-implement shell mechanics.

#### Scenario: Card renders shell slots

- **WHEN** a tracked character renders in the roster grid
- **THEN** the card shows the portrait, the rarity indicator, the attribute and identity badges, the `Lv {n}` and `P{n}` chips, the Motive summary line, and the Implement digest line below it

#### Scenario: Edit mode sections for a character with variants

- **WHEN** user toggles the Detective's card into edit mode
- **THEN** Level (slider 1–80), Psyche (segmented rung P0–P6), Avatar (segmented control), Motive, Preferred Motives, and Implements are shown in that order

#### Scenario: Edit mode sections for a character without variants

- **WHEN** user toggles the card of a Character with `variants: null` into edit mode
- **THEN** Level, Psyche, Motive, Preferred Motives, and Implements are shown in that order, with no Avatar section
