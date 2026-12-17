# Tasks

## 1. Catalog seeds + generator

- [x] 1.1 Fill `scripts/seeds/sp-characters.json` (the 20 launch characters; the Detective with `male` and `female` variants) and `scripts/seeds/sp-motives.json` (the 71 launch Motives) per design D2 and D11, each with an `imageSource` on `silverpalacegame.wiki`. Verify: counts are 20 and 71, every id is the slug of its name, and every Motive Identity is one a character has.
- [x] 1.2 `scripts/lib/sp-seeds.mjs`: pure validators for both seeds (design D11) and the removal guard (design D2), with `sp-seeds.test.mjs`. Verify: tests cover each abort case, the removal guard with and without `--allow-removals`, and the committed seeds passing.
- [x] 1.3 `scripts/update-sp-data.mjs` composing `scripts/lib/pipeline.mjs`: validate, guard removals, emit `src/data/silver-palace/characters.ts` and `motives.ts` (generated-file banner, rarity descending then name ascending), print both catalog diffs. The codegen and the read-back of a committed catalog live in `scripts/lib/sp-codegen.mjs` with `sp-codegen.test.mjs`; the read-back (`readCommittedCatalog`) fails closed, so a catalog it cannot fully parse aborts the run instead of weakening the removal guard. Verify: a run without ImageKit keys writes Prettier-clean files with 20 characters and 71 Motives and uploads nothing.
- [x] 1.4 Image seeding through `ensureAsset`: crop (when the entry has one), convert to webp with `sharp`, upload character portraits and variants to `silver_palace/characters` and Motive art to `silver_palace/motives`; flags `--reupload-characters`, `--reupload-motives`, `--reupload-all`. Verify: the crop and convert step is unit-tested or exercised on local files without uploading.
- [x] 1.5 Run the script for real with the ImageKit keys, then spot-check three portraits and both Detective variants through `getMugshotUrl` / `getAvatarUrl` in the browser. Verify: a second run reports every asset `skipped`, and heads are not clipped; otherwise adjust the seed crops and rerun with `--reupload-characters`. Outcome: the default square list avatar came back uncropped where face detection found nothing, so `getSpCharacterAvatarUrl` (top-anchored square) was added to `src/lib/imagekit.ts` with tests and wired into the Add modal and the party character list.

## 2. Types + database

- [x] 2.1 Add the catalog interface stubs `src/data/silver-palace/{characters,motives}.ts` and, in `src/types.ts`, `SpTrackedCharacter`, `SpCharacterPatch`, `SpMotivePatch`. Verify: `npx tsc -b` passes.
- [x] 2.2 In `jonzone-supabase`, add `supabase/migrations/<ts>_game_add_sp_tables.sql` per design D6 and D12 (three tables, CHECKs, RLS in the cached `auth.uid()` form, indexes, `assert_game_table` replaced with `sp` added) and update `docs/game-tracker.md`. Verify: `bash scripts/check-migrations.sh` passes.
- [x] 2.3 Open the `jonzone-supabase` PR. Verify: its CI passes. Applying it to Supabase (`npm run db:push`) is done by the user, before task 6.2.

## 3. Service + hook layers

- [x] 3.1 `src/services/silver-palace/characterService.ts` as a `createRosterPersistence` config adapter (table `sp_tracked_characters`, entity column `character_id`, column map per design D6, insert defaults, `fromRow` with defaults for absent columns, catalog merge over `ALL_SP_CHARACTERS`) + `characterService.test.ts`. Verify: tests cover the column map, select, insert defaults and row mapping.
- [x] 3.2 `src/services/silver-palace/partyService.ts` through `createPartyPersistence` (`sp_parties` / `sp_party_members`, member column `character_id`, tier and `is_favorited` extras) + `partyService.test.ts` asserting the `save_party` payload. Verify: tests pass.
- [x] 3.3 `src/hooks/silver-palace/characterLimits.ts` (`SP_MAX_LEVEL = 80`, `SP_MAX_PSYCHE = 6`, `SP_MOTIVE_MAX_LEVEL = 80`, `SP_MOTIVE_MIN_RANK = 1`, `SP_MOTIVE_MAX_RANK = 5`; no service imports) and `useCharacters.ts` over `useRoster`: `updateLevel`, `updatePsyche`, `updateAvatarVariant`, `toggleFavorite`, `updateMotive(id, patch: SpMotivePatch)`, `updateMotivePreferences`, Fuse keys `name` / `attribute` / `identity` + `useCharacters.test.ts` in the hoisted-mock pattern. Verify: tests cover load, add, clamps at both bounds, equip and unequip, preference dedupe, favorite, and the DB-error rollback.
- [x] 3.4 `src/hooks/silver-palace/useParties.ts` + `useParties.test.ts`. Verify: tests cover load, save, delete and favorite revert on failure.

