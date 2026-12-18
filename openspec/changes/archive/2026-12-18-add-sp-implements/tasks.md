# Tasks

## 1. Database (jonzone-supabase)

- [x] 1.1 Add migration `YYYYMMDD000000_game_add_sp_implements.sql` to `jonzone-supabase`: `implement_head`, `implement_neck`, `implement_secondary`, `implement_accessory` (nullable text), `implement_set_preferences text[] NOT NULL DEFAULT '{}'`, `implement_comments text NOT NULL DEFAULT ''` on `public.sp_tracked_characters`. Verify that its CI (`scripts/check-migrations.sh`) passes.
- [x] 1.2 Apply the migration to the shared Supabase project before the app change merges. Verify that `select implement_head, implement_set_preferences, implement_comments from sp_tracked_characters limit 1` succeeds.

## 2. Catalog and pipeline

- [x] 2.1 Add the Implement set validator and the set read-back to `scripts/lib/sp-seeds.mjs` and `scripts/lib/sp-codegen.mjs`: required fields, kebab id, non-empty `shortName`, `pieces` with exactly the four slot keys and non-empty names, `imageSource`, `crop`. Add unit tests for each `Seed validation` and `Committed catalog read-back fails closed` scenario. Verify that `npm test` passes.
- [x] 2.2 Extend `scripts/update-sp-data.mjs`: validate and guard the third seed, emit `implementSets.ts` by name with the `/assets/silver-palace/implement-sets/{id}.webp` paths, seed icons to `silver_palace/implement_sets`, add `--reupload-implement-sets` and fold it into `--reupload-all`, and print the third diff. Verify with a keyless run over a two-entry fixture seed that the file is Prettier-clean and the diff is printed.
- [x] 2.3 Write `scripts/seeds/sp-implement-sets.json` with the 16 launch sets: ids, names, `shortName`s, and piece names. Take `imageSource` and `crop` from `silverpalacegame.wiki`. This task does not block on a name cross-check. The user verifies every `name` and piece name against Prydwen or Fandom during apply, before the seed is committed. Verify by running the script with ImageKit keys: 16 entries, icons uploaded, and a second run reports every asset `skipped`.
- [x] 2.4 Add the hand-maintained slot model `src/data/silver-palace/implements.ts` (ids, labels, glyphs, header stating it is hand-maintained) and the set-icon resolver in `src/lib/imagekit.ts` with a unit test. Verify that `npm test` passes.

## 3. Types, service, hook

- [x] 3.1 Add the four slot fields, `implementSetPreferences`, and `implementComments` to `SpTrackedCharacter` and `SpCharacterPatch` in `src/types.ts`. Wire `CHARACTER_COLUMNS`, `select`, and `fromRow` defaults (`null`, `[]`, `''`) in `characterService.ts`. Extend `characterService.test.ts` with the column map and a row without Implement columns. Verify that `npm test` passes.
- [x] 3.2 In `useCharacters.ts`, add `createTrackedCharacter` defaults, `updateImplementSlot(id, slot, setId | null)`, `updateImplementSetPreferences` (removes duplicates), `updateImplementComments`, and `fillImplementSet(id, setId)` (one `applyPatch` with four keys, no-op when already complete). Use hoisted-mock hook tests, one per scenario under Equipped Implement sets, Preferred Implement sets, and Set Fill. Verify that `npm test` passes.

## 4. Derived logic

- [x] 4.1 Add `src/pages/silver-palace/components/implementMatch.ts`: ordered slots, complete set, digest groups (count desc, then short name; raw id for stale), match state (`#k` / `Off-build` / `n/4` as the most slots filled by one preferred set / none). Add `implementMatch.test.ts` covering every Complete set, Implement match badge, and Implement digest line scenario. Verify that `npm test` passes.

## 5. UI

- [x] 5.1 Build `ImplementEditorModal.tsx` over `EquipmentEditorShell`. The Equip tab holds the Set Fill row (preferred catalog sets only, disabled when that set is already complete), then four `.equip-slot-card`s with a `Select` labelled `{set} · {piece}`, a "None" option, a stale id appended, and the anchor scroll through `useScrollAnchor`. The Build Preferences tab holds a ranked-list `PreferenceChain` and `BuildComments`. Write `ImplementEditorModal.test.tsx` covering the editor and Set Fill scenarios. Verify that `npm test` passes.
- [x] 5.2 Update `CharacterCard.tsx`: an array `summaryLine` (the Motive line, then the digest with the match badge), and an **Implements** `.card-section-group` after Preferred Motives holding the `.equip-slot-grid` (icon or glyph, active state, cell titles, glyph when the image fails) and the Target Build readout (set badges, comments). Use only canonical classes and token-based CSS in `CharacterCard.css`. Extend `CharacterCard.test.tsx` with the digest, grid, readout, and section-order scenarios. Verify that `npm test` passes.
- [x] 5.3 Wire `SpPage.tsx`: modal state `{ characterId, anchorSlot } | null`, the card's `onOpenImplements`, the hook updaters into the modal, and `projection.refreshBasis(id)` on close. Extend `SpPage.test.tsx`: clicking a slot cell opens the modal on that slot, and a set change routes to the hook. Verify that `npm test` passes.

## 6. Priority view

- [x] 6.1 Add the `Implements n/4` levelGap and the Implement set gap (reusing `implementMatch`) to `SP_GAP_RULES` in `src/pages/silver-palace/priorityGaps.ts`. Extend `priorityGaps.test.ts` with every SP Implement gaps scenario and the updated fully-invested scenario. Verify that `npm test` passes.

## 7. Docs

- [x] 7.1 Add `Implement (SP)` (set-only slots, complete set, match badge) and `Set Fill` entries to `CONTEXT.md`. Extend the `sp` block of `CLAUDE.md` with the third seed, its fields, the `silver_palace/implement_sets` folder, and `--reupload-implement-sets`. Verify that `npx openspec validate --all` and `npm run format:check` pass.

## 8. Integration

- [x] 8.1 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, and `npm run test:e2e`. Verify that all pass.
- [x] 8.2 With the migration applied, run the app (`npm run dev`) and walk the flow on one Character. Fill a set via Set Fill, change one slot, reorder preferences, and reload. Verify that the slots, digest, badge, Priority gaps, and comments persist across the reload.

## Workflow follow-up

- Archive the change after review and merge.
