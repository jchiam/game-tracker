## Purpose

Shared design pattern for boolean-predicate roster filtering. Describes how a
game hook exposes a filter predicate, how the page manages filter state, and how
the toolbar renders filter chips. Games with item-gate bottlenecks (P5X rose
gate, ZZZ pass gate, Silver Palace Method gate) implement this pattern to let users
narrow their roster to entities matching a derived boolean condition.

## Requirements

### Requirement: Predicate filter signature

A per-game `getFilteredRoster` function SHALL accept an optional filter predicate
`(entity: T) => boolean` that is applied before search and sort. When the
predicate is provided and returns `false` for an entity, that entity SHALL be
excluded from results regardless of search term or sort order.

Predicate membership SHALL be evaluated against each entity's basis snapshot
(see `roster-projection-stability`), not its live state — so an in-progress edit
that stops an entity matching does not evict its card until a release point.
Applying the filter editor, removing a summary pill, or clearing the filters
refreshes all bases, so those changes narrow or widen the grid immediately
against current entity data; toggling chips in the editor draft does not.

#### Scenario: Predicate narrows roster

- **WHEN** a filter predicate is active that matches 3 of 10 tracked entities (by their basis snapshots)
- **THEN** `getFilteredRoster` returns only those 3 entities (sorted normally)

#### Scenario: No predicate passes all

- **WHEN** no filter predicate is provided (undefined)
- **THEN** `getFilteredRoster` returns all entities matching the search term

#### Scenario: Edit under active predicate defers eviction

- **WHEN** a predicate filter is active and the user edits a rendered card so its live data no longer matches
- **THEN** the entity remains in results (its basis still matches) until a release point refreshes its basis

### Requirement: Filter state is page-local

Filter chip state (on/off) SHALL be managed in the page component, not persisted
to the database or URL. Navigating away and back resets all filters to off.

#### Scenario: Navigation resets filter

- **WHEN** user navigates away from the roster page and returns
- **THEN** all filter chips are inactive (off)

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

### Requirement: Active chips compose as a logical AND

When two or more declared chips are active, the composed predicate SHALL be the
logical AND of their predicates: an entity appears only if it satisfies every
active chip. Because a `one` facet has at most one active member, this
composition spans bare chips, `any`-facet chips, and at most one chip per `one`
facet. When no chip is active, no predicate SHALL be applied (the no-predicate
path is preserved).

#### Scenario: Two active chips intersect

- **WHEN** chips A and B are both active and an entity satisfies A but not B
- **THEN** that entity is excluded from the roster

#### Scenario: One-facet member and bare chip intersect

- **WHEN** `one`-facet member A and bare chip C are active and an entity satisfies C but not A
- **THEN** that entity is excluded from the roster

#### Scenario: No active chip applies no predicate

- **WHEN** every chip is inactive
- **THEN** the roster shows all entities matching the search term and sort, and no predicate is evaluated

### Requirement: Held-card copy names the first failing active chip

The ghost-tag copy of a held card (see `roster-projection-stability`) SHALL
name the first active chip, in declaration order, whose predicate the entity's
live data fails: `no longer matches {label}` for a bare chip or a chip in an
unlabelled facet, and `no longer matches {facet label} · {label}` for a chip in
a labelled facet. Held detection SHALL run only while at least one chip is
active.

#### Scenario: First failing chip in declaration order

- **WHEN** chips A and B are active and a held entity fails both
- **THEN** its ghost tag names A

#### Scenario: Labelled facet chip composes the facet label

- **WHEN** the failing chip "No Outer" belongs to the labelled facet "Mindscape"
- **THEN** the ghost tag reads `no longer matches Mindscape · No Outer`

#### Scenario: No held detection without active chips

- **WHEN** every chip is inactive and an entity is edited
- **THEN** no entity is reported as held

### Requirement: No-match message derives from the active chips

When tracked entities exist but none match, the no-match message SHALL be
chosen as follows: no active chip — the game's default no-match message;
exactly one active chip — that chip's declared no-match message, or the generic
message when it declares none; two or more active chips — the generic message
`No {nounPlural} match the active filters.`

#### Scenario: Single active chip uses its own copy

- **WHEN** only the "Rose-gated" chip is active, it declares `No rose-gated thieves found.`, and no thief matches
- **THEN** the roster shows `No rose-gated thieves found.`

