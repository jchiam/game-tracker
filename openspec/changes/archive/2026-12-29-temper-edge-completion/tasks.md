# Tasks

## 1. Shared components

- [x] 1.1 Confirm `clarify-score-labels` is archived and that the `Tile content` delta here still contains its text; verify by comparing with `openspec/specs/shared-compact-roster/spec.md`
- [x] 1.2 Replace `temperScore` with `completion` in `GameCardShell`, and update its tests and stories; verify tests for 92, 0, and an omitted prop
- [x] 1.3 Derive the `RosterTile` edge from `completion`; verify tests that the edge matches the percentage colour and appears without a score
- [x] 1.4 Update the comments on `GlanceConfig.score` and in `CardPatterns.stories.tsx`; verify no `temperScore` remains in `src`

## 2. Cards

- [x] 2.1 Compute completion once per card and pass it to the shell in all eight games; verify each card's tests check the edge colour, including a scored game with no gear and the three unscored games
- [x] 2.2 Verify that Digimon product cards still have no edge with a test

## 3. Docs

- [x] 3.1 Update Completion and Compact Roster in `CONTEXT.md` and the `RosterTile` row in `CLAUDE.md`; verify no text still ties the edge to gear
- [x] 3.2 State in the wiki that the card edge shows completion; verify against a rendered card

## 4. Integration

- [x] 4.1 Run lint, unit tests, build, e2e, and `npx openspec validate --all`; verify all pass
