# Tasks

## 1. Database (jonzone-supabase)

- [x] 1.1 Ask the user to confirm the Method gate in game, and correct the artifacts if it differs from design.md. Result: the rare items vary by Character, so design D7 names none.
- [x] 1.2 Add migration `YYYYMMDD000000_game_sp_method_progress.sql` to `jonzone-supabase`: `method_progress SMALLINT NOT NULL DEFAULT 0 CHECK (method_progress BETWEEN 0 AND 2)` on `public.sp_tracked_characters`, with a header comment stating the three rungs. Verify that `scripts/check-migrations.sh` passes.
- [x] 1.3 With the user's go-ahead, apply the migration to the shared Supabase project before the app change merges. Verify that `select method_progress from sp_tracked_characters limit 1` succeeds and that writing `3` is rejected.

## 2. No gate item

- [x] 2.1 Keep Silver Palace out of the gate item tables and the pipeline (design D7). Verify that no Silver Palace source names a Method item and that `scripts/` and `CLAUDE.md` are unchanged.

## 3. Types, service, hook

- [x] 3.1 Add `methodProgress` to `SpTrackedCharacter` and `SpCharacterPatch`, and `SP_MAX_METHOD_PROGRESS = 2` to `characterLimits.ts`. Wire the column map, `insertDefaults`, `select` and `fromRow` (`?? 0`) in `characterService.ts`. Add the field to every `SpTrackedCharacter` fixture, including those in `src/components/priority/`. Extend `characterService.test.ts`. Verify that `npx tsc -b` and `npm test` pass.
- [x] 3.2 In `useCharacters.ts`, add the default on add, `updateMethodProgress` (clamped), and an optional predicate on `getFilteredRoster` in the ZZZ argument shape. Add hook tests for each Method progress field scenario and for the predicate. Verify that `npm test` passes.

## 4. Card and roster

- [x] 4.1 Update `CharacterCard.tsx`: the "Gated" and "Methods ✓" chips, and the Methods section after Psyche. Extend `CharacterCard.test.tsx` with every Method chip, Method control and section-order scenario. Verify that `npm test` passes.
- [x] 4.2 Wire `SpPage.tsx`: `onUpdateMethodProgress`, the "Method-gated" chip, the predicate in `filterRoster`, and `filters` into `RosterPageLayout`. Extend `SpPage.test.tsx` with every Method-gated filter scenario. Verify that `npm test` passes.
- [x] 4.3 In `CONTEXT.md`, add a `Method (SP)` entry (the three rungs, base levels only) and Method progress to the Silver Palace table row. Update the Purpose lines of `openspec/specs/sp-character-detail/spec.md` and `openspec/specs/roster-predicate-filter/spec.md`. Verify that `npx openspec validate --all` and `npm run format:check` pass.

## 5. Priority, glance and completion

- [x] 5.1 Add the Methods rule to `SP_GAP_RULES` after level ("Methods", or "Methods gated" with declared kind `blocked` at `1`), and put it first in the glance order. Extend `priorityGaps.test.ts`, `glanceOrder.test.ts` and `glanceScenarios.test.ts` with the changed SP scenarios. Verify that `npm test` passes.
- [x] 5.2 Change `SP_COMPLETION_PARTS` to the weights in design D4, with rung shares 0 / 0.8 / 1. Extend `completionWeights.test.ts` with the SP scenarios (65 with no Implements, 97 when only Method-gated). Verify that `npm test` passes.

## 6. Integration

- [x] 6.1 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build` and `npm run test:e2e`. Verify that all pass.
- [x] 6.2 With the migration applied, run the app and set one Character to Lv 9, then Lv 10, then back to not started, reloading after each. Verify that the chip, filter, Priority gap, compact tile and completion follow each change and persist.

## Workflow follow-up

- Archive the change after review and merge.