## 4. Tokens + assets

- [x] 4.1 `color.sp` in `src/styles/design-tokens.json` per design D14 (`selStart`, `selMid`, seven attribute hues, six identity hues, rarity), `npm run build:tokens`, `.selection-card-header.bg-sp-sel` in `src/index.css`, both edit sites in `DesignTokens.stories.tsx`. Verify: `tokens.css` is regenerated, never hand-edited, and the token story lists the new swatches.
- [x] 4.2 Add `public/assets/icons/sp-icon.webp` and `public/assets/silver-palace/selection-cover.webp`. Verify: both are webp at the same pixel sizes as the CZN pair.

## 5. Page + components

- [x] 5.1 `characterBadges.ts` (attribute and identity badge maps with the neutral fallback), `characterImage.ts` (`resolveCharacterImage`), `motiveSort.ts`, `motiveMatch.ts`, each with unit tests. Verify: tests cover the unknown-value fallback, a stale variant id, sort order without mutation, and null and absent match ids.
- [x] 5.2 `CharacterCard.tsx` over `GameCardShell` per design D15 + `CharacterCard.css` (overrides and `sp-*` badge classes only, token-first) + `CharacterCard.test.tsx`. Verify: tests cover chips, the Avatar control appearing only with variants, the Motive summary with and without a Motive, match badge states, Identity scoping with the off-Identity append, section order and every callback.
- [x] 5.3 `AddCharacterModal.tsx` as an `AddEntityModal` config wrapper + test. Verify: tests pass.
- [x] 5.4 `PartiesTab.tsx` as a `PartiesView` config adapter (nouns, `searchKeys`, image resolvers through `resolveCharacterImage`, `slotAccentClass` by attribute as `sp-attribute-*`, tier and favorite, no `slots`) + `PartiesTab.css` + `PartiesTab.test.tsx`. Verify: tests assert four slots and the variant portrait in a slot.
- [x] 5.5 `SpPage.tsx` through `useRosterView` + `RosterPageLayout` (sort modes alphabetical and level, `projection.refreshBasis` wired to edit commits and favorite toggles) + `SpPage.css` + `SpPage.test.tsx`. Verify: tests pass with a plain-factory hook mock.
- [x] 5.6 Register in `src/lib/games.ts` after `czn` (design D13), update `src/lib/games.test.tsx` and `tests/selection-page.spec.ts` (counts and `nth` indices). Verify: the home page shows the card and the switcher lists the game.

## 6. Docs + integration

- [x] 6.1 Docs: game lists and commit scopes in `CLAUDE.md` and `AGENTS.md`, a `sp` Catalog Data Sources block (curated seeds, where launch data is read, the frozen-id rule), the corrected "Wiring a New Game" steps (selector name, shared `Party` types, `jonzone-supabase`), the Games table and Motive / Psyche / Identity / Avatar Variant nouns in `CONTEXT.md`, the game list in `README.md`. Verify: `npx prettier --check` passes on all four.
- [x] 6.2 `npm run lint && npm run format:check && npm test && npm run build && npx openspec validate --all` all green, then `npm run test:e2e`.
- [x] 6.3 Manual pass against the deployed database: add characters, edit level and Psyche, switch the Detective's avatar, equip a Motive on a Hero (only Hero Motives offered), set level and rank, rank three preferred Motives and confirm the badge, reload and confirm persistence, save a four-character party with tier and favorite, confirm the Detective's chosen avatar in the slot, delete the party.
- [x] 6.4 Update the wiki submodule pages (`Home.md`, `Game-Trackers.md`, `Data-Architecture.md`, `Development.md`) and open the submodule-pointer PR.
