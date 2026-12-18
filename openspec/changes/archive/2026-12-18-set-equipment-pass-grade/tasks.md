# Tasks

## 1. Pass grade setting

- [x] 1.1 Export an ordered grade list, best first (`S`, `A`, `B`, `C`, `D`), beside `getScoreGrade` in `src/utils/scoring/equipmentScore.ts`, and re-export it from `src/utils/scoring/index.ts`. Verify with a test in `src/utils/scoring/scoring.test.ts` that the list holds every non-empty `Grade` once and matches the order `getScoreGrade` yields for descending scores.
- [x] 1.2 Create `src/config/thresholds.ts` exporting `EQUIPMENT_SCORE_PASS_GRADE = 'A'`, typed so the empty grade is not assignable, with a comment saying it is the one place to change the pass line and what it affects. Verify `npm run build` passes and the constant is the file's only export. The type is `ScoreGrade`, exported with `SCORE_GRADES` from the scoring module.

## 2. Score gap rule

- [x] 2.1 Change `scoreGap` in `src/utils/buildPriority.ts` to be open only when a score exists and its grade ranks below `EQUIPMENT_SCORE_PASS_GRADE` in the grade order; leave the label and the `rng` kind as they are. Verify with `src/utils/buildPriority.test.ts`: B, C, D open; A and S closed; the lowest A score closed; no score closed; the label still shows the current grade.
- [x] 2.2 Add a test that the rule follows the setting, not the letter A: with the pass grade mocked to `S`, a grade-A score is open; mocked to `B`, a grade-B score is closed. Verify the test passes.
- [x] 2.3 Update tests that assumed a grade-A score is an open gap (`buildPriority.test.ts` `scoreGap` and Grind Brief fixtures, `GrindBrief.test.tsx`, stories, per-game `priorityGaps.test.ts`, page tests). Verify `npm test` passes with no assertion weakened: each changed expectation either uses a below-A score or asserts the gap is closed.
- [x] 2.4 Add one per-game case for each of the five scored games (`src/pages/{game}/priorityGaps.test.ts` for HSR, ZZZ, CZN, N2E, P5X) asserting a grade-A equipment score opens no score gap. Verify the five suites pass. Each test pins the game's scorer through a partial module mock (real scorer when unpinned), so it proves the game's rule is wired to the pass grade without hand-building graded equipment.

## 3. Documentation

- [x] 3.1 Update the Gap Rule entry in `CONTEXT.md` (score rule closes at the pass grade, named setting and file) and add `src/config/thresholds.ts` to Key Files in `CLAUDE.md`. Verify both name the constant and state that the grade scale itself is unchanged.

## 4. Integration checks

- [x] 4.1 Run `npm run lint && npm run format:check && npm test && npm run build` and `npx openspec validate --all`. Verify all pass.

## Workflow follow-up

- Apply after `add-grind-brief`, which edits `scoreGap` in the same file.
- Archive the change after review.
