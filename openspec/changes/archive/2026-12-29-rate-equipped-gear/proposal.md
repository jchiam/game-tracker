# Proposal

## Why

To improve a character's gear, the player opens the equipment editor and has to decide what to farm first. The editor lists each piece's set, main stat, and substats, but never says whether they are good, and the target they should match is on the other tab. The player has to compare up to six pieces from memory.

## What Changes

- The Equip tab gains a strip that stays visible above the slots. It shows one grade per piece and marks the two pieces to farm first. Selecting a piece jumps to it.
- Each slot shows its grade and what is right or wrong with its set, main stat, and substats, and names what to look for instead.
- Grades compare a piece with the Target Build only. What the player cannot choose or has no target for does not count, so a useless piece with a fixed main stat gets a low grade.
- The farm order follows the gear score: the piece whose replacement would raise it most comes first.
- With no target set, there are no grades, only a prompt to set a target.

Applies to Honkai: Star Rail, Zenless Zone Zero, Chaos Zero Nightmare, and Persona 5: The Phantom X. Neverness to Everness has a single cartridge, so it gets the grade and the explanation without the strip or the farm order. Silver Palace, Reverse: 1999, and Arknights: Endfield have no gear score and do not change.

Gear scores, completion, and roster cards do not change. Substat roll values are not tracked and are out of scope.

## Capabilities

### New Capabilities

- `shared-gear-piece-rating`: how a single equipped piece is graded and explained against the Target Build, how pieces are ordered for farming, and how the equipment editor shows both.

### Modified Capabilities

- `shared-equipment-editor`: the editor shell accepts optional content that stays fixed above the Equip tab's scroll area.
- `zzz-disc-scoring`: names the shared gear configuration as the source of the score; the score itself does not change.

## Impact

- `src/utils/scoring/`: a piece rater beside the existing scorer, fed by the same per-game configuration.
- The five scoring adapters: `relicScoring`, `discScoring`, `fragmentScoring`, `revelationScoring`, `cartridgeScoring`.
- `TabbedEditorShell`, `EquipmentEditorShell`, and the five games' editor modals.
- New shared components for the strip and the slot explanation.
- `CONTEXT.md`, `CLAUDE.md`, `src/styles/components.md`, and the wiki.
- No data, schema, or dependency changes.
