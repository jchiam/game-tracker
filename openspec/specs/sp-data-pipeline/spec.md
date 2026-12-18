# sp-data-pipeline Specification

## Purpose

Generator pipeline for Silver Palace catalog data: `scripts/update-sp-data.mjs` validates the two curated seeds, guards committed ids against removal, regenerates both catalog files in a fixed order, seeds each entry's image to ImageKit (cropped, as webp), and reports each catalog's diff. No catalog list is fetched from a remote site and no scheduled workflow runs it.

## Requirements

### Requirement: SP catalog generator script

The system SHALL provide `scripts/update-sp-data.mjs`, composed from `scripts/lib/pipeline.mjs`. It SHALL validate `scripts/seeds/sp-characters.json`, `scripts/seeds/sp-motives.json`, and `scripts/seeds/sp-implement-sets.json`, apply the removal guard, seed images to ImageKit, and regenerate `src/data/silver-palace/characters.ts`, `src/data/silver-palace/motives.ts`, and `src/data/silver-palace/implementSets.ts`. A validation or guard failure SHALL exit non-zero before any upload or write. The script SHALL add no new secret.

#### Scenario: Run regenerates both catalogs

- **WHEN** the script runs over valid seeds
- **THEN** `characters.ts`, `motives.ts`, and `implementSets.ts` are regenerated with one entry per seed entry, each file carrying the generated-file banner, and the run prints a diff for each catalog

#### Scenario: Launch seeds

- **WHEN** the script runs over the launch seeds
- **THEN** `characters.ts` holds 20 characters, `motives.ts` holds 71 Motives, and `implementSets.ts` holds 16 Implement sets

#### Scenario: Failure leaves the catalogs unchanged

- **WHEN** a seed fails validation or the removal guard trips
- **THEN** the script exits non-zero, nothing is uploaded, and the committed catalogs are left unchanged

### Requirement: No catalog list is fetched from a remote site

Every catalog SHALL be generated from the committed seeds alone. No script SHALL fetch a Character, Motive, or Implement set list, or any catalog field, from a remote site, and no script SHALL attempt to solve or evade a bot challenge. The only thing the script downloads SHALL be images, each from the `imageSource` URL its own seed entry (or variant) carries. This change SHALL add no scheduled update workflow for Silver Palace.

#### Scenario: Catalog data comes from the seeds

- **WHEN** the script runs
- **THEN** every `id`, `name`, `shortName`, `pieces`, `rarity`, `attribute`, `identity`, and `combatStyle` it emits is read from a seed entry, and no request is made for a list or detail page

#### Scenario: Images come only from imageSource

- **WHEN** the script downloads an image
- **THEN** the URL requested is the `imageSource` of the seed entry or variant being seeded, and no other URL is derived or guessed

#### Scenario: No weekly workflow

- **WHEN** `.github/workflows/` is listed
- **THEN** it holds no `update-sp-data.yml`

#### Scenario: New character or Motive ships

- **WHEN** the game adds a character, Motive, or Implement set
- **THEN** it reaches the catalog through one new seed entry and one local run of the script

### Requirement: Seed validation

Before any upload or write the script SHALL validate every seed with the pure validators in `scripts/lib/sp-seeds.mjs`. Each seed SHALL be a JSON array whose entries carry every required field, a kebab-case `id` unique within the seed, a `rarity` from its catalog's set where the catalog has rarity, and an `imageSource` that is an https URL or `null`. A failure SHALL abort the run naming the seed and entry.

#### Scenario: Missing required field

- **WHEN** a character entry lacks `id`, `name`, `rarity`, `attribute`, or `identity`, a Motive entry lacks `id`, `name`, `rarity`, or `identity`, or an Implement set entry lacks `id`, `name`, `shortName`, or `pieces`
- **THEN** the script exits non-zero naming the seed, the entry, and the field before any upload or write

#### Scenario: Non-kebab or duplicate id

- **WHEN** an entry's `id` is not a kebab-case slug, or two entries of one seed share an `id`
- **THEN** the script exits non-zero naming the seed and entry before any upload or write

#### Scenario: Rarity outside the set

- **WHEN** a character entry's `rarity` is not 4 or 5, or a Motive entry's `rarity` is not 3, 4, or 5
- **THEN** the script exits non-zero naming the seed and entry before any upload or write

