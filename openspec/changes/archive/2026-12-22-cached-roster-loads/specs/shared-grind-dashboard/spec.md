# Spec Delta

## ADDED Requirements

### Requirement: Cached brief on open

A game with a cached copy SHALL show its brief from that copy as soon as the session is confirmed, instead of a loading indicator. Its section SHALL show the freshness line until fresh rows replace the copy. A failed fetch SHALL keep the cached brief, and the freshness line's Retry SHALL reload that game only.

#### Scenario: Cached copy on open

- **WHEN** the user opens the dashboard and every game has a cached copy
- **THEN** every section shows its brief as soon as the session is confirmed, each with a freshness line reading its age and "Refreshing…", and each line hides when that game's fresh rows arrive

#### Scenario: Refresh fails with a cached copy

- **WHEN** HSR's fetch fails while its cached brief is shown
- **THEN** the HSR section keeps the cached brief and its freshness line offers Retry, which reloads HSR only

### Requirement: Dashboard rows wait for fresh data

While a section shows a cached copy, its rows and its Priority link SHALL NOT navigate. They SHALL become active when that game's fresh rows arrive.

#### Scenario: Click during refresh

- **WHEN** the user activates a row in a section that is still refreshing
- **THEN** the page does not navigate
