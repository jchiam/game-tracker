# Spec Delta

## ADDED Requirements

### Requirement: Single-request loading

The dashboard SHALL load every game's live roster and parties with one request, through the games' `brief` sources and without mounting the game pages. While that request runs, a game with no cached copy SHALL show a loading indicator. When it fails, every game with no cached copy SHALL show an error line with a Retry control, and Retry SHALL send the one request again for all games.

#### Scenario: One request for all games

- **WHEN** a signed-in user opens the dashboard
- **THEN** one data request is sent and every game's section shows its rows when it returns

#### Scenario: Request fails with nothing cached

- **WHEN** the request fails and no game has a cached copy
- **THEN** every section shows an error line with Retry

#### Scenario: Retry

- **WHEN** the user activates Retry on any section
- **THEN** one request is sent again and every section reflects its result

### Requirement: Dashboard load retries once

When the dashboard's request ends without a server response (a timeout or a network error), the dashboard SHALL send it once more before reporting a failure. A request the server answered with an error SHALL NOT be retried automatically.

#### Scenario: Timeout then success

- **WHEN** the first request times out and the second returns rows
- **THEN** every section shows its rows and no error line is shown

#### Scenario: Two timeouts

- **WHEN** the first request and its retry both time out
- **THEN** the failure is reported and no third request is sent

#### Scenario: Server error

- **WHEN** the server answers the request with an error
- **THEN** the failure is reported without a second request

## MODIFIED Requirements

### Requirement: Cached brief on open

A game with a cached copy SHALL show its brief from that copy as soon as the session is confirmed, instead of a loading indicator. Its section SHALL show the freshness line until fresh rows replace the copy. A failed fetch SHALL keep the cached brief, and the freshness line's Retry SHALL send the dashboard's request again for all games.

#### Scenario: Cached copy on open

- **WHEN** the user opens the dashboard and every game has a cached copy
- **THEN** every section shows its brief as soon as the session is confirmed, each with a freshness line reading its age and "Refreshing…", and every line hides when the fresh rows arrive

#### Scenario: Refresh fails with a cached copy

- **WHEN** the dashboard's fetch fails while cached briefs are shown
- **THEN** every such section keeps its cached brief and its freshness line offers Retry, which sends the dashboard's request again

#### Scenario: Mixed cached and uncached games

- **WHEN** the fetch fails, HSR has a cached copy and ZZZ has none
- **THEN** the HSR section keeps its cached brief with Retry on its freshness line, and the ZZZ section shows an error line with Retry

## REMOVED Requirements

### Requirement: Independent per-game loading

**Reason**: Sending two queries per game in parallel is what makes the dashboard slow after an idle period. One request replaces them, so games can no longer load or fail separately.

**Migration**: See "Single-request loading". Retry on any section now reloads the whole dashboard.
