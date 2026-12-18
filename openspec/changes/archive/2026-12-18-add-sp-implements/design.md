# Design

## Context

See proposal.md for why. The current state that shapes the approach:

- SP tracks the Motive as columns on `sp_tracked_characters` through the shared roster persistence: a `CHARACTER_COLUMNS` patch-key-to-column map, `makeFieldUpdater` / `applyPatch` in `useCharacters`, and no SP-specific service write function.
- The other relic analogs (HSR relics, ZZZ discs, CZN fragments) are slot tables written through `upsertEquipmentSlot`. That RPC exists to replace substat child rows atomically.
- An Implement piece is fully determined by (set, slot). Its main stat and its one sub stat are fixed, and nothing rolls. The user chose to store the set only, without rarity, drop level, or Improve step.
- The SP catalogs are curated seeds. No script reads a remote list, and the fan wiki (`silverpalacegame.wiki`) supplies images only. Prydwen and Fandom, the name sources, are read by a person.
- `GameCardShell.summaryLine` accepts an array, one static line per entry. HSR, ZZZ, and CZN use the second line for the set digest.

## Goals / Non-Goals

**Goals:**

- Reuse the Motive persistence path end to end: columns, the field updater, `applyPatch`. No new service export, RPC, or table.
- Keep the shared equipment-editor contract (slot grid, `EquipmentEditorShell`, anchor scroll, "None" clears a slot), and bend it only where SP has no stats.

**Non-Goals:**

- A generic Set Fill primitive for other games. It stays SP-local until another game has set-determined slots.
- A numeric equipment score. With no stats to match, `createEquipmentScore` has nothing to score.

## Decisions

### Four nullable columns, not a slot table or an array column

Storage is `implement_head`, `implement_neck`, `implement_secondary`, `implement_accessory` (nullable text, with no CHECK because the set vocabulary is catalog data, as for `motive_id`). The TS fields are flat: `implementHead`, `implementNeck`, `implementSecondary`, `implementAccessory`. Each maps one-to-one in `CHARACTER_COLUMNS`, so a per-slot change is `applyPatch(id, { implementNeck: setId })` and Set Fill is one `applyPatch` with four keys.

- _Slot table `sp_equipped_implements`_: this matches HSR, ZZZ, and CZN, but each slot would carry only a set id. It would add a load join, a service write function, and per-slot queue keys, all to hold four strings. It becomes the right shape only if rarity, level, or Improve are tracked later. That move is a migration of four columns into rows, which is cheap.
- _One `implement_sets text[4]` column_: a single patch key, but a per-slot write must read the current array to rebuild it, which needs a custom updater that reads state, and it relies on null elements inside a Postgres array. Four scalars avoid both.

A pure helper in `src/pages/silver-palace/components/implementMatch.ts` turns the four fields into an ordered slot array using the slot model, and holds the derived logic: complete set, digest groups, match state, and the best preferred-set fill count. The card, the editor, Set Fill, and the gap rules all read it, so the rules exist once.

### Preferences and comments as columns

`implement_set_preferences text[] NOT NULL DEFAULT '{}'` and `implement_comments text NOT NULL DEFAULT ''`. These are the `motive_preferences` shape and the field-update path. They are not Preference Rows: there are no operators and no chains, so the codec and the `replace_preference_rows` RPC would add nothing. Duplicates are removed in the updater's `transform`, as `updateMotivePreferences` does.

### Match badge instead of `ScoreBadge`

SP shows no header score badge and adds no score sort. The digest line carries the shared `.pref-match-badge`: `#k`, `Off-build`, or `n/4`. For `n/4`, n is the most slots any single preferred set fills, not the fill count of the first preferred set alone. That way a user building toward their second choice still sees progress. The priority set gap reuses the badge's state and text, so the card and the Priority view cannot disagree.

### Set Fill on the Equip tab

Set Fill renders as a button row at the top of the Equip tab, above the slot cards: one button per preferred set that the catalog lists, in preference order. It is not placed in `equipFooterExtra`, which is sized for one action, and not on the Build Preferences tab, which holds preferences only (`shared-equipment-editor`). A button is disabled when its set is already the complete set, so a no-op cannot queue a write. It overwrites without confirmation: the overwritten value is at most four set ids, and re-picking costs one tap per slot.

### Catalog: a separate seed, with the short name in the seed

`scripts/seeds/sp-implement-sets.json` sits beside the character and Motive seeds and follows their rules: a hand-assigned frozen id, the removal guard, the fail-closed read-back of the committed catalog, and the keyless run. The digest needs a short label because set names run long ("Born With a Silver Spoon"). CZN keeps short names in a separate hand-maintained file only because its catalog is fetched. SP's seed is already curated by hand, so `shortName` is a required seed field and the catalog stays in one file.

`pieces` (the per-slot piece names) is carried so the slot picker can label each option `{set} · {piece}`. That is what a player sees in the game's inventory. Bonus text, stats, and drop sources are left out, because nothing reads them.

### Slot model without stats

`src/data/silver-palace/implements.ts` declares slot ids, labels, and glyphs only. Main and sub stats are fixed and nothing reads them, so they are not declared. If a later change shows stats, it adds them there.

### Modal state owned by the page

As on the CZN page, the card reports `onOpenImplements(characterId, slot)` and `SpPage` holds `{ characterId, anchorSlot } | null` and renders `ImplementEditorModal`. Closing the modal calls `projection.refreshBasis(id)`, as with equipment-modal closes elsewhere (Projection Stability).

## Risks / Trade-offs

- [Set and piece names come from the fan wiki, which still carries closed-beta data] → The seed is filled from Prydwen or Fandom by a person, as the existing SP seeds were. The launch-count scenario (16) is checked against the game. The user verifies the names during apply, before the seed is committed. Implementation does not wait on that check.
- [The four columns must be migrated into rows if per-piece investment is tracked later] → This is accepted. The migration is mechanical, and the user chose set only.
- [`select` names the new columns, so the app fails to load SP rows if it deploys before the migration] → The `jonzone-supabase` migration is applied before the app change merges, the existing rule for every game.
- [Set Fill overwrites without confirmation] → The button for the current complete set is disabled, and the loss is limited to set ids that can be re-picked.

## Migration Plan

1. In `jonzone-supabase`, add migration `YYYYMMDD000000_game_add_sp_implements.sql`: `ALTER TABLE public.sp_tracked_characters ADD COLUMN` for the four slot columns, `implement_set_preferences`, and `implement_comments`. No RLS change: the policies are row-level and already cover new columns. No `assert_game_table` change: no RPC is used.
2. Apply it to the shared project. Then merge the app change; Vercel deploys main.
3. Rollback: revert the app commit. The columns can stay, because unused nullable columns with defaults are harmless. Drop them in a follow-up migration only if the feature is abandoned.

## Open Questions

- Which art becomes a set's icon: a set emblem if the wiki has one, otherwise one piece image (for example the Head piece) cropped square. This is chosen per entry in the seed's `imageSource` and `crop` while the seed is written. It changes no spec or task.
