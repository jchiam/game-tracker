# Spec Delta

## ADDED Requirements

### Requirement: Combined load stores per-query entries

A load that fetches several roster and party queries in one request SHALL store each query's rows under that query's own cache entry, with the time the request started. A view that reads one of those entries SHALL get the same entities or parties it would get from that query's own load.

#### Scenario: Dashboard load feeds a game page

- **WHEN** the dashboard's load completes and the user then opens the HSR page
- **THEN** the HSR page paints its roster and parties from the entries the dashboard's load stored

#### Scenario: Same result as a single-query load

- **WHEN** the same HSR rows are stored once by the dashboard's load and once by the HSR page's own load
- **THEN** reading either entry produces the same characters, with the same relics and preferences

### Requirement: Whole-dashboard warm-up is one request

A prefetch or boot warm-up of every roster game SHALL send one request, and a dashboard load that overlaps it SHALL share that request. A dashboard load that starts within 5 seconds of the boot warm-up's request finishing SHALL use its rows without a second request, unless a cache entry was rewritten since; the rows of any other prefetch SHALL NOT be reused. The prefetch SHALL send nothing when every query's entry is under 30 seconds old.

#### Scenario: Dashboard opens during the boot warm-up

- **WHEN** the boot warm-up's request is in flight and the dashboard mounts
- **THEN** the dashboard's load resolves from the same request and no second request is sent

#### Scenario: Dashboard opens just after the boot warm-up

- **WHEN** the boot warm-up's request finished one second before the dashboard mounts
- **THEN** the dashboard shows those rows as fresh and no second request is sent

#### Scenario: Dashboard opens just after a hover prefetch

- **WHEN** a hover prefetch of the Dashboard link finished one second before the dashboard mounts
- **THEN** the dashboard sends its own request, so an edit saved around the hover is never missed

#### Scenario: All entries recent

- **WHEN** the user hovers the Dashboard link 10 seconds after a dashboard load
- **THEN** no request is sent

#### Scenario: One entry old

- **WHEN** the user hovers the Dashboard link and one game's entry is 2 minutes old
- **THEN** one request is sent for all games

## MODIFIED Requirements

### Requirement: Prefetch on navigation intent

For a signed-in user, the system SHALL warm the cache:

- of every roster game, while the Selection page is idle;
- of every roster game, when the pointer enters or focus reaches the Dashboard link;
- of one game, when the pointer enters or focus reaches that game's GameSwitcher entry or Selection page card.

A prefetch SHALL NOT show errors or toasts. Signed out, nothing SHALL be prefetched.

#### Scenario: Hover the Dashboard link

- **WHEN** a signed-in user hovers the Dashboard link
- **THEN** one request for every roster game's roster and party queries is sent, unless every entry is under 30 seconds old

#### Scenario: Hover one game

- **WHEN** a signed-in user hovers the HSR GameSwitcher entry
- **THEN** HSR's roster and party queries are requested unless their entries are under 30 seconds old

#### Scenario: Prefetch fails

- **WHEN** a prefetch request fails
- **THEN** nothing is shown and the cache entry is unchanged

#### Scenario: Signed out

- **WHEN** a signed-out visitor hovers a Selection page card
- **THEN** no request is sent
