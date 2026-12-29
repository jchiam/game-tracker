# Tasks

## 1. Derivation

- [x] 1.1 Add `src/utils/completion.ts` with the part type and the pure function returning the unrounded percentage and missing target names; verify `completion.test.ts` covers clamping, dropped parts with rescaling, a missing target keeping its weight, and the display value (99.8 shows 99, a perfect gear score of 99.99999999999999 shows 100)
- [x] 1.2 Export the cone, engine, and Partner rank terms through one shared rank-step helper; verify the three `*BuildScore.test.ts` files pass unchanged
- [x] 1.3 Add the Completion entry to `CONTEXT.md`, stating how it differs from the equipment score, from `Built ✓`, and from Digimon's Completion view; verify every term in `completion.ts` is defined there

## 2. Per-game weights

- [x] 2.1 Add `completionWeights.ts` for HSR, ZZZ, and CZN, using caps from the limits files and the gear scorers rather than the blended scores; verify tests cover the spec's worked results (HSR 92.5 and 50, ZZZ 97, CZN 60)
- [x] 2.2 Add `completionWeights.ts` for N2E and P5X, with the P5X level target at the highest reachable cap; verify tests cover N2E 55, P5X 25 and about 72.2, and that raising Core progress never lowers completion
- [x] 2.3 Add `completionWeights.ts` for R1999, AE, and SP; verify tests cover R1999 with and without euphoria, AE 65, SP 65, and the SP set match steps
- [x] 2.4 Add a contract test over all eight games: weights sum to 100, a fresh entity is 0, a fully built one is 100 (compared with `toBeCloseTo`, and displayed as 100), an unequipped item with a stored level earns nothing, duplicate ranks change nothing, and each no-target maximum matches the proposal's table; verify it passes

## 3. Card and tile

- [x] 3.1 Add the completion readout component with a stylesheet (tokens only), story, and tests, including the "No target" marker with its accessible text; verify tests cover 99.8 showing 99%, no letter grade, and the marker naming only missing targets
- [x] 3.2 Render it in all eight card headers beside the score badge where there is one; verify each card test finds completion, and HSR shows both numbers
- [x] 3.3 Add `completion` to `PriorityViewConfig` and show it on `RosterTile`, including its accessible label; verify the tile and layout tests cover scored and unscored games
- [x] 3.4 Check the header and tile at 390px and 1024px in Storybook; verify nothing overlaps with both numbers, the marker, and the longest badges shown
- [x] 3.5 Document the component in the `CLAUDE.md` shared-component table and `src/styles/components.md`; verify both name its stylesheet

## 4. Sort

- [x] 4.1 Add the completion sort as the last mode in all eight pages, on the unrounded value with favorites first; verify each page test cycles to it and gets descending order, and that default sorts are unchanged

## 5. Integration checks

- [x] 5.1 Confirm gaps, Priority order, and Grind Brief are unaffected; verify their existing tests pass without edits
- [x] 5.2 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e`, and `npx openspec validate --all`; verify all pass

## Workflow follow-up

- Start only after `fix-gear-score-gaps` is archived.
- Revisit the weights after using the number for a while.
