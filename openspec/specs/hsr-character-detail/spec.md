## Purpose

Honkai: Star Rail per-character tracked fields. Covers level, traces, 6 relic slots, build preference chains (main stat and sub-stat priority), and the stat preference chain structure shared with other games.

## Requirements

### Requirement: Character level field

The system SHALL track a character's level as an integer in the range 1–80, defaulting to 1 on add. Updates SHALL be clamped to this range before persisting.

#### Scenario: Level updated within range

- **WHEN** user sets a character's level to a value between 1 and 80 inclusive
- **THEN** level is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Level clamped below minimum

- **WHEN** user sets a character's level below 1
- **THEN** level is clamped to 1 before update

#### Scenario: Level clamped above maximum

- **WHEN** user sets a character's level above 80
- **THEN** level is clamped to 80 before update

### Requirement: Traces attained toggle

The system SHALL track whether a character's traces (skill upgrades) have been fully attained as a boolean, defaulting to false on add.

#### Scenario: Traces toggled on

- **WHEN** user toggles traces to true
- **THEN** `tracesAttained` is set to true in local state and queued for DB write

#### Scenario: Traces toggled off

- **WHEN** user toggles traces to false
- **THEN** `tracesAttained` is set to false in local state and queued for DB write

### Requirement: Six relic slots

The system SHALL track one equipped relic per slot across six named slots: head, hands, body, feet, sphere, rope. Each slot defaults to null (empty) on character add. A slot save SHALL persist through the shared `upsertEquipmentSlot` helper — one atomic `upsert_equipment_slot` RPC that upserts the relic row and replaces its substat rows.

#### Scenario: Relic saved to slot

- **WHEN** user saves relic data to a slot
- **THEN** slot is updated optimistically in local state and a debounced single-RPC upsert (relic row + replaced substats) is queued for that slot

#### Scenario: Relic cleared from slot

- **WHEN** user removes the relic from a slot
- **THEN** slot is set to an empty relic (`{ setId: null, mainStat: null, subStats: [] }`) in local state and a debounced delete is queued

#### Scenario: Relic structure

- **WHEN** a relic is equipped in any slot
- **THEN** it contains: `setId` (string or null), `mainStat` (string or null), `subStats` (array of stat-type id strings — no per-substat value)

### Requirement: Build preferences — main stat chains

The system SHALL track ordered stat preference chains for the four variable main-stat slots: body, feet, sphere, rope. Head and hands have fixed main stats and SHALL NOT have preference chains.

#### Scenario: Main stat preference saved

- **WHEN** user saves build preferences with main stat chains for body, feet, sphere, or rope
- **THEN** each chain is an ordered array of `StatPreference` entries persisted atomically through the shared `savePreferenceRows` RPC (see shared-save-behaviour spec)

#### Scenario: Empty main stat chain

- **WHEN** no preferences are set for a variable slot
- **THEN** the chain is an empty array; the slot scores 0 for main stat match in relic scoring

### Requirement: Build preferences — sub-stat chain

The system SHALL track an ordered sub-stat preference chain shared across all relic slots for a character.

#### Scenario: Sub-stat preferences saved

- **WHEN** user saves a sub-stat preference chain
- **THEN** chain is an ordered array of `StatPreference` entries persisted alongside main stat chains

#### Scenario: Empty sub-stat chain

- **WHEN** no sub-stat preferences are set
- **THEN** sub-stat score is 0 for all slots in relic scoring

### Requirement: Build preferences — comments

The system SHALL support an optional free-text comments field on build preferences.

#### Scenario: Comments saved

- **WHEN** user enters comments in the build preferences editor
- **THEN** comments string is persisted with the preference rows

#### Scenario: No comments

- **WHEN** no comments are entered
- **THEN** comments field is undefined or absent

### Requirement: Stat preference chain structure

The system SHALL represent each entry in a stat preference chain as a `StatPreference` with three fields: `stat` (string), `operator` (string or null), and `orderIndex` (integer).

#### Scenario: Chain ordering

- **WHEN** multiple preferences exist in a chain
- **THEN** entries are ordered by `orderIndex` ascending, with lower index = higher priority

### Requirement: HSR roster sort by score

The system SHALL support sorting the HSR roster by calculated build score (descending) in addition to the standard alphabetical sort. The build score is the blended relic + Light Cone score defined in hsr-build-scoring.

#### Scenario: Sort by score selected

