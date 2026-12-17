# sp-motive-catalog Specification

## Purpose

Generated catalog of Silver Palace Motives (the one-per-character weapon), consumed at runtime via `ALL_SP_MOTIVES`, under hand-assigned ids frozen once shipped so a Motive keeps its key when its name is corrected, carrying Identity as an open string in the Character Identity vocabulary; plus the curated seed that is its source of truth.

## Requirements

### Requirement: Motive catalog data file

The system SHALL maintain a static catalog of Silver Palace Motives in `src/data/silver-palace/motives.ts`, exporting an `SpMotive` interface and `const ALL_SP_MOTIVES: SpMotive[]`. Each entry SHALL have `id`, `name`, `rarity` (`3 | 4 | 5`), `identity` (string), and `imageUrl` (`/assets/silver-palace/motives/{id}.webp`). Entries SHALL be ordered by rarity descending, then name ascending. The catalog SHALL NOT carry the numeric game id, passive text, or stats.

#### Scenario: Catalog accessible at runtime

- **WHEN** any component imports `ALL_SP_MOTIVES` from `@/data/silver-palace/motives`
- **THEN** the full array of `SpMotive` entries is available with `id`, `name`, `rarity`, `identity`, and `imageUrl` fields

#### Scenario: Three rarity tiers

- **WHEN** the catalog is regenerated
- **THEN** every entry's `rarity` is 3, 4, or 5, highest rarity first, alphabetical by name within a rarity

### Requirement: Motive ids are hand-assigned and frozen

A Motive's `id` SHALL be a kebab-case slug assigned by hand in the seed, unique within the catalog and never derived from the name by code, so a name can be corrected, or repeat, without changing ids. At launch it is the slug of the launch name. Once shipped it SHALL NOT change: a rename in the game changes `name`, never `id`. Tracked `motiveId` and `motivePreferences` values key on this id.

#### Scenario: Id taken from the seed

- **WHEN** the seed holds a Motive with `id: 'the-ordinance-mystery'`
- **THEN** the emitted entry has `id: 'the-ordinance-mystery'`

#### Scenario: Two Motives share a name

- **WHEN** the seed holds two Motives with the same `name` and distinct ids
- **THEN** the catalog holds both under those ids, and each can be equipped and preferred independently

#### Scenario: Id removed from the seed

- **WHEN** a committed Motive id is missing from the seed
- **THEN** the generator aborts unless `--allow-removals` is passed (see `sp-data-pipeline`)

### Requirement: Motive identity shares the Character vocabulary

A Motive's `identity` SHALL be an open `string` carrying the seed's value unmodified (never a closed union), in the same spelling as `SpCharacter.identity`. The spellings must match, because Identity equality is the join key that scopes a Character's Motive picker. A unit test over the committed seeds SHALL assert that every Motive `identity` is one some character has, so a typo cannot create an unreachable Motive.

#### Scenario: Identity equality joins Motive to Character

- **WHEN** a Character with `identity: 'Hero'` scopes its Motive options
- **THEN** exactly the catalog entries with `identity === 'Hero'` are offered

#### Scenario: Misspelt identity in the seed

- **WHEN** a committed Motive seed entry carries an `identity` that no character seed entry has
- **THEN** the seed unit test fails naming the Motive

### Requirement: Motive seed is the source of truth

The system SHALL maintain the curated seed `scripts/seeds/sp-motives.json`, a JSON array entered by hand, from which the catalog is generated. It is the source of truth, not an overlay on a fetched list. Each entry SHALL carry `id`, `name`, `rarity` (3, 4, or 5), `identity`, and `imageSource` (an https URL or `null`), and MAY carry `crop` and a free-text `note` (where the numeric game id may be recorded).

#### Scenario: Seed entry reaches the catalog

- **WHEN** the seed holds a valid entry
- **THEN** the regenerated catalog contains exactly one `SpMotive` for it, without the seed-only `imageSource`, `crop`, and `note` fields

#### Scenario: Launch seed

- **WHEN** the committed launch seed is generated
- **THEN** the catalog holds the 71 launch Motives

#### Scenario: Invalid seed aborts the run

- **WHEN** a seed entry is missing a required field, has a non-kebab-case or duplicate `id`, a rarity outside 3–5, an `imageSource` that is neither an https URL nor `null`, or a malformed `crop`
- **THEN** the generator exits non-zero naming the seed and entry before any upload or write

### Requirement: Motive catalog is generated, not hand-authored

`src/data/silver-palace/motives.ts` SHALL be produced exclusively by `scripts/update-sp-data.mjs` and SHALL never be hand-edited, per the repo-wide `src/data` rule. A correction SHALL be made in the seed, and the script rerun.

#### Scenario: Catalog change needed

- **WHEN** a Motive's catalog data is wrong or missing
- **THEN** the fix is made in `scripts/seeds/sp-motives.json` and the file regenerated — never by editing `motives.ts` directly
