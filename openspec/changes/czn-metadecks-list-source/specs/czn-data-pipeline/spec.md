## MODIFIED Requirements

### Requirement: Weekly CZN update workflow

The system SHALL provide `.github/workflows/update-czn-data.yml`, running the update script on a GitHub-hosted runner on a weekly cron plus manual dispatch. When the script produces file changes, the workflow SHALL auto-create a pull request with the diff. The PR SHALL be titled as a CZN data update, and its body SHALL list every entry the run added, taken from the script's `+` lines, and state that each added Partner must be checked as released in game. When nothing changed, no PR is created. A source failure SHALL fail the workflow run.

#### Scenario: Weekly run with changes

- **WHEN** the scheduled workflow runs and a regenerated catalog differs from the committed one
- **THEN** a PR is opened containing the regenerated data file changes, and its body lists each added combatant, Partner, and set

#### Scenario: Weekly run without changes

- **WHEN** the scheduled workflow runs and no files change
- **THEN** no PR is created

#### Scenario: Script fails

- **WHEN** the update script exits non-zero
- **THEN** the workflow run fails and no PR is created

### Requirement: Catalog ids stable across runs

Combatant and Partner ids SHALL be minted as `slugify(name, '-')`, except where a pin in `scripts/seeds/czn-id-pins.json` applies. The file is `{ combatants: [], partners: [] }`, each pin `{ charId, id, name?, note? }` with `charId` a string of digits. A pin SHALL fix the id of the catalog unit with that `charId`, so a game spelling that differs from the spelling an id was first minted from keeps the committed id. A malformed or duplicate pin SHALL abort the run. A pin matching no emitted unit SHALL be warned about. Because tracked rows key on these ids, the script SHALL exit non-zero without writing when a regenerated combatant, Partner, or Memory Fragment set catalog lacks an id present in its committed file, listing the missing ids, unless `--allow-removals` was passed.

#### Scenario: Upstream rename

- **WHEN** the catalog renames a unit so its minted id changes and no pin covers it
- **THEN** the run aborts listing the old id as missing and pointing at the pin file, and the catalog is unchanged

#### Scenario: Pinned respelling

- **WHEN** the catalog lists a Partner as `Lillian` with `charId` `20033`, and the pin file maps `20033` to `lilian`
- **THEN** the emitted entry has `id: 'lilian'` and `name: 'Lillian'`, and the diff reports no change for it

#### Scenario: Deliberate removal

- **WHEN** the same run is repeated with `--allow-removals`
- **THEN** the catalog is regenerated and the diff reports the id as `removed`

## ADDED Requirements

### Requirement: Automated CZN update script from CZN Meta Decks

The system SHALL provide `scripts/update-czn-data.mjs`, composed from the shared pipeline plumbing. It SHALL fetch the combatant and Partner lists, taxonomy, portraits, and face icons from CZN Meta Decks, and the Prydwen Memory Fragments page chunk. It SHALL merge each overlay seed and regenerate `src/data/chaos-zero-nightmare/combatants.ts`, `partners.ts`, and `fragment_sets.ts`. It SHALL upload combatant portraits to ImageKit `chaos_zero_nightmare/combatants`, combatant face crops to `chaos_zero_nightmare/combatant-faces`, Partner icons to `chaos_zero_nightmare/partners`, and set icons to `chaos_zero_nightmare/fragment-sets`. The Meta Decks combatants and partners catalog URLs SHALL be read each run from the Meta Decks `/characters` page, never hardcoded. Both catalogs SHALL be fetched and fully mapped before any asset is uploaded or any catalog is written. The script SHALL be idempotent: already-uploaded assets are skipped unless a `--reupload-*` flag is passed. A fetch, parse, or seed-validation failure SHALL exit non-zero without writing a partial catalog.

#### Scenario: Fresh run regenerates catalog

- **WHEN** the script runs against the live CZN Meta Decks and Prydwen sources
- **THEN** `combatants.ts`, `partners.ts`, and `fragment_sets.ts` are regenerated with every released source entry plus surviving overlay entries, carrying the generated-file banner. For each catalog the run prints a diff (`added` / `removed`), the overlay count, and per-asset `skipped` / `uploaded` / `failed` counts, and one `    + <kind> <name> [...]` line per added entry

