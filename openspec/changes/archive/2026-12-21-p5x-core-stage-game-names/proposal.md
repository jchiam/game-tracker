# Proposal

## Why

The P5X Mindscape Core row names its stages Activated, Advancement 1/2 and
Amplification 1/2, which are not the game's names. The game calls them Strengthen
Mindscape, Increase Level Cap (twice) and Enhance Attribute (twice), so players
have to translate between the tracker and the game.

## What Changes

- Rename the five Mindscape Core stages to the game's wording. The full names
  (each option's title and accessible name) become `Strengthen Mindscape`,
  `Increase Level Cap 1`, `Increase Level Cap 2`, `Enhance Attribute 1` and
  `Enhance Attribute 2`.
- Change the short option labels from `Act`, `Adv 1`, `Adv 2`, `Amp 1`, `Amp 2` to
  `Unlock`, `Cap 1`, `Cap 2`, `Attr 1`, `Attr 2`. The section value shows the same
  short labels.
- Leave values and storage unchanged. Stages 1–5 still map to values 1–5. The max
  stays 5 and the DB column `mindscape_core_progress` (`CHECK 0..5`) stays the same,
  so no migration is needed. The level cap rule (stage 2 → 90, stage 3 → 100), the
  `Core {n}` / `Core ✓` summary chip and the `Core n/5` priority gap stay as they are.
- Do not add the game's two Add Skill stages (6 and 7). They are not released yet.
  This change does not show them, add them to the row, or raise the max.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `p5x-thief-detail`: the stage names in "Thief Mindscape Core progress field",
  "Thief level cap" and "Level over-cap flag" change, as do the option names and
  short labels in "Mindscape Core edit section". Behaviour and values do not change.

## Impact

- `src/pages/persona-5-phantom-x/components/ThiefCard.tsx`: `CORE_OPTIONS` labels and titles.
- `src/pages/persona-5-phantom-x/components/ThiefCard.test.tsx` and
  `src/pages/persona-5-phantom-x/P5xPage.test.tsx`: queries by stage name and the
  section value.
- `src/components/SegmentedButtons.stories.tsx`: the `coreStages` story options
  copy the P5X labels.
- Comments naming the old stages: `src/types.ts`, `src/hooks/persona-5-phantom-x/thiefLimits.ts`
  and `src/utils/p5xLevelCap.ts`.
- `src/components/SegmentedButtons.test.tsx` uses `Adv 1` / `Advancement 1` only as
  generic fixture text. It is not P5X-bound, so it is left alone.
- No data, schema or API changes.
