# shared-compact-roster Specification

## Purpose

Gives roster-modality game pages a phone-width roster layout: a dense grid of read-only tiles showing each tracked entity's level and next grindable ladder, with the full roster card opened in a sheet for quick updates.

## Requirements

### Requirement: Compact layout at phone width

Every roster-modality game page SHALL render its Roster view as the compact layout when the viewport is 640px wide or narrower, and as the full card grid when it is wider. The layout SHALL follow the viewport alone, with no stored preference. Collection-modality trackers SHALL keep the full card grid at every width.

#### Scenario: Phone width shows tiles

- **WHEN** a roster-modality game page's Roster view is shown in a 390px-wide viewport
- **THEN** the roster renders as tiles and no full roster card is in the grid

#### Scenario: Wider viewport shows cards

- **WHEN** the same page is shown in a 1024px-wide viewport
- **THEN** the roster renders as full roster cards, exactly as before this change

#### Scenario: Resizing switches layout

- **WHEN** the viewport is resized from 1024px to 390px wide
- **THEN** the grid switches from cards to tiles without a reload, and the roster's search, filters, sort, and order are unchanged

#### Scenario: Collection tracker unaffected

- **WHEN** the Digimon Virtual Pets page is shown in a 390px-wide viewport
- **THEN** it renders its full product cards

### Requirement: Tile grid density

The compact layout SHALL arrange tiles in three equal columns. The roster controls (search, sort, add, filters) and the Grind Brief SHALL remain above the tiles and behave as in the full layout.

#### Scenario: Three tiles per row

- **WHEN** nine entities are tracked and the compact layout is shown
- **THEN** the tiles form three rows of three

### Requirement: Tile content

A tile SHALL show the entity's portrait, its name, its level, its completion percentage, its glance ladder, and the anodized temper edge in the same completion colour as its card. A game that scores equipment SHALL show that score's grade on the tile, visibly labelled `Gear` and named as the gear grade in the tile's accessible name. A tile SHALL NOT show badges, summary lines, or a favorite, remove, or edit control.

#### Scenario: Scored game tile

- **WHEN** an HSR character at level 80 with open traces and a relic score of grade B is shown as a tile
- **THEN** the tile shows its portrait, name, `Lv80`, its completion percentage, the traces ladder, `Gear B`, and the temper edge

#### Scenario: Accessible name separates the two ratings

- **WHEN** a tile shows completion 74% and gear grade B
- **THEN** its accessible name includes "74% complete" and "gear grade B"

#### Scenario: Narrowest tile

- **WHEN** a scored tile is shown at the narrowest supported phone width
- **THEN** `Gear` and the grade letter are both fully visible

#### Scenario: Unscored game tile

- **WHEN** an R1999 arcanist is shown as a tile
- **THEN** the tile shows its completion percentage and the temper edge, and no score grade

#### Scenario: Edge matches the percentage

- **WHEN** any tile is rendered
- **THEN** its edge and its completion percentage have the same colour

#### Scenario: No controls on the tile

- **WHEN** any tile is rendered
- **THEN** it contains no favorite, remove, or edit control and no badge

### Requirement: Glance ladder is the first open ladder

Each roster-modality game SHALL declare a glance order: an ordered list of its Gap Rules. A tile's glance ladder SHALL be the first rule in that order whose gap is open for the entity. Rules that do not apply to the entity SHALL be skipped. The ladder SHALL be shown with the same label, value, and gate-item icon its gap chip shows in the Grind Brief.

#### Scenario: First open ladder shown

- **WHEN** a P5X thief has skills maxed and Mindscape open
- **THEN** its tile shows the Mindscape ladder

#### Scenario: Earlier ladder takes precedence

- **WHEN** a P5X thief has skills open and Mindscape open
- **THEN** its tile shows the skills ladder

#### Scenario: Inapplicable rule skipped

- **WHEN** a P5X thief without a Mindscape Core has skills and Mindscape maxed, all five revelation cards equipped, and an open revelation score gap
- **THEN** its tile shows the revelations ladder

#### Scenario: Gated ladder carries its gate icon

- **WHEN** a ZZZ agent's skills ladder is pass-gated
- **THEN** its tile shows the skills ladder with the Hamster Cage Pass icon

### Requirement: Built marker when every ladder is closed

A tile SHALL show `Built ✓` only when the entity has no open gap at all. When no rule in its glance order is open but another gap is, the tile SHALL show the first open gap in rule order, with the same label its Priority chip shows.

#### Scenario: All ladders closed

- **WHEN** an HSR character has traces attained and six relics at or above the pass grade, level 80, and a level 80 Light Cone
- **THEN** its tile shows `Built ✓`

#### Scenario: Ladders closed but equipment missing

- **WHEN** the same character has no Light Cone
- **THEN** its tile shows `No Light Cone`, not `Built ✓`

#### Scenario: Ladders closed but level low

- **WHEN** an N2E character at level 1 has every ladder in its glance order closed
- **THEN** its tile shows its level gap, not `Built ✓`

### Requirement: Glance orders hold only grindable ladders

A glance order SHALL contain only Gap Rules for ranks raised by grinding. Level, equipment-presence gaps, and equipment level gaps SHALL NOT be in it (a tile shows them only as the fallback when every ladder in the order is closed), and dupe-gated ranks have no Gap Rule to include.

#### Scenario: Equipment presence never shown

- **WHEN** a CZN combatant has no Partner, potential attained, and an open fragments ladder
- **THEN** its tile shows the fragments ladder, not "No Partner"

### Requirement: Glance order per game