- **WHEN** user selects score sort
- **THEN** roster is ordered by the blended build score descending, with favorited-first still applied as the primary sort key

#### Scenario: Sort by alpha selected

- **WHEN** user selects alphabetical sort
- **THEN** standard favorited-first + alpha sort from the shared-roster spec is applied with no score comparator

### Requirement: Character card collapse presentation

The HSR character card SHALL use the canonical collapse mechanism (see `shared-card-collapse`): a read-only static summary shown by default and an edit body shown when the card body has `.is-editing`, toggled by an edit button in the card-image overlay. The collapsed summary SHALL present exactly a compact, fixed set of investment chips and SHALL NOT show editing controls (sliders, the relic grid, or the Target Build display); those SHALL live in the edit body.

#### Scenario: Default state shows the read-only summary

- **WHEN** an HSR character card is rendered and not being edited
- **THEN** the collapsed summary is visible with the investment chips, and the level slider, traces checkbox, relic grid, and Target Build display are in the edit body (collapsed, `max-height: 0`)

#### Scenario: Edit toggle reveals the editing controls

- **WHEN** the user activates the card's edit toggle
- **THEN** `.is-editing` is applied to the card body, the summary collapses, and the edit body expands to reveal the level slider, traces checkbox, relic grid, and Target Build display

### Requirement: Collapsed summary composition

The collapsed summary SHALL contain four gradient-colored stat chips in this order, colored via the shared investment gradient (`getProgressStyle`): a level chip `Lv {level}` (gradient over 1–80), an Eidolon chip `E{rank}` (gradient over 0–6, shown at every rank including `E0`), a traces indicator chip showing attained/not (gradient: attained = complete/teal, not = uninvested/rust), and a relic slot-fill chip `Relics {n}/6` where `n` is the count of slots holding a relic with a non-null `setId` (gradient over 0–6). The score badge SHALL remain in the card-image overlay with its existing tier logic and SHALL NOT move into the summary; it displays the blended build score defined in hsr-build-scoring.

#### Scenario: Eidolon chip reflects the rank

- **WHEN** a character is at Eidolon rank 2
- **THEN** the summary shows an `E2` chip directly after the level chip, whose color is the gradient value for 2 out of 6

#### Scenario: Relic slot-fill count reflects equipped slots

- **WHEN** a character has relics with a non-null `setId` in 4 of the 6 slots
- **THEN** the summary shows a `Relics 4/6` chip whose color is the gradient value for 4 out of 6

#### Scenario: Traces indicator reflects attainment

- **WHEN** a character's `tracesAttained` is true
- **THEN** the traces chip renders in the complete (teal) end of the gradient; when false, it renders in the uninvested (rust) end

#### Scenario: Score badge stays in the overlay

- **WHEN** a character has build or Light Cone preferences and a calculated build score
- **THEN** the score badge renders in the card-image overlay (not in the body summary), showing the blended build score

### Requirement: Collapsed summary gear one-liner

The HSR character card's collapsed summary SHALL include a dedicated relic `.game-card-static-line` — the second of the card's two summary lines, after the Light Cone line — displaying equipped relic set names with piece counts, providing a gear-at-a-glance digest consistent with R1999 and N2E cards. Set names SHALL use abbreviated short names from `RELIC_SHORT_NAMES`, falling back to full names for unmapped sets. The relic line SHALL always render, so every HSR card shows exactly two summary lines and collapsed card heights stay uniform across the roster grid.

#### Scenario: Relic sets displayed with abbreviated names

- **WHEN** the card is in collapsed state and one or more relic slots have a `setId`
- **THEN** the relic static line renders each set using its short display name (from `RELIC_SHORT_NAMES` mapping) followed by piece count, falling back to the full name if no short name is mapped

#### Scenario: Multiple sets displayed

- **WHEN** a character has relics from 2+ different sets
- **THEN** all sets are shown in descending count order (e.g. "Firesmith 4 · Streetwise 2"), separated by `·`, colored teal

#### Scenario: No relics equipped shows dash

- **WHEN** the card is in collapsed state and no relic slots have a `setId`
- **THEN** the relic static line still renders, showing `—` with the `.no-equip` class, colored rust — regardless of whether a Light Cone is equipped on the line above

#### Scenario: Relic line truncates independently

- **WHEN** the combined set text exceeds a single line width
- **THEN** the relic line truncates with ellipsis (`text-overflow: ellipsis`, `white-space: nowrap`) without stealing width from or being truncated by the Light Cone line