#### Scenario: Single active chip without copy uses the generic message

- **WHEN** only a chip that declares no no-match message is active and nothing matches
- **THEN** the roster shows `No {nounPlural} match the active filters.`

#### Scenario: Multiple active chips use the generic message

- **WHEN** two chips are active and nothing matches
- **THEN** the roster shows `No {nounPlural} match the active filters.`

### Requirement: Chip facets

A game MAY nest chips under a facet — a declared dimension with a stable key, a
label, a mode, and an ordered chip list. Mode `any` chips SHALL toggle
independently, except that a chip MAY be declared `exclusive`: activating an
exclusive chip SHALL deactivate every other active member of its facet, and
activating any member SHALL deactivate every active exclusive member, while
the non-exclusive members continue to intersect. The `exclusive` flag SHALL
have no effect on a bare chip or inside a `one` facet. Mode `one` chips SHALL
be radio-exclusive: activating one member SHALL deactivate every other active
member of that facet in the same toggle, and activating the already-active
member SHALL deactivate it, leaving the facet with no active member. A chip toggle that changes facet membership SHALL produce one fresh draft
selection in the filter editor; applying the draft SHALL be a single projection
change. Chips in different facets, non-exclusive chips in
an `any` facet, and bare chips SHALL continue to compose as a logical AND.

The layout SHALL render the filter row as a matrix of rows with an aligned
label column: one row per facet, and one unlabelled row per run of
consecutive bare chips. A facet row SHALL carry `role="group"` with an
accessible name equal to the facet label. The facet label SHALL be rendered
only when the facet holds two or more chips; a facet with one chip renders as
an unlabelled row. A `one` facet's chips SHALL render as a joined segmented
pill — members touch, share one border between them, and only the outer ends
carry the pill radius. An `any` facet's chips and bare chips SHALL render as
spaced pills that wrap within the row's chips cell; in an `any` facet a
vertical divider SHALL stand between the exclusive chips and the non-exclusive
chips. Every filter chip SHALL
expose `aria-pressed` reflecting its active state. The held-card ghost tag for
a chip in a labelled facet SHALL read `no longer matches {facet label} · {chip
label}`.

#### Scenario: Activating a sibling in a one facet swaps the active member

- **WHEN** chips A and B share a `one` facet, A is active, and the user clicks B
- **THEN** in the draft B becomes active and A inactive; on Apply the roster narrows to B's predicate in one projection change

#### Scenario: Clicking the active member of a one facet clears it

- **WHEN** chips A and B share a `one` facet, A is active, and the user clicks A
- **THEN** neither A nor B is active and the facet contributes no predicate

#### Scenario: Chips in an any facet toggle independently

- **WHEN** chips C and D share an `any` facet and the user clicks C then D
- **THEN** both are active and the composed predicate ANDs C and D

#### Scenario: Exclusive chip clears its any-facet siblings

- **WHEN** chips N (exclusive), C, and D share an `any` facet, C and D are active, and the user clicks N
- **THEN** N is active, C and D are inactive, and the draft's composed predicate contains N alone

#### Scenario: Any sibling clears the exclusive chip

- **WHEN** chips N (exclusive), C, and D share an `any` facet, N is active, and the user clicks C
- **THEN** C is active and N is inactive; clicking D then leaves C and D both active and ANDed

#### Scenario: Exclusive flag is inert outside any facets

- **WHEN** a bare chip or a `one`-facet member is declared `exclusive`
- **THEN** its toggle behaviour and rendering are those of an ordinary bare chip or `one` member

#### Scenario: Facets compose as AND with other chips

- **WHEN** `one`-facet member A is active and bare chip E is active
- **THEN** an entity appears only if it satisfies both A and E

#### Scenario: A one facet is at most one predicate

- **WHEN** chips A and B share a `one` facet and the user clicks A then B
- **THEN** the composed predicate contains B alone; A's predicate is never ANDed with B's

#### Scenario: Facet renders as a labelled group row

- **WHEN** a facet labelled "Mindscape" holds chips A and B
- **THEN** the filter row contains one `role="group"` element named "Mindscape" holding a visible "Mindscape" label and exactly the A and B buttons

#### Scenario: One facet renders as a joined segment

- **WHEN** a `one` facet holds chips A and B
- **THEN** A's leading edge and B's trailing edge are rounded, the shared edge is square, and the two buttons touch

