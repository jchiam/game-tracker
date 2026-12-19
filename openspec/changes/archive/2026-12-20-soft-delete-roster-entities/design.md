# Design

## Context

See proposal.md (Why) for the motivation. The current state that shapes the design:

- Every roster-modality game and the Digimon collection share one add/remove path: `useRoster` (`addEntity`, `removeEntity`) over the `createRosterPersistence` factory (`insert`, `remove`). Per-game adapters only re-export it, so one change covers all nine games.
- `remove(dbId)` issues a `DELETE`. Child tables (equipped relics, discs, fragments, implements, preference rows, Digimon variants) reference the tracked row with `ON DELETE CASCADE`, so the build is lost.
- `UNIQUE (profile_id, {entity}_id)` holds on every tracked table. Party members store the catalog id as text with no FK, so lineups already survive a remove.
- An add is optimistic: `createTracked(base)` puts the catalog defaults on screen, and `insert` returns only the new `dbId`. The client never reads a build back after an add.
- `addToast(message, type, durationMs)` has no action button.
- `GameCardShell` renders `.remove-btn` (✕) and calls `onRemove(e)` on the first click.

## Goals / Non-Goals

**Goals:**

- A removed entity's row and all its child rows survive, and an Undo or a later re-add brings the entity back exactly as it was.
- Remove, Undo, and restore stay optimistic, with the same rollback pattern add and remove use today.
- One implementation in the shared core. No per-game hook or service code beyond passing the removed list to each `Add*Modal`.

**Non-Goals:**

- No "removed items" screen and no permanent-delete control. Removed rows are kept forever, and the picker tag is the only place they appear.
- No purge job.
- No change to where the remove control sits in the card sheet. That is the follow-up option A.
- No soft delete for parties. Party removal keeps its current behaviour.

## Decisions

### 1. A `deleted_at` column, with the unique constraint kept

Each `*_tracked_*` entity table gains `deleted_at TIMESTAMPTZ NULL`. A live row has `NULL`.

- _Alternative: a partial unique index (`WHERE deleted_at IS NULL`)._ Rejected. It only matters if a re-add starts fresh, and the decision was to restore. Keeping the full unique constraint means a removed entity has exactly one row, and that row is what restores.
- _Alternative: move removed rows to an archive table._ Rejected. Every child table would need a twin, or the children would be orphaned.

RLS policies need no change, because they key on `profile_id`. The per-game table descriptions in specs such as `dgm-product-tracking` are not restated: the column is a cross-table rule owned by `shared-roster-persistence`.

### 2. Load every row once; the hook keeps removed entities in memory

`load` selects without filtering on `deleted_at` and returns `{ live, removed }`, both mapped through the same `fromRow` and Extras Adapter. `useRoster` keeps the live list as today and adds a `removedEntities` map keyed by entity id.

- Remove moves the entity from the live list to the map at once, then calls `softDelete(dbId)`, which updates `deleted_at = now()`.
- An add whose entity id is in the map moves that entity back at once, with its full old build, then calls `restore(dbId)`, which sets `deleted_at = null`. An add whose id is not in the map inserts as today.
- Undo is the same restore call.

- _Alternative: fetch the row on restore._ Rejected. The defaults would show first and then be replaced by the real build, or a spinner would be needed. With the map, restore is optimistic and has the exact data.
- The cost: each session also loads removed rows with their children. The rows are small, and the user decided to keep them forever.

### 3. Rollback mirrors the existing optimistic paths

- If `softDelete` fails, the entity goes back to the live list and an error toast is shown, as a failed `DELETE` does today.
- If `restore` fails, the entity goes back to the removed map, the toast says the restore failed, and nothing is inserted.
- An entity with no `dbId` (its insert never resolved) is dropped locally on remove, as today, and is not put in the removed map.

### 4. The confirm state lives in `GameCardShell`

The first click on `.remove-btn` enters a confirm state: the button widens to read "Remove?" and takes the danger treatment. A second click calls `onRemove(e)`. The confirm state resets on blur or pointer-down outside the button, on Escape, and after `REMOVE_CONFIRM_MS` (about 3 s, in `src/config/`). The button keeps an accessible name in both states: "Remove {entityNoun}", then "Confirm remove {entityNoun}".

The styles go in `card.css` as `.remove-btn.is-confirming`, using tokens only, so no game re-declares them.

- _Alternative: a confirmation dialog._ Rejected. In the card sheet it would stack a third layer for a one-word question.
- _Alternative: reuse `ConfirmCheckbox`._ Rejected. It is a checkbox with confirmation semantics, not a destructive button.

### 5. A toast carries at most one action

`addToast` takes an options object `{ action?: { label, onClick }, durationMs? }`. The existing positional `durationMs` argument stays working. `ToastContainer` renders the action as a button, and activating it runs `onClick` and dismisses the toast. The remove toast reads "Removed {name}" with an "Undo" action, and stays up for `UNDO_TOAST_MS` (about 8 s).

### 6. The picker receives the removed ids

`AddEntityModal` gains an optional `removed: readonly { id: string }[]`. A row whose id is in it shows a "Restores build" tag beside its badges. Each per-game `Add*Modal` wrapper passes its roster hook's removed list. Removed entities are not tracked, so they stay in the picker list as today.

## Risks / Trade-offs

- [The app change ships before the migration] → Every query that touches `deleted_at` fails. Apply the `jonzone-supabase` migration first, as the wiring checklist already requires for new tables.
- [An old client still running after deploy issues a hard `DELETE`] → The build is lost for that one remove, as it is today. No new risk.
- [Load size grows with removed rows] → They are small, and the child rows are the same ones a live entity loads.
- [Removed entities linger in parties] → Unchanged behaviour: lineups already show catalog entities whether or not they are tracked.
- [A slow second tap lands after the 3 s reset] → The first tap re-arms the confirm state. Two taps are always needed, so a late tap never removes by itself.

## Migration Plan

1. In `jonzone-supabase`, add one migration, `YYYYMMDD000000_game_soft_delete_tracked_entities.sql`. It adds `deleted_at TIMESTAMPTZ` to the nine tracked tables. No backfill is needed: every existing row is live. Replay it in the throwaway `postgres:16` harness, then apply it.
2. Merge the app change.
3. Rollback: revert the app change. The column can stay, since the old code ignores it. Rows removed while the change was live stay hidden only to the new code. After a rollback the old code shows them again, which is safe.
