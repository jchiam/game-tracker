# Tasks

## 1. Panel and badge

- [x] 1.1 Change `ScoreBadge` to `Gear`, grade, and plain number, and remove the rail and its CSS; verify with updated `ScoreBadge` tests for the label, no `%`, no rail, and the sentinel
- [x] 1.2 Add `noTargetSet` to `Completion` in `src/utils/completion.ts`; verify with unit tests for no targets declared, none set, some set, and all set
- [x] 1.3 Make the target names in the seven `completionWeights.ts` files singular; verify the completion weight tests pass
- [x] 1.4 Add `BuildReadout` (component, CSS, tests, stories) and fold `CompletionReadout` into it; verify a test for every scenario of the two modified `shared-completion-percent` requirements
- [x] 1.5 Keep Digimon's Game Progress badge looking the same; verify by comparing screenshots of the product card before and after
- [x] 1.6 Update the `ScoreBadge`, `CompletionReadout`, and new panel entries in `CLAUDE.md` and `src/styles/components.md`, and the Purpose text of `openspec/specs/shared-score-badge/spec.md`; verify no text there still mentions a rail or a gear percentage

## 2. Cards

- [x] 2.1 Pass `BuildReadout` as `headerExtra` in all eight cards; verify each card's tests cover the panel text, and that HSR covers both marker forms
- [x] 2.2 Update the `CompletionAndScore` story to the longest badge and marker pair, and measure every game's longest pair at 280px; verify nothing overlaps

## 3. Tile

- [x] 3.1 Label the grade corner `Gear` in `RosterTile` and say "gear grade" in its accessible name; verify with updated `RosterTile` tests
- [x] 3.2 Update the tile fixture in `tests/compact-roster.spec.ts` and add an 85px-wide check that the corner is not clipped; verify the spec passes in all three browsers

## 4. Sort

- [x] 4.1 Set the score sort to `Gear` / "by Gear Score" in the HSR, ZZZ, CZN, N2E, and P5X pages; verify with updated page tests
- [x] 4.2 Check that `Gear` fits the 46px sort button; verify with a screenshot

## 5. Glossary and wiki

- [x] 5.1 Update Completion, Compact Roster, and Game Card Shell in `CONTEXT.md` to name the `Gear` label; verify the entries match the specs
- [x] 5.2 Update the wiki's score sections to the new labels and describe completion; verify against a rendered card

## 6. Integration

- [x] 6.1 Run lint, unit tests, build, e2e, and `npx openspec validate --all`; verify all pass
