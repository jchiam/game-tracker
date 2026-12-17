# Design

## Context

Ninth game module over the per-game pattern (CLAUDE.md "Architecture — Per-Game Module Pattern"). Every shared seam this change needs already has a live consumer: `createRosterPersistence` / `createPartyPersistence`, `useRoster` + `makeFieldUpdater` / `applyPatch`, `GameCardShell`, `PartiesView`, `AddEntityModal`, `useRosterView`, `PreferenceChain`, the shared `.pref-match-badge`, and `scripts/lib/pipeline.mjs`. Chaos Zero Nightmare Phase 1 and Phase 2 (archived `2026-11-09-add-czn-phase-1-roster-parties`, `2026-11-09-add-czn-phase-2-partners`) are the template; this change merges the two because Motives are tracked from the start.

Three things differ from the CZN template:

- Migrations moved to the `jonzone-supabase` repo after CZN shipped. Silver Palace is the first game added under that flow, so the database steps follow `2026-12-11-p5x-mindscape-venus-gate` (migration PR in the other repo, user applies it, app merges after).
- The game launched on the day this change was written. Fan databases still carry test-server data, and several names are unsettled.
- No source with launch data can be fetched by a script (recon below), so both catalogs are curated seeds, the Digimon precedent (CLAUDE.md `dgm` Catalog Data Sources), not fetched lists.

Recon on 2026-12-14:

- Prydwen is the only site carrying launch data for all 20 characters and all 71 Motives (slug, name, rarity, Reactor Attribute, Identity, a numeric game id in each Motive icon name). Its CloudFront page-data origin, used by the P5X script, returns 404 for Silver Palace, and `www.prydwen.gg` answers Node's `fetch` with a Cloudflare bot challenge (HTTP 403, `cf-mitigated: challenge`) whatever headers are sent. A script that got past the challenge with a different client would be evading a bot check, so Prydwen is read by a person only, never by a script.
- Prydwen's Motive list shows 72 cards: "The Lucidity Mystery" appears twice (game ids 12041002 and 12041003). The fan wiki has only the first, and the user found one in the game, so the second is treated as a duplicate record and left out.
- `https://silverpalacegame.wiki/equipment/motives/` is static HTML (robots allow all) listing 71 Motives with `data-rarity`, `data-identity` and art named after the same numeric game id, and it answers a plain `fetch` for pages and images. Its data is labelled as a closed-beta build: one launch Motive is missing, nine Motive names differ from launch, and the Detective is listed as two characters (Munin, id 1001, the elder sister; Hugin, id 1002, the younger brother).
- The Fandom MediaWiki API (`silverpalace.fandom.com/api.php`) answers with JSON and has character infoboxes (`rarity`, `role` = Identity, `attribute`, `combatstyle`), but only three Motive pages. It is a cross-check for people.
- Launch facts (Prydwen guides, official FAQ): 20 playable characters, rarity 4 or 5; seven Reactor Attributes (Ignis, Glacies, Fulmen, Gravitas, Radiatio, Alba, Ferrugo); six Identities (Hero, Guardian, Outlaw, Victim, Saviour, Witness); level cap 80; six Psyche duplicates; one Motive per character, rarity 3 to 5, level cap 80, passive active only on a matching Identity; party of four.

Decisions pinned with the user: id `sp`; Motives are in this change; the Detective is one roster entry with a choice of male or female avatar; the catalogs are curated seeds.

## Goals / Non-Goals

**Goals:**

- Ship the module with zero new shared-layer patterns: config-adapter usage only.
- Taxonomy data-driven end to end (open strings and badge maps), because launch-week names will move.
- Keep the two catalogs and the tracked shape close enough to CZN that the two modules stay recognisably the same.

**Non-Goals:**

- Method (skill) levels, the passive and stat nodes, Friendship, Memory.
- Implements, Epiphanies, Catalysts, scoring, preference rows.
- A Motive roster view or independently tracked Motives; Motive passive text or stats.
- Faction as data or as a badge; roster filter chips.
- Two roster entries for the Detective.
- Non-English localisation.
- A fetched catalog source and a weekly update workflow. Both wait for a source that a script may read.

## Decisions

