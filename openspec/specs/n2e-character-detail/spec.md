## Purpose

Neverness to Everness per-character tracked fields. Covers level (1–90), awakening (6 boolean slots), arc equipment (id + level + tier), cartridge equipment (cartridgeId + rarity + level + main stat + sub stats), cartridge build preferences (target cartridgeId + main/sub chains + comments), favorite toggle, level-based sort, search keys, and card collapse composition.

## Requirements

### Requirement: Character level field

The system SHALL track a character's level as an integer in the range 1–90, defaulting to 1 on add. Updates SHALL be clamped to this range before persisting.

#### Scenario: Level updated within range

- **WHEN** user sets a character's level to a value between 1 and 90 inclusive
- **THEN** level is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Level clamped below minimum

- **WHEN** user sets a character's level below 1
- **THEN** level is clamped to 1 before update

#### Scenario: Level clamped above maximum

- **WHEN** user sets a character's level above 90
- **THEN** level is clamped to 90 before update

### Requirement: Awakening slots

The system SHALL track six boolean awakening slots per character, each defaulting to false on add. Each slot is toggled independently.

#### Scenario: Awakening slot toggled on

- **WHEN** user toggles awakening slot N (0–5) to true
- **THEN** that slot is set to true in local state and the full awakening array is queued for DB write

#### Scenario: Awakening slot toggled off

- **WHEN** user toggles awakening slot N (0–5) to false
- **THEN** that slot is set to false in local state and the full awakening array is queued for DB write

#### Scenario: Default awakening state

- **WHEN** a character is added to the roster
- **THEN** all six awakening slots are false

### Requirement: Arc equipment

The system SHALL track an equipped arc per character with three fields: arc ID (string or null), arc level (integer), and arc tier (integer 1–5). Defaults on add: arc ID null, arc level 1, arc tier 1.

#### Scenario: Arc equipped

- **WHEN** user selects an arc by ID
- **THEN** `arcId` is updated in local state and queued for DB write

#### Scenario: Arc unequipped

- **WHEN** user clears the arc selection
- **THEN** `arcId` is set to null (level and tier retain values but are not displayed)

#### Scenario: Arc level updated

- **WHEN** user sets arc level
- **THEN** `arcLevel` is updated in local state and queued for DB write

#### Scenario: Arc tier updated

- **WHEN** user sets arc tier to a value between 1 and 5
- **THEN** `arcTier` is updated in local state and queued for DB write, clamped to 1–5

### Requirement: Cartridge equipment

The system SHALL track an equipped cartridge per character with five fields: cartridge ID (string or null, references a named entry from `ALL_CARTRIDGES`), rarity (B, A, or S, or null), level (integer 0–20), main stat (string or null), and sub stats (array of strings, max 4). Defaults on add: all fields null/0/empty.

#### Scenario: Cartridge named set selected

- **WHEN** user selects a named cartridge set by name (e.g. "Lost Radiance")
- **THEN** the name picker updates UI state; a rarity must also be selected to form a valid `cartridgeId`

#### Scenario: Cartridge rarity selected

- **WHEN** user selects a rarity (B, A, or S) after selecting a set name
- **THEN** `cartridgeId` is set to the combined `{base}_{quality}` ID (e.g. `"Cosmos_orange"` for Lost Radiance S), `cartridgeRarity` is updated, and both are queued for DB write

#### Scenario: Cartridge cleared

- **WHEN** user un-equips the cartridge
- **THEN** `cartridgeId` is set to null, `cartridgeRarity` is set to null, `cartridgeMainStat` is set to null, `cartridgeSubStats` is set to empty array, and `cartridgeLevel` is set to 0

#### Scenario: Cartridge level updated

- **WHEN** user sets cartridge level to a value between 0 and 20
- **THEN** `cartridgeLevel` is updated in local state and queued for DB write, clamped to 0–20

#### Scenario: Cartridge main stat set

