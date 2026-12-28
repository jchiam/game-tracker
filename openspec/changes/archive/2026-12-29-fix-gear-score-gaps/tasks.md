# Tasks

## 1. Scores

- [x] 1.1 Make a `-1` gear score count as 0 at weight 0.75 when item preferences exist, in `src/utils/buildScore.ts`, `zzzBuildScore.ts`, and `cznBuildScore.ts`, and update their doc comments; verify each `*BuildScore.test.ts` covers first choice with no gear = 25, no item in use = 0, both sides inactive = -1, and an empty preference list passing the gear score through
- [x] 1.2 Confirm the badge, tile grade, and score sort need no change of their own; verify the HSR, ZZZ, and CZN card and page tests pass, updating only expectations the specs changed
- [x] 1.3 Make `removeRelicData` in `src/hooks/honkai-star-rail/useCharacters.ts` store `null`, and check every reader of `relics[slot]`; verify a hook test removes the only relic and gets a relic score of -1 without a reload, and that reopening the editor on that slot works

## 2. Gap rules

- [x] 2.1 Add gear slot rules to `priorityGaps.ts` for HSR, ZZZ, CZN, and P5X, each directly before its score rule and counting slots as the card does; verify each `priorityGaps.test.ts` covers empty, partly filled, and full slots, and kind `finite`
- [x] 2.2 Point the HSR, ZZZ, and CZN score rules at the relic, disc, and fragment score instead of the blended score, leaving `glance.score` on the blended score; verify tests cover good gear with an off-build item (closed) and poor gear with the first-choice item (open)
- [x] 2.3 Remove the AE `phase` gap rule and correct the comment above the rules; verify the AE test asserts that Potential 0 with everything else maxed has no open gap
- [x] 2.4 Update the Gap Rule entry in `CONTEXT.md` for slot gaps and gear-only score gaps; verify it names the four new rules' games

## 3. Tile marker

- [x] 3.1 Make `resolveGlance` fall back to the first open rule in declaration order and return `built` only when no rule is open; verify `buildPriority.test.ts` covers the ladder, fallback, and built cases
- [x] 3.2 Update the glance orders (HSR, ZZZ, CZN, P5X gain the slot rule; AE is `skills` only); verify `glanceOrder.test.ts` matches the spec's list, and `glanceScenarios.test.ts` covers a level 1 character and a missing Light Cone not reading `Built ✓`, with its mocks moved to the gear scorers the rules now read
- [x] 3.3 Update the Glance Ladder entry in `CONTEXT.md` and the `RosterTile` stories; verify the entry says `Built ✓` means no open gap

## 4. Endfield Potential

- [x] 4.1 Change the `Phase` label in `OperatorCard.tsx` to `Potential`, and note on the type and `AE_MAX_PHASE` that `phase` holds Potential; verify the card test finds "Potential" and no "Phase"

## 5. Integration checks

- [x] 5.1 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e`, and `npx openspec validate --all`; verify all pass

## Workflow follow-up

- Done directly in the main specs, as wording only: "Potential" in the Purpose of `ae-operator-detail` (a delta cannot edit a Purpose) and in the `SegmentedButtons` row list of `shared-ui-components`.
- Archive this change before starting `add-completion-percent`.
