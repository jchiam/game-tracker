## MODIFIED Requirements

### Requirement: Rollback on write failure

The system SHALL revert optimistic state to the pre-update snapshot and show an error toast when a DB write fails. For debounced field updates, the snapshot is taken from the row when its first pending patch is queued and the rollback restores only the fields present in the failed merged payload, so unrelated fields edited afterwards are kept. Writes issued through `queueAction` (relics, preference chains) are game-specific and surface a toast only.

#### Scenario: DB write failure on field update

- **WHEN** a debounced field update rejects
- **THEN** the fields in the failed payload revert to their values before the first pending patch and an error toast is shown

#### Scenario: Unrelated fields survive rollback

- **WHEN** a debounced field update for one field rejects while a later patch to a different field is pending
- **THEN** only the failed field reverts; the later field keeps its edited value

#### Scenario: DB write failure on add

- **WHEN** an insert rejects after optimistic add
- **THEN** entity is removed from the roster and an error toast is shown

#### Scenario: DB write failure on remove

- **WHEN** a soft delete rejects after optimistic remove
- **THEN** entity is restored to the roster and an error toast is shown

#### Scenario: DB write failure on restore

- **WHEN** a restore (re-add or Undo of a removed entity) rejects after the optimistic restore
- **THEN** entity leaves the roster, returns to the removed entities with its build, and an error toast is shown

## ADDED Requirements

### Requirement: Toasts can carry one action

A notification toast SHALL accept at most one action, given as a label and a handler, and an optional display duration. The action SHALL render as a keyboard-reachable button inside the toast. Activating it SHALL run the handler once and dismiss the toast. A toast without an action SHALL render and time out as before.

#### Scenario: Action runs and dismisses

- **WHEN** a toast with an action labelled "Undo" is shown and the user activates the button
- **THEN** the handler runs once and the toast is dismissed

#### Scenario: Action toast stays longer

- **WHEN** a toast is shown with a longer display duration than the default
- **THEN** it stays visible for that duration before it is dismissed

#### Scenario: Plain toast unchanged

- **WHEN** a toast is shown with no action
- **THEN** it renders with no button and is dismissed after the default duration
