## Why

Each Neverness to Everness Esper has four combat abilities (Basic Attack, Redirect Skill, Ultimate,
Support Skill), each upgraded from Lv 1 to Lv 10 with grind materials. The tracker records level,
awakening, arc, cartridge and modules, but not abilities, so a character with unlevelled abilities
can look fully built in the card, the Priority view and the compact roster.

## What Changes

- **Abilities becomes N2E domain vocabulary.** Added to `CONTEXT.md`: an Esper's four combat
  abilities, tracked together as one done/not-done flag. Passive Skills, the peculiarity and Life
  Skills are not tracked, and neither is the breakthrough cap on ability level (other games do not
  track that dependency either).
- **Abilities maxed flag.** N2E tracked characters gain an `abilitiesMaxed` boolean (DB column
  `abilities_maxed`), default `false`, toggled from the card and persisted through the debounced save
  queue. It has the same shape as AE's `skillsMaxed` and N2E's `modulesConfigured`, with no
  per-ability levels.
- **Card.** The collapsed summary gains an `Abilities ✓/✗` chip. The edit body gains an
  **Abilities** section between Awakening and Arc, outside the Console group.
- **Priority.** The N2E gap rules gain an abilities flag gap, and the N2E glance order becomes
  abilities, modules, cartridge score.

No breaking change: `abilities_maxed` is `NOT NULL DEFAULT false`, so existing rows backfill to "not
maxed".

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `n2e-character-detail`: adds an **Abilities maxed flag** requirement (default, toggle, summary chip)
  and an **Abilities section placement** requirement (between Awakening and Arc, outside Console).
- `shared-build-priority`: the **Gap sets for N2E and P5X** requirement adds abilities to the N2E
  gap set.
- `shared-compact-roster`: the **Glance order per game** requirement changes N2E's order to
  abilities, modules, cartridge score.

## Impact

- `jonzone-supabase` (separate repo): a new migration
  `YYYYMMDD000000_game_add_n2e_abilities_maxed.sql` adds the column. It must be applied before the
  app change merges.
- `src/types.ts`: `abilitiesMaxed` on `N2ETrackedCharacter` and `N2ECharacterPatch`.
- `src/services/neverness-to-everness/characterService.ts`: column map, insert defaults, select,
  `fromRow`.
- `src/hooks/neverness-to-everness/useCharacters.ts`: field updater and the add default.
- `src/pages/neverness-to-everness/components/CharacterCard.tsx` and `N2ePage.tsx`: chip, section,
  toggle wiring.
- `src/pages/neverness-to-everness/priorityGaps.ts`: gap rule and glance order.
- `CONTEXT.md`: Abilities (N2E) term and the N2E games-table row.
- Tests: service, hook, card, priority gaps, and `src/components/priority/glanceOrder.test.ts`.
