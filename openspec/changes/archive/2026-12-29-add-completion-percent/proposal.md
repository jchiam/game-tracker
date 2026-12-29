# Proposal

## Why

No game's percentage shows how built a character is. Five games (HSR, ZZZ, CZN, N2E, P5X) score only how well equipment matches the target, so a level 1 P5X thief with perfect cards reads 100%. R1999, Endfield, and Silver Palace have no percentage at all. Level, skills, and equipment levels are already tracked and count nowhere.

## What Changes

- Add a **completion** percentage to every roster-modality character: a weighted sum of level, skills, equipment, and gear match, with weights declared per game.
- Show it in the card header beside the equipment score, as a whole number with no letter grade, and on compact tiles.
- Add a completion sort to all eight games. Default sorts stay as they are.
- A match part with no target set earns 0, and the other parts are not rescaled. The card shows a "No target" marker that names what is missing.
- Ranks raised by duplicate copies do not count. They stay visible where they are today.
- The equipment score, its grade, the temper edge, gap rules, the Priority view, and the Grind Brief do not change.

With no targets set, the highest possible completion is:

| Game          | Highest without targets              |
| ------------- | ------------------------------------ |
| HSR           | 50                                   |
| ZZZ           | 65                                   |
| CZN           | 50                                   |
| N2E           | 85                                   |
| P5X           | 75 with a Mindscape Core, 72 without |
| Endfield      | 90                                   |
| Silver Palace | 80                                   |
| R1999         | 100 (no target builds)               |

Not in this change:

- Silver Palace skill levels and R1999 Insight. Neither is tracked, so each needs a new field and a migration first.
- Endfield gear, individual skill levels, and gear piece levels.
- Filtering by completion, and showing it on the Grind Dashboard.

## Capabilities

### New Capabilities

- `shared-completion-percent`: the completion percentage for roster-modality games, covering its per-game weights, how each part is scored, missing targets and equipment, its card readout, and its sort.

### Modified Capabilities

- `shared-compact-roster`: a tile also shows completion.
- `n2e-character-detail`: the score badge is the only cartridge-score display, no longer the only number in the header.
- `sp-character-detail`: the roster offers three sort modes instead of two.

## Impact

- **New shared code**: a pure derivation module, and a header readout component with its stylesheet, story, and tests.
- **Per game (8)**: one weights declaration, the card's header slot, and one sort mode.
- **Changed shared code**: `RosterTile`, the page layout that feeds it, and exports of the existing cone, engine, and Partner rank terms.
- **Docs**: `CONTEXT.md` (Completion), the shared-component table in `CLAUDE.md`, and `src/styles/components.md`.
- **Depends on** `fix-gear-score-gaps`, which touches the same scorers, tiles, and gap rules.
- No database, service, or RPC change. Digimon keeps its own Completion view, which is unrelated.
