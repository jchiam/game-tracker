# Proposal

## Why

The coloured edge across the top of a card is the only colour that appears to rate the whole card, so people read it as "how built is this character". It actually shows the gear score. A level 1 character with good relics gets the "complete" colour, and Reverse: 1999, Endfield, and Silver Palace cards have no edge at all because those games have no gear score.

## What Changes

- The temper edge shows completion instead of the gear score, on cards and on phone tiles.
- Every roster card and tile in all eight games has an edge. Missing gear no longer removes it.
- The gear score keeps its own labelled row and grade colour, and nothing else about it changes.
- Digimon product cards still have no edge.

Depends on `clarify-score-labels`, which labels the gear row that then becomes the only gear cue. Apply and archive that change first.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-ui-components`: the card shell takes completion for its edge, not an equipment score.
- `shared-card-base`: which cards have no edge.
- `shared-compact-roster`: the tile edge follows completion and appears in every game.
- `shared-completion-percent`: completion may now drive the edge.
- `czn-build-scoring`, `zzz-disc-scoring`: the build score is no longer passed as the card's temper score.

## Impact

- `src/components/GameCardShell.tsx`, `RosterTile.tsx`, `RosterPageLayout.tsx`, and the eight game cards.
- `GlanceConfig.score` in `src/utils/buildPriority.ts` then drives only the tile's grade.
- Stories, `CONTEXT.md`, `CLAUDE.md`, and the wiki.
- No data, schema, or dependency changes.
