# Proposal

## Why

A roster card shows two percentages and names only one of them. The gear score has no label, tooltip, or accessible name, and on a phone tile an unlabelled grade sits next to an unlabelled percentage (`B` beside `74%`), so the two read as one contradictory rating. Someone who does not already know the system cannot tell them apart.

## What Changes

- The card header shows one panel with named rows: `Complete 74%` and `Gear B 58`.
- The gear score loses its `%`, so a percentage on a roster card header or tile always means completion.
- The score badge loses its miniature rail. The number, letter, and colour already say the same thing, and under two rows the bar looks like completion progress.
- The no-target marker moves to the gear side of the panel. It reads `Gear No target` when no target is set at all, and otherwise names the missing one (`No Light Cone target`) as visible text instead of only in a tooltip.
- The phone tile's grade corner reads `Gear B`, and its accessible name says "gear grade B".
- The gear score sort button reads `Gear` instead of `★`, which also means favourite. Its tooltip says "by Gear Score" in every game.

Scores, grades, weights, sort order, and default sorts do not change. The top edge of the card is covered by `temper-edge-completion`, and the per-part breakdown by `add-completion-breakdown`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-score-badge`: the badge is a labelled row with a grade and a plain number; the percentage and the rail are removed.
- `shared-completion-percent`: completion and gear share one panel, and the no-target marker names what is missing in visible text.
- `shared-compact-roster`: the tile's grade is labelled as gear.
- `p5x-thief-detail`: the revelation score badge no longer shows a percentage.
- `shared-roster`: the gear score sort has one label in every game that has it.

## Impact

- `src/components/`: `ScoreBadge`, `CompletionReadout`, `RosterTile`, and a new panel component composing the first two.
- The eight roster-modality game cards (header slot) and the five pages with a gear score sort (HSR, ZZZ, CZN, N2E, P5X).
- `completionWeights.ts` target names in seven games, `src/utils/completion.ts`.
- Digimon's product card reuses the `.score-badge` classes for its Game Progress percentage and must look the same as before.
- Docs: `CONTEXT.md`, `CLAUDE.md`, `src/styles/components.md`, and the wiki's score sections.
- No data, schema, or dependency changes.
