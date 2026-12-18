# sp-implement-tracking Specification

## Purpose

Per-Character Implement tracking for Silver Palace: the equipped set in each of the four slots, the ordered preferred-sets list and comments, Set Fill, the Implement editor, the Implement match badge, and the card's set digest line and Implements group.

## Requirements

### Requirement: Equipped Implement sets

The system SHALL track the equipped Implement of each Character as one set id (or `null`) per slot, `head`, `neck`, `secondary`, and `accessory`, as fields on the tracked character row, never as independently tracked items. Only the set SHALL be stored: no rarity, level, Improve step, or stat. Every slot SHALL default to `null` on add, and a row without Implement values SHALL load with all four slots `null`.

#### Scenario: Set equipped in one slot

- **WHEN** user selects a set on the Neck slot card
- **THEN** the Neck slot holds that set id in local state immediately, the other slots are unchanged, and the change is queued for DB write via debounced save

#### Scenario: Slot cleared

- **WHEN** user selects "None" on a slot card's set picker
- **THEN** that slot is set to `null` and the other slots are unchanged

#### Scenario: Row without Implement columns

- **WHEN** a tracked character row with no Implement values is loaded
- **THEN** all four slots are `null`, the preferred-sets list is empty, and the comments are empty

#### Scenario: Stale set id

- **WHEN** a slot holds a set id the catalog no longer lists
- **THEN** the id is kept, the slot counts as filled, and the card and editor display the raw id instead of a blank

### Requirement: Complete set

A Character SHALL have a **complete set** when all four slots hold the same set id; that id is its complete set. Otherwise it has none. The set bonus requires all four pieces, so no partial count SHALL be treated as an active bonus.

#### Scenario: Four of one set

- **WHEN** all four slots hold `embers-and-flame`
- **THEN** the Character's complete set is `embers-and-flame`

#### Scenario: Mixed or partial

- **WHEN** three slots hold `embers-and-flame` and one holds another set or is empty
- **THEN** the Character has no complete set

### Requirement: Preferred Implement sets

The system SHALL track an ordered list of preferred Implement sets per Character: catalog set ids, highest priority first, with no duplicates, defaulting to an empty array on add. It SHALL be persisted as one ordered array column via the field-update path, never as preference rows, and edited as a ranked list. The options SHALL be every catalog set, alphabetical by name.

#### Scenario: Preference added

- **WHEN** user adds a set to the preferred list
- **THEN** its id is appended and the list is queued for DB write

#### Scenario: Preference reordered or removed

- **WHEN** user moves a preferred set up or down, or removes it
- **THEN** the stored list reflects the new ranking and is queued for DB write

#### Scenario: Duplicate rejected

- **WHEN** a set already in the list would be added again
- **THEN** the stored list holds that id once

### Requirement: Implement comments

The system SHALL track free-text Implement comments per Character, defaulting to empty, persisted as one column via the field-update path and edited with the shared build-comments field on the Build Preferences tab.

#### Scenario: Comment saved

- **WHEN** user types a comment
- **THEN** it is updated optimistically and queued for DB write

### Requirement: Set Fill

The editor's Equip tab SHALL offer **Set Fill**: one button per preferred set, in preference order, labelled with the set's name and `×4`, shown only when the preferred list is non-empty. Activating one SHALL set all four slots to that set id as a single update and a single queued write, replacing whatever the slots held, without confirmation.

#### Scenario: Fill empty slots

- **WHEN** all four slots are empty and user activates the Set Fill button for `embers-and-flame`
- **THEN** all four slots hold `embers-and-flame`, and one write is queued

#### Scenario: Overwrite mixed slots

- **WHEN** the slots hold a mix of sets and user activates a Set Fill button
- **THEN** all four slots hold the chosen set, and the previous values are replaced

#### Scenario: Already complete

- **WHEN** the Character's complete set already equals the chosen set
- **THEN** the button is disabled and no write is queued

#### Scenario: No preferences

- **WHEN** the preferred list is empty
- **THEN** the Equip tab shows no Set Fill buttons

#### Scenario: Stale preferred id

- **WHEN** a preferred id is not in the catalog
- **THEN** no Set Fill button is offered for it