#### Scenario: Uniform two-line summary height

- **WHEN** any HSR cards render in collapsed state, with any mix of equipped/unequipped cones and relics
- **THEN** every card's collapsed summary contains exactly two `.game-card-static-line` rows (each showing content or its `—` empty state), keeping collapsed card heights uniform

### Requirement: Build preferences — set preferences

The system SHALL track a preferred relic set and a preferred planar set on a character's build preferences, each a single nullable set id (not an ordered chain). The Build Preferences editor SHALL expose them as two `Select` controls. These preferences feed the relic-scoring set term (see hsr-relic-scoring "Relic and planar set term").

#### Scenario: Set preferences saved

- **WHEN** the user chooses a preferred relic set and a preferred planar set
- **THEN** each is persisted as a single scalar set id on the character's build preferences

#### Scenario: No set preference

- **WHEN** the user leaves a preferred set unset
- **THEN** its value is null and its half of the relic-scoring set term scores 0

#### Scenario: Set preference controls use the shared Select

- **WHEN** the Build Preferences editor renders the set-preference inputs
- **THEN** each is a shared `Select` control, not a raw `<select>`

### Requirement: Unified relic editor modal

The system SHALL provide a single `RelicEditorModal` per character covering all six relic slots, replacing the per-slot modal. The modal SHALL follow the shared equipment editor contract (see `shared-equipment-editor`): the Equip tab renders six slot cards (head, hands, body, feet, sphere, rope) — each with a set `Select` filtered by slot family (`1*` relic sets for head/hands/body/feet; `3*` planar sets for sphere/rope), a main-stat `Select` (read-only fixed stat for head HP and hands ATK), and a `SubStatList` — and accepts an anchor slot from the card's relic grid, scrolling that slot card into view on mount. Selecting a slot card's set "None" option SHALL clear that slot (the existing per-slot remove path); the footer SHALL contain only "Done" (no "Un-equip Relic" button).

The Build Preferences tab SHALL show, together and in the shared composition order (see `shared-equipment-editor`): the preferred relic-set and planar-set `Select`s, the main-stat `PreferenceChain`s for all four variable slots (body, feet, sphere, rope), the global substat `PreferenceChain`, and `BuildComments` — no longer only the opened slot's main chain.

#### Scenario: All six slots editable in one open

- **WHEN** the user opens the relic editor from any relic grid slot
- **THEN** all six slot cards are editable on the Equip tab, with the clicked slot scrolled into view

#### Scenario: Slot family filtering per card

- **WHEN** the sphere or rope slot card renders its set `Select`
- **THEN** only planar sets (id prefix `3`) are offered; head/hands/body/feet cards offer only relic sets (id prefix `1`)

#### Scenario: Set None clears the slot

- **WHEN** the user selects "None" on the body slot card's set `Select`
- **THEN** the body relic is removed (delete queued) while the other five slots are unaffected and the modal stays open

#### Scenario: Preferences tab shows all four main chains

- **WHEN** the user opens the Build Preferences tab
- **THEN** the two preferred-set `Select`s appear first, followed by the body, feet, sphere, and rope main-stat chains all visible at once, the substat chain, and `BuildComments`

### Requirement: HSR card level slider uses LevelSlider

The HSR character card's edit-body level control SHALL be the shared `LevelSlider` component (1–80), not a raw `<input type="range">`.

#### Scenario: Level control is the shared primitive

- **WHEN** the HSR card's edit body renders the level control
- **THEN** it is a `LevelSlider` with min 1, max 80, carrying the shared investment gradient fill

### Requirement: Equipped Light Cone

The system SHALL track an equipped Light Cone per character with three fields: `lightConeId` (string catalog id or null), `lightConeLevel` (integer 1–80), and `lightConeSuperimposition` (integer 1–5). Defaults on add: id null, level 1, superimposition 1. All three persist as columns on `hsr_tracked_characters` (`light_cone_id`, `light_cone_level`, `light_cone_superimposition`) and update as plain fields through the debounced save queue.

#### Scenario: Light Cone equipped

- **WHEN** user selects a Light Cone from the picker
- **THEN** `lightConeId` is updated in local state immediately and queued for DB write

#### Scenario: Light Cone unequipped

- **WHEN** user clears the Light Cone selection
- **THEN** `lightConeId` is set to null (level and superimposition retain their values but are not displayed)

#### Scenario: Level clamped to range

- **WHEN** user sets the Light Cone level outside 1–80
- **THEN** the value is clamped into 1–80 before update