**D1 — Both catalogs are curated seeds; the script is a generator and image seeder, not a fetcher of lists.**
`scripts/seeds/sp-characters.json` and `scripts/seeds/sp-motives.json` are the source of truth, entered by hand from the launch data (Prydwen read by a person, cross-checked against Fandom's character infoboxes and the fan wiki's Motive list by numeric game id). `scripts/update-sp-data.mjs` validates both seeds, seeds images to ImageKit and emits the two catalog files. Fixes go in the seed, then the script is rerun; the generated files are never edited. This is the Digimon model. Alternatives rejected: Prydwen as a fetched source (bot challenge, see Context); `silverpalacegame.wiki` as a fetched source (closed-beta names and a missing Motive would put beta slugs into tracked rows); Fandom's API (three Motive pages, stub character pages). There is no weekly workflow in this change: with no fetched list there is nothing for a scheduled run to discover. A new character or Motive is one seed entry and one local run.
Images are the one thing the script downloads: each seed entry carries an `imageSource` (https URL), and the only host used is `silverpalacegame.wiki` (`img.silverpalacegame.wiki`), which serves plain requests and allows crawling.

**D2 — Ids are hand-assigned kebab-case slugs of the launch names, unique per catalog.**
Character ids are the name's slug (`cynthia-ii`, `captain-kaboom`). Motive ids are the name's slug too (`the-ordinance-mystery`). An id is assigned once in the seed and never derived from the name by code, so a name can be corrected later, or repeat, without touching ids. The numeric game id is not stored in the catalog (nothing in the app consumes it); a seed entry may record it in its free-text `note`. Ids are frozen once tracked rows can reference them: the script compares the seed against the committed catalog and aborts when a committed id is missing, unless `--allow-removals` is passed (the CZN guard). A rename in the game changes `name`, never `id`.

**D3 — Taxonomy stored verbatim as open strings; presentation through lookup maps with a neutral fallback.**
`attribute`, `identity` and `combatStyle` are `string` (never closed unions). `characterBadges.ts` maps known attributes and identities to badge modifiers and falls back to a neutral style showing the raw string. `combatStyle` is catalog-only in this change (`string | null`, no badge, no filter, no search key): sources disagree on the launch names (Prydwen's test-server set against Game8's eleven-style set), so nothing may depend on its vocabulary yet.

**D4 — Character catalog shape.**

```ts
interface SpCharacterVariant {
  id: string;
  label: string;
  imageUrl: string;
}
interface SpCharacter {
  id: string;
  name: string;
  rarity: 4 | 5;
  attribute: string;
  identity: string;
  combatStyle: string | null;
  imageUrl: string;
  variants: SpCharacterVariant[] | null;
}
```

`imageUrl` is `/assets/silver-palace/characters/{id}.webp`. A variant's `imageUrl` is `/assets/silver-palace/characters/{id}--{variantId}.webp`. `variants` is `null` for every character except those the seed gives variants to.

