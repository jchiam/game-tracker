# shared-load-cache Specification

## Purpose

Makes every roster and party view open instantly, from the user's last-loaded copy, while fresh data is fetched. It hides the Supabase cold-start delay that otherwise costs about 2.5 s on each visit after an idle period.

## Requirements

### Requirement: Loaded rows are stored per user and query shape

Each successful roster or party load SHALL store the rows it received in browser storage, together with the time they were loaded. An entry is keyed by the user, the table and the shape of the query. An entry stored under a different query shape SHALL never be read. A storage failure, such as a full quota, SHALL NOT fail the load.

#### Scenario: Load stores its rows

- **WHEN** HSR characters load successfully for user U
- **THEN** a cache entry for U and the HSR characters query holds those rows and the load time

#### Scenario: Query shape changed

- **WHEN** a release changes the columns the HSR characters query selects
- **THEN** the entry stored under the old shape is not used, and the view loads as if nothing were cached

#### Scenario: Storage full

- **WHEN** writing a cache entry throws a quota error
- **THEN** the load still resolves with its rows and no error is shown

### Requirement: Cached rows are mapped like fresh rows

Reading a cache entry SHALL produce the same entities and parties a fresh load of those rows would produce. That includes the merge with the current static catalog. An entry that cannot be parsed SHALL be treated as absent.

#### Scenario: Catalog updated since caching

- **WHEN** a cached row references a character whose catalog name changed in a new release
- **THEN** the cached entity shows the new name

#### Scenario: Corrupt entry

- **WHEN** the stored entry is not valid JSON
- **THEN** it is ignored and the view loads as if nothing were cached

### Requirement: Concurrent loads of one query share a request

Loads of the same user and query that overlap SHALL share one network request. A prefetch SHALL NOT request a query whose cache entry is under 30 seconds old.

#### Scenario: Page opens during a prefetch

- **WHEN** a hover prefetch of HSR is in flight and the HSR page mounts
- **THEN** the page's load resolves from the same request and no second request is sent

#### Scenario: Recent entry

- **WHEN** a prefetch is triggered for a query whose entry was stored 10 seconds ago
- **THEN** no request is sent

### Requirement: Cached copies wait for a confirmed session

A cached copy SHALL render only for the user of a session the auth check has confirmed, never while the check is running. The page's queries SHALL still start at boot, before the check resolves and without waiting for the page to mount, for the user id stored by the previous session; they are sent with the session token once it is available, and their rows are stored only when the check settles on that user.

#### Scenario: Returning user

- **WHEN** a signed-in user reopens the dashboard
- **THEN** their queries are sent before the dashboard page has mounted, and their cached briefs render as soon as the auth check confirms the session

#### Scenario: Session ended elsewhere

- **WHEN** the stored session belongs to user U, its token has expired and its refresh fails
- **THEN** U's cached copy is never rendered, the sign-in gate shows, and U's entries are removed

### Requirement: Cache holds only the confirmed user's rows

Whenever the auth check settles, every entry that does not belong to the settled user SHALL be removed: all of them when it settles signed out or fails. This covers sign-out in this tab or another, a failed refresh, and a session that settles on another user.

#### Scenario: Sign out

- **WHEN** the user signs out
- **THEN** browser storage holds no cache entries

#### Scenario: Shared device

- **WHEN** user A signs out and user B signs in on the same browser
- **THEN** B's pages show loading indicators, not A's data, until B's rows arrive

#### Scenario: Sign-in check fails

- **WHEN** the auth check errors
- **THEN** browser storage holds no cache entries

### Requirement: Cached copies expire

A cache entry older than 7 days SHALL be deleted instead of read, and every expired entry SHALL be removed when the auth check settles.

#### Scenario: Device left unused

- **WHEN** a signed-in user opens a page whose cached copy was stored 8 days ago
- **THEN** the page shows its loading indicator, not the old copy, and the entry is gone from browser storage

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

### Requirement: Freshness indicator

Wherever a cached copy is on screen, a freshness line SHALL show its state:

- the copy's age and "Refreshing…" while the fetch runs;
- "Couldn't refresh" with a Retry control when the fetch fails.

The line SHALL be hidden once fresh data is shown. Its state change SHALL be announced politely to assistive technology.

#### Scenario: Refreshing

- **WHEN** a page shows a copy cached 3 minutes ago and its fetch is in flight
- **THEN** the freshness line reads "Updated 3 m ago · Refreshing…"

#### Scenario: Refresh failed

- **WHEN** the fetch fails while a cached copy is shown
- **THEN** the cached copy stays on screen, the line reads "Couldn't refresh" and offers Retry, and Retry fetches again

#### Scenario: Fresh

- **WHEN** fresh rows arrive
- **THEN** the view shows them and the freshness line is hidden

### Requirement: Cached copy follows edits

After the user's edits to a roster or its parties are saved, that cache entry SHALL be updated to the saved state. A failed refresh after a save SHALL leave the previous entry in place, with no error shown.

#### Scenario: Edit then revisit

- **WHEN** the user raises a character's level on the HSR page, the save completes, and the user then opens the dashboard
- **THEN** the dashboard's cached HSR brief reflects the new level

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
