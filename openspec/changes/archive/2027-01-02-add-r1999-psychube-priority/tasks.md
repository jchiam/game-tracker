# Tasks

## 1. Database (jonzone-supabase)

- [x] 1.1 In `jonzone-supabase`, add `20270104000000_game_add_r1999_psychube_preferences.sql` with
      `ALTER TABLE public.r1999_tracked_arcanists ADD COLUMN psychube_preferences TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];`
      and a comment that the values are Psychube names, not ids. Open a PR there and verify its CI passes.
- [x] 1.2 Apply the migration to the shared Supabase project and verify the column exists with an
      empty-array default.

## 2. Data and persistence

- [x] 2.1 `src/types.ts`: add `psychubePreferences: string[]` to `R1999TrackedArcanist` and
      `psychubePreferences?: string[]` to `R1999ArcanistPatch`. Update the fixtures that build an
      `R1999TrackedArcanist`. Verify that `npx tsc -b` reports only the errors that 2.2 and 2.3 fix.
- [x] 2.2 `arcanistService.ts`: add `psychube_preferences` to the column map, insert defaults (`[]`),
      select, and `fromRow` (`?? []`). Extend `arcanistService.test.ts` (load mapping, missing value in a
      cached row, a stored Amplification of 0 read as 1, insert default, patch key) and verify it passes.
- [x] 2.3 `useArcanists.ts`: add `psychubePreferences: []` to the add default and an
      `updatePsychubePreferences` field updater that removes duplicates and keeps order. Extend
      `useArcanists.test.ts` (default, optimistic set plus queued write, duplicates) and verify that it
      and `npx tsc -b` pass.

## 3. Card

- [x] 3.1 Add `components/psychubeMatch.ts` with `resolvePsychubeRank(psychubeName, psychubePreferences)`,
      returning the 0-based rank or `null`. Verify with `psychubeMatch.test.ts` (listed, not listed,
      nothing equipped, empty list).
- [x] 3.2 `ArcanistCard.tsx`: add the Preferred Psychubes section after the Psychube section, and pass
      `updatePsychubePreferences` from `Reverse1999Page.tsx`. Verify with card tests for the offered
      options, the ranked-list callback, and the section order.
- [x] 3.3 `ArcanistCard.tsx` and `ArcanistCard.css`: add the match badge to the Psychube line, in a wrapper
      where only the name shrinks. Verify with card tests for `#2`, `Off-build`, and no badge.

## 4. Completion

- [x] 4.1 `completionWeights.ts`: remove the `psychube` part, set `psychubeLevel` to 10, and add
      `psychubeMatch` (10) with the `Psychube` target and `psychubeAmplification` (5). Add the Amplification
      cap to `arcanistLimits.ts` and use it in the updater's clamp and the weight. Update the R1999 entry in
      `src/components/priority/completionWeights.test.ts` (the full build ranks its Psychube
      at A5, `untargeted` clears the ranking, `untargetedMax` is 90, `dupes` keeps only Portrait) and add cases
      for a second choice, for A1 and A3, and for an unranked arcanist without Euphoria. Verify that the suite passes and the weights sum to 100.

- [x] 4.2 `priorityGaps.ts`: add a `psychubeAmplification` gap labelled `Amplify {n}/5` after the Psychube level
      gap, open only while a Psychube is equipped. Extend `priorityGaps.test.ts` (A1 open and `finite`, A5
      closed, nothing equipped gives one gap) and update `glanceScenarios.test.ts` if it changes. Update the
      "never get a rule" comments in `priorityGaps.ts` and `src/utils/buildPriority.ts`. Verify the suites pass.

## 5. Docs

- [x] 5.1 `CONTEXT.md`: add a **Psychube (R1999)** term, mention preferred Psychubes in the games table, and
      replace "copy ranks never count" and "never a gap" with the new rule, also in the R1999 code comments.
      Verify with `npm run format:check`.

## 6. Integration checks

- [x] 6.1 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e` and
      `npx openspec validate --all`. All pass.
- [x] 6.2 In the running app, rank Psychubes for an arcanist and verify that the ranking survives a reload
      and that the badge and completion follow the equipped Psychube. With "Falling for a Sweet
      Phenomenon" equipped, verify at 320px, 375px and desktop widths that the badge is fully visible.

## Workflow follow-up

- Merge the game-tracker change only after task 1.2 is live.
- Archive the change in the same PR once all tasks are done, because CI fails on active changes with
  incomplete tasks.
- The wiki is a separate repository (the `wiki` submodule). Publish its matching edits after the app change
  merges.
