# Spec Delta

## MODIFIED Requirements

### Requirement: Slot-grid card entry

Every multi-slot equipment-tracking game (HSR relics, P5X revelations, SP Implements) SHALL render a clickable slot grid in the card's edit body using the shared `.equip-slot-grid` / `.equip-slot-cell` classes from `card.css`. Each cell represents one equipment slot, renders a set icon when the game has set art or a per-slot glyph fallback otherwise, carries an active state when the slot holds an item (non-null `setId`), and — when clicked — opens the game's unified equipment editor modal anchored to that slot. Single-slot games (N2E cartridge) MAY render a single slot affordance instead of a grid.

#### Scenario: Clicking a slot cell opens the editor anchored to that slot

- **WHEN** the user clicks a slot cell in the card's equipment grid
- **THEN** the game's unified equipment editor modal opens with that slot scrolled into view on the Equip tab

#### Scenario: Equipped cell shows active state

- **WHEN** a slot holds an item with a non-null `setId`
- **THEN** its grid cell renders in the active state (icon or glyph, active styling); an empty slot renders the inactive glyph

#### Scenario: Grid uses shared classes

- **WHEN** a multi-slot game's card equipment grid is inspected
- **THEN** it uses the shared `.equip-slot-grid` and `.equip-slot-cell` classes from `card.css`, with per-game CSS adding only game-specific overrides

### Requirement: Complete Build Preferences tab

Each game's equipment editor SHALL present its entire build-preference surface in a single Build Preferences tab, composed in this order: preferred set control(s) (`Select`s, or a ranked-list `PreferenceChain` where the game ranks whole sets, as SP Implements do), per-slot main-stat `PreferenceChain`s for every variable-main slot, the substat `PreferenceChain`, and a `BuildComments` field. A game whose pieces have no variable main stat or substat omits those chains. No preference control SHALL be scoped to (or hidden behind) the currently viewed equip slot.

#### Scenario: All variable-slot main chains visible together

- **WHEN** the user opens the Build Preferences tab in a multi-slot game
- **THEN** the main-stat preference chains for all variable-main slots are visible at once

#### Scenario: Comments field present in every game

- **WHEN** the Build Preferences tab renders in any game
- **THEN** a `BuildComments` field is present and its value persists with the game's build preferences

#### Scenario: Ranked set list without stat chains

- **WHEN** the SP Implement editor's Build Preferences tab renders
- **THEN** it shows the ranked preferred-sets list followed by the comments field, with no stat chains
