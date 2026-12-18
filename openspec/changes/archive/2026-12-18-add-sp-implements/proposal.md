# Proposal

## Why

Silver Palace tracks each Character's Motive (its weapon analog) but none of its gear. Every other roster game that has a relic analog tracks it (HSR relics, ZZZ Drive Discs, CZN Memory Fragments, P5X revelations). SP's relic analog is the **Implement**: four slots (Head, Neck, Secondary Weapon, Accessory) filled from 16 sets, with a bonus only when all four pieces come from one set. Without it, the card cannot show whether a Character has the set its build needs, and the Priority view cannot flag missing gear.

## What Changes

- Add an **Implement set** catalog: a new curated seed `scripts/seeds/sp-implement-sets.json` with one entry per set (hand-assigned frozen `id`, `name`, `shortName`, the four piece names by slot, `imageSource`). `scripts/update-sp-data.mjs` validates it, guards its ids, uploads set icons, and generates `src/data/silver-palace/implementSets.ts`. A hand-maintained slot model (`src/data/silver-palace/implements.ts`) holds slot order, names, and empty-slot glyphs. No new fetch: names are cross-checked by a person against Prydwen or Fandom, as for the existing SP seeds.
- Track the **equipped set per slot** on each Character: four nullable set ids. Only the set is stored. A piece is fully determined by its set and slot, and the main stat and sub stat are fixed, so nothing else per piece is needed. Rarity, drop level, and Improve step are out of scope.
- Track **preferred sets** as an ordered id list (the `motivePreferences` shape), plus free-text **Implement comments**.
- Add **Set Fill**: in the Equip tab, one button per preferred set equips that set in all four slots in a single write.
- Add an **Implement editor** over the shared `EquipmentEditorShell` (Equip tab: four slot cards with a set `Select`, plus the Set Fill row; Build Preferences tab: ranked preferred-sets list and comments).
- Card: a second collapsed summary line with the set digest and an **Implement match badge** (`#k`, `Off-build`, or `n/4` toward the best preferred set). The edit body gains an **Implements** group (four-cell slot grid and Target Build readout) after Preferred Motives.
- Priority view: two SP gap rules, `Implements n/4` (slots filled) and the set gap (complete set is not the first preference).
- Database (in `jonzone-supabase`): new columns on `sp_tracked_characters`. No new table and no RPC change.

Not in scope: Epiphany, Catalysts (and the squad Power limit), per-piece rarity, level, or Improve, an equipment score badge or score sort, and roster filter chips.

## Capabilities

### New Capabilities

- `sp-implement-catalog`: the Implement set catalog shape (`SpImplementSet`), its curated seed, and the hand-maintained Implement slot model.
- `sp-implement-tracking`: per-Character Implement tracking: equipped set per slot, preferred sets, comments, Set Fill, the Implement editor, the match badge, and the card's digest line and Implements group.

### Modified Capabilities

- `sp-data-pipeline`: the generator also validates, guards, codegens, and seeds images for the Implement set seed, and it adds a reupload flag for set icons.
- `sp-character-detail`: card composition gains the Implement digest line and the Implements edit group.
- `sp-motive-tracking`: the Preferred Motives section is no longer the last edit section; the Implements group follows it.
- `shared-build-priority`: the SP gap set gains the Implements-filled and Implement-set gaps.
- `shared-equipment-editor`: SP Implements join the slot-grid games, and the preferred-set control may be a ranked list instead of `Select`s.

## Impact

- **Code**: `src/types.ts` (`SpTrackedCharacter`, `SpCharacterPatch`), `src/services/silver-palace/characterService.ts` (column map, select, `fromRow`), `src/hooks/silver-palace/useCharacters.ts` (updaters, Set Fill), `src/pages/silver-palace/components/` (card, new `ImplementEditorModal`, match helper), `src/pages/silver-palace/priorityGaps.ts`, `src/lib/imagekit.ts` (if set icons need their own transform).
- **Data pipeline**: `scripts/update-sp-data.mjs`, `scripts/lib/sp-seeds.mjs`, `scripts/lib/sp-codegen.mjs`, new seed `scripts/seeds/sp-implement-sets.json`, generated `src/data/silver-palace/implementSets.ts`, hand-maintained `src/data/silver-palace/implements.ts`.
- **Database**: one migration in `jonzone-supabase` adding columns to `sp_tracked_characters`, applied before the app change merges.
- **Docs**: `CONTEXT.md` (new `Implement (SP)` and Set Fill entries), the `sp` block of `CLAUDE.md`.
- **Images**: set icons on ImageKit under `silver_palace/implement_sets`. The source is `silverpalacegame.wiki`, which is already the only image host. No CSP change.
