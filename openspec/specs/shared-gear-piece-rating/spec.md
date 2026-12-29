# shared-gear-piece-rating Specification

## Purpose

Tells the player how well each equipped gear piece matches the character's Target Build and which piece to farm first, inside the equipment editor. Covers grading, explanation, farm order, and display.

## Requirements

### Requirement: Per-piece grade

In every game with a gear score, the equipment editor SHALL grade each equipped piece by how well its set, main stat, and substats match the Target Build. The grade SHALL use the gear score's match rules, term weights, and grade scale.

#### Scenario: Everything matches

- **WHEN** a piece has a wanted set, a wanted main stat, and the best substats its slot can have
- **THEN** its grade is S

#### Scenario: Only the main stat matches

- **WHEN** a piece in a variable-main slot has a wanted main stat, a wrong set, and no wanted substat
- **THEN** its grade is C

#### Scenario: Grade follows an edit

- **WHEN** the player changes a piece in the editor
- **THEN** its grade updates without reopening the editor

### Requirement: Only judged criteria count

A criterion the player cannot choose or has no target for SHALL NOT count toward a piece's grade; the remaining criteria SHALL be rescaled to the full range. A piece with no criterion left SHALL show no grade.

#### Scenario: Fixed main stat

- **WHEN** a piece in a fixed-main slot has a wrong set and no wanted substat
- **THEN** its grade is D

#### Scenario: No main stat target

- **WHEN** a slot has no main stat target and its piece matches the target set and substats fully
- **THEN** its grade is S

#### Scenario: Nothing to judge

- **WHEN** the only target is a main stat for another slot
- **THEN** a piece in a fixed-main slot shows no grade

### Requirement: Set places

Each target set SHALL count as matched only up to its piece count, keeping the pieces with the best main stat and substats. Open places SHALL go to the other slots that can hold them: empty slots first, then the weakest pieces, with ties in slot order. A slot with no open place SHALL NOT be judged on its set.

#### Scenario: Spare piece

- **WHEN** the target is a 4-piece set and a 2-piece set, and five pieces of the 4-piece set are equipped with one piece of the 2-piece set
- **THEN** the weakest of the five is marked as wanting the 2-piece set, and the other four match

#### Scenario: Same set in both targets

- **WHEN** a Zenless Zone Zero agent targets one suit as both the 4-piece and the 2-piece, and all six discs are that suit
- **THEN** every disc matches on set

#### Scenario: Free slots

- **WHEN** the only target set is a 4-piece set, four of its pieces are equipped, and two pieces are from other sets
- **THEN** those two pieces are not judged on set

#### Scenario: Slot-bound sets

- **WHEN** a Honkai: Star Rail Sphere has the wrong set
- **THEN** it wants the target planar set, never the relic set

### Requirement: Piece explanation

Each slot in the editor SHALL show, for every judged criterion, whether it is right, partly right, or wrong. A criterion that is not fully right SHALL name what to look for.

#### Scenario: Wrong set

- **WHEN** a piece's set is wrong and one target set is short of pieces
- **THEN** the set line is marked wrong and names that target set

#### Scenario: Several sets open

- **WHEN** a piece's set is wrong and two target sets that fit the slot are short of pieces
- **THEN** the set line names both

#### Scenario: Wrong main stat

- **WHEN** a piece's main stat matches none of the slot's wanted main stats
- **THEN** the main line is marked wrong and names the wanted main stats

#### Scenario: Partly matching main stat

- **WHEN** a piece's main stat earns partial credit
- **THEN** the main line is marked partly right and names the wanted main stats

#### Scenario: Lower rarity cartridge

- **WHEN** a Neverness to Everness character has the target cartridge at a lower rarity
- **THEN** the set line is marked partly right and names the target rarity

### Requirement: Substat explanation

The substat line SHALL show how many wanted substats the piece has out of those its slot can roll, at most four, and list the wanted ones it lacks in target order. When it lacks none but does not earn full credit, the line SHALL name the substats that would add partial credit.

#### Scenario: Missing substats

- **WHEN** four substats are wanted, all can roll on the slot, and the piece has one
- **THEN** the line reads one of four and lists the other three in target order

#### Scenario: Main stat is also a wanted substat

- **WHEN** a piece's main stat is one of four wanted substats and cannot also roll as a substat
- **THEN** the line counts out of three and does not list that stat as missing

#### Scenario: Only partial credit left

- **WHEN** `ATK%` is the only wanted substat, the piece has it, and flat `ATK` would earn partial credit
- **THEN** the line is marked partly right and names `ATK`

### Requirement: No conflicting main and substat advice

In a game where a main stat cannot repeat as a substat, a slot that lacks its only wanted main stat SHALL NOT also list that stat as a missing substat or count it in the total. If that leaves no substat to look for, the line SHALL be marked right, or omitted when it has nothing to count.

#### Scenario: Wanted main stat is also a wanted substat

- **WHEN** a slot's only wanted main stat is `CRIT Rate`, its piece has another main stat, and `CRIT Rate` is one of four wanted substats the piece lacks
- **THEN** the main line names `CRIT Rate`, and the substat line counts out of three and does not list it

#### Scenario: Several wanted main stats

- **WHEN** a slot wants either of two main stats that are also wanted substats, and its piece has neither
- **THEN** the substat line lists both, because either can still roll as a substat

### Requirement: Farm order

In games with more than one gear slot, the editor SHALL mark the two slots whose ideal replacement would raise the gear score most, as first and second. A slot that would not raise it SHALL NOT be marked. Ties SHALL go by slot order.

#### Scenario: Empty slot

- **WHEN** one slot is empty, wants a target set, and every other slot is filled with a matching main stat
- **THEN** the empty slot is marked first

#### Scenario: One piece left

- **WHEN** only one slot can still raise the gear score
- **THEN** it is marked first and no slot is marked second

#### Scenario: Nothing to improve

- **WHEN** every slot matches fully
- **THEN** no slot is marked

#### Scenario: Single-slot game

- **WHEN** the Neverness to Everness cartridge editor is open
- **THEN** it shows the cartridge's grade and explanation and no farm order

### Requirement: Gear strip

In games with more than one gear slot, the Equip tab SHALL show a strip above the slots with each slot's name, its grade or that it is empty, and its farm mark. The strip SHALL stay visible while the slots scroll and SHALL say that grades show how well each piece matches the target.

#### Scenario: Opened at a slot

- **WHEN** the player opens the editor from a slot on the card
- **THEN** that slot is scrolled into view and the strip is visible

#### Scenario: Jump to a slot

- **WHEN** the player activates a slot in the strip by touch, mouse, or keyboard
- **THEN** that slot scrolls into view and receives focus

#### Scenario: Grouped slots

- **WHEN** the strip renders for Honkai: Star Rail or Persona 5: The Phantom X
- **THEN** slots that draw from separate target sets appear in separate labelled groups

#### Scenario: Not colour alone

- **WHEN** a screen reader reads a slot in the strip
- **THEN** it announces the slot name, the grade or that it is empty, and any farm mark

#### Scenario: Build Preferences tab

- **WHEN** the player switches to the Build Preferences tab
- **THEN** the strip is not shown

### Requirement: No target set

When a character has no gear target, the Equip tab SHALL show no grades, explanations, or farm marks, and SHALL tell the player to set a target in Build Preferences.

#### Scenario: No target

- **WHEN** the editor opens for a character with gear and no gear target
- **THEN** the Equip tab shows the prompt and no grade

#### Scenario: Target added

- **WHEN** the player sets a target and returns to the Equip tab
- **THEN** the grades are shown
