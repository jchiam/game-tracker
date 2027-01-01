# Spec Delta

## ADDED Requirements

### Requirement: Preferred Arcs list

The system SHALL track an ordered list of preferred Arcs per character: Arc catalog ids, first choice first, with no duplicates and no comparison operators, empty on add. Changes SHALL show immediately and persist through the debounced save queue. The list SHALL be edited as a ranked list in a **Preferred Arcs** section directly after the Arc section. Arc tier SHALL NOT affect it.

#### Scenario: Default on add

- **WHEN** a character is added to the roster
- **THEN** its preferred Arcs list is empty

#### Scenario: Ranking Arcs

- **WHEN** user adds, reorders, or removes a preferred Arc
- **THEN** the list updates immediately in the new order and is queued for DB write

#### Scenario: Ranking survives a reload

- **WHEN** user ranks two Arcs and reloads the roster after the save completes
- **THEN** the same two Arcs are listed in the same order

#### Scenario: Duplicates removed

- **WHEN** an update contains the same Arc twice
- **THEN** only its first, higher-ranked occurrence is kept

### Requirement: Arc choices limited to the character's Arc type

The Arc picker and the Preferred Arcs list SHALL offer only Arcs whose type equals the character's Arc type. An equipped Arc of another type SHALL also be offered by the picker, so it stays visible and can be changed, but SHALL NOT be offered by the Preferred Arcs list.

#### Scenario: Off-type Arcs not offered

- **WHEN** the edit body renders for a character of Arc type Gas
- **THEN** the picker and the Preferred Arcs list offer Gas Arcs and no others

#### Scenario: Off-type Arc already equipped

- **WHEN** a Gas character has a Solid Arc equipped
- **THEN** the picker shows that Arc as selected, and the Preferred Arcs list does not offer it

### Requirement: Arc match badge

When a character has an Arc equipped and at least one preferred Arc, the collapsed card SHALL show a match badge beside the Arc's name: `#n` for the Arc's rank in the list, or `Off-build` when it is not listed. Otherwise no badge SHALL be shown.

#### Scenario: Second choice equipped

- **WHEN** the equipped Arc is second in the preferred list
- **THEN** the badge reads `#2`

#### Scenario: Unlisted Arc equipped

- **WHEN** the equipped Arc is not in a non-empty preferred list
- **THEN** the badge reads `Off-build`

#### Scenario: Nothing to compare

- **WHEN** no Arc is equipped, or the preferred list is empty
- **THEN** no badge is shown

## MODIFIED Requirements

### Requirement: N2E card collapsed summary composition

The N2E character card's collapsed summary (`.game-card-static-summary`) SHALL contain exactly three child blocks: a stat chips row, an Arc line, and a cartridge line, in that order. Both lines SHALL always render. No editing affordances (buttons, clickable slots) SHALL appear in the collapsed summary. The header `ScoreBadge` SHALL be the only cartridge-score display (completion has its own header readout, see `shared-completion-percent`) — the summary SHALL NOT include a cartridge-score chip.

#### Scenario: Stat chips row displays investment progress

- **WHEN** the card is in collapsed (non-editing) state
- **THEN** `.game-card-static-stats` renders `Lv {level}` and `A {awakeningCount}/6` chips colored by `getProgressStyle`, and no `Cart {score}%` chip is present

#### Scenario: Equipment one-liner shows arc and cartridge digest

- **WHEN** the card is in collapsed state and an Arc and a cartridge are equipped
- **THEN** the first `.game-card-static-line` shows the Arc name (teal) and the second shows cartridge name + rarity + Lv (teal)

#### Scenario: No equipment shows dash placeholder

- **WHEN** the card is in collapsed state and the Arc or the cartridge is not equipped
- **THEN** that item's `.game-card-static-line` shows `—` with the `.no-equip` class, and the other line is unaffected

### Requirement: N2E summary height budget

The N2E card's summary height SHALL be the measured height of its content, not a fixed budget. Every collapsed N2E card SHALL show the same rows, so heights differ only when the chip row wraps or by the match badge's border (about 1px).

#### Scenario: Collapsed height is uniform

- **WHEN** N2E cards are rendered in the roster grid
- **THEN** all collapsed cards show the same rows, at the same height to within about 1px, regardless of whether an Arc, a cartridge, Arc preferences, or cartridge preferences exist

### Requirement: Abilities section placement

The character card edit body SHALL render an **Abilities** section holding the Abilities Maxed
toggle, positioned after the Awakening section and before the Arc section. The Abilities section
SHALL NOT render inside the Console group.

#### Scenario: Abilities renders between Awakening and Arc

- **WHEN** the card is expanded (editing state)
- **THEN** the edit body sections appear in the order Level, Awakening, Abilities, Arc, Preferred Arcs, Console

#### Scenario: Abilities is not part of Console

- **WHEN** the Console group renders
- **THEN** it contains no Abilities toggle

### Requirement: N2E card edit controls use shared primitives

The N2E character card's edit body SHALL use the shared input primitives: `LevelSlider` for the character level (1–90) and arc level (1–80) controls, and `Select` for the arc picker — not raw `<input type="range">` or `<select>` elements.

#### Scenario: Level controls are LevelSliders

- **WHEN** the N2E card's edit body renders the character and arc level controls
- **THEN** both are `LevelSlider` components carrying the shared investment gradient fill

#### Scenario: Arc picker is the shared Select

- **WHEN** the N2E card's edit body renders the arc picker
- **THEN** it is the shared `Select` component listing the Arcs offered to that character plus a "No Arc" option

### Requirement: N2E Console group

The character card edit body SHALL render a labeled **Console** group — the N2E housing that
comprises the equipped cartridge and the character's modules — as a single container positioned
directly **after** the Preferred Arcs section. The Console group SHALL carry a visible "Console" heading and
visually enclose its sub-sections, which SHALL appear in this order:

1. **Cartridge** — the clickable cartridge slot (opens `CartridgeEditorModal`).
2. **Modules** — the Modules Configured toggle.
3. **Target Build** — the read-only cartridge-preference readout, shown only when preferences exist.

The Console container SHALL be the shared, visually neutral **section-group** primitive
(`.card-section-group` + `.card-section-group-header` in `card.css`; see `shared-card-base`) with
its heading set to "Console" — not a game-local wrapper and not accent-tinted. Modules SHALL NOT
render as a standalone section outside the Console group.

#### Scenario: Console group renders after Arc

- **WHEN** the card is expanded (editing state)
- **THEN** a Console group with a "Console" heading renders immediately after the Preferred Arcs section, which follows the Arc section

#### Scenario: Sub-section order within Console

- **WHEN** the Console group renders
- **THEN** its sub-sections appear in the order Cartridge, Modules, Target Build

#### Scenario: Modules lives only inside Console

- **WHEN** the card edit body renders
- **THEN** the Modules toggle appears inside the Console group and nowhere else in the edit body

#### Scenario: Target Build inside Console is conditional

- **WHEN** the character has no cartridge preference set
- **THEN** the Console group renders Cartridge and Modules but omits the Target Build sub-section
