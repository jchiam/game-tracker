# Tasks

## 1. Database

- [x] 1.1 In `jonzone-supabase`, add `YYYYMMDD000000_game_soft_delete_tracked_entities.sql`, which adds `deleted_at TIMESTAMPTZ` (nullable, no default) to the nine tracked entity tables (`hsr_tracked_characters`, `zzz_tracked_agents`, `r1999_tracked_arcanists`, `p5x_tracked_thieves`, `ae_tracked_operators`, `n2e_tracked_characters`, `czn_tracked_combatants`, `sp_tracked_characters`, `dgm_tracked_products`). Confirm each table name against the migration history first. Verify by replaying the full history in the throwaway `postgres:16` harness and passing `scripts/check-migrations.sh`
- [x] 1.2 Open the `jonzone-supabase` PR and apply the migration to the shared project before the app PR merges. Verify with a `deleted_at` column query on each table

## 2. Persistence

- [x] 2.1 In `src/services/rosterPersistence.ts`, make `load` return `{ live, removed }` (split on `deleted_at`, both built through `fromRow` and the Extras Adapter), make `remove` an UPDATE that sets `deleted_at`, and add `restore(dbId)`. Re-export `restore` from the nine per-game services under each game's naming. Verify with `rosterPersistence.test.ts` cases for split load, soft-delete payload, restore payload, and the DB-disabled paths, plus the per-game wiring tests
- [x] 2.2 Update every `load*FromDB` caller and the type in `src/types.ts` if the load result type changes. Verify with `npm run build`

## 3. Roster hook

- [x] 3.1 In `src/hooks/useRoster.ts`, keep a removed-entities map loaded with the roster. Make remove move the entity into it, call the soft delete, and on failure roll it back with an error toast. An entity with no `dbId` is dropped and not kept. Verify with `useRoster` tests for each `shared-roster` Remove scenario
- [x] 3.2 Make `addEntity` restore from the map optimistically (full build, no insert) and roll it back into the map on failure. Guard in-flight restores like in-flight inserts. Expose `removedEntities` and a `restoreEntity(id)`. Verify with tests for the Re-add, In-flight, and restore-failure scenarios
- [x] 3.3 Show the remove toast "Removed {name}" with an Undo action wired to `restoreEntity`, using `UNDO_TOAST_MS` from `src/config/`. Verify with a test that Undo restores the entity

## 4. Toast action

- [x] 4.1 Extend `addToast` in `src/utils/toast.ts` with an options object `{ action?: { label, onClick }, durationMs? }`, keeping the positional duration working. Render the action as a button in `ToastContainer` that runs once and dismisses. Style it in `ToastContainer.css` with tokens only. Verify with `ToastContainer` tests for the three `shared-save-behaviour` toast scenarios, and update `ToastContainer` stories if they exist

## 5. Confirming remove

- [x] 5.1 Add the confirm state to `GameCardShell`'s remove control: first activation arms it, a second activation calls `onRemove`, and it resets on a press elsewhere, on Escape, or after `REMOVE_CONFIRM_MS` (`src/config/`). The accessible name changes from `Remove {entityNoun}` to `Confirm remove {entityNoun}`. Add `.remove-btn.is-confirming` to `card.css` with tokens only, and enumerate the transition properties. Verify with `GameCardShell` tests for every scenario, including Escape inside the card sheet closing only the confirm state rather than the sheet, plus a `GameCardShell` story for the confirm state
- [x] 5.2 Update page and card tests that remove with a single click so they confirm first. Verify with `npm test`

## 6. Picker tag

- [x] 6.1 Add an optional `removed` prop to `AddEntityModal` that renders a "Restores build" tag on matching rows. Verify with `AddEntityModal` tests for the three picker scenarios, plus a story variant
- [x] 6.2 Pass each roster hook's removed entities through the nine per-game `Add*Modal` wrappers and pages. Verify with one page test per modality (HSR and Digimon) showing the tag after a remove

## 7. Docs and checks

- [x] 7.1 Update `CONTEXT.md` (Roster Persistence: soft delete, removed entities, restore) and `CLAUDE.md` (Database Conventions: every tracked table carries `deleted_at`; Shared Components: toast action). Verify by review
- [x] 7.2 Run `npm run format:check`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`, and `npx openspec validate --all`, and verify all pass
- [x] 7.3 On the dev server, remove an entity with a build in two games, then Undo it, then remove and re-add it through the picker. Verify the build comes back each time and the tag shows in the picker

## Workflow follow-up

- Archive the change after review and merge.
- Follow-up change: move remove away from the card sheet's close control (exploration option A).
