# Spec Delta

## ADDED Requirements

### Requirement: Method progress field

The system SHALL track a Character's Method progress as one ordered integer `methodProgress`, 0–2, defaulting to 0 on add: `0` the four levelled Methods (Basic Attack, Skill, Ultimate, Tactical Assault) are not all at Lv 9, `1` all four are at Lv 9 and wait on rare items, `2` all four are at Lv 10. It SHALL describe base levels only. The rare items vary by Character, so the system SHALL NOT name or picture them.

#### Scenario: Default on add

- **WHEN** a Character is added to the roster
- **THEN** its `methodProgress` is `0`

#### Scenario: Existing characters

- **WHEN** a Character tracked before this field existed is loaded
- **THEN** its `methodProgress` is `0`

#### Scenario: Some Methods at Lv 10

- **WHEN** a Character has its Ultimate at Lv 10 and its other three Methods at Lv 9
- **THEN** it is recorded as `1`, because `2` needs all four at Lv 10

### Requirement: Method progress updates

Updates to `methodProgress` SHALL be clamped to 0–2 and applied optimistically, and the database SHALL reject a value outside the range.

#### Scenario: Progress updated

- **WHEN** user sets Method progress to 0, 1, or 2
- **THEN** the value is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Progress clamped

- **WHEN** an update would set `methodProgress` below 0 or above 2
- **THEN** the persisted value is clamped to 0 or 2 respectively

#### Scenario: Database rejects out-of-range values

- **WHEN** a row with `method_progress` outside 0–2 is written to `sp_tracked_characters`
- **THEN** the write is rejected

### Requirement: Method summary chip

The collapsed card SHALL show one Method chip after the Psyche chip: "Gated" when `methodProgress` is `1`; "Methods ✓" when it is `2`; and no Method chip when it is `0`. Neither chip SHALL carry an icon.

#### Scenario: Gated chip shown

- **WHEN** a card renders collapsed with `methodProgress` `1`
- **THEN** a "Gated" chip is shown with no image

#### Scenario: Maxed chip shown

- **WHEN** a card renders collapsed with `methodProgress` `2`
- **THEN** a "Methods ✓" chip is shown and no "Gated" chip is present

#### Scenario: No chip at zero

- **WHEN** a card renders collapsed with `methodProgress` `0`
- **THEN** no Method chip is present

### Requirement: Method progress edit control

The card's edit body SHALL show a "Methods" section with one segmented control offering "Lv9" and "Lv10", in that order, where deselecting the active option returns to `0`. The section's value readout SHALL be "Maxed" at `2`, "Gated" at `1`, and an em dash at `0`.

#### Scenario: Selecting a milestone

- **WHEN** user selects "Lv9" or "Lv10"
- **THEN** `methodProgress` is set to `1` or `2` respectively

#### Scenario: Deselecting returns to zero

- **WHEN** user deselects the active milestone
- **THEN** `methodProgress` is set to `0`

#### Scenario: Readout reflects state

- **WHEN** the Methods section renders at `methodProgress` `2`, `1`, or `0`
- **THEN** its value readout is "Maxed", "Gated", or an em dash respectively

### Requirement: Method-gated roster filter

The roster toolbar SHALL offer a "Method-gated" filter chip, with no icon, that narrows the roster to Characters whose `methodProgress` is `1`. It SHALL follow the shared `roster-predicate-filter` behaviour and compose with search and sort. Its pill and ghost tag SHALL use the text "Method-gated" alone.

#### Scenario: Filter narrows the roster

- **WHEN** user activates the "Method-gated" chip
- **THEN** only Characters with `methodProgress` `1` are shown

#### Scenario: Filter cleared

- **WHEN** user deactivates the "Method-gated" chip
- **THEN** every tracked Character matching the current search is shown again

#### Scenario: Filter composes with search and sort

- **WHEN** the chip is active with a search term and a non-default sort, including completion
- **THEN** only Method-gated Characters matching the search are shown, in the selected order

#### Scenario: No character is gated

- **WHEN** the chip is active and no tracked Character has `methodProgress` `1`
- **THEN** the roster shows "No Method-gated characters found."

## MODIFIED Requirements

### Requirement: Character card composition

The character card SHALL be composed from the shared Game Card Shell: portrait with favorite/remove/edit controls, rarity indicator (4★/5★), attribute and identity badges, chips `Lv {level}`, `P{psyche}` and any Method chip, the Motive line (`sp-motive-tracking`) then the Implement digest line (`sp-implement-tracking`), and edit sections Level, Psyche, Methods, Avatar (only with variants), Motive, Preferred Motives, Implements, in that order. It SHALL NOT show combat style or re-implement shell mechanics.

#### Scenario: Card renders shell slots

- **WHEN** a tracked character renders in the roster grid
- **THEN** the card shows the portrait, the rarity indicator, the attribute and identity badges, the `Lv {n}` and `P{n}` chips, the Motive summary line, and the Implement digest line below it

#### Scenario: Edit mode sections for a character with variants

- **WHEN** user toggles the Detective's card into edit mode
- **THEN** Level (slider 1–80), Psyche (segmented rung P0–P6), Methods (segmented control), Avatar (segmented control), Motive, Preferred Motives, and Implements are shown in that order

#### Scenario: Edit mode sections for a character without variants

- **WHEN** user toggles the card of a Character with `variants: null` into edit mode
- **THEN** Level, Psyche, Methods, Motive, Preferred Motives, and Implements are shown in that order, with no Avatar section