#### Scenario: Exclusive chip is divided from its siblings

- **WHEN** an `any` facet holds exclusive chip N followed by chips C and D
- **THEN** the row renders N, a vertical divider, then C and D as spaced pills; the divider is not a button

#### Scenario: Single-chip facet renders without a label

- **WHEN** a facet declares exactly one chip
- **THEN** its row shows the chip with no label text and no group role

#### Scenario: Consecutive bare chips share one unlabelled row

- **WHEN** a game declares bare chips X and Y with no facet
- **THEN** the filter row contains one unlabelled row holding X and Y, matching the pre-facet rendering

#### Scenario: Label column aligns across rows

- **WHEN** two labelled facets render
- **THEN** both labels occupy the same column and both chip cells start at the same horizontal offset

#### Scenario: Chips expose pressed state

- **WHEN** a chip is active
- **THEN** its button has `aria-pressed="true"`; an inactive chip has `aria-pressed="false"`

#### Scenario: Ghost tag composes the facet label

- **WHEN** chip "No Inner" in the labelled facet "Mindscape" is active and a rendered entity's live data stops matching it
- **THEN** the held card's ghost tag reads `no longer matches Mindscape · No Inner`

#### Scenario: Ghost tag for a bare chip is unchanged

- **WHEN** bare chip "Pass-gated" is active and a rendered entity's live data stops matching it
- **THEN** the held card's ghost tag reads `no longer matches Pass-gated`

### Requirement: Filter row within the filter editor

When a game declares predicate filter chips, the shared layout SHALL render the
filter row (the facet matrix, see "Chip facets") inside a filter editor dialog
built on the shared modal, from the row descriptors it is given — games SHALL
NOT render the row or the dialog themselves. The editor SHALL be opened only by
the summary bar's `Filters` button and SHALL NOT render inline in the page.
Chips SHALL wrap within a row's chips cell when they exceed the dialog width; a
joined `one` facet never wraps internally. On viewports 600px wide or narrower, each facet's
label SHALL sit above its chips instead of in the label column, so the chips
cell spans the full dialog width and the widest joined `one` facet fits without
horizontal scrolling. Stacked facets SHALL read as distinct clusters: a facet's
label sits close to its own chips, and consecutive facets (labelled or
unlabelled rows) are separated by a wider gap and a hairline divider, so a
label never reads as belonging to the chips above it. Wider viewports keep the
aligned label column with no dividers. The chip accent colour is set per
game and applies to every chip in the editor and every summary pill.

#### Scenario: Matrix renders inside the dialog

- **WHEN** the user activates the `Filters` button
- **THEN** a dialog titled `Filters` opens containing the facet matrix, and no matrix exists in the page outside it

#### Scenario: Opening the editor does not move the grid

- **WHEN** the filter editor opens or closes
- **THEN** the card grid's vertical position is unchanged

#### Scenario: Filter row wraps on narrow viewports

- **WHEN** an `any` facet's chips exceed the width of the chips cell
- **THEN** they wrap onto a further line inside that cell; the label column and the other rows are unaffected

#### Scenario: Facet chips take the row accent

- **WHEN** a chip in any row is hovered or active
- **THEN** it uses the same `--filter-chip-accent` colour treatment as every other chip

#### Scenario: Labels stack above chips on narrow viewports

- **WHEN** the filter editor opens on a 375px-wide viewport
- **THEN** each facet label renders above its chips, every chips cell starts at the dialog's content edge, and the editor body does not scroll horizontally

#### Scenario: Stacked facets are visually separated

- **WHEN** the filter editor shows two or more facets on a 375px-wide viewport
- **THEN** each facet after the first carries a top divider, and the space between one facet's chips and the next facet's label is larger than the space between a label and its own chips

### Requirement: Filter editor edits a draft

On open, the filter editor SHALL copy the applied chip selection into a draft.
Chip toggles in the editor, including facet exclusivity, SHALL change only the
draft; the roster SHALL NOT re-project while the editor is open. **Apply**
SHALL make the draft the applied selection and close the editor. **Cancel**,
Esc, and the backdrop SHALL discard the draft and close. **Reset** SHALL clear
every chip in the draft without closing. Reopening SHALL start from the
applied selection.

#### Scenario: Draft toggle leaves the roster unchanged

