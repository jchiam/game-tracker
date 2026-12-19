## MODIFIED Requirements

### Requirement: Add entity to roster

The system SHALL add a tracked entity to the roster optimistically and persist it to the DB. Duplicate adds and in-flight adds for the same entity SHALL be no-ops. Adding an entity that was removed SHALL restore it with the build it had when it was removed, instead of inserting a new row.

#### Scenario: Successful add

- **WHEN** authenticated user adds an entity not already in the roster and never removed
- **THEN** entity appears in roster immediately (optimistic), DB insert fires in background, and `dbId` is set on the entity once the insert resolves

#### Scenario: Re-adding a removed entity restores its build

- **WHEN** authenticated user adds an entity that was removed earlier
- **THEN** the entity appears in the roster immediately with the level, ranks, equipment, preferences, and notes it had when it was removed, the DB restore fires in background, and no new row is inserted

#### Scenario: Duplicate add ignored

- **WHEN** user adds an entity already present in `trackedEntities`
- **THEN** no state change and no DB insert

#### Scenario: In-flight add ignored

- **WHEN** user adds an entity whose insert or restore is already in flight
- **THEN** no state change and no duplicate DB write

#### Scenario: Add fails

- **WHEN** the DB insert rejects after optimistic add
- **THEN** entity is removed from roster and an error toast is shown

#### Scenario: Add while unauthenticated

- **WHEN** user attempts to add an entity with no active session
- **THEN** a warning toast is shown and no state change occurs

### Requirement: Remove entity from roster

The system SHALL remove a tracked entity from the roster optimistically and soft-delete it in the DB, keeping its build. The roster hook SHALL expose the removed entities. A successful remove SHALL show a toast naming the entity with an Undo action, and Undo SHALL restore the entity exactly as re-adding it does.

#### Scenario: Successful remove

- **WHEN** user removes an entity with a `dbId`
- **THEN** entity leaves the roster immediately and joins the removed entities, the DB soft delete fires in background, and a toast "Removed {name}" with an Undo action is shown

#### Scenario: Undo restores the entity

- **WHEN** user activates Undo on the remove toast
- **THEN** the entity returns to the roster with its full build, leaves the removed entities, and the DB restore fires in background

#### Scenario: Remove entity without dbId

- **WHEN** user removes an entity that has no `dbId` (insert never resolved)
- **THEN** entity is removed from local roster only; no DB write is attempted, it does not join the removed entities, and no Undo is offered

#### Scenario: Remove fails

- **WHEN** the DB soft delete rejects
- **THEN** entity is restored to roster, leaves the removed entities, and an error toast is shown