- **WHEN** user selects a main stat for the cartridge
- **THEN** `cartridgeMainStat` is updated in local state and queued for DB write

#### Scenario: Cartridge sub stats updated

- **WHEN** user sets sub stats (up to 4 entries)
- **THEN** `cartridgeSubStats` array is updated in local state and queued for DB write

### Requirement: Cartridge preferences

The system SHALL track cartridge build preferences per character with four fields: target cartridge ID (string or null, a single named set preference), main stats chain (ordered array of StatPreference), sub stats chain (ordered array of StatPreference), and comments (string or empty). Preferences are persisted atomically through the shared `savePreferenceRows` RPC (see shared-save-behaviour spec).

#### Scenario: Target cartridge set preference saved

- **WHEN** user selects a preferred named cartridge set by name in the preferences tab
- **THEN** `cartridgePreferences.cartridgeId` is immediately set to the S-rarity ID for that set (e.g. selecting "Lost Radiance" saves `"LostRadiance_orange"`) and persisted; no rarity picker is shown because preferences always target S tier

#### Scenario: Target cartridge preference cleared

- **WHEN** user clears the cartridge preference picker
- **THEN** `cartridgePreferences.cartridgeId` is set to null

#### Scenario: Cartridge preferences saved

- **WHEN** user saves cartridge preferences with main and/or sub stat chains
- **THEN** all existing preference rows for the character are deleted and the new rows inserted in order inside one `replace_preference_rows` RPC, so a failure leaves the previous rows in place

#### Scenario: Empty preferences

- **WHEN** no cartridge preferences are set for a character
- **THEN** main stats and sub stats chains are empty arrays, cartridgeId is null; cartridge score returns -1

#### Scenario: Preference comments saved

- **WHEN** user enters comments in the cartridge preferences editor
- **THEN** comments string is persisted with the preference rows

### Requirement: Favorite toggle

The system SHALL allow toggling the favorite status of a tracked character. Updates are optimistic and persisted via debounced save.

#### Scenario: Favorite toggled

- **WHEN** user toggles favorite on a character
- **THEN** `isFavorited` is updated in local state immediately and queued for DB write

### Requirement: N2E roster sort by level

The system SHALL support sorting the N2E roster by character level (descending) and by calculated cartridge score (descending), in addition to the standard alphabetical sort.

#### Scenario: Sort by level selected

- **WHEN** user selects level sort
- **THEN** roster is ordered by level descending, with favorited-first still applied as the primary sort key

#### Scenario: Sort by score selected

- **WHEN** user selects score sort
- **THEN** roster is ordered by `calculateCartridgeScore(character)` descending, with favorited-first still applied as the primary sort key, and insufficient-data (`-1`) characters ordered last among non-favorites

#### Scenario: Sort by alpha selected

- **WHEN** user selects alphabetical sort
- **THEN** standard favorited-first + alpha sort from the shared-roster spec is applied with no level or score comparator

### Requirement: N2E roster search keys

The system SHALL search the N2E roster using Fuse.js with keys: name, esperType, arcType, roles.

#### Scenario: Search by esper type

- **WHEN** user searches for an esper type name
- **THEN** characters matching that esper type are returned via fuzzy search

#### Scenario: Search by role

- **WHEN** user searches for a role name
- **THEN** characters with that role are returned via fuzzy search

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

### Requirement: N2E card edit body contains cartridge slot and Target Build

The cartridge slot section (clickable, opens `CartridgeEditorModal`) and the Target Build display SHALL
be rendered inside `.game-card-edit-body-inner`, visible only when the card is in editing
state, and SHALL both live inside the **Console** group (Cartridge is the group's first sub-section;
Target Build is its last). Both SHALL be wrapped in the shared `ProgressSection` ("Cartridge" and
"Target Build" respectively), matching the HSR card; the custom `.cartridge-slot-section` and
`.cartridge-target-build` section wrappers are replaced.

#### Scenario: Cartridge slot in edit body

