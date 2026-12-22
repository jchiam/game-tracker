# shared-grind-dashboard Specification

## Purpose

Gives a quick daily check across every roster-modality game on a phone or a computer: one page at `/dashboard` showing each game's Grind Brief, loaded per game, with rows that deep-link into the game page.

## Requirements

### Requirement: Dashboard route

The app SHALL serve a Grind Dashboard at `/dashboard`, reachable from a Dashboard link
in the Navbar. The page SHALL be usable at phone width (≤640px) and at desktop width
without horizontal scrolling.

#### Scenario: Open from the navbar

- **WHEN** a signed-in user activates the Navbar's Dashboard link
- **THEN** the Grind Dashboard is shown

#### Scenario: Phone width

- **WHEN** the dashboard is shown in a 375px-wide viewport
- **THEN** every game section fits the viewport width and the page scrolls only vertically

### Requirement: Dashboard sign-in

The dashboard SHALL show the sign-in prompt to a signed-out user and a loading state
while sign-in is being checked. Signing in from the dashboard SHALL return the user to
`/dashboard`.

#### Scenario: Signed out

- **WHEN** a signed-out user opens `/dashboard`
- **THEN** the sign-in prompt is shown and no game data is requested

#### Scenario: Return after sign-in

- **WHEN** the user signs in from the dashboard's prompt
- **THEN** the OAuth redirect returns to `/dashboard`

### Requirement: One section per roster game

The dashboard SHALL show one section for every roster-modality game in `GAMES` order,
each headed by the game's icon and name and linking to the game page. Collection-modality
trackers SHALL NOT get a section. Each section SHALL list exactly the rows that game's
Grind Brief would show for the same roster and parties: the same entities, farmable
gaps, tier, and order, at most three. The dashboard SHALL NOT rank games or rows across
games, and SHALL NOT store anything.

#### Scenario: Same rows as the game page

- **WHEN** the HSR page's Grind Brief shows three characters
- **THEN** the dashboard's HSR section shows the same three characters, in the same order, with the same chips

#### Scenario: Collection tracker

- **WHEN** the dashboard is shown
- **THEN** it has no Digimon section

#### Scenario: Removed entity

- **WHEN** a party member has been removed (soft-deleted) from the roster
- **THEN** the dashboard does not list it

### Requirement: Game with nothing to farm

A game whose roster and parties loaded and which has no brief rows SHALL be shown as a
single compact line stating there is nothing to farm, with no rows. When every game is
in that state the page SHALL still show each game's line.

#### Scenario: No parties

- **WHEN** a game has tracked entities and no parties
- **THEN** its section shows the nothing-to-farm line

### Requirement: Independent per-game loading

The dashboard SHALL load every game's live roster and parties in parallel through the
game's `brief` source, without mounting the game pages. While a game is loading its
section SHALL show a loading indicator. When a game's roster or parties fail to load,
its section SHALL show an error line with a Retry control that reloads that game only;
the other sections SHALL be unaffected.

#### Scenario: One game fails

- **WHEN** ZZZ's parties fail to load and every other game loads
- **THEN** the ZZZ section shows an error line with Retry and every other section shows its rows

#### Scenario: Retry one game

- **WHEN** the user activates Retry on the ZZZ section
- **THEN** only ZZZ's roster and parties are requested again

### Requirement: Rows open the game page

Activating a dashboard row SHALL navigate to the game page with that entity opened as a
Grind Brief row would open it (the card in edit mode, or the Card Sheet at phone width).
Each section SHALL offer an "All priorities" control that opens the game page on its
Priority view. Rows and controls SHALL be reachable and activatable by keyboard.

#### Scenario: Row opens the entity

- **WHEN** the user activates the dashboard row for an HSR character
- **THEN** the HSR page is shown with that character opened

#### Scenario: All priorities

- **WHEN** the user activates a section's "All priorities" control
- **THEN** that game page is shown on its Priority view

### Requirement: Game page deep link

Every roster-modality game page SHALL accept the query parameters `open=<entity id>` and
`view=priority`. Once the roster and parties have settled, the page SHALL open the named
tracked entity as `openEntity` does, or show the Priority view, and then remove the
parameters from the address without adding a history entry. An `open` id that names no
tracked entity SHALL be ignored.

#### Scenario: Open parameter

- **WHEN** the user loads `/honkai-star-rail?open=<id>` for a tracked character
- **THEN** that character is opened and the address becomes `/honkai-star-rail`

#### Scenario: Unknown id

- **WHEN** the `open` id names no tracked entity
- **THEN** the roster view is shown unchanged and the parameter is removed

#### Scenario: Priority parameter

- **WHEN** the user loads a game page with `view=priority`
- **THEN** the Priority view is shown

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
