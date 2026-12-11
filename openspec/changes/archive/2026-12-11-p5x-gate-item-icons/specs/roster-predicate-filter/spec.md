## MODIFIED Requirements

### Requirement: Filter chips are declared as data

A game that offers predicate filters SHALL declare each filter chip as a data
descriptor — a stable key, the chip's visible label, the boolean predicate over
the tracked entity, the tooltip shown while the chip is inactive, and
optionally a chip-specific no-match message and a decorative icon image URL — and pass the list to the shared
roster view. A list entry MAY instead be a facet (see "Chip facets") — a stable
key, a label, a mode of `any` or `one`, and its own ordered chip list — so that
chips belonging to one dimension are declared together. Chip keys SHALL be
unique across the whole list. The tooltip shown while the chip is active SHALL
default to `Show all {nounPlural}`. Game pages SHALL NOT hand-write chip on/off
state, predicate composition, facet exclusivity, held-card copy, no-match
message selection, or chip markup; all of these derive from the declared list.

A chip's icon is decorative: the layout SHALL render it as an image with empty
alternative text before the label, in the editor chip and in that chip's
summary pill. The icon SHALL NOT enter any text the hook composes — the
summary pill label and its `Remove filter …` accessible name, the held-card
ghost tag, and the no-match message all use the plain label.

#### Scenario: Chips render in declaration order

- **WHEN** a game declares chips A, B, C in that order
- **THEN** the filter row shows A, B, C left to right with their declared labels

#### Scenario: Active tooltip defaults from the plural noun

- **WHEN** a chip declares no active-state tooltip and the game's plural noun is "thieves"
- **THEN** the active chip's tooltip reads `Show all thieves`

#### Scenario: Facet membership is declared by nesting

- **WHEN** a game declares a facet entry holding chips B and C
- **THEN** the shared view treats B and C as members of that facet with no further page code

#### Scenario: Pages contain no hand-written chip code

- **WHEN** the game pages are searched for chip `useState` pairs, AND-composed predicate ladders, facet-exclusivity handlers, `describeHeld` ladders, or `.filter-chip` markup
- **THEN** none exists; every page passes a chip list and the shared view derives the rest

#### Scenario: Declared icon leads the chip and its pill

- **WHEN** a chip "Gated" declares an icon and is applied
- **THEN** the editor chip and the summary pill each show the icon (empty alternative text) before their label, and the pill's accessible name is `Remove filter Gated`

#### Scenario: Icon never enters composed text

- **WHEN** a chip with an icon stops matching a rendered entity, or is the only active chip with no match
- **THEN** the ghost tag and the no-match message contain only the chip's text label