#### Scenario: Existing assets skipped

- **WHEN** the script runs and a combatant portrait, combatant face crop, Partner icon, or set icon already exists in ImageKit
- **THEN** the upload is skipped and counted as `skipped`, unless the matching `--reupload-combatants` / `--reupload-combatant-faces` / `--reupload-partners` / `--reupload-fragment-sets` flag or `--reupload-all` was passed

#### Scenario: Catalogs located per run

- **WHEN** the Meta Decks `/characters` page names hashed `catalog/.../combatants.<hash>.json` and `partners.<hash>.json` URLs
- **THEN** the script fetches the English ones (any locale when no English one is named) and maps both

#### Scenario: Source shape drift fails loudly

- **WHEN** the `/characters` page names no combatants or partners catalog, a catalog is not a non-empty array, the combatants catalog lists no released unit, a unit lacks a name, numeric `charId`, or `className` (or, for a combatant, an `egoType`), a unit carries an unexpected rarity (combatants `SSR`/`SR`, Partners `RARITY_SSR`/`RARITY_SR`/`RARITY_R`), or the Memory Fragments chunk cannot be located or yields no set entries
- **THEN** the script exits non-zero naming the page, catalog, unit, or chunk, and the committed catalogs are left unchanged

#### Scenario: Meta Decks unreachable

- **WHEN** the `/characters` page or either catalog cannot be fetched
- **THEN** the script exits non-zero before any upload or write, and the committed catalogs are left unchanged

#### Scenario: New taxonomy value

- **WHEN** a unit carries a class, attribute, or Partner faction with no entry in the script's display-name tables
- **THEN** the entry is emitted with the value title-cased (open taxonomy, neutral badge) and the run warns naming the unit and raw value, so its display name can be added

### Requirement: Unreleased combatants excluded

The script SHALL emit only combatants whose catalog `released` is `true`; the catalog's unreleased, placeholder, and test units SHALL be counted as excluded. The Partner catalog has no released flag, so Partners are withheld only through the Partner hold-back seed.

#### Scenario: Unreleased unit dropped

- **WHEN** the combatants catalog contains a unit whose `released` is not `true`
- **THEN** that unit is absent from `combatants.ts` and counted as excluded in the run output

#### Scenario: Unit later released

- **WHEN** a previously excluded unit is marked `released: true` in a later run
- **THEN** it appears in the regenerated catalog and the diff reports it as `added`

#### Scenario: Unit covered by the overlay seed

- **WHEN** a unit has released but the catalog does not list it as released, and the overlay seed carries an entry for it
- **THEN** the seed entry is emitted. Once the catalog lists the unit as released, the fetched entry wins, and the run warns that the seed entry is shadowed rather than reporting it as `added`

### Requirement: Combatant portraits from CZN Meta Decks

Each combatant's portrait download URL SHALL be the 804×924 Meta Decks portrait for its catalog `charId` (`face/character/portrait_character_{charId}.webp` on the Meta Decks CDN), uploaded as webp at source resolution with its fully transparent margin trimmed. Overlay entries SHALL use their `imageSource`.

#### Scenario: Portrait taken from CZN Meta Decks

- **WHEN** a combatant is mapped from the catalog
- **THEN** the download URL is the portrait for its `charId`, and the asset is uploaded, margin trimmed, at the path matching the entry's `imageUrl`

#### Scenario: Portrait download fails

- **WHEN** a combatant's portrait cannot be downloaded
- **THEN** the entry is still emitted, and its portrait is counted as `failed` and listed as missing in the run output

#### Scenario: Overlay entry without an image

- **WHEN** an overlay entry's `imageSource` is `null`
- **THEN** the entry is still emitted to the catalog and its portrait is counted as missing in the run output

### Requirement: Combatant catalog generated from the source catalog, not hand-authored

`src/data/chaos-zero-nightmare/combatants.ts` SHALL be produced exclusively by the update script and SHALL never be hand-edited, per the repo-wide `src/data` rule. Corrections go into the script's mapping or the overlay seed. The overlay seed is for units the Meta Decks catalog does not list as released yet. An entry whose id the catalog also produces is shadowed by the fetched entry, and the run warns that it should be deleted.

#### Scenario: Catalog change needed

