# sp-implement-catalog Specification

## Purpose

Generated catalog of Silver Palace Implement sets (the four-slot gear layer), consumed at runtime via `ALL_SP_IMPLEMENT_SETS`, under hand-assigned ids frozen once shipped; plus the curated seed that is its source of truth and the hand-maintained Implement slot model.

## Requirements

### Requirement: Implement set catalog data file

The system SHALL maintain a generated catalog in `src/data/silver-palace/implementSets.ts`, exporting an `SpImplementSet` interface and `const ALL_SP_IMPLEMENT_SETS: SpImplementSet[]`. Each entry SHALL have `id`, `name`, `shortName`, `pieces` (the piece name for each of the four slots, keyed by slot id), and `imageUrl` (`/assets/silver-palace/implement-sets/{id}.webp`). Entries SHALL be ordered by name ascending. The catalog SHALL NOT carry set bonus text, stats, rarity, or drop sources.

#### Scenario: Catalog accessible at runtime

- **WHEN** any component imports `ALL_SP_IMPLEMENT_SETS` from `@/data/silver-palace/implementSets`
- **THEN** the full array of `SpImplementSet` entries is available with `id`, `name`, `shortName`, `pieces`, and `imageUrl` fields

#### Scenario: Every set spans all four slots

- **WHEN** the catalog is regenerated
- **THEN** every entry's `pieces` holds a non-empty name for `head`, `neck`, `secondary`, and `accessory`

#### Scenario: Order

- **WHEN** the catalog is regenerated
- **THEN** its entries are alphabetical by `name`

### Requirement: Implement set ids are hand-assigned and frozen

An Implement set's `id` SHALL be a kebab-case slug assigned by hand in the seed, unique within the catalog and never derived from the name by code. Once shipped it SHALL NOT change: a rename in the game changes `name`, never `id`. Tracked equipped-set and preferred-set values key on this id.

#### Scenario: Id taken from the seed

- **WHEN** the seed holds a set with `id: 'embers-and-flame'`
- **THEN** the emitted entry has `id: 'embers-and-flame'`

#### Scenario: Name corrected after launch

- **WHEN** a set's `name` changes in the seed and its `id` does not
- **THEN** the regenerated entry carries the new `name` under the same `id`, and tracked rows keyed on it still resolve

#### Scenario: Id removed from the seed

- **WHEN** a committed set id is missing from the seed
- **THEN** the generator aborts unless `--allow-removals` is passed (see `sp-data-pipeline`)

### Requirement: Implement set seed is the source of truth

The system SHALL maintain the curated seed `scripts/seeds/sp-implement-sets.json`, a JSON array entered by hand, from which the catalog is generated. Each entry SHALL carry `id`, `name`, `shortName`, `pieces` (`{ head, neck, secondary, accessory }`, each a non-empty string), and `imageSource` (an https URL or `null`), and MAY carry `crop` and a free-text `note`. Names SHALL be the launch names as a person reads them in Prydwen or Fandom, never the fan wiki's.

#### Scenario: Seed entry reaches the catalog

- **WHEN** the seed holds a valid entry
- **THEN** the regenerated catalog contains exactly one `SpImplementSet` for it, without the seed-only `imageSource`, `crop`, and `note` fields

#### Scenario: Launch seed

- **WHEN** the committed launch seed is generated
- **THEN** the catalog holds the 16 launch sets

#### Scenario: Invalid seed aborts the run

- **WHEN** a seed entry is missing a required field, has a non-kebab-case or duplicate `id`, an empty `shortName`, a `pieces` object missing a slot or holding an empty name, an `imageSource` that is neither an https URL nor `null`, or a malformed `crop`
- **THEN** the generator exits non-zero naming the seed and entry before any upload or write

### Requirement: Implement set catalog is generated, not hand-authored

`src/data/silver-palace/implementSets.ts` SHALL be produced exclusively by `scripts/update-sp-data.mjs` and SHALL never be hand-edited. A correction SHALL be made in the seed, and the script rerun.

#### Scenario: Catalog change needed

- **WHEN** a set's catalog data is wrong or missing
- **THEN** the fix is made in `scripts/seeds/sp-implement-sets.json` and the file regenerated, never by editing `implementSets.ts` directly

### Requirement: Implement slot model is single-sourced

The four Implement slots SHALL be declared once, in slot order, in a hand-maintained `src/data/silver-palace/implements.ts`: ids `head`, `neck`, `secondary`, `accessory`, labelled `Head`, `Neck`, `Secondary Weapon`, `Accessory`, each with a short glyph for the empty slot cell. The file's header SHALL state that it is game knowledge maintained by hand, not generated. The editor, the card, Set Fill, and the gap rules SHALL read slot order and labels from it.

#### Scenario: Slot order

- **WHEN** the card's slot grid or the editor's slot cards render
- **THEN** they appear in the order Head, Neck, Secondary Weapon, Accessory

#### Scenario: Not overwritten by the generator

- **WHEN** the update script runs
- **THEN** `implements.ts` is left unchanged

### Requirement: Implement set icon resolution

`src/lib/imagekit.ts` SHALL resolve an Implement set's local icon path to an ImageKit URL with a width transform suited to the slot grid, falling back to the local path when ImageKit is not configured. A set whose seed `imageSource` is `null` SHALL still resolve to its path; the slot cell SHALL fall back to its glyph when the image fails to load.

#### Scenario: Icon resolved

- **WHEN** a slot cell renders an equipped set with ImageKit configured
- **THEN** the image URL is the ImageKit URL for `/assets/silver-palace/implement-sets/{id}.webp` with the width transform

#### Scenario: Image missing

- **WHEN** a set's icon fails to load
- **THEN** the cell shows the slot glyph in the active state
