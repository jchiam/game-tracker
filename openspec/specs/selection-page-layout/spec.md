# selection-page-layout

## Purpose

Responsive column behaviour of the game selection grid: desktop column cap, card
minimum width, and graceful degradation on narrow viewports.

## Requirements

### Requirement: Selection grid renders up to three columns on desktop

The selection page SHALL widen beyond the global 1200px content shell via a
page-scoped modifier class (`selection-content`) capped at 1400px, and, at viewports
wider than 640px, every per-modality selection grid (`.selection-section > .selection-grid`,
see `shared-tracker-modality`) SHALL lay out game cards with
`repeat(auto-fill, minmax(360px, 1fr))` under a 1400px grid max-width, so that desktop
viewports render exactly three columns per section and no viewport ever renders four.
Sections stack vertically with `var(--spacing-2xl)` between them.

#### Scenario: Desktop shows three columns

- **WHEN** a selection section renders at a viewport whose content width is at least three 360px tracks plus gaps (~1176px)
- **THEN** that section's grid renders three columns of game cards

#### Scenario: Four columns never render

- **WHEN** any selection section renders at any viewport width, including ultra-wide monitors
- **THEN** its grid renders at most three columns, because a fourth 360px track cannot fit within the 1400px grid max-width

#### Scenario: Roster pages keep the standard shell

- **WHEN** any roster page renders
- **THEN** its content remains capped at the global 1200px `.main-content` width, unaffected by the selection page modifier

#### Scenario: Single-card section keeps the track width

- **WHEN** a modality section contains one game
- **THEN** its card occupies one grid track at the same width as cards in a three-card section, not the full row

### Requirement: Selection grid degrades gracefully on narrow viewports

At viewports wider than 640px, every per-modality selection grid SHALL reduce its
column count automatically as the viewport narrows — three to two to one — using CSS
grid `auto-fill` behaviour alone. The only viewport media query governing column count
SHALL be the 640px switch to the compact grid.

#### Scenario: Medium viewport shows two columns

- **WHEN** a selection section renders at a content width that fits two 360px tracks plus gap but not three
- **THEN** its grid renders two columns

#### Scenario: Narrow viewport shows one column

- **WHEN** a selection section renders in a viewport wider than 640px at a content width below two 360px tracks plus gap
- **THEN** its grid renders a single column

### Requirement: Compact selection grid at phone width

At viewports 640px wide or narrower, every selection section SHALL arrange its games as compact tiles in three equal columns, in registry order. The layout SHALL follow the viewport alone, with no stored preference, and the page SHALL NOT scroll horizontally.

#### Scenario: Three tiles per row

- **WHEN** the selection page is shown in a 390px-wide viewport
- **THEN** the first three roster games share the first row at equal widths

#### Scenario: Single-game section keeps the tile width

- **WHEN** a section with one game is shown in a 390px-wide viewport
- **THEN** its tile is as wide as the tiles in the other sections

#### Scenario: Breakpoint boundary

- **WHEN** the viewport is resized from 640px to 641px wide
- **THEN** the page switches from compact tiles to full cards without a reload

#### Scenario: No horizontal scrolling

- **WHEN** the selection page is shown in a 360px-wide viewport
- **THEN** the document is no wider than the viewport

### Requirement: Compact tile content

A compact tile SHALL show the game's cover, filling the tile's cover area, and the game's full name without truncation. It SHALL NOT show the developer tag, the description, or the "Requires Login" badge. Activating a tile SHALL behave exactly as activating the full card.

#### Scenario: Tile shows cover and name only

- **WHEN** the selection page is shown in a 390px-wide viewport
- **THEN** each tile shows its cover and name, and no developer tag, description, or badge is visible

#### Scenario: Long name wraps

- **WHEN** "Persona 5: The Phantom X" is shown as a tile in a 360px-wide viewport
- **THEN** the whole name is visible within the tile

#### Scenario: Signed-out activation

- **WHEN** a signed-out visitor activates a tile
- **THEN** sign-in starts with that game's path as the return address

### Requirement: Page-level sign-in hint at phone width

At viewports 640px wide or narrower, the selection page SHALL show a signed-out visitor one sign-in hint above the sections. The hint SHALL NOT be shown to a signed-in user or at wider viewports.

#### Scenario: Signed out on a phone

- **WHEN** a signed-out visitor opens the selection page in a 390px-wide viewport
- **THEN** one sign-in hint is visible above the first section

#### Scenario: Signed in

- **WHEN** a signed-in user opens the selection page at any width
- **THEN** no sign-in hint is shown

#### Scenario: Signed out on desktop

- **WHEN** a signed-out visitor opens the selection page in a 1024px-wide viewport
- **THEN** the hint is not visible and every card shows its "Requires Login" badge

### Requirement: Reduced page chrome at phone width

At viewports 640px wide or narrower, the selection page SHALL show the hero title and section titles without their subtitles, and SHALL show tiles without an entrance animation, so that every roster game is reachable without scrolling on a common phone.

#### Scenario: Roster games fit one screen

- **WHEN** the selection page is shown in a 390x844 viewport with eight roster games registered
- **THEN** all eight roster tiles are fully inside the viewport before any scrolling

#### Scenario: Subtitles hidden

- **WHEN** the selection page is shown in a 390px-wide viewport
- **THEN** the hero title and section titles are visible and their subtitles are not

#### Scenario: Desktop chrome unchanged

- **WHEN** the selection page is shown in a 1024px-wide viewport
- **THEN** the hero subtitle and section subtitles are visible and cards animate in
