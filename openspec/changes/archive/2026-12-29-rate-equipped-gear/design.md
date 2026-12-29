# Design

## Context

See proposal.md for motivation. `createEquipmentScore` already computes a main-stat match and a substat match per slot, then averages them and discards the detail. The set term is a per-game function over the whole loadout, so it does not say which piece is at fault.

Clicking a slot on the card opens the editor scrolled to that slot. Anything placed at the top of the scroll area would be off screen on that path.

## Goals / Non-Goals

**Goals:**

- One rating function for all games, using the same matches and weights as the gear score, so the two cannot disagree.
- A grade that answers "is this piece good?" and an order that answers "what do I farm first?".

**Non-Goals:**

- Roll values, piece level, and drop rates.
- Any change to the gear score.
- Showing points or scores in the editor.
- Grades on the roster card's slot icons.

## Decisions

### Grade and farm order are two measures

**Grade** is the weighted share of the criteria that can be judged, using the existing weights (set 35, main 30, sub 35) rescaled to those criteria and graded with `getScoreGrade`. A fixed main, an empty main chain, an empty substat chain, and a set that no target asks for are not judged. Counting a fixed main as earned would give a Head piece with nothing right 30 points, a C.

**Farm order** uses the piece's gap: the part of the gear score lost at that slot.

- main: `30 × (1 − match) / slots`
- sub: `35 × (1 − match) / slots`
- set: `35 ×` the value of the set place the slot fails to fill

An empty slot loses its full main and sub parts. Gaps sort largest first, ties by slot order. The two largest gaps above zero are marked.

The lowest grade is not always the largest gap, because a slot with a variable main has more to lose. Ordering by grade alone would be simpler, but would sometimes send the player to a piece that raises the score less.

_Alternative:_ show points to gain per slot. Rejected: it explains the score, not the piece, and would need rescaling where the header blends in a Light Cone, W-Engine, or Partner.

### Assigning set places to slots

Each game declares its targets as places: a set, a number of pieces, the slots that can hold them, and the value of each piece within the set term.

| Game | Places                                                                                 |
| ---- | -------------------------------------------------------------------------------------- |
| HSR  | relic set ×4 (Head, Hands, Body, Feet), planar set ×2 (Sphere, Rope)                   |
| ZZZ  | 4-piece suit ×4, 2-piece suit ×2, any slot; the same suit in both fills four, then two |
| CZN  | each target set × its piece count, any slot                                            |
| P5X  | Heavens set ×4, Space set ×1                                                           |
| N2E  | target cartridge ×1, with the existing partial credit for lower rarity                 |

1. A target set keeps matching pieces up to its count. If there are more, it keeps those with the best main and substats; the rest are spares.
2. Open places go to the remaining slots that can hold them: empty slots first, then the pieces with the weakest main and substats. Ties go by slot order.
3. Slots left over have no set requirement, so set is not judged there.

A slot given an open place names every target set still short of pieces that fits the slot, because any of them would help.

This matters in ZZZ and CZN, where any slot holds any set. Without step 1, five pieces of a 4-piece set would all look correct while the 2-piece set stays incomplete.

When every target set is chosen, the gear match score and the gaps add up to 100. When a set target is missing, the remainder is exactly that target's share. A test asserts this for every game, which ties the places to the existing set terms without rewriting them.

### Shared configuration

Each game declares its gear once: the stat matcher, the substat pool, the slots with their pieces and wanted mains, the wanted substats, the set term, and the set places. `defineGear` derives both the score and the ratings from it. `createEquipmentScore` stays as it is and receives slots built from the declaration, so the fixed-main and achievable-substat rules move out of the five adapters into one place. Scores do not change.

_Alternative:_ a separate rater per game. Rejected: it would repeat the fixed-main and achievable-substat rules in five places.

### Explaining substats

The count is "wanted stats met, of those this slot can roll, at most four". Each equipped substat meets at most one wanted stat, exact matches first. The line then lists the wanted stats that are not met, in target order.

When a slot lacks its only wanted main, that stat is left out of the list and the total, because one piece cannot have it as both main and substat. A piece that already has it as a substat keeps the credit and the count. This changes the text only: the grade and the gap still use the gear score's match value.

The mark follows the match value, not the count. The scorer gives half credit to related stats: with only `ATK%` wanted, a piece can still gain from flat `ATK`. When every wanted stat is met but the match is below full, the line names the stats that would add partial credit, so it never shows a shortfall without a reason.

### Placement

`EditorTab` gains an optional `header`, rendered between the tab bar and the scroll area while its tab is active. `EquipmentEditorShell` exposes it as `equipHeader`. The anchor scroll and the tab-change reset keep working unchanged.

_Alternative:_ a sticky element inside the scroll area. Rejected: it would cover the anchored slot's header unless every slot carried a scroll margin.

The strip groups cells where the slots draw from separate target sets: Relics and Planar in HSR, Heavens and Space in P5X. ZZZ and CZN have one group and no group label.

Set names and stat labels come from each game's existing catalog and label helpers. Grade colours use the existing `--color-score-grade-*` tokens. Grades, marks, and the right/partly/wrong states all have text, so none depends on colour.

## Risks / Trade-offs

- [A piece with the right stats and poor rolls still gets an S] → The strip's caption says grades show how well each piece matches the target.
- [Grade and farm order can disagree] → Both appear together, and the slot's explanation shows why.
- [The strip takes height on phones] → One compact row per group; checked at phone width in a real browser.
- [Marks move while the player edits] → Intended. The strip always describes the current gear.