#### Scenario: Superimposition set

- **WHEN** user selects a superimposition rank S1–S5
- **THEN** `lightConeSuperimposition` is updated in local state and queued for DB write

### Requirement: Path-filtered Light Cone picker

The Light Cone picker SHALL offer only cones whose `path` exactly matches the character's `path` — equipping is path-locked in game, so off-path cones are never listed. Options SHALL follow catalog order (rarity descending, then name). The picker SHALL include an empty option ("No Light Cone") that unequips.

#### Scenario: Only matching-path cones listed

- **WHEN** the picker renders for a character
- **THEN** its options are exactly `ALL_LIGHT_CONES.filter(lc => lc.path === character.path)` plus the empty option

#### Scenario: Off-path stored id still renders

- **WHEN** a tracked character's stored `lightConeId` no longer matches the character's path (e.g. after an upstream path change)
- **THEN** the summary still resolves and displays the cone by id; only the picker excludes off-path options

### Requirement: Light Cone card section

The character card SHALL show the Light Cone as an inline section in the psychube style. In the collapsed summary, the Light Cone readout SHALL occupy its own dedicated `.game-card-static-line` — the first of the card's two summary lines, above the relic set line — rendering the equipped cone's catalog icon (resolved through the ImageKit light cone resolver) followed by `{name} · Lv {level} · S{superimposition}` with progress-gradient coloring per segment (level over 1–80, superimposition over 1–5), plus the preference match badge when applicable. When `lightConeId` is null the line SHALL render `—` with the `.no-equip` class, colored rust. If the icon fails to load it SHALL be hidden, leaving the text readout intact. In the edit view, the cone equip controls render as a `ProgressSection` labelled "Equipped" inside the "Light Cone" section group (see Card equipment section clustering), composing the shared primitives: `Select` for the path-filtered picker, `LevelSlider` for level 1–80, and `SegmentedButtons` for S1–S5 — never raw `<select>`/`<input>` elements.

#### Scenario: Summary line with cone equipped

- **WHEN** a character has a Light Cone equipped at level 80 superimposition 5
- **THEN** the first collapsed summary line shows the cone's icon followed by `{cone name} · Lv 80 · S5` with each text segment colored by its progress gradient, and no relic set text shares that line

#### Scenario: Cone line truncates independently

- **WHEN** the cone name plus level/superimposition segments exceed one line width
- **THEN** the Light Cone line truncates with ellipsis on its own line, leaving the relic set line below fully intact

#### Scenario: Summary icon resolves through ImageKit

- **WHEN** the summary icon renders for an equipped cone
- **THEN** its source URL is the catalog `imageUrl` resolved through the ImageKit light cone resolver

#### Scenario: Summary icon load failure

- **WHEN** the summary icon fails to load
- **THEN** the icon is hidden and the text readout renders unchanged

#### Scenario: Summary empty state

- **WHEN** `lightConeId` is null
- **THEN** the first collapsed summary line shows `—` with the `.no-equip` class, colored rust, and the relic set line below renders normally

#### Scenario: Edit section composes shared primitives

- **WHEN** the card is in edit view
- **THEN** the Light Cone group's "Equipped" section renders `Select`, `LevelSlider` (1–80), and `SegmentedButtons` (S1–S5) inside a `ProgressSection`

### Requirement: Ranked Light Cone preference list

The system SHALL track an ordered list of preferred Light Cones per character: an array of Light Cone catalog ids, highest priority first, with no duplicate entries. The list is a top-level tracked-character field — deliberately NOT part of `buildPreferences`, which is relic-specific and persists through the relic editor's save flow. The list SHALL default to empty on character add and SHALL persist as a single array column on `hsr_tracked_characters` (`light_cone_preferences`), written atomically in one column update through the plain field-update path (debounced save queue) — never via delete-then-reinsert rows and never coupled to the relic build-preferences save.

#### Scenario: Preference list saved

- **WHEN** the user edits the ranked Light Cone list
- **THEN** the ordered id array updates optimistically in local state and a debounced plain field update writes the array column on the character row, index 0 being the first choice

#### Scenario: Empty list default

- **WHEN** a character is added or has never had Light Cone preferences set
- **THEN** `lightConePreferences` is an empty array and no preference-dependent UI (match badge) renders

#### Scenario: Order is significant

