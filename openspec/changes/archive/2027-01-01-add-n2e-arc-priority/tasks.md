# Tasks

## 1. Database (jonzone-supabase)

- [x] 1.1 In `jonzone-supabase`, add `YYYYMMDD000000_game_add_n2e_arc_preferences.sql` with
      `ALTER TABLE public.n2e_tracked_characters ADD COLUMN arc_preferences TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];`,
      open a PR there, and verify its CI passes.
- [x] 1.2 Apply the migration to the shared Supabase project and verify the column exists with an
      empty-array default.

## 2. Data and persistence

- [x] 2.1 `src/types.ts`: add `arcPreferences: string[]` to `N2ETrackedCharacter` and
      `arcPreferences?: string[]` to `N2ECharacterPatch`. Update the fixtures and stories that build an
      `N2ETrackedCharacter`. Verify that `npx tsc -b` reports only the errors that 2.2 and 2.3 fix.
- [x] 2.2 `characterService.ts`: add `arc_preferences` to the column map, insert defaults (`[]`),
      select, and `fromRow` (`?? []`). Extend `characterService.test.ts` (load mapping, missing value
      in a cached row, insert default, patch key) and verify it passes.
- [x] 2.3 `useCharacters.ts`: add `arcPreferences: []` to the add default and an
      `updateArcPreferences` field updater that removes duplicates and keeps order. Extend
      `useCharacters.test.ts` (default, optimistic set plus queued write, duplicates) and verify that
      it and `npx tsc -b` pass.

## 3. Card

- [x] 3.1 Add `components/arcMatch.ts` with `resolveArcRank(arcId, arcPreferences)`, returning the
      0-based rank or `null`. Verify with `arcMatch.test.ts` (listed, not listed, nothing equipped,
      empty list).
- [x] 3.2 `CharacterCard.tsx`: limit the picker to the character's Arc type plus an equipped off-type
      Arc, and add the Preferred Arcs section between Arc and Console. Pass `updateArcPreferences`
      from `N2ePage.tsx`. Verify with card tests for the offered options, the off-type case, the
      ranked-list callback, and the section order.
- [x] 3.3 `CharacterCard.tsx`: split the summary into an Arc line with the match badge and a cartridge
      line. Verify with card tests for `#2`, `Off-build`, no badge, and a dash on each line alone.
- [x] 3.4 `CONTEXT.md`: add an **Arc (N2E)** term (type, level, tier, preferred Arcs, and the decision
      to leave out off-type Arcs), mention preferred Arcs in the games table, and update the Console
      term's "after Arc". Verify with `npm run format:check`.

## 4. Completion

- [x] 4.1 `completionWeights.ts`: remove the `arc` part, set `arcLevel` to 10, and add `arcMatch` (10)
      with the `Arc` target. Update the N2E entry in
      `src/components/priority/completionWeights.test.ts` (`untargeted` also clears `arcPreferences`,
      so `untargetedMax` goes from 85 to 75) and add the 90% no-ranked-Arcs and
      second-choice cases. Verify that the suite passes and the weights sum to 100.

## 5. Integration checks

- [x] 5.1 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e`
      and `npx openspec validate --all`. All pass.
- [x] 5.2 In the running app, rank Arcs for a character and verify that the ranking survives a reload,
      the badge and completion follow the equipped Arc, and no summary text is clipped at 375px or
      desktop width.

## Workflow follow-up

- Merge the game-tracker change only after task 1.2 is live.
- Archive the change in the same PR once all tasks are done, because CI fails on active changes with
  incomplete tasks.
