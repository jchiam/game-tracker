# Design

## Context

See proposal.md for motivation. ZZZ `skillProgress` is the model: an ordered 0–2 column, a derived gated state at 1, a filter chip, and a blocked gap. Every shared piece exists (`SegmentedButtons`, `StatChip`, `useRosterView` filters). Silver Palace has no filter chip yet.

Game facts: each Character has four levelled Methods, Lv 1 to 10. The user reports from the game that the gate is not one item at one step, and that the final rare item varies by Character. Fan data (`silverpalacegame.wiki`, beta build) agrees in part: a boss item, Everburning Chainsword or Embryo in a Bottle depending on the Character, is needed from Lv 5 to 6 onward, and Twin Argent Strands at Lv 9 to 10 for every Character.

## Goals / Non-Goals

**Goals:**

- Match ZZZ and P5X, so "Gated" means the same on every card.
- Add no shared component and no shared behaviour.

**Non-Goals:**

- Recording which item a Character waits on.
- Recording which Method reached Lv 10. The aggregate cannot express "Ultimate 10, the rest 9"; that Character stays at `1`.

## Decisions

**D1. One ordered value, not four levels.** Chosen by the user. `methodProgress` is stored as `method_progress SMALLINT NOT NULL DEFAULT 0 CHECK (method_progress BETWEEN 0 AND 2)`. One ordered value makes "Lv 10 without Lv 9" impossible to store. Four level columns would show a partial state, at the cost of four controls per card and no precedent among the other games.

**D2. `0` means "not all four at Lv 9 yet".** It is not a claim that the Methods are untouched. The value describes base levels only: levels granted by other systems (one guide lists Epiphany effects that raise Methods) are never entered.

**D3. Finished means all four at Lv 10.** Chosen by the user. The gap is open below `2`. At `1` the rule declares kind `blocked`, because without an item icon the shared resolution would call it `finite` and put it in the Grind Brief.

**D4. Completion weights: level 30, Methods 15, Motive equipped 5, Motive level 15, Implement slots 15, Implement set 20.** Methods get the weight ZZZ gives skills, and the same rung shares, 0 / 0.8 / 1, so a Character gated only on Methods reads 97, as a ZZZ agent does. The 15 points come from level (10) and Motive level (5). The Implement weights are unchanged, so a maxed Character with no Implements still reads 65.

**D5. Methods come first in the glance order.** ZZZ, P5X, AE, HSR and N2E all lead with the skill ladder. As in ZZZ, a gated Character's tile shows the gated ladder before its gear ladders.

**D6. Filter chip.** ZZZ and P5X both have one, and it answers "whose Methods are ready for the last level?". `SpPage`'s `filterRoster` currently ignores its predicate argument and `getFilteredRoster` in `useCharacters` takes none, so both are extended in the ZZZ shape, and `filters` is passed to `RosterPageLayout`.

**D7. No item is named or pictured.** Chosen by the user over two alternatives: gating at Lv 5 on each Character's boss item, and keeping the Lv 9 gate with both items shown. The items vary by Character and the fan data is from a beta build, so a per-Character item table would need upkeep and could be wrong. Silver Palace therefore has no Gate Item, no icon and no pipeline step. The chip and readout say "Gated"; the filter says "Method-gated", because the toolbar lacks the card's context.

## Risks / Trade-offs

- [The app selects columns by name, so it cannot load the roster without `method_progress`] → Apply the migration before the app change merges.
- [Existing percentages drop and `Built ✓` disappears until Methods are entered] → Accepted. No backfill is possible, because nothing stored says what the Methods are at.
- [Many finished Characters stay at `1`, because guides advise against taking every Method to 10] → Accepted with D3. Gated costs 3 points and stays out of the Grind Brief.
- [Lv 9 is a milestone, not the only step that needs a rare item] → Accepted with D7. `1` marks the last level as the only one left.

## Migration Plan

1. Apply the migration in `jonzone-supabase`. The current app ignores the new column.
2. Merge the app change.

Rollback: revert the app change. The column can stay, as nothing else reads it.