- **WHEN** the card is expanded (editing state)
- **THEN** a "Cartridge" `ProgressSection` contains the clickable cartridge slot, which opens
  `CartridgeEditorModal`, as the first sub-section of the Console group

#### Scenario: Target Build in edit body

- **WHEN** the card is expanded and the character has any cartridge preference set
- **THEN** a "Target Build" `ProgressSection` renders the full preferences (Set, Main, Subs,
  comments) read-only, as the last sub-section of the Console group

### Requirement: N2E summary height budget

The N2E card's summary height SHALL be the measured height of its content, not a fixed budget. Every collapsed N2E card SHALL show the same rows, so heights differ only when the chip row wraps or by the match badge's border (about 1px).

#### Scenario: Collapsed height is uniform

- **WHEN** N2E cards are rendered in the roster grid
- **THEN** all collapsed cards show the same rows, at the same height to within about 1px, regardless of whether an Arc, a cartridge, Arc preferences, or cartridge preferences exist

### Requirement: N2E card edit controls use shared primitives

The N2E character card's edit body SHALL use the shared input primitives: `LevelSlider` for the character level (1–90) and arc level (1–80) controls, and `Select` for the arc picker — not raw `<input type="range">` or `<select>` elements.

#### Scenario: Level controls are LevelSliders

- **WHEN** the N2E card's edit body renders the character and arc level controls
- **THEN** both are `LevelSlider` components carrying the shared investment gradient fill

#### Scenario: Arc picker is the shared Select

- **WHEN** the N2E card's edit body renders the arc picker
- **THEN** it is the shared `Select` component listing the Arcs offered to that character plus a "No Arc" option

### Requirement: Modules configured flag

The system SHALL track a single boolean `modulesConfigured` per character, defaulting to `false`
on add, representing whether the character's modules (a distinct N2E progression system, part of the
character's Console, tracked here as a done/not-done flag only — module contents are not modeled)
have been fully configured. The flag is toggled from the character card and persisted through the
debounced save queue via the shared field updater.

#### Scenario: Default modules-configured state

- **WHEN** a character is added to the roster
- **THEN** `modulesConfigured` is `false`

#### Scenario: Modules marked configured

- **WHEN** user toggles the Modules Configured control to true
- **THEN** `modulesConfigured` is set to true in local state immediately and queued for DB write
  via debounced save

#### Scenario: Modules marked not configured

- **WHEN** user toggles the Modules Configured control to false
- **THEN** `modulesConfigured` is set to false in local state immediately and queued for DB write

#### Scenario: Flag shown in card summary

- **WHEN** a character card renders its summary row
- **THEN** a Modules chip shows `✓` when `modulesConfigured` is true and `✗` when false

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

### Requirement: Abilities maxed flag

The system SHALL track a single boolean `abilitiesMaxed` per character, defaulting to `false` on add.
It records whether all four combat abilities (Basic Attack, Redirect Skill, Ultimate, Support Skill)
are at their maximum level. Per-ability levels, passive skills and Life Skills are not modelled. The
flag is toggled from the character card and persisted through the debounced save queue.

#### Scenario: Default abilities-maxed state

- **WHEN** a character is added to the roster
- **THEN** `abilitiesMaxed` is `false`

#### Scenario: Abilities marked maxed

- **WHEN** user toggles the Abilities Maxed control to true
- **THEN** `abilitiesMaxed` is set to true in local state immediately and queued for DB write via
  debounced save

#### Scenario: Abilities marked not maxed

- **WHEN** user toggles the Abilities Maxed control to false
- **THEN** `abilitiesMaxed` is set to false in local state immediately and queued for DB write

#### Scenario: Flag persists across reload

- **WHEN** a character's `abilitiesMaxed` has been saved as true and the roster is loaded again
- **THEN** the character loads with `abilitiesMaxed` true

#### Scenario: Flag shown in card summary

- **WHEN** a character card renders its summary row
- **THEN** an Abilities chip shows `✓` when `abilitiesMaxed` is true and `✗` when false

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