- **WHEN** the editor is open and the user activates an inactive chip
- **THEN** the chip shows as active in the editor and the roster behind the dialog is unchanged

#### Scenario: Apply commits the draft

- **WHEN** the user activates chips A and B in the editor and selects Apply
- **THEN** the editor closes and the roster shows only entities satisfying A AND B

#### Scenario: Apply can turn chips off

- **WHEN** chip A is applied, the user deactivates A in the editor, and selects Apply
- **THEN** A's predicate leaves the composed predicate and the roster widens

#### Scenario: Cancel discards the draft

- **WHEN** the user toggles chips in the editor and then selects Cancel, presses Esc, or clicks the backdrop
- **THEN** the editor closes and the applied selection and roster are unchanged

#### Scenario: Reset clears the draft only

- **WHEN** chips are active in the draft and the user selects Reset
- **THEN** every chip in the editor is inactive, the editor stays open, and the roster is unchanged until Apply

#### Scenario: Reopening starts from the applied selection

- **WHEN** the user cancels a draft and reopens the editor
- **THEN** the editor shows the applied selection, not the discarded draft

### Requirement: Filter editor previews the draft match count

The editor footer SHALL show how many tracked entities the draft would match
as `{n} of {total} match`, where `total` is the tracked count and `n` counts
tracked entities whose live data satisfies the draft's composed predicate and
the current search term. The count SHALL update on every draft toggle. Apply
SHALL stay enabled when `n` is 0.

#### Scenario: Count follows draft toggles

- **WHEN** 40 entities are tracked, no search is active, and the user activates a chip matching 12 of them in the editor
- **THEN** the footer reads `12 of 40 match`

#### Scenario: Count respects the search term

- **WHEN** a search term matches 10 entities and the draft chip matches 4 of those 10
- **THEN** the footer reads `4 of 40 match`

#### Scenario: Empty draft counts everything searchable

- **WHEN** no chip is active in the draft and no search term is set
- **THEN** the footer reads `{total} of {total} match`

### Requirement: Filter summary bar

When tracked entities exist and the game declares at least one chip, the layout
SHALL render a summary bar below the roster controls: a `Filters` button that
opens the editor and shows the active chip count when non-zero, one removable
pill per applied chip in declaration order, and a `Clear` button while any chip
is applied. Its height SHALL NOT change when the editor opens or closes.

#### Scenario: Bar renders for every chip-declaring game

- **WHEN** a game declares chips — in facets or as bare chips, one row or many — and has tracked entities
- **THEN** the summary bar with a `Filters` button renders and no chip renders inline in the page

#### Scenario: Bar hidden without tracked entities or chips

- **WHEN** the roster has no tracked entities, or the game declares no chips
- **THEN** no summary bar is rendered

#### Scenario: Filters button shows the applied count

- **WHEN** two chips are applied
- **THEN** the `Filters` button shows `2`; with none applied it shows no count

#### Scenario: Draft toggles do not change the bar

- **WHEN** the editor is open and the user toggles chips in it
- **THEN** the bar's count and pills still show the applied selection

### Requirement: Summary pills name each applied chip

Each summary pill SHALL be labelled `{facet label} · {chip label}` for a chip
in a labelled facet and with the chip label alone otherwise, with an accessible
name of `Remove filter {that label}`. Two chips applied in one facet SHALL show
as two pills. Removing a pill, or selecting `Clear`, SHALL change the applied
selection immediately without opening the editor.

#### Scenario: Pills use facet-composed labels

- **WHEN** "No Outer" (facet "Mindscape") and bare chip "Pass-gated" are applied
- **THEN** the bar shows pills `Mindscape · No Outer` and `Pass-gated`, in declaration order

#### Scenario: One pill per chip in a shared facet

- **WHEN** "Sub-5★" and "Under Lv 80" are both applied in the `any` facet "Weapon"
- **THEN** the bar shows two pills, `Weapon · Sub-5★` and `Weapon · Under Lv 80`

#### Scenario: Removing a pill applies immediately

- **WHEN** the user activates the pill `Mindscape · No Outer`
- **THEN** the "No Outer" chip is no longer applied, the pill disappears, and the roster re-projects

#### Scenario: Clear removes every applied chip

- **WHEN** two chips are applied and the user selects `Clear`
- **THEN** no chip is applied, no pill or `Clear` button renders, and the roster shows all entities matching the search
