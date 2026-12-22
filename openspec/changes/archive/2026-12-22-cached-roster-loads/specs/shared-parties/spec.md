# Spec Delta

## MODIFIED Requirements

### Requirement: Load parties from DB on session change

The system SHALL load parties from the DB when a user session becomes available, and clear parties when the session is lost. The hook SHALL expose `isInitialLoad` (true until the first fetch settles) and `isLoadError` (true when the fetch rejected), mirroring the roster hook. When a cached copy exists for the user, the hook SHALL expose it at once, read-only, with `isInitialLoad` false, and replace it with the fetched parties when they arrive.

#### Scenario: Session available

- **WHEN** a valid user session is present
- **THEN** parties are fetched from DB and stored in state, ordered by `created_at` descending, and `isInitialLoad` becomes false

#### Scenario: Cached copy available

- **WHEN** a valid user session is present and a cached copy of the parties exists
- **THEN** the cached parties are in state at once with `isInitialLoad` false, and the fetched parties replace them when they arrive

#### Scenario: Session lost

- **WHEN** the user session becomes null
- **THEN** parties state is cleared to an empty array and `isInitialLoad` is false

#### Scenario: DB load fails

- **WHEN** the parties fetch rejects
- **THEN** `isLoadError` is set to true, `isInitialLoad` is set to false, and parties state is left empty

#### Scenario: DB load fails with a cached copy shown

- **WHEN** the parties fetch rejects while the cached parties are shown
- **THEN** the cached parties stay in state, read-only, and the freshness line offers Retry instead of the tab error state

## ADDED Requirements

### Requirement: Parties are read-only until fresh

While the hook exposes cached parties, save, delete and favorite toggling SHALL be ignored, and no write SHALL be sent. These SHALL become available as soon as fresh parties arrive.

#### Scenario: Delete during refresh

- **WHEN** a delete is requested while cached parties are shown
- **THEN** the party stays and no request is sent