- **WHEN** a combatant's catalog data is wrong or missing
- **THEN** the fix is made in `scripts/update-czn-data.mjs`, `scripts/lib/czn-metadecks.mjs`, or `scripts/seeds/czn-combatants.json` and the file regenerated — never by editing `combatants.ts` directly

#### Scenario: Seed entry shadowed by the catalog

- **WHEN** an overlay seed entry's id is also produced from the Meta Decks catalog
- **THEN** the fetched entry is emitted and the run warns that the seed entry is now on CZN Meta Decks and should be deleted

### Requirement: Combatant face crops from CZN Meta Decks art

The script SHALL upload one square face crop per combatant to ImageKit `chaos_zero_nightmare/combatant-faces/{id}.webp`, at most 256 px a side and never upscaled. For a catalog combatant, the crop SHALL be the region of the untrimmed portrait that the game's face icon for its `charId` matches, cut at portrait resolution. When the match is not confident, the face icon itself SHALL be uploaded. An overlay combatant SHALL get the top-anchored square of its `imageSource`.

#### Scenario: Face located in the portrait

- **WHEN** a combatant's face icon matches a region of its portrait with confidence
- **THEN** that square region is cut from the portrait, capped at 256 px, and uploaded as the combatant's face crop

#### Scenario: Weak match

- **WHEN** no region of the portrait matches the face icon with confidence
- **THEN** the face icon is uploaded as the face crop and the run output names the combatant as using the icon

#### Scenario: Overlay art

- **WHEN** a combatant comes from the overlay seed
- **THEN** its face crop is the top-anchored square of its `imageSource`

#### Scenario: No portrait

- **WHEN** a combatant has no portrait source at all
- **THEN** no face crop is uploaded and the face is counted as missing in the run output

#### Scenario: Face computed only when needed

- **WHEN** a combatant's face crop already exists in ImageKit and no face reupload flag was passed
- **THEN** the face is counted as `skipped` and neither the portrait nor the face icon is downloaded for it

#### Scenario: Faces redone without portraits

- **WHEN** the script runs with `--reupload-combatant-faces`
- **THEN** every face crop is recomputed and uploaded while existing portraits stay skipped

#### Scenario: Portrait reupload redoes faces

- **WHEN** the script runs with `--reupload-combatants` or `--reupload-all`
- **THEN** both the portrait and the face crop of every combatant are re-uploaded

### Requirement: Partner catalog from the Meta Decks partners catalog

The Partner list and taxonomy (`name`, `rarity`, `class`, `faction`) SHALL come from the Meta Decks partners catalog. Every unit SHALL be emitted except those withheld by the Partner hold-back seed. Each Partner's icon SHALL be a square face crop of its Meta Decks portrait, built and uploaded the way combatant face crops are (at most 256 px, never upscaled, the face icon itself on a weak match), to ImageKit `chaos_zero_nightmare/partners/{id}.webp`. An overlay Partner SHALL get the top-anchored square of its `imageSource`. An icon that already exists SHALL be skipped unless `--reupload-partners` or `--reupload-all` was passed.

#### Scenario: Partner icon cut from the portrait

- **WHEN** a Partner's icon is missing from ImageKit
- **THEN** its portrait and face icon are downloaded by `charId`, and the located face region is uploaded at the path matching the entry's `imageUrl`

#### Scenario: Existing Partner icon kept

- **WHEN** a Partner's icon already exists in ImageKit and no Partner reupload flag was passed
- **THEN** it is counted as `skipped`, and nothing is downloaded for it

#### Scenario: Partner without an image

- **WHEN** an overlay Partner's `imageSource` is `null`
- **THEN** the entry is still emitted and its icon is counted as missing in the run output

### Requirement: Partner hold-back seed

The system SHALL maintain `scripts/seeds/czn-partner-holds.json`, a JSON array of `{ charId, name, note? }` listing Partners the Meta Decks catalog carries that the game has not released. `charId` is a string of digits and `name` a non-empty string. A Partner whose `charId` is held SHALL NOT be emitted, and the run SHALL name it as withheld. A malformed or duplicate entry SHALL abort the run before any upload or write. A hold whose `charId` the catalog does not list SHALL be warned about, so it can be deleted.

#### Scenario: Unreleased Partner withheld

