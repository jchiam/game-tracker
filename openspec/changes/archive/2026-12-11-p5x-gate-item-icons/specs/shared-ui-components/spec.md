## MODIFIED Requirements

### Requirement: StatChip renders the canonical stat-chip

The shared `StatChip` component SHALL render a single `<span class="stat-chip">` carrying its
`label`, accepting props `label` (string), optional `style` (CSSProperties), and
optional `icon` (`{ src: string; alt: string }`). When `icon` is given the chip SHALL render an
`<img class="stat-chip-icon">` with that `src` and `alt` before the label text, sized by a
token-based rule in `controls.css` to the chip's text height; `alt` is empty when the label
already names what the image shows and names the item otherwise. Game cards SHALL
use `StatChip` for compact stat displays rather than re-implementing the `.stat-chip` markup.

#### Scenario: Compact stat displayed

- **WHEN** `StatChip` is rendered with `label="ATK 2400"`
- **THEN** the output is one `<span class="stat-chip">ATK 2400</span>`, optionally carrying the
  passed inline `style`

#### Scenario: Chip with an icon

- **WHEN** `StatChip` is rendered with `label="Gated"` and `icon={{ src: "/x.webp", alt: "Venus Gem" }}`
- **THEN** the span holds an `<img class="stat-chip-icon" alt="Venus Gem">` followed by the text `Gated`, and its accessible text is `Venus Gem Gated`

#### Scenario: Chip without an icon is unchanged

- **WHEN** `StatChip` is rendered with no `icon`
- **THEN** the output contains no `<img>`

### Requirement: SegmentedButtons renders a pill-button selection row

The shared `SegmentedButtons` component SHALL render a row of pill buttons over the canonical base
button class defined once in `src/styles/controls.css` (consolidating `.toggle-btn`, `.rarity-btn`,
`.tier-btn`, and `.phase-btn`). Props: `options` (`readonly { value, label, title?, modifier?, icon? }[]`),
`value` (`string | null`), `onChange((value: string | null) => void)`, optional `allowDeselect`,
`coloring` (`'static' | 'investment'`, default `'static'`), `fill` (`'exact' | 'cumulative'`,
default `'exact'`), `name`, `disabled`, `size`
(`'md' | 'compact'`), and `className` (applied to the button-row container so a host can keep its
game-specific row-wrapper class, e.g. `.euphoria-row`). Selection is always **single-valued**:
exactly one option — the one whose `value` matches — is the selected option, and `onChange` emits
that option's value. With
`allowDeselect`, clicking the selected option clears the selection (`null`). With `coloring="static"`
(categorical rows — rarity, tier) each option's optional `modifier` SHALL be emitted as a class hook
so game stylesheets supply per-option colour (e.g. `rarity-s`, `tier-splus`) without the shared
component owning the palette. With `coloring="investment"` (level rows — phase, portrait, euphoria,
amplification, arc-tier) the component SHALL colour buttons from the shared
`progressGradient` by their position in `options`, owning the colour itself with no per-call style
hook.

An option's optional `icon` (`{ src: string; alt: string }`) SHALL render as an
`<img class="segmented-icon">` before the option's text, sized by a token-based rule in
`controls.css`; it does not change the option's value, tooltip, or accessible name (an empty
`alt` keeps the name equal to the text).

`fill` selects how the selection is **rendered**, without changing what is selected. With
`fill="exact"` (the default, and the behaviour of every pre-existing call site) only the selected
option renders as active and the unselected rungs carry no colour. With `fill="cumulative"` — for
ladders where each rung is a prerequisite of the next — every option from the first through the
selected option SHALL render as attained, each taking its own position on the gradient so the row
reads as a continuous ramp rather than a single lit pill. Numeric selections are passed as their
string form. Every button SHALL carry `aria-pressed` reflecting whether it renders as attained, so
assistive technology reports the whole attained run in cumulative mode rather than a single
selection.

The N2E cartridge rarity row, R1999 party tier row, AE operator phase row, the R1999 arcanist
portrait / euphoria / amplification rows, the N2E character-card **arc-tier** row, the P5X
**Skills** milestone row, and the ZZZ **Skills** milestone row SHALL use `SegmentedButtons`. The
ZZZ **Core Skill** row SHALL use `SegmentedButtons` with `fill="cumulative"`. Rows of
independently-toggleable booleans — the N2E character-card **awakening** row — SHALL NOT use
`SegmentedButtons`, which models a single selected value; they belong to `ToggleChips`.

#### Scenario: Single-exact selection

- **WHEN** an option is clicked
- **THEN** `onChange` emits its value and it becomes the selected option

#### Scenario: Deselect the active option

- **WHEN** `allowDeselect` is set and the currently-selected option is clicked
- **THEN** `onChange` emits `null` and no option is selected

#### Scenario: Per-option colour modifier

- **WHEN** an option carries `modifier="s"`
- **THEN** the rendered button includes the `rarity-s`-style class hook so the game's compound colour
  rule can match, and the shared component declares no colour for it

#### Scenario: Investment colouring owned by the component

- **WHEN** `coloring="investment"` and an option is the selected one
- **THEN** the component colours that button from `progressGradient` by its position in
  `options`, with no colour value passed in by the host

#### Scenario: Exact fill leaves earlier rungs uncoloured

- **WHEN** `fill` is omitted or `"exact"` and the third of six options is selected
- **THEN** only the third option renders as active and the first two carry no colour

#### Scenario: Cumulative fill renders the attained run as a ramp

- **WHEN** `fill="cumulative"` with `coloring="investment"` and the third of six options is selected
- **THEN** options one through three all render as attained, each coloured by its own position on the
  gradient, and options four through six render unattained

#### Scenario: Pressed state reflects the attained run

- **WHEN** `fill="cumulative"` and the third of six options is selected
- **THEN** the first three buttons carry `aria-pressed="true"` and the remaining three carry
  `aria-pressed="false"`

#### Scenario: Option icon precedes its text

- **WHEN** an option declares `icon={{ src: "/x.webp", alt: "" }}` and `label="Venus"`
- **THEN** its button holds an `<img class="segmented-icon" alt="">` followed by `Venus`, and the button's accessible name is `Venus` (or its `title` when one is given)