#### Scenario: Implement pieces malformed

- **WHEN** an Implement set entry's `pieces` lacks one of `head`, `neck`, `secondary`, `accessory`, holds an extra key, or holds an empty name, or its `shortName` is empty
- **THEN** the script exits non-zero naming the seed and entry before any upload or write

#### Scenario: Bad imageSource

- **WHEN** an entry's `imageSource` is neither an https URL nor `null`
- **THEN** the script exits non-zero naming the seed and entry before any upload or write

#### Scenario: Malformed crop

- **WHEN** an entry or variant carries a `crop` that is not `{ left, top, width, height }` in source pixels
- **THEN** the script exits non-zero naming the seed and entry before any upload or write

### Requirement: Avatar variant validation

A character entry's optional `variants` SHALL be validated with the entry: at least two variants, each with a kebab-case `id` unique within the character, a non-empty `label`, and an https `imageSource`. A violation SHALL abort the run, naming the seed and entry, before any upload or write.

#### Scenario: Fewer than two variants

- **WHEN** a character entry's `variants` lists one variant or none
- **THEN** the script exits non-zero naming the entry before any upload or write

#### Scenario: Duplicate variant id

- **WHEN** two variants of one character share an `id`
- **THEN** the script exits non-zero naming the entry before any upload or write

#### Scenario: Malformed variant

- **WHEN** a variant has a non-kebab-case `id`, an empty `label`, or an `imageSource` that is not an https URL
- **THEN** the script exits non-zero naming the entry before any upload or write

### Requirement: Removal guard

Catalog ids are frozen once tracked rows can reference them. The script SHALL compare each seed against its committed catalog file and SHALL exit non-zero without uploading or writing when an id present in the committed catalog is missing from the seed, listing the missing ids, unless `--allow-removals` was passed. The guard logic SHALL live in `scripts/lib/sp-seeds.mjs`.

#### Scenario: Id dropped or changed in the seed

- **WHEN** a committed character or Motive id is absent from its seed and `--allow-removals` was not passed
- **THEN** the run aborts listing the missing id, and the catalog is unchanged

#### Scenario: Deliberate removal

- **WHEN** the same run is repeated with `--allow-removals`
- **THEN** the catalog is regenerated and the diff reports the id as `removed`

#### Scenario: Name changed, id kept

- **WHEN** a seed entry's `name` changes and its `id` does not
- **THEN** the guard does not trip and the regenerated entry carries the new `name` under the same `id`

### Requirement: Committed catalog read-back fails closed

The removal guard SHALL read each committed catalog file through `readCommittedCatalog` in `scripts/lib/sp-codegen.mjs`. When the id and name pairs read do not account for every entry in the file, the run SHALL abort naming the file, instead of comparing the seed against a short list. A catalog file that does not exist SHALL be read as an empty catalog.

#### Scenario: Committed catalog not in the generated shape

- **WHEN** a committed catalog file holds an entry the read-back cannot parse (hand-edited or reformatted)
- **THEN** the run aborts naming the file and the entry counts, before any upload or write

#### Scenario: No committed catalog yet

- **WHEN** a catalog file does not exist
- **THEN** the guard has nothing to protect and the file is generated

### Requirement: Codegen and catalog order

The script SHALL emit each catalog with the generated-file banner, Prettier-clean. Character and Motive entries SHALL be ordered by rarity descending, then name ascending; Implement set entries, which have no rarity, by name ascending. Seed-only fields (`imageSource`, `crop`, `note`) SHALL NOT be emitted. Each entry's `imageUrl` SHALL be derived from its id: `/assets/silver-palace/characters/{id}.webp`, `/assets/silver-palace/characters/{id}--{variantId}.webp` for a variant, `/assets/silver-palace/motives/{id}.webp`, and `/assets/silver-palace/implement-sets/{id}.webp`.

#### Scenario: Order

- **WHEN** a character or Motive catalog is regenerated
- **THEN** every 5★ entry precedes every 4★ entry (and, for Motives, every 4★ precedes every 3★), and entries of one rarity are alphabetical by name

#### Scenario: Implement set order

- **WHEN** the Implement set catalog is regenerated
- **THEN** its entries are alphabetical by name

