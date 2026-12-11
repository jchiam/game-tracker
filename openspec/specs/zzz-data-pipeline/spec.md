# zzz-data-pipeline Specification

## Purpose

Automated update pipeline for Zenless Zone Zero catalog data: fetches the Enka.Network store JSONs (agents, Drive Disc suits, W-Engines) and the HoyoLab wiki API Bangboo list (reconciled against the ZZZ Fandom wiki), resolves localized names, regenerates the catalog files, seeds portraits and icons to ImageKit, and runs weekly via GitHub Actions with an auto-PR on changes.

## Requirements

### Requirement: Automated ZZZ update script

The system SHALL provide `scripts/update-zzz-data.mjs`, composed from the shared pipeline plumbing (`scripts/lib/pipeline.mjs`), that fetches ZZZ catalog data from the Enka.Network store (GitHub raw: `EnkaNetwork/API-docs` → `store/zzz/avatars.json`, `store/zzz/locs.json`), resolves agent display names from the English localization table, regenerates `src/data/zenless-zone-zero/agents.ts`, and uploads agent portraits to ImageKit under a `zenless_zone_zero` folder. Portraits SHALL be uploaded as the **untouched Enka originals** (full-res PNG, transparent canvas included) — display crops (trim + top-anchored square, face crop) are on-the-fly ImageKit transforms owned by `src/lib/imagekit.ts`, never baked into the stored asset. The script SHALL be idempotent: already-uploaded assets are skipped unless a `--reupload-*` flag is passed, and per-asset loops drive counters off the shared `ensureAsset` result.

#### Scenario: Fresh run regenerates catalog

- **WHEN** the script runs against the live Enka store
- **THEN** `src/data/zenless-zone-zero/agents.ts` is regenerated with all released agents, carrying the generated-file banner, and a catalog diff (added/removed/changed entries) is printed

#### Scenario: Existing assets skipped

- **WHEN** the script runs and an agent portrait already exists in ImageKit
- **THEN** the upload is skipped and counted as skipped, unless the matching `--reupload-*` flag was passed

#### Scenario: Unreleased and non-playable entries excluded

- **WHEN** the Enka store contains beta/unreleased avatars or entries without a resolvable English display name
- **THEN** those entries are excluded from the generated catalog rather than emitted with placeholder names

### Requirement: Weekly ZZZ update workflow

The system SHALL provide `.github/workflows/update-zzz-data.yml` running the update script on a weekly cron plus manual dispatch. When the script produces file changes, the workflow SHALL auto-create a pull request with the diff; when nothing changed, no PR is created.

#### Scenario: Weekly run with changes

- **WHEN** the scheduled workflow runs and the regenerated catalog differs from the committed one
- **THEN** a PR is opened containing the regenerated data file changes

#### Scenario: Weekly run without changes

- **WHEN** the scheduled workflow runs and no files change
- **THEN** no PR is created

### Requirement: Agent catalog is generated, not hand-authored

`src/data/zenless-zone-zero/agents.ts` SHALL be produced exclusively by the update script and SHALL never be hand-edited, per the repo-wide `src/data` rule.

#### Scenario: Catalog change needed

- **WHEN** an agent's catalog data is wrong or missing
- **THEN** the fix is made in `scripts/update-zzz-data.mjs` (or its source mapping) and the file regenerated — never by editing `agents.ts` directly

### Requirement: Pipeline extensibility for later phases

The script SHALL structure its fetch and codegen so that Phase 2 (Drive Disc suits from `store/zzz/equipments.json`) and Phase 3 (W-Engines from `store/zzz/weapons.json`) add new catalog emitters without restructuring the agent path.

#### Scenario: Later phase adds a catalog

- **WHEN** a later phase adds W-Engine or Drive Disc catalog generation
- **THEN** the addition is a new fetch + map + emit section reusing the same loc resolution and `ensureAsset` plumbing, and the agent codegen path is unchanged

### Requirement: Drive Disc suit catalog generation

The update script SHALL additionally fetch `store/zzz/equipments.json`, resolve suit display names from the English localization table via the suit's `Name` loc key, upload each suit icon (fetched from the Enka UI CDN at the suit's `Icon` path) to ImageKit under `zenless_zone_zero/disc-suits/{suitId}.png` via the shared `ensureAsset` plumbing, and regenerate `src/data/zenless-zone-zero/disc_suits.ts` with the generated-file banner and a catalog diff printed per run. A `--reupload-discs` flag (and the existing `--reupload-all`) SHALL force icon re-upload. The agent codegen path SHALL be unchanged by this addition, and the multi-catalog structure SHALL follow the HSR script's parallel load/generate + single fetch block + single write block shape.

#### Scenario: Fresh run emits suit catalog

- **WHEN** the script runs against the live Enka store
- **THEN** `disc_suits.ts` is regenerated with all suits having resolvable English names, alphabetically sorted, and a suit diff is printed alongside the agent diff

#### Scenario: Existing suit icons skipped

- **WHEN** a suit icon already exists in ImageKit
- **THEN** the upload is skipped and counted as skipped, unless `--reupload-discs` or `--reupload-all` was passed

#### Scenario: Icon fetch failure is non-fatal

- **WHEN** a suit icon download or upload fails
- **THEN** the suit still appears in the catalog, the failure is counted and the icon listed as missing, and the run completes

### Requirement: W-Engine catalog generation

