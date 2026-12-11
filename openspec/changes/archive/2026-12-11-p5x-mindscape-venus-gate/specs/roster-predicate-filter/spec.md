## MODIFIED Requirements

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
