# Proposal

## Why

One tap on a roster card's ✕ hard-deletes the tracked entity, and the cascade wipes its whole build: equipped relics, discs, and fragments, preference rows, and Digimon variant copies. There is no confirmation and no undo. On the phone's card sheet, that ✕ sits directly under the sheet's own close ✕, so a tap meant to close the sheet can destroy a build that took months to record.

## What Changes

- **Two-tap remove.** The card's remove control asks for confirmation in place. The first tap turns it into a "Remove?" confirm state, and a second tap removes. Tapping elsewhere, or a short timeout, returns it to ✕. This applies to every game, on desktop and in the card sheet.
- **Soft delete.** Every tracked-entity table gains a nullable `deleted_at` timestamp. Removing sets it instead of deleting the row, so child rows (equipment, preferences, variants) are untouched. Removed rows are kept forever. **BREAKING** (data model): the roster CRUD factory's `remove` no longer deletes rows.
- **Restore on re-add.** Adding an entity that was removed restores its row (`deleted_at` cleared) with its old build, instead of inserting a fresh row. The existing `UNIQUE (profile_id, entity_id)` constraint is kept.
- **Undo.** A successful remove shows a toast, "Removed {name}", with an Undo action that restores the entity through the same path as a re-add.
- **Toast action.** Toasts gain one optional action button (label + handler) and an optional longer duration.
- **Picker tag.** The add-entity picker marks entities that were removed before with a "Restores build" tag.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `shared-roster-persistence`: the roster CRUD factory loads live and removed rows apart, soft-deletes on remove, and restores a removed row; every tracked table carries `deleted_at`.
- `shared-roster`: removing an entity soft-deletes it and offers Undo; adding a removed entity restores it with its old build; the roster hook exposes the removed entities.
- `shared-save-behaviour`: rollback on a failed remove or restore; toasts can carry one action.
- `shared-ui-components`: `GameCardShell` confirms remove with a second tap.
- `shared-entity-picker`: the picker tags previously removed entities.

## Impact

- **Database (`jonzone-supabase`):** one migration adds `deleted_at TIMESTAMPTZ NULL` to the nine `*_tracked_*` entity tables (HSR, ZZZ, R1999, P5X, AE, N2E, CZN, SP, Digimon). RLS policies, constraints, and child tables are unchanged. The migration must be applied before the app change merges.
- **Services:** `src/services/rosterPersistence.ts` (load, soft delete, restore) and the nine per-game adapters' re-exports.
- **Hooks:** `src/hooks/useRoster.ts` (removed-entity state, restore-on-add, undo).
- **Components:** `GameCardShell` and `card.css` (remove confirm state), `AddEntityModal` and the nine per-game `Add*Modal` wrappers (removed tag), and `src/utils/toast.ts` plus `ToastContainer` (toast action).
- **Unchanged:** parties (members already key on the catalog id), the Priority view, and the Grind Brief (they read only live tracked entities).
- **Follow-up, out of scope:** moving remove away from the card sheet's close control (option A from exploration).
