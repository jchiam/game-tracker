# Tasks

## 1. Database (jonzone-supabase)

- [x] 1.1 In `jonzone-supabase`, add `20270102000000_game_add_hsr_eidolon.sql`, which adds
      `eidolon INTEGER NOT NULL DEFAULT 0` with a 0–6 check to `public.hsr_tracked_characters`. Add
      the column to `docs/game-tracker.md`. Open a PR there and verify its CI passes.
- [x] 1.2 Apply the migration to the shared Supabase project and verify that the column exists.

## 2. Data and persistence

- [x] 2.1 `src/types.ts`: add `eidolon: number` to `HsrTrackedCharacter` and `eidolon?: number` to
      `HsrCharacterPatch`. Update the test fixtures that build an `HsrTrackedCharacter`. Verify that
      `npx tsc -b` reports only the errors that 2.2 and 2.3 fix.
- [x] 2.2 `characterService.ts`: add `eidolon` to the column map, insert defaults (`0`), select, and
      `fromRow` (`?? 0`, for rows cached before the column existed). Extend `characterService.test.ts`
      (load mapping, missing value, insert default, patch key) and verify it passes.
- [x] 2.3 `useCharacters.ts`: add `eidolon: 0` to the add default and an `updateEidolon` field updater
      clamped to 0–6. Extend `useCharacters.test.ts` (default, optimistic set plus queued write, both
      clamps) and verify that it and `npx tsc -b` pass.

## 3. Card

- [x] 3.1 `CharacterCard.tsx`: add the Eidolons section between Level and Traces and the `E{n}` chip
      after the level chip. Pass `updateEidolon` from `HsrPage.tsx`. Verify with card tests for the
      seven options, the callback, the chip (including `E0`) and the order of chips and sections.
- [x] 3.2 `CONTEXT.md`: add Eidolons (E0–E6) to the HSR row of the games table. Verify with
      `npm run format:check`.

## 4. Scoring stays unchanged

- [x] 4.1 Name Eidolons in the duplicate-rank comments in `completionWeights.ts` and
      `priorityGaps.ts`. Add tests that E0 and E6 give the same completion and that E0 opens no gap on
      a maxed character. Verify that both suites pass.

## 5. Integration checks

- [x] 5.1 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run test:e2e`
      and `npx openspec validate --all`. All pass.
- [x] 5.2 In the running app, set an Eidolon rank and verify that it survives a reload, that the
      percentage does not change, and that the chips and the seven buttons fit at 375px and desktop
      width with collapsed cards at the same height.

## Workflow follow-up

- Merge the game-tracker change only after task 1.2 is live.
- Archive the change in the same PR once all tasks are done, because CI fails on active changes with
  incomplete tasks.
