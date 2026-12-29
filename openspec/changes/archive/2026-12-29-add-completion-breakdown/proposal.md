# Proposal

## Why

A card says a character is 74% complete, and nothing in the app says why. The parts and their weights exist only in code and specs, so the number cannot be checked or acted on.

## What Changes

- The card's edit view starts with a `Complete 74%` row that expands into a list of the character's parts, each with the points earned and the points possible (`Traces 0 / 20`).
- The part with the most points left is marked.
- A part whose target is not set says so in its row.
- It works by touch and keyboard, in the grid and in the phone card sheet, in all eight roster games.

Completion values and weights do not change. Depends on `temper-edge-completion`, which gives the card shell the completion it needs here. Apply and archive that change first.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-completion-percent`: adds the breakdown.

## Impact

- `src/utils/completion.ts`: the result also lists each part; parts gain a display label.
- The eight `completionWeights.ts` files: a label for every part.
- `GameCardShell` and a new breakdown component.
- `CONTEXT.md`, `CLAUDE.md`, `src/styles/components.md`, and the wiki.
- No data, schema, or dependency changes.
