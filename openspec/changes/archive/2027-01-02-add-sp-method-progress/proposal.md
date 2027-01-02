# Proposal

## Why

Silver Palace tracks a Character's level, Psyche, Motive and Implements but not its **Methods**, the game's skill system. The launch change deferred them. Without them, the card, the Priority view and the completion percentage all report a Character as built while its skills are untouched, and nothing shows which Characters are held back by the rare items a Method needs for its last level.

## What Changes

- Track **Method progress** per Character as one ordered value, the shape ZZZ and P5X already use for skills: `0` not yet, `1` all four levelled Methods (Basic Attack, Skill, Ultimate, Tactical Assault) at Lv 9 and waiting on rare items, `2` all four at Lv 10.
- Card: a "Gated" summary chip at `1`, a "Methods ✓" chip at `2`, and a Methods control in the edit body after Psyche.
- Roster: a "Method-gated" filter chip, the first filter chip on the Silver Palace page.
- Priority view: a Methods gap, open until `2`. At `1` it counts as blocked, so the Grind Brief leaves it out. Methods lead the compact tile's glance order.
- Completion: a Methods part with weight 15. Level goes from 40 to 30 and Motive level from 20 to 15 to make room.
- Database (in `jonzone-supabase`): one new column on `sp_tracked_characters`.

Every tracked Character starts at `0`. Until its Methods are set, a Character shows a Methods gap, loses its `Built ✓` marker, and has a lower completion percentage than before.

The rare items vary by Character, so the app names and pictures none of them.

Not in scope: which item a Character needs, a level per Method, the Passive, the stat nodes, Potential Break, Epiphanies, Catalysts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sp-character-detail`: adds the Method progress field, its summary chip, its edit control and the Method-gated roster filter; the card composition gains the chip and the section.
- `shared-build-priority`: the SP gap set gains Methods, and a rung behind rare items the app does not name is blocked without an icon.
- `shared-completion-percent`: the SP weights change, and the SP Method rungs score like the gate-item ladders.
- `shared-compact-roster`: the SP glance order starts with Methods.

## Impact

- **Code**: `src/types.ts`, `src/services/silver-palace/characterService.ts`, `src/hooks/silver-palace/` (`characterLimits.ts`, `useCharacters.ts`), `src/pages/silver-palace/` (`SpPage.tsx`, `CharacterCard.tsx`, `priorityGaps.ts`, `completionWeights.ts`), and every test fixture that builds an `SpTrackedCharacter`.
- **Database**: one migration in `jonzone-supabase`, applied before the app change merges.
- **Docs**: `CONTEXT.md`.