The update script SHALL additionally fetch `store/zzz/weapons.json`, resolve engine display names from the English localization table via each item's `ItemName` loc key, upload each engine icon (fetched from the Enka UI CDN at the item's `ImagePath`) to ImageKit under `zenless_zone_zero/wengines/{id}.png` via the shared `ensureAsset` plumbing, and regenerate `src/data/zenless-zone-zero/wengines.ts` with the generated-file banner and a catalog diff printed per run. Each entry SHALL carry the numeric rarity and the `ProfessionType` specialty verbatim. A `--reupload-wengines` flag (and the existing `--reupload-all`) SHALL force icon re-upload. The agent and disc-suit codegen paths SHALL be unchanged by this addition.

#### Scenario: Fresh run emits engine catalog

- **WHEN** the script runs against the live Enka store
- **THEN** `wengines.ts` is regenerated with all engines having resolvable English names, sorted rarity descending then name, and an engine diff is printed alongside the agent and suit diffs

#### Scenario: Existing engine icons skipped

- **WHEN** an engine icon already exists in ImageKit
- **THEN** the upload is skipped and counted as skipped, unless `--reupload-wengines` or `--reupload-all` was passed

#### Scenario: Icon fetch failure is non-fatal

- **WHEN** an engine icon download or upload fails
- **THEN** the engine still appears in the catalog, the failure is counted and the icon listed as missing, and the run completes

### Requirement: Bangboo catalog generation

The update script SHALL additionally fetch the Bangboo entry list from the HoyoLab wiki API (`sg-wiki-api.hoyolab.com`, `hoyowiki/zzz/wapi/get_entry_page_list`, Bangboo menu, English language, paginated) — a distinct source from the Enka store, which carries no Bangboo data. For each entry it SHALL take the wiki entry id as the catalog id, the English display name, the rarity from the entry's `bangboo_rarity` filter value where tagged, and the wiki icon URL. Icons SHALL be uploaded to ImageKit under `zenless_zone_zero/bangboos/{id}.png` via the shared `ensureAsset` plumbing, and `src/data/zenless-zone-zero/bangboos.ts` SHALL be regenerated with the generated-file banner and a catalog diff printed per run. A `--reupload-bangboos` flag (and the existing `--reupload-all`) SHALL force icon re-upload. The agent, disc-suit, and W-Engine codegen paths SHALL be unchanged by this addition.

The HoyoLab list SHALL be reconciled against the ZZZ Fandom wiki's playable-Bangboo category (`zenless-zone-zero.fandom.com`, MediaWiki API): any Fandom Bangboo missing from the HoyoLab set is supplemented into the catalog with its in-game id from the page infobox as the catalog id, its rank from the S/A rank category membership, and its full-resolution page portrait as the icon source. Rarity untagged on HoyoLab SHALL fall back to the Fandom rank category, and to `null` only when absent in both. Catalog ids SHALL be name-stable: a name already present in the generated catalog keeps its existing id even if a source later lists it under a different key.

#### Scenario: Fresh run emits Bangboo catalog

- **WHEN** the script runs against the live HoyoLab wiki API
- **THEN** `bangboos.ts` is regenerated with all listed Bangboos, sorted rarity S then A then untagged with names alphabetical within each band, and a Bangboo diff is printed alongside the agent, suit, and engine diffs

#### Scenario: Full list fetched across pages

- **WHEN** the wiki API returns the Bangboo list paginated
- **THEN** the script follows the pagination until all entries are fetched (list total honoured), not just the first page

#### Scenario: Existing Bangboo icons skipped

- **WHEN** a Bangboo icon already exists in ImageKit
- **THEN** the upload is skipped and counted as skipped, unless `--reupload-bangboos` or `--reupload-all` was passed

#### Scenario: Icon fetch failure is non-fatal

- **WHEN** a Bangboo icon download or upload fails
- **THEN** the Bangboo still appears in the catalog, the failure is counted and the icon listed as missing, and the run completes

#### Scenario: Fandom fills a hidden HoyoLab stub

- **WHEN** a playable Bangboo exists on the Fandom wiki but is absent from the HoyoLab list (e.g. an incomplete stub the list endpoint hides)
- **THEN** the Bangboo is supplemented into the catalog with its infobox in-game id, Fandom rank, and Fandom portrait, and the supplement is named in the run summary

#### Scenario: Fandom outage degrades softly

- **WHEN** the Fandom API is unreachable or its category list comes back empty
- **THEN** the run completes with the HoyoLab-only catalog and prints a reconcile-skipped warning instead of failing

#### Scenario: Completed stub keeps its supplement id

- **WHEN** a previously supplemented Bangboo later appears in the HoyoLab list under a new wiki entry id
- **THEN** the catalog keeps the id the supplement shipped with, so `zzz_parties.bangboo_id` references stay valid

### Requirement: Hamster Cage Pass item icon

The ZZZ update script SHALL maintain the Hamster Cage Pass icon (the item that
gates Agent skills past Lv. 11) through the shared item icon upload step
(`gate-item-icons`):

| asset path                                               | item              | source                                                                                                                                |
| -------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/assets/zenless-zone-zero/items/hamster-cage-pass.webp` | Hamster Cage Pass | `https://act-webstatic.hoyoverse.com/event-static-hoyowiki-admin/2024/09/02/605040b0959e22d31a72e6ef74f064d6_1535631515243165006.png` |

The source is the icon of HoYoWiki ZZZ entry 33. It is already square, so no
crop is declared. The script SHALL accept `--reupload-items` to force it, and a
failure SHALL warn without aborting the run.

#### Scenario: Icon uploaded once

- **WHEN** the ZZZ script runs and the icon is not on ImageKit
- **THEN** it is uploaded to `/assets/zenless-zone-zero/items/hamster-cage-pass.webp` after the catalogs are written, and a later run skips it

#### Scenario: Source unavailable

- **WHEN** the icon source returns an error
- **THEN** the run warns naming `hamster-cage-pass` and the agent, disc, W-Engine and Bangboo catalogs are still regenerated
