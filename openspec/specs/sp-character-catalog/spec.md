# sp-character-catalog Specification

## Purpose

Generated catalog of Silver Palace Characters, consumed at runtime via `ALL_SP_CHARACTERS`, under hand-assigned ids frozen once shipped, carrying Reactor Attribute, Identity, and Combat Style as open strings so new values are data, not code, with the avatar variants of a character that has more than one form; plus the curated seed that is its source of truth.

## Requirements

### Requirement: Character catalog data file

The system SHALL maintain a static catalog of Silver Palace Characters in `src/data/silver-palace/characters.ts`, exporting `SpCharacter`, `SpCharacterVariant`, and `ALL_SP_CHARACTERS`. Each entry SHALL have `id`, `name`, `rarity` (`4 | 5`), `attribute` (Reactor Attribute), `identity`, `combatStyle` (string or `null`), `imageUrl` (`/assets/silver-palace/characters/{id}.webp`), and `variants` (list or `null`). Entries SHALL be ordered by rarity descending, then name ascending.

#### Scenario: Catalog accessible at runtime

- **WHEN** any component imports `ALL_SP_CHARACTERS` from `@/data/silver-palace/characters`
- **THEN** the full array of `SpCharacter` entries is available with `id`, `name`, `rarity`, `attribute`, `identity`, `combatStyle`, `imageUrl`, and `variants` fields

#### Scenario: Two rarity tiers

- **WHEN** the catalog is regenerated
- **THEN** every entry's `rarity` is 4 or 5, 5★ entries first, alphabetical by name within a rarity

### Requirement: Character ids are hand-assigned and frozen

A Character's `id` SHALL be a kebab-case slug assigned by hand in the seed (the slug of the launch name, e.g. `cynthia-ii`, `captain-kaboom`), unique within the catalog and never derived from the name by code. Once shipped it SHALL NOT change: a rename in the game changes `name`, never `id`. Tracked rows and party members key on this id.

#### Scenario: Id is the stable key

- **WHEN** the catalog is regenerated from the seed
- **THEN** each entry's `id` is the seed entry's `id` unchanged, so tracked rows keyed on it survive regeneration

#### Scenario: Character renamed in the game

- **WHEN** a character's name changes in the game
- **THEN** the seed entry's `name` is edited, its `id` is kept, and tracked rows still resolve

#### Scenario: Id removed from the seed

- **WHEN** a committed character id is missing from the seed
- **THEN** the generator aborts unless `--allow-removals` is passed (see `sp-data-pipeline`)

### Requirement: Taxonomy stored as open strings

`attribute`, `identity`, and `combatStyle` SHALL carry the seed's values unmodified and SHALL be typed as open `string` fields (never closed unions). Attribute and Identity badge colours and labels SHALL come from lookup maps in `src/pages/silver-palace/components/characterBadges.ts`, with a neutral fallback that shows the raw string for an unknown value, so a new or renamed Attribute or Identity ships as data.

#### Scenario: Known value

- **WHEN** a Character's `attribute` or `identity` has an entry in the badge map
- **THEN** its badge renders with that entry's modifier

#### Scenario: Unknown value appears in a later seed edit

- **WHEN** the seed introduces an `attribute` or `identity` string with no badge-map entry
- **THEN** the character card still renders, showing the raw string with the neutral fallback badge style, with no code change required

### Requirement: Combat style is catalog-only

`combatStyle` SHALL be present on each catalog entry as a string or `null`, and SHALL be `null` for every launch entry, because the launch names of the Combat Styles are unsettled. The app SHALL NOT use it: no badge, no roster filter, and no search key. Nothing in the app SHALL depend on the Combat Style vocabulary.

#### Scenario: Launch entries carry no combat style

- **WHEN** the catalog is generated from the launch seed
- **THEN** every entry has `combatStyle: null`

#### Scenario: Combat style carried but not surfaced

- **WHEN** a later seed edit gives a Character a `combatStyle` value
- **THEN** the value is present in the catalog entry and is not rendered on the card, offered as a filter, or matched by the roster search

### Requirement: Avatar variants

A Character that has more than one form SHALL carry `variants`: a list of at least two `SpCharacterVariant` entries in seed order, each with `id` (kebab-case, unique within the character), `label`, and `imageUrl` (`/assets/silver-palace/characters/{characterId}--{variantId}.webp`). Every other Character SHALL have `variants: null`. A Character with variants remains one catalog entry and one roster entry, and keeps its own `imageUrl` for places that show the catalog entry with no tracked row.

#### Scenario: Detective has two variants

- **WHEN** the catalog is generated from the launch seed
- **THEN** the single `detective` entry carries two variants in this order: `male` (label "Male", `/assets/silver-palace/characters/detective--male.webp`) and `female` (label "Female", `/assets/silver-palace/characters/detective--female.webp`)

#### Scenario: Character without variants

- **WHEN** a seed entry carries no `variants`
- **THEN** its catalog entry has `variants: null`

#### Scenario: Catalog entry shown without a tracked row

- **WHEN** the Add modal lists the Detective, which has no tracked row yet
- **THEN** it shows the entry's own `imageUrl`

### Requirement: Character seed is the source of truth

The system SHALL maintain the curated seed `scripts/seeds/sp-characters.json`, a JSON array entered by hand, from which the catalog is generated. It is the source of truth, not an overlay on a fetched list. Each entry SHALL carry `id`, `name`, `rarity` (4 or 5), `attribute`, `identity`, `combatStyle` (string or `null`), and `imageSource` (an https URL or `null`), and MAY carry `crop`, `variants`, and a free-text `note`.

#### Scenario: Seed entry reaches the catalog

- **WHEN** the seed holds a valid entry
- **THEN** the regenerated catalog contains exactly one `SpCharacter` for it, without the seed-only `imageSource`, `crop`, and `note` fields

#### Scenario: Launch seed

- **WHEN** the committed launch seed is generated
- **THEN** the catalog holds the 20 launch characters

#### Scenario: Invalid entry aborts the run

- **WHEN** an entry is missing a required field, has a non-kebab-case or duplicate `id`, a rarity other than 4 or 5, an `imageSource` that is neither an https URL nor `null`, or a malformed `crop`
- **THEN** the generator exits non-zero naming the seed and entry before any upload or write

### Requirement: Variants are part of the character's seed entry

A character seed entry MAY carry `variants`: at least two objects of `{ id, label, imageSource }`, each MAY add a `crop`, with a kebab-case `id` unique within the character, a non-empty `label`, and an https `imageSource`. There SHALL be no separate variants file or section.

#### Scenario: Variants reach the catalog

- **WHEN** the `detective` seed entry carries `variants` `male` then `female`
- **THEN** the regenerated `detective` entry carries those two variants in that order

#### Scenario: Invalid variants abort the run

- **WHEN** an entry's `variants` lists fewer than two variants, repeats a variant `id`, or holds a variant with a non-kebab-case `id`, an empty `label`, or a non-https `imageSource`
- **THEN** the generator exits non-zero naming the seed and entry before any upload or write

### Requirement: Character catalog is generated, not hand-authored

`src/data/silver-palace/characters.ts` SHALL be produced exclusively by `scripts/update-sp-data.mjs` and SHALL never be hand-edited, per the repo-wide `src/data` rule. A correction SHALL be made in the seed, and the script rerun.

#### Scenario: Catalog change needed

- **WHEN** a Character's catalog data is wrong or missing
- **THEN** the fix is made in `scripts/seeds/sp-characters.json` and the file regenerated — never by editing `characters.ts` directly