**D5 — Avatar variants are part of the character's seed entry, and the choice is one nullable column.**
A character seed entry may carry `variants`: at least two objects of `{ id, label, imageSource, crop? }` (kebab `id` unique within the character, non-empty `label`, https `imageSource`). The script uploads each image and writes `variants` into the catalog entry. The Detective's are `male` (Hugin) and `female` (Munin), in that order; the ids name the choice the way the user does.
The tracked row stores `avatarVariant: string | null` (`avatar_variant TEXT`, no CHECK: the vocabulary is catalog data). One pure resolver, `resolveCharacterImage(character, avatarVariant)` in `src/pages/silver-palace/components/characterImage.ts`, is the only place that picks the path: the chosen variant's image; for a character with variants and a `null` or stale choice, the first variant's image; for a character without variants, its own `imageUrl`. The card and the party slots both go through it, so the portrait always matches what the Avatar control shows as selected. The card shows that control (`SegmentedButtons` labelled "Avatar") only when the character has variants; there is no way back to `null` and none is needed. A character with variants still has its own `imageUrl` (the first variant's art) for places that show the catalog entry with no tracked row, such as the Add modal. Alternative rejected: a user-level preference table (one more table and load for a single field on a single row). Alternative rejected: two roster entries (pinned by the user).

**D6 — Tracked fields and DB columns on `sp_tracked_characters`.**

| Field               | Column               | Type and CHECK   | Default |
| ------------------- | -------------------- | ---------------- | ------- |
| `level`             | `level`              | `SMALLINT`, 1–80 | 1       |
| `psyche`            | `psyche`             | `SMALLINT`, 0–6  | 0       |
| `isFavorited`       | `is_favorited`       | `BOOLEAN`        | false   |
| `avatarVariant`     | `avatar_variant`     | `TEXT` nullable  | null    |
| `motiveId`          | `motive_id`          | `TEXT` nullable  | null    |
| `motiveLevel`       | `motive_level`       | `SMALLINT`, 1–80 | 1       |
| `motiveRank`        | `motive_rank`        | `SMALLINT`, 1–5  | 1       |
| `motivePreferences` | `motive_preferences` | `TEXT[]`         | `'{}'`  |

Paired slider-max and CHECK convention; the caps live in `src/hooks/silver-palace/characterLimits.ts` (service-free, the CZN `combatantLimits.ts` precedent). Psyche is shown `P0`–`P6`; the prefix is presentation only. Motive rank is 1-based because one copy is rank 1, shown `R1`–`R5`. The rank's in-game name and its cap of 5 come from one beta-data source and are the least certain numbers here: constants in one file, a one-line migration to widen.

**D7 — Motive equip follows the CZN Partner shape exactly.**
Columns on the character row, catalog id in `motive_id`, an ordered array column for preferences, the shared `.pref-match-badge` for equipped-versus-preferred rank. Hook API: `updateMotive(id, patch: SpMotivePatch)` (clamps level and rank, then `applyPatch`) and `updateMotivePreferences(id, ids)` (`makeFieldUpdater` with a dedupe transform). `SpMotivePatch = Pick<SpCharacterPatch, 'motiveId' | 'motiveLevel' | 'motiveRank'>`. Pure helpers `motiveSort.ts` and `motiveMatch.ts` mirror `partnerSort.ts` and `partnerMatch.ts`. No tracked-Motives table: a Motive is a per-character equip.

**D8 — The Motive picker is scoped to the character's Identity, with the stored value always kept visible.**
A Motive's passive works only on a character of the matching Identity, the same rule as CZN's class-matched Partners, so the options are `ALL_SP_MOTIVES.filter(m => m.identity === character.identity)`, sorted rarity descending then name ascending, labelled `{name} ({rarity}★)`. An equipped Motive outside that set is appended so a stored id never renders as a blank select. If play shows that off-Identity Motives are commonly equipped for stats, widening the filter is a one-line change with no data impact.

**D9 — Four-slot parties with no `slots` config.**
`PartiesView`'s default (four uniform slots, indices 0–3) is exactly the game's team. DB CHECK `slot_index BETWEEN 0 AND 3`. Tier and favorite supported. The party slot image resolver looks the member up in the tracked roster and calls `resolveCharacterImage`, so a chosen avatar shows in lineups; a member not in the roster is resolved with a `null` choice and shows the default portrait (the first variant for a character with variants, otherwise the catalog image).

**D10 — Images.**
Character portrait = the fan wiki's 600×1200 illustration, cropped by the entry's optional `crop` (`{ left, top, width, height }` in source pixels) to a head-and-shoulders portrait, converted to webp with `sharp` and uploaded to ImageKit `silver_palace/characters` (`{id}.webp`, variants `{id}--{variantId}.webp`). The crop and webp step is `toUploadWebp` in `scripts/lib/sp-art.mjs`. The card and the party slots use the default `getMugshotUrl` transform. The square list avatar needed its own resolver (found in task 1.5): face detection often finds nothing on the painted portraits, and the default `getAvatarUrl` then returns the whole uncropped portrait. The seed crops already put the head at the top, so `getSpCharacterAvatarUrl` in `src/lib/imagekit.ts` takes the top square instead; the Add modal and the party character list use it. Motive art = the fan wiki's card art, uploaded to `silver_palace/motives`; this change renders no Motive image (the summary line is text), so a missing one degrades to nothing visible. An entry whose `imageSource` is `null` is emitted with its path and no upload. Flags: `--reupload-characters`, `--reupload-motives`, `--reupload-all`, `--allow-removals`. Without ImageKit keys the script validates and writes the catalogs and uploads nothing.

**D11 — Seed shapes and validation.**
Both seeds are JSON arrays. A character entry: `id`, `name`, `rarity` (4 or 5), `attribute`, `identity`, `combatStyle` (string or `null`), `imageSource` (https URL or `null`), optional `crop`, optional `variants` (D5), optional `note`. A Motive entry: `id`, `name`, `rarity` (3, 4 or 5), `identity`, `imageSource`, optional `crop`, optional `note`. Validation lives in `scripts/lib/sp-seeds.mjs` as pure functions and aborts the run, naming the seed and entry, before any upload or write: a missing required field, a non-kebab or duplicate `id`, a rarity outside the set, an `imageSource` that is neither an https URL nor `null`, a malformed `crop`, fewer than two variants or a duplicate variant id. A unit test runs the same validation over the committed seeds and asserts that every Motive `identity` is one some character has, so a typo cannot create an unreachable Motive. Catalog order is rarity descending, then name ascending. `combatStyle` is `null` for every launch entry (D3).

**D12 — Database: one migration in `jonzone-supabase`, following that repo's rules.**
`supabase/migrations/<14-digit ts>_game_add_sp_tables.sql`, timestamp after `20261211000000`. Three tables (`sp_tracked_characters` per D6 with `UNIQUE(profile_id, character_id)`; `sp_parties` with name, notes, tier, is_favorited; `sp_party_members` with `character_id`, `slot_index` CHECK 0–3, `UNIQUE(party_id, slot_index)`), RLS enabled with four user-scoped policies per table in the cached form `(SELECT auth.uid())::text`, indexes on `profile_id` and `party_id`. The same file does `CREATE OR REPLACE FUNCTION assert_game_table` with `sp` added to the alternation copied from the newest definition in that repo, keeping `SET search_path = public` and the REVOKE/GRANT pair; without it `save_party` rejects the tables. `docs/game-tracker.md` in that repo gains the table section and the new regex in the same commit.

**D13 — Naming and placement.**
`silver-palace` directories, `Sp` type prefix, `sp_` table prefix, `SpPage` at `/silver-palace`, `color.sp` tokens, `bg-sp-sel`, ImageKit folder `silver_palace`. Registry entry after `czn` and before `dgm` (roster games before the collection modality). Developer "Elementa".

**D14 — Theme.**
No brand palette is published. Tokens are derived from the official site's own stylesheet: indigo `#474e8e` as the game colour, near-black navy for the selection gradient, a cream accent. Attribute hues: Ignis red-orange, Glacies ice blue, Fulmen violet, Gravitas deep purple, Radiatio green-yellow, Alba pale gold, Ferrugo rust. Identity hues are six muted distinct tones. All are tokens under `color.sp`; none is hardcoded in CSS.

**D15 — Card composition.**
Badges: rarity indicator, attribute, identity. Summary chips: `Lv {n}`, `P{n}`. Summary line: Motive name · `Lv n` · `R{n}` plus the match pill, or a dimmed dash. Edit sections in order: Level (`LevelSlider` 1–80) → Psyche (`SegmentedButtons` P0–P6) → Avatar (only with variants) → Motive (`Select`, `LevelSlider` 1–80, `SegmentedButtons` R1–R5) → Preferred Motives (`PreferenceChain variant="ranked-list"`). The Motive `Select` offers "No Motive" first. Sort modes alphabetical and level (highest first). Fuse keys `name`, `attribute`, `identity`.

## Risks / Trade-offs

- [Curated data goes stale: a new character or Motive ships and nobody adds it] → The cost of having no fetchable source. A new entry is one seed object and one local run; the `sp` block in `CLAUDE.md` says where the launch data is read. Revisit a fetched source when one exists.
- [A hand-entered value is wrong] → Seed validation plus the cross-source check done while entering (numeric game ids match between the two sites for all 71 Motives); fixes are a seed edit and a rerun.
- [Launch-week data is wrong: Identity, combat style, rank cap] → Open strings, seeds and one limits file; nothing in the database constrains vocabulary. The rank cap is the one CHECK that may need widening.
- [An id is changed or dropped in the seed] → The removal guard aborts the run unless `--allow-removals` is passed (D2).
- [Forgetting or clobbering the `assert_game_table` allowlist] → Named in the migration task; the manual pass saves a party against the real database. No other game migration may be in flight at the same time, because each replaces the whole regex.
- [No source grants reuse rights for game art] → Same position as the other tracked games: images live on ImageKit, never in the repo, for a personal tracker.
- [Variant id in a tracked row no longer in the catalog] → Resolver falls back to the first variant; no error path.
- [Portraits are closed-beta illustrations with painted backgrounds, cropped by hand] → Checked in task 1.5; swap `imageSource` or `crop` in the seed and rerun with `--reupload-characters`.

## Migration Plan

1. Open the `jonzone-supabase` PR with the migration and docs; its CI must pass. The user merges it and runs `npm run db:push`. The app tolerates the tables existing early.
2. Run `node scripts/update-sp-data.mjs` locally with the ImageKit keys in `.env.local` to seed images; the generated catalogs are already committed from the keyless run.
3. Manual pass against the deployed database, archive this change, merge the app PR; Vercel deploys on push to `main`.
4. Rollback: remove the `GAMES` entry (hides the route, switcher item and home card). The tables can stay.

## Open Questions

- The launch names of the Combat Styles. Deliberately unused here (D3).
- The Motive duplicate system's in-game name and cap (D6).
