# Tasks

## 1. Rename the Core stages

- [x] 1.1 In `src/pages/persona-5-phantom-x/components/ThiefCard.tsx`, set `CORE_OPTIONS` to labels `Unlock`, `Cap 1`, `Cap 2`, `Attr 1`, `Attr 2`, with titles `Strengthen Mindscape`, `Increase Level Cap 1`, `Increase Level Cap 2`, `Enhance Attribute 1`, `Enhance Attribute 2`, and values `1`–`5` unchanged. Verify that `npx tsc -b` passes.
- [x] 1.2 Update `src/pages/persona-5-phantom-x/components/ThiefCard.test.tsx`: the option-name list, the clicks on `Advancement 2`, the section-value expectation (`Cap 2`), and an assertion that no Add Skill option renders. Verify that `npx vitest run src/pages/persona-5-phantom-x/components/ThiefCard.test.tsx` passes.
- [x] 1.3 Change the `Advancement 1` click in `src/pages/persona-5-phantom-x/P5xPage.test.tsx` to `Increase Level Cap 1`. Verify that `npx vitest run src/pages/persona-5-phantom-x/P5xPage.test.tsx` passes.
- [x] 1.4 Update the stage-name comments in `src/types.ts`, `src/hooks/persona-5-phantom-x/thiefLimits.ts` and `src/utils/p5xLevelCap.ts` to the new names. Verify that `grep -rnE "Activated|Advancement [12]|Amplification [12]" src` only finds hits outside P5X (Reverse 1999, and the generic fixture in `SegmentedButtons.test.tsx`).
- [x] 1.5 Update `coreStages` in `src/components/SegmentedButtons.stories.tsx` to the same labels and titles. Verify that the `AbbreviatedWithTitles` story renders the new labels in Storybook.

## 2. Integration check

- [x] 2.1 Render an eligible Thief's card at 280 px width (Storybook or `npm run dev`) and confirm the Mindscape Core row fits one line with no clipped label. If it wraps, apply the fallback in design.md (Risks), then update the spec delta and tests to match.
- [x] 2.2 Run `npm run lint`, `npm run test` and `npx openspec validate --all`, and verify that all pass.

## Workflow follow-up

- Archive the change once it is merged.
