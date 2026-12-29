# sp-character-detail Specification

## Purpose

Silver Palace per-Character tracked fields: level (1–80), Psyche rank (P0–P6), favorite toggle, and the chosen avatar variant with its portrait resolution on the card and in party slots; plus the roster's sort modes and search keys and the character card's composition over the shared Game Card Shell.

## Requirements

### Requirement: Character level field

The system SHALL track a Character's level as an integer in the range 1–80, defaulting to 1 on add. Updates SHALL be clamped to this range before persisting. The cap SHALL be the constant `SP_MAX_LEVEL` in `src/hooks/silver-palace/characterLimits.ts`, which imports no service, and SHALL pair with the `level` CHECK on `sp_tracked_characters`.

#### Scenario: Level updated within range

- **WHEN** user sets a Character's level to a value between 1 and 80 inclusive
- **THEN** level is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Level clamped

- **WHEN** an update would set level below 1 or above 80
- **THEN** the persisted value is clamped to 1 or 80 respectively

### Requirement: Character Psyche field

The system SHALL track a Character's Psyche rank as an integer 0–6, defaulting to 0 on add, where 0 is the base state and 1–6 are the six duplicate unlocks. Updates SHALL be clamped to this range before persisting (`SP_MAX_PSYCHE`). It SHALL be displayed as `P{n}` and edited with a single-select rung control (P0–P6). The `P` prefix is presentation only: the stored value is the integer.

#### Scenario: Psyche updated

- **WHEN** user selects a Psyche rank 0–6
- **THEN** the value is updated optimistically and queued for DB write

#### Scenario: Psyche clamped

- **WHEN** an update would set Psyche below 0 or above 6
- **THEN** the persisted value is clamped to 0 or 6 respectively

#### Scenario: Psyche displayed with P prefix

- **WHEN** a character card renders a Psyche value `n`
- **THEN** it is shown as `P{n}` (e.g. `P0`, `P6`)

### Requirement: Favorite toggle

The system SHALL track a Character's favorite status as a boolean, defaulting to false on add, and SHALL allow toggling it optimistically, reverting on failure. Favorited characters sort ahead of non-favorited characters in the roster.

#### Scenario: Favorite toggled

- **WHEN** user toggles favorite on a character card
- **THEN** `isFavorited` updates in local state immediately and persists via debounced save

### Requirement: Avatar variant field

The system SHALL track the chosen avatar of a Character as `avatarVariant`: the `id` of one of the Character's catalog `variants`, or `null`, defaulting to `null` on add. It SHALL be stored per user on the tracked row (`avatar_variant`, nullable text with no vocabulary constraint, because the variant ids are catalog data).

#### Scenario: Default on add

- **WHEN** a Character is added to the roster
- **THEN** its `avatarVariant` is `null`

#### Scenario: Choice persists

- **WHEN** a Character saved with `avatarVariant: 'female'` is reloaded
- **THEN** the tracked Character carries `avatarVariant: 'female'`

### Requirement: Avatar control

The card SHALL show a segmented control labelled "Avatar", with one option per variant labelled with the variant's `label`, only for a Character whose catalog `variants` is non-null. Selecting an option SHALL store that variant's `id` as `avatarVariant`. With a `null` or stale `avatarVariant` the control SHALL show the first variant as selected. The control SHALL offer no way back to `null`.

#### Scenario: Avatar control shown for a character with variants

- **WHEN** the Detective's card is in edit mode
- **THEN** an "Avatar" control offers "Male" and "Female", in catalog order

#### Scenario: Default selection

- **WHEN** the Detective is tracked with `avatarVariant: null`, or with an id no longer among its catalog variants
- **THEN** the control shows the first variant ("Male") as selected, matching the portrait shown

#### Scenario: No option clears the choice

- **WHEN** the "Avatar" control renders
- **THEN** every option is a variant, and none sets `avatarVariant` back to `null`

#### Scenario: Avatar control absent without variants

- **WHEN** the card of a Character whose `variants` is `null` is in edit mode
- **THEN** no "Avatar" control is rendered

#### Scenario: Variant chosen

- **WHEN** user selects a variant in the "Avatar" control
- **THEN** `avatarVariant` is set to that variant's `id` in local state immediately and queued for DB write

### Requirement: Portrait resolved from the avatar variant

The portrait of a tracked Character SHALL be picked by one pure resolver, `resolveCharacterImage(character, avatarVariant)` in `src/pages/silver-palace/components/characterImage.ts`, which returns the chosen variant's image, else the first variant's, else the Character's own `imageUrl`. The card and the party slots SHALL both take the portrait from it, and a party member the roster does not track SHALL be resolved with a `null` choice.

#### Scenario: Chosen variant on the card

- **WHEN** the Detective is tracked with `avatarVariant: 'female'`
- **THEN** the card's portrait is the `female` variant's `imageUrl`

#### Scenario: No choice made

- **WHEN** a Character with variants is tracked with `avatarVariant: null`
- **THEN** the card's portrait is the first variant's `imageUrl` (the Detective's `male`)

#### Scenario: Stale variant id

- **WHEN** a tracked row's `avatarVariant` names an id no longer among the Character's catalog variants
- **THEN** the portrait is the first variant's `imageUrl` and no error is shown

#### Scenario: Character without variants

- **WHEN** a Character whose `variants` is `null` is tracked, whatever its `avatarVariant`
- **THEN** the portrait is the Character's own `imageUrl`

#### Scenario: Default in a party slot

- **WHEN** a party holds the Detective and the roster tracks the Detective with `avatarVariant: null`
- **THEN** the party slot shows the first variant's portrait, the same one the card shows

#### Scenario: Chosen variant in a party slot

- **WHEN** a party holds the Detective and the roster tracks the Detective with `avatarVariant: 'male'`
- **THEN** the party slot shows the `male` variant's portrait

#### Scenario: Party member not in the roster

- **WHEN** a party holds the Detective and the roster does not track the Detective
- **THEN** the party slot and the party's character list show the first variant's portrait

#### Scenario: Party member not in the roster

- **WHEN** a party holds a Character that is not in the tracked roster
- **THEN** the party slot shows that Character's catalog `imageUrl`

### Requirement: SP roster sort modes

The roster view SHALL offer three sort modes: alphabetical (the default), level, highest first, and completion, highest first (see `shared-completion-percent`). All apply within the shared favorited-first ordering.

#### Scenario: Level sort selected

- **WHEN** user switches the roster sort to level
- **THEN** characters are ordered by level descending within the favorite and non-favorite groups

#### Scenario: Alphabetical sort

- **WHEN** the roster sort is alphabetical
- **THEN** characters are ordered by name within the favorite and non-favorite groups

### Requirement: SP roster search keys

The roster search SHALL match characters against `name`, `attribute`, and `identity` using the shared fuzzy search. `combatStyle` SHALL NOT be a search key.

#### Scenario: Search by attribute

- **WHEN** user types `Ignis` in the roster search
- **THEN** characters whose attribute is Ignis are listed

#### Scenario: Search by identity

- **WHEN** user types `Guardian` in the roster search
- **THEN** characters whose Identity is Guardian are listed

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