- **WHEN** the catalog lists a Partner whose `charId` is in the hold-back seed
- **THEN** the Partner is absent from `partners.ts` and the run prints it as withheld

#### Scenario: Partner released

- **WHEN** a held Partner is released and its entry is deleted from the seed
- **THEN** the next run emits it and reports it as `added`

#### Scenario: Stale hold

- **WHEN** a hold names a `charId` the catalog does not list
- **THEN** the run warns naming the hold and continues

### Requirement: Combatant face box override

`scripts/seeds/czn-art-overrides.json` (`{ combatants: [] }`, each entry `{ id, face, note? }`) SHALL let a combatant's face crop be set by hand. `face` is `{ left, top, side }` in pixels of the untrimmed 804×924 portrait, and it replaces the located face region. A malformed entry, an entry without a `face` box, a duplicate id, or a box outside the portrait SHALL abort the run. An entry whose `id` matches no emitted combatant SHALL be warned about.

#### Scenario: Manual face box

- **WHEN** an override entry gives a combatant a `face` box
- **THEN** the face crop is that box cut from the untrimmed portrait, and no matching is attempted

#### Scenario: Override names an unknown combatant

- **WHEN** an override entry's `id` matches no emitted combatant
- **THEN** the run warns naming the entry

### Requirement: Sources reachable from GitHub-hosted runners

Every source the update script fetches SHALL answer a GitHub-hosted runner without a bot challenge. Before a new CZN source is adopted, its pages and assets SHALL be fetched from a GitHub-hosted runner to prove it. A source that serves runners a challenge (for example Game8's AWS WAF challenge, `HTTP 202` with `x-amzn-waf-action: challenge`, or Prydwen's Cloudflare challenge on `www.prydwen.gg`) SHALL NOT be used, and the script SHALL NOT attempt to solve or evade a challenge.

#### Scenario: Candidate source challenges runners

- **WHEN** a candidate source returns a bot challenge to a GitHub-hosted runner
- **THEN** it is not adopted, even if it answers a local run

## REMOVED Requirements

### Requirement: Automated CZN update script

**Reason**: Restated under "Automated CZN update script from CZN Meta Decks": Game8 and the Prydwen and Game8 art fallbacks are gone, so scenarios that describe them no longer hold.

**Migration**: See "Automated CZN update script from CZN Meta Decks". No data or schema change.

### Requirement: Placeholder entries excluded

**Reason**: Restated under "Unreleased combatants excluded": Game8 and the Prydwen and Game8 art fallbacks are gone, so scenarios that describe them no longer hold.

**Migration**: See "Unreleased combatants excluded". No data or schema change.

### Requirement: Portrait URLs derived per run

**Reason**: Restated under "Combatant portraits from CZN Meta Decks": Game8 and the Prydwen and Game8 art fallbacks are gone, so scenarios that describe them no longer hold.

**Migration**: See "Combatant portraits from CZN Meta Decks". No data or schema change.

### Requirement: Combatant catalog is generated, not hand-authored

**Reason**: Restated under "Combatant catalog generated from the source catalog, not hand-authored": Game8 and the Prydwen and Game8 art fallbacks are gone, so scenarios that describe them no longer hold.

**Migration**: See "Combatant catalog generated from the source catalog, not hand-authored". No data or schema change.

### Requirement: Combatant face crops

**Reason**: Restated under "Combatant face crops from CZN Meta Decks art": Game8 and the Prydwen and Game8 art fallbacks are gone, so scenarios that describe them no longer hold.

**Migration**: See "Combatant face crops from CZN Meta Decks art". No data or schema change.

### Requirement: Partner catalog resolved through the page's static query

**Reason**: The Partner list now comes from the Meta Decks partners catalog, and Partner icons are face crops of Meta Decks portraits. Game8 cannot be fetched from GitHub-hosted runners, and Prydwen's frozen origin lacks Partners released after May 2026.

**Migration**: Replaced by "Partner catalog from the Meta Decks partners catalog". Committed Partner ids and existing icons are unchanged.

### Requirement: Combatant art joined by name with an override seed

**Reason**: Combatants now come from the same Meta Decks catalog that keys their art, so each carries its `charId` and no name join is needed. The `charId` override has nothing left to force.

**Migration**: Replaced by "Combatant face box override", which keeps the `face` box. The override seed was empty, so no entry needs to move.
