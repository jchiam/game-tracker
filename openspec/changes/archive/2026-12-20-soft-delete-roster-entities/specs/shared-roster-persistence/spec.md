## MODIFIED Requirements

### Requirement: Roster CRUD factory

The system SHALL provide a `createRosterPersistence(config)` factory that produces `load`, `insert`, `remove`, `restore`, and `update` functions for a game's tracked-entity table from a per-game config: table name, entity FK column, static catalog array, patch-key-to-column map, insert defaults, own-table select string, and an explicit `fromRow(row, baseEntity)` mapper. The `user_profiles` row each insert's FK references SHALL be provisioned by the `on_auth_user_created` trigger on `auth.users` (with a one-time backfill), never by the client.

#### Scenario: Load merges DB rows with catalog

- **WHEN** `load(userId)` is called with Supabase configured
- **THEN** the configured table is queried filtered by `profile_id = userId`, each row is matched to its catalog entry by the entity FK column, `fromRow` builds the tracked entity, and rows without a catalog match are dropped

#### Scenario: Load separates live and removed rows

- **WHEN** `load(userId)` returns rows where some have `deleted_at` set
- **THEN** the result holds the rows with `deleted_at` null as live entities and the rest as removed entities, each built through the same `fromRow` and Extras Adapter, so a removed entity keeps its full build

#### Scenario: Insert is a single call

- **WHEN** `insert(userId, entityId)` is called
- **THEN** exactly one request is issued — a row with the configured insert defaults is inserted into the tracked table and the new row's `id` is returned — and `user_profiles` is not touched

#### Scenario: Update maps patch keys to columns

- **WHEN** `update(dbId, patch)` is called
- **THEN** each camelCase patch key is translated through the configured column map and a single UPDATE is issued against the row matching `dbId`

#### Scenario: Remove deletes by dbId

- **WHEN** `remove(dbId)` is called
- **THEN** a single UPDATE soft-deletes the row matching `dbId` by setting its `deleted_at` to the current time; no row is deleted

#### Scenario: Restore clears the removal

- **WHEN** `restore(dbId)` is called
- **THEN** a single UPDATE sets `deleted_at` to null on the row matching `dbId`, and the row's build is exactly as it was when it was removed

## ADDED Requirements

### Requirement: Tracked rows are soft-deleted and kept

Every tracked-entity table SHALL carry a nullable `deleted_at` timestamp: null marks a live row, and a timestamp marks a removed row. A removed row and its child rows (equipment slots, preference rows, variants) SHALL be kept indefinitely. The unique constraint on `(profile_id, {entity}_id)` SHALL be kept, so a removed entity has exactly one row.

#### Scenario: Child rows survive a removal

- **WHEN** an entity with equipped items and preference rows is removed
- **THEN** its tracked row, equipped items, and preference rows all remain in the DB, and the tracked row's `deleted_at` is set

#### Scenario: One row per entity

- **WHEN** a removed entity is added again
- **THEN** its existing row is restored and no second row is created for the same profile and entity