#### Scenario: Variants written into the entry

- **WHEN** a character seed entry carries `variants` `male` and `female`, in that order
- **THEN** the catalog entry carries `variants` as `{ id, label, imageUrl }` in the same order, and every character without seed variants is emitted with `variants: null`

#### Scenario: Seed-only fields dropped

- **WHEN** a seed entry carries `imageSource`, `crop`, or `note`
- **THEN** none of them appears in the generated file

### Requirement: Image seeding

The script SHALL seed images to ImageKit through the shared `ensureAsset` path. Each image SHALL be downloaded from its `imageSource`, cropped by the entry's `crop` when it has one, converted to webp with `sharp`, and uploaded at the path matching its catalog `imageUrl`: character portraits and variants under `silver_palace/characters`, Motive art under `silver_palace/motives`, and Implement set icons under `silver_palace/implement_sets`. An asset that already exists SHALL be skipped.

#### Scenario: Portrait cropped and uploaded

- **WHEN** a character entry has an `imageSource` and a `crop`, and its portrait is absent from ImageKit
- **THEN** the source image is cropped to that box, converted to webp, and uploaded as `silver_palace/characters/{id}.webp`

#### Scenario: Entry without a crop

- **WHEN** an entry has an `imageSource` and no `crop`
- **THEN** the whole source image is converted to webp and uploaded

#### Scenario: Variant images seeded

- **WHEN** a character has avatar variants
- **THEN** each variant's `imageSource` is seeded the same way to `silver_palace/characters/{id}--{variantId}.webp`

#### Scenario: Implement set icon seeded

- **WHEN** an Implement set entry has an `imageSource` and its icon is absent from ImageKit
- **THEN** the image is seeded the same way to `silver_palace/implement_sets/{id}.webp`

#### Scenario: Second run skips everything

- **WHEN** the script runs a second time with no reupload flag and no seed change
- **THEN** every asset is reported as `skipped`

#### Scenario: Null imageSource

- **WHEN** an entry's `imageSource` is `null`
- **THEN** the entry is emitted with its `imageUrl` path and no upload is attempted for it

### Requirement: Reupload flags

`--reupload-characters` SHALL re-upload every character portrait and variant image, `--reupload-motives` every Motive image, `--reupload-implement-sets` every Implement set icon, and `--reupload-all` all three, replacing assets that already exist.

#### Scenario: Character reupload

- **WHEN** the script runs with `--reupload-characters`
- **THEN** every character portrait and variant image is uploaded again while existing Motive and Implement set images stay skipped

#### Scenario: Motive reupload

- **WHEN** the script runs with `--reupload-motives`
- **THEN** every Motive image is uploaded again while existing character and Implement set images stay skipped

#### Scenario: Implement set reupload

- **WHEN** the script runs with `--reupload-implement-sets`
- **THEN** every Implement set icon is uploaded again while existing character and Motive images stay skipped

#### Scenario: Reupload all

- **WHEN** the script runs with `--reupload-all`
- **THEN** every character, Motive, and Implement set image is uploaded again

#### Scenario: Seed crop corrected

- **WHEN** an entry's `crop` or `imageSource` is changed in the seed and the script is rerun with `--reupload-characters`
- **THEN** the portrait on ImageKit is replaced with the newly cropped image

### Requirement: Run without ImageKit keys

Without ImageKit keys the script SHALL still validate every seed, apply the removal guard, and write every catalog, and SHALL upload nothing.

#### Scenario: Keyless run

- **WHEN** the script runs with no ImageKit keys configured
- **THEN** every catalog is written Prettier-clean, every diff is printed, and no image is downloaded or uploaded

#### Scenario: Keyless run still validates

- **WHEN** the script runs with no ImageKit keys over an invalid seed
- **THEN** it exits non-zero before any write

### Requirement: Catalog diff output

For each catalog the run SHALL print a diff of the regenerated entries against the committed file, keyed on `id`, reporting entries `added` and `removed`.

#### Scenario: Entry added to the seed

- **WHEN** a seed holds an entry whose id is absent from the committed catalog
- **THEN** that catalog's diff reports it as `added`

#### Scenario: Nothing changed

- **WHEN** the regenerated catalog holds the same ids as the committed one
- **THEN** that catalog's diff reports no changes