### Requirement: Implement editor modal

The system SHALL provide one Implement editor per Character composed over the shared Equipment Editor Shell, titled with the Character's name, with an Equip tab and a Build Preferences tab. The Equip tab SHALL render the Set Fill row, then four slot cards in slot order, each headed by the slot label. The Build Preferences tab SHALL render the ranked preferred-sets list followed by the comments field.

#### Scenario: Opened from a slot cell

- **WHEN** user clicks the Accessory cell in the card's slot grid
- **THEN** the editor opens on the Equip tab with the Accessory slot card scrolled into view

#### Scenario: Footer

- **WHEN** the editor's footer renders
- **THEN** it holds only the "Done" action

### Requirement: Implement slot picker

Each slot card SHALL hold a set picker offering "None" first, then every catalog set, alphabetical by name, each labelled `{set name} · {piece name for this slot}`.

#### Scenario: Picker labels name the piece

- **WHEN** the Head slot card's picker lists `Embers and Flame`
- **THEN** the option is labelled with the set name and that set's Head piece name

#### Scenario: Stale equipped id stays visible

- **WHEN** a slot holds a set id the catalog no longer lists
- **THEN** that id is appended to the slot's picker options so the selection still displays and can be changed

### Requirement: Implement match badge

The card SHALL render the shared `.pref-match-badge` reporting the Implements against the preferred list, coloured on the shared rust-to-teal progress scale. With a complete set in the list at index k, it SHALL show `#{k+1}` (first choice full, lower ranks stepped toward rust). With a complete set not in the list, `Off-build` in rust. With no complete set, `{n}/4` where n is the most slots any single preferred set fills, coloured by n. The badge SHALL NOT render when the preferred list is empty.

#### Scenario: Complete first choice

- **WHEN** the complete set equals preferred index 0
- **THEN** the badge shows `#1` in the full (teal) colour

#### Scenario: Complete lower choice

- **WHEN** the complete set equals preferred index 1 of a three-entry list
- **THEN** the badge shows `#2`, stepped toward rust

#### Scenario: Complete but not preferred

- **WHEN** the complete set is absent from a non-empty preferred list
- **THEN** the badge shows `Off-build` in the rust colour

#### Scenario: Partial progress

- **WHEN** there is no complete set, preferred set A fills two slots and preferred set B fills one
- **THEN** the badge shows `2/4`

#### Scenario: No preferences

- **WHEN** the preferred list is empty
- **THEN** no Implement match badge is rendered

### Requirement: Implement digest line

The collapsed card SHALL show a second summary line, below the Motive line, always rendered so collapsed heights stay uniform. It SHALL list the equipped sets grouped by id as `{shortName} ×{count}`, ordered by count descending then short name, followed by the Implement match badge; or a dimmed dash, with the badge, when no slot is filled. A stale id SHALL be shown as the raw id.

#### Scenario: Complete set

- **WHEN** all four slots hold one set with short name `Embers`
- **THEN** the line reads `Embers ×4`

#### Scenario: Mixed sets

- **WHEN** two slots hold set A (`Spoon`), one holds set B (`Grime`), and one is empty
- **THEN** the line reads `Spoon ×2 · Grime ×1`

#### Scenario: Nothing equipped

- **WHEN** all four slots are empty
- **THEN** the line renders a dimmed dash

### Requirement: Implements card group

The expanded card SHALL render a labelled **Implements** group after the Preferred Motives section, in the shell's edit body. It SHALL contain the four-cell slot grid in slot order (set icon and active state when the slot is filled, the slot glyph otherwise; the cell title names the slot and, when filled, the set) and, when any preferred set or comment is set, a read-only Target Build readout: one set badge per preferred set in order, then the comments.

#### Scenario: Grid state

- **WHEN** Head and Neck are filled and the other slots are empty
- **THEN** the first two cells are active with set icons and the last two show their glyphs inactive

#### Scenario: Readout shown

- **WHEN** the preferred list holds two sets
- **THEN** the Target Build readout shows their badges in preference order

#### Scenario: Readout hidden

- **WHEN** the preferred list and the comments are both empty
- **THEN** no Target Build readout renders