- **WHEN** the list contains multiple cone ids
- **THEN** array position defines rank (index 0 = rank #1) with no operator semantics between entries

#### Scenario: Saving cone preferences leaves relic preferences untouched

- **WHEN** the user saves only the Light Cone preference list
- **THEN** no relic build-preference rows are deleted, re-inserted, or otherwise written

### Requirement: Light Cone preference dialog

The system SHALL provide a dedicated Light Cone preferences dialog per character, opened from the character card's Light Cone section — a flow entirely separate from the relic editor modal, whose Build Preferences tab SHALL remain relic-only (sets, main-stat chains, substat chain, comments). The dialog SHALL render the ranked list with the shared ranked-list preference control (`PreferenceChain` `ranked-list` variant): per-row select, up/down reorder, per-row remove, and duplicate prevention. Options SHALL be exactly the cones whose `path` matches the character's path (the same strict filter as the equip picker), labelled with name and rarity, in catalog order (rarity descending, then name).

#### Scenario: Dialog opened from the card

- **WHEN** the user activates the Light Cone preferences launcher in the card's Light Cone section
- **THEN** the Light Cone preferences dialog opens for that character, showing its current ranked list

#### Scenario: Ranked list edited in the dialog

- **WHEN** the user adds, reorders, or removes entries in the dialog
- **THEN** the ordered list updates optimistically and is queued through the debounced field-update save

#### Scenario: Options are path-filtered

- **WHEN** the dialog renders its selectable options
- **THEN** only cones matching the character's path are offered, and cones already ranked are not offered again in other rows

#### Scenario: Off-path stored preference still resolves

- **WHEN** a stored preference id no longer matches the character's path (e.g. after an upstream path change)
- **THEN** the entry still renders resolved by id in its row; only newly addable options are path-filtered

#### Scenario: Relic editor unaffected

- **WHEN** the user opens the relic editor's Build Preferences tab
- **THEN** it contains no Light Cone controls

### Requirement: Card equipment section clustering

The HSR character card's edit body SHALL cluster equipment concerns into two labeled section groups using the canonical shared group pattern (`.card-section-group` + `.card-section-group-header`, N2E Console precedent): a "Light Cone" group containing the cone equip section and the preference-dialog launcher, and a "Relics" group containing the relic slot grid and the Target Build readout. Character progression sections (Level, Eidolons, Traces, in that order) SHALL remain ungrouped above them. Groups use the neutral shared styling — no per-game accent.

#### Scenario: Light Cone group composition

- **WHEN** the card is in edit view
- **THEN** a section group labeled "Light Cone" contains the equip controls and the Light Cone preferences launcher, in that order

#### Scenario: Relics group composition

- **WHEN** the card is in edit view
- **THEN** a section group labeled "Relics" contains the relic slot grid and, when present, the Target Build readout

#### Scenario: Progression sections stay ungrouped

- **WHEN** the card is in edit view
- **THEN** the Level, Eidolons, and Traces sections render in that order before the two groups and inside neither

### Requirement: Light Cone rank match badge

The character card's Light Cone summary line SHALL show a match badge when the character has at least one Light Cone preference and a cone equipped: the equipped cone's 1-based rank in the preference list (`#1`…`#n`), colored by the shared progress gradient where rank #1 is full/teal and lower ranks step toward rust, or the label `Off-build` in the uninvested (rust) end when the equipped cone is not in the list. The badge SHALL NOT render when the preference list is empty or no cone is equipped.

#### Scenario: Equipped cone ranked first

- **WHEN** the equipped cone's id is at index 0 of the preference list
- **THEN** the badge shows `#1` at the full (teal) end of the gradient

#### Scenario: Equipped cone ranked lower

- **WHEN** the equipped cone's id is at index k > 0 of an n-entry list
- **THEN** the badge shows `#{k+1}` colored by the gradient value for (n − k) out of n

#### Scenario: Equipped cone not in list

- **WHEN** preferences exist but the equipped cone's id is absent from the list
- **THEN** the badge shows `Off-build` in the rust end of the gradient

#### Scenario: No badge without prerequisites

- **WHEN** the preference list is empty or `lightConeId` is null
- **THEN** no match badge renders on the summary line

### Requirement: Light Cone preference strip

The card's edit view SHALL render a preference strip inside the Light Cone group's Preferences section whenever the ranked preference list is non-empty: one square tile per ranked cone in list order, each showing the cone's catalog icon and a rank badge (`#1`, `#2`, …), with a `>` separator between adjacent tiles. Each tile SHALL expose the cone's name and rarity as a tooltip. When the preference list is empty, no strip renders and the Preferences section shows only the Edit Preferences button, which remains unchanged in all cases.

#### Scenario: Strip renders ranked tiles in order

- **WHEN** a character has three ranked cone preferences
- **THEN** three tiles render in rank order with badges #1, #2, #3 and `>` separators between them

#### Scenario: Empty preference list

- **WHEN** `lightConePreferences` is empty
- **THEN** no strip renders

### Requirement: Preference strip equipped highlight

The tile whose cone is currently equipped SHALL be visually highlighted using the same progress-gradient colour the cone match badge derives for that rank (rank #1 reads full/teal; lower ranks step toward rust). When the equipped cone is not in the preference list, or no cone is equipped, no tile is highlighted.

#### Scenario: Equipped cone highlighted by rank colour

- **WHEN** the equipped cone is rank #2 of three preferences
- **THEN** the #2 tile is highlighted with the rank-#2 progress-gradient colour and the other tiles are not highlighted

#### Scenario: Equipped cone off-build

- **WHEN** the equipped cone is not in the preference list
- **THEN** no tile is highlighted

### Requirement: Preference strip tiles are display-only

Cone tiles SHALL NOT mutate any tracked state. Tapping a tile SHALL toggle a caption row under the strip showing that cone's rank, name, and rarity — the touch counterpart of the desktop hover tooltip. Tapping the same tile again SHALL hide the caption; tapping a different tile SHALL switch the caption to it. Equipping remains exclusively in the equip picker.

#### Scenario: Tap shows the caption without equipping

- **WHEN** user taps the #2 tile
- **THEN** a caption showing `#2 {name} ({rarity}★)` renders under the strip and no equip update is issued

#### Scenario: Tap again hides the caption

- **WHEN** user taps the tile whose caption is already shown
- **THEN** the caption is removed

### Requirement: Preference strip overflow cap

The strip SHALL show at most 5 cone tiles. When the preference list is longer, the first 5 render and a final `+N` overflow tile (N = remaining count) SHALL open the Light Cone preference editor when clicked.

#### Scenario: Six or more preferences

- **WHEN** a character has 7 ranked preferences
- **THEN** tiles #1–#5 render followed by a `+2` overflow tile

#### Scenario: Overflow tile opens the editor

- **WHEN** user clicks the overflow tile
- **THEN** the Light Cone preference editor opens

### Requirement: Preference strip fallbacks

A tile whose icon fails to load SHALL keep its rank badge visible so the tile is never empty. A ranked id with no catalog entry SHALL render as a rank-badge-only tile whose tooltip and tap caption show the raw id.

#### Scenario: Icon load failure

- **WHEN** a tile's icon fails to load
- **THEN** the tile renders its rank badge without an image

#### Scenario: Ranked id missing from catalog

- **WHEN** a ranked cone id has no entry in the catalog
- **THEN** its tile renders the rank badge with the raw id as tooltip

### Requirement: Removing a relic empties its slot

Removing a relic SHALL leave the slot in the same state as a slot that never held one, at once and without a reload. An emptied slot SHALL NOT count as equipped gear in any score, chip, or gap.

#### Scenario: Last relic removed

- **WHEN** a character has relic preferences and the user removes its only equipped relic
- **THEN** its relic score is the insufficient-data sentinel immediately, the same as after a reload

### Requirement: Eidolon rank field

The system SHALL track a character's Eidolon rank as an integer 0–6, defaulting to 0 on add and displayed as `E0`–`E6`. Updates SHALL be clamped to this range, show immediately, and persist through the debounced save queue. The edit control SHALL be a single-select row with one option per rank.

#### Scenario: Default on add

- **WHEN** a character is added to the roster
- **THEN** its Eidolon rank is 0 and its card shows `E0`

#### Scenario: Eidolon updated

- **WHEN** user selects an Eidolon rank from `E0` to `E6`
- **THEN** the rank updates immediately and is queued for DB write

#### Scenario: Out-of-range rank clamped

- **WHEN** an update sets the rank below 0 or above 6
- **THEN** it is clamped to 0 or 6 before update

#### Scenario: Rank survives a reload

- **WHEN** user sets a character to E2 and reloads the roster after the save completes
- **THEN** the character is at E2

#### Scenario: Eidolon does not affect scores

- **WHEN** two characters differ only in Eidolon rank
- **THEN** their completion, build score, and open gaps are the same