The glance orders SHALL be:

- HSR: traces, relic slots, relics
- ZZZ: skills, core skill, disc slots, discs
- R1999: resonance, euphoria
- P5X: skills, Mindscape, Mindscape Core, revelation card slots, revelations
- AE: skills
- N2E: abilities, modules, cartridge score
- CZN: potential, fragment slots, fragments
- SP: Methods, implements, implement set

#### Scenario: R1999 shows resonance before euphoria

- **WHEN** an R1999 arcanist with euphoria has resonance below its target and euphoria open
- **THEN** its tile shows the resonance ladder

#### Scenario: SP shows slots before set

- **WHEN** an SP character has Methods at Lv 10 and three of four Implement slots filled
- **THEN** its tile shows the implements ladder

#### Scenario: N2E shows abilities before modules

- **WHEN** an N2E character has abilities not maxed and modules not configured
- **THEN** its tile shows the abilities ladder

#### Scenario: SP shows Methods before Implements

- **WHEN** an SP character has Methods below Lv 10 and three of four Implement slots filled
- **THEN** its tile shows the Methods ladder, labelled "Methods gated" and without an icon when they are gated

### Requirement: Tile opens the card sheet

Activating a tile SHALL open the card sheet for that entity. Activating a tile SHALL NOT change any tracked entity, favorite, or party. Tiles SHALL be reachable and activatable by keyboard.

#### Scenario: Tap opens the sheet

- **WHEN** the user taps a tile
- **THEN** the card sheet opens for that entity and no save is queued

#### Scenario: Keyboard activation

- **WHEN** a tile has keyboard focus and the user presses Enter
- **THEN** the card sheet opens for that entity

### Requirement: Card sheet holds the full card in edit mode

The card sheet SHALL show the entity's full roster card, the same card the wider layout renders, already in edit mode. Every edit, equipment editor, favorite, and remove action the card offers SHALL work in the sheet and SHALL save as it does in the grid. At most one card sheet SHALL be open. In the sheet, the card's remove control SHALL sit at the end of the card's edit body as a labeled, full-width control. It SHALL NOT appear in the card header beside the sheet's close control.

#### Scenario: Sheet opens in edit mode

- **WHEN** the card sheet opens
- **THEN** the card's edit controls are visible without further input

#### Scenario: Quick level update

- **WHEN** the user raises the level in the sheet and closes it
- **THEN** the tile shows the new level and the change is saved

#### Scenario: Equipment editor from the sheet

- **WHEN** the user opens an equipment editor from the card in the sheet
- **THEN** the editor opens above the sheet, and closing it returns to the sheet

#### Scenario: Remove from the sheet

- **WHEN** the user removes the entity from the card in the sheet
- **THEN** the sheet closes and the entity's tile leaves the grid

#### Scenario: Remove sits away from the sheet's close control

- **WHEN** the card sheet is open
- **THEN** the card header shows no remove control, and the card's remove control reads "Remove {name}" after the last edit section

#### Scenario: Grid card keeps its header remove

- **WHEN** a card is shown in the grid rather than the sheet
- **THEN** its remove control is the header ✕, and no remove control appears in its edit body

### Requirement: Card sheet dismissal

The card sheet SHALL close from a visible close control, a tap on the backdrop, or the Escape key. Collapsing the card's own edit mode SHALL also close the sheet. Focus SHALL return to the tile that opened the sheet, if that tile is still in the grid.

#### Scenario: Escape closes the sheet

- **WHEN** the card sheet is open and the user presses Escape
- **THEN** the sheet closes and focus returns to the entity's tile

#### Scenario: Edit toggle closes the sheet

- **WHEN** the user activates the card's done-editing toggle inside the sheet
- **THEN** the sheet closes

### Requirement: Tiles follow projection stability

Tiles SHALL obey roster projection stability exactly as cards do: an edit made in the sheet SHALL NOT evict or reorder that entity's tile until a release point. A held tile SHALL be dimmed. Its ghost tag SHALL appear on the card in the sheet, not on the tile.

#### Scenario: Edit in sheet keeps tile in place

- **WHEN** the roster is sorted by level and the user raises an entity's level in the open sheet
- **THEN** the entity's tile keeps its grid position while the sheet is open

#### Scenario: Held tile is dimmed

- **WHEN** an edit in the sheet makes the entity no longer match an active filter
- **THEN** its tile is dimmed and the card in the sheet shows the ghost tag

### Requirement: Card sheet portrait framing

In the card sheet, the card header's height SHALL scale with its width at a fixed 4:3 ratio, so the header shows the top three quarters of the square portrait at every phone width. The sheet SHALL NOT use a fixed header height. The full card grid's header SHALL keep its existing height. The rule SHALL be the same for every roster-modality game, with no per-game or per-character framing.

#### Scenario: Header follows the sheet width

- **WHEN** the card sheet is open in a 400px-wide viewport
- **THEN** the card header is three quarters as tall as it is wide (about 300px)

#### Scenario: Same framing at another width

- **WHEN** the card sheet is open in a 360px-wide viewport
- **THEN** the card header is three quarters as tall as it is wide (about 270px)

#### Scenario: Face stays in frame for a close-up portrait

- **WHEN** the card sheet opens for a Honkai: Star Rail character whose portrait is a close-up with the eyes near the middle
- **THEN** the header shows the character's eyes and mouth, not only the hair and forehead

#### Scenario: Grid card unchanged

- **WHEN** a roster card is shown in the full card grid rather than the sheet
- **THEN** its header keeps the grid card's height
