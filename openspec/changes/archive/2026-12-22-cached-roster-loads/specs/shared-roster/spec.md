# Spec Delta

## MODIFIED Requirements

### Requirement: Load roster from DB on session change

The system SHALL load tracked entities from the DB when a user session becomes available, and clear the roster when the session is lost. When a cached copy exists for the user, the roster SHALL render it at once, read-only, and replace it with the fetched entities when they arrive.

#### Scenario: Session available on mount

- **WHEN** a valid user session is present and auth loading is complete
- **THEN** tracked entities are fetched from DB and stored in roster state

#### Scenario: Cached copy on mount

- **WHEN** the user opens a game page and a cached copy of its roster exists
- **THEN** the roster renders the cached entities with no loading indicator, read-only, and the fetched entities replace them when they arrive

#### Scenario: Session lost

- **WHEN** the user session becomes null
- **THEN** roster state is cleared to an empty array and initial load is marked complete

#### Scenario: DB load fails

- **WHEN** the DB fetch rejects
- **THEN** `isLoadError` is set to true and `isInitialLoad` is set to false

#### Scenario: DB load fails with a cached copy shown

- **WHEN** the DB fetch rejects while the cached roster is shown
- **THEN** the cached roster stays on screen, read-only, and the freshness line offers Retry instead of the page error state

## ADDED Requirements

### Requirement: Roster is read-only until fresh

While the roster shows a cached copy, the roster and party content SHALL be inert. Adding, removing, restoring and field updates SHALL be ignored, and no write SHALL be sent. Editing SHALL become available as soon as fresh entities arrive.

#### Scenario: Interaction during refresh

- **WHEN** the user clicks Add while the cached roster is shown
- **THEN** nothing opens and no request is sent

#### Scenario: Fresh data arrives

- **WHEN** the fetched entities replace the cached copy
- **THEN** the roster and party content accept interaction again

### Requirement: Game page freshness line

The game page header SHALL show the freshness line while its roster or parties show a cached copy.

#### Scenario: Game page opened with a cached copy

- **WHEN** the user opens the ZZZ page with a cached copy and the fetch is in flight
- **THEN** the page header shows the freshness line with the copy's age and "Refreshing…"
