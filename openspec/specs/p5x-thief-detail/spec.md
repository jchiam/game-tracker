## Purpose

Persona 5: The Phantom X (P5X) per-Thief tracked fields. Covers level (1–100, with a live cap of 80/90/100 derived from Mindscape Core
progress), Mindscape Core progress (ordered 0–5, eligible Thieves only),
Awareness (0–6 duplicate ranks, shown as A0–A6), weapon investment (rarity, level,
forge), Mindscape progression (ordered 0–3: Outer maxed, then Inner common nodes
done — with a Venus-gated derived state at 2 — then the whole tree), aggregate skill progression (ordered 0–2: Lv8 incense cap, then
rose-maxed to Lv10 — with a rose-gated derived state at 1), favorite toggle,
level-based sort, search keys (name,
codename, personaName, role, element), revelation card summary chip, revelation
editor modal, and the Thief card's collapsed-summary composition
(investment-gradient chips, role/element badges, bound-Persona static line, no
rarity indicator). Edit sections follow the dimension ordering Level → Weapon →
Revelations → Mindscape → Skills; the collapsed summary chips reorder Mindscape
ahead of Revelations (Level → Awareness → Weapon → Mindscape → Revelations →
Skills) so the width-capped Revelations chip starts the second line and the card
holds a fixed two-line summary height.

## Requirements

### Requirement: Thief level field

The system SHALL track a Thief's level as an integer in the range 1–100, defaulting
to 1 on add. Updates SHALL be clamped to this absolute range before persisting.
The Thief's live cap is derived, not stored (see "Thief level cap"): 80, raised to
90 and 100 by Mindscape Core Advancement. The live cap SHALL NOT clamp the stored
level.

#### Scenario: Level updated within range

- **WHEN** user sets a Thief's level to a value between 1 and 100 inclusive
- **THEN** level is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Level clamped below minimum

- **WHEN** user sets a Thief's level below 1
- **THEN** level is clamped to 1 before update

#### Scenario: Level clamped above maximum

- **WHEN** user sets a Thief's level above 100
- **THEN** level is clamped to 100 before update

#### Scenario: DB accepts levels up to 100

- **WHEN** the migration has run and a row's level is written as 100
- **THEN** the `p5x_tracked_thieves_level_check` constraint accepts it, and 101 is rejected

### Requirement: Thief awareness field

The system SHALL track a Thief's Awareness (duplicate rank) as an integer in the
range 0–6, defaulting to 0 on add. Updates SHALL be clamped to this range before
persisting. Awareness 0 represents no duplicates; 6 is the maximum. The UI SHALL
present ranks as `A0`–`A6`.

The awareness control SHALL be a `SegmentedButtons` row with investment coloring.
Buttons SHALL stretch to equal width via `flex: 1` with no wrapping — all seven
buttons fit on a single line, matching the uniform-stretch pattern used by AE's
phase row and R1999's portrait row.

#### Scenario: Awareness updated within range

- **WHEN** user sets a Thief's awareness to a value between 0 and 6 inclusive
- **THEN** awareness is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Awareness clamped to range

- **WHEN** user sets a Thief's awareness below 0 or above 6
- **THEN** awareness is clamped to 0 or 6 respectively before update

#### Scenario: Default awareness state

- **WHEN** a Thief is added to the roster
- **THEN** awareness is 0

#### Scenario: Toggle buttons stretch uniformly

- **WHEN** the awareness row is rendered
- **THEN** all seven buttons (A0–A6) have equal width via `flex: 1` with no wrapping

### Requirement: Favorite toggle

The system SHALL allow toggling the favorite status of a tracked Thief. Updates are
optimistic and persisted via debounced save.

#### Scenario: Favorite toggled

- **WHEN** user toggles favorite on a Thief
- **THEN** `isFavorited` is updated in local state immediately and queued for DB write

### Requirement: P5X roster sort by level

The system SHALL support sorting the P5X roster by Thief level (descending) and by calculated revelation score (descending), in addition to the standard alphabetical sort.

#### Scenario: Sort by level selected

- **WHEN** user selects level sort
- **THEN** roster is ordered by level descending, with favorited-first still applied as the primary sort key

#### Scenario: Sort by score selected

- **WHEN** user selects score sort
- **THEN** roster is ordered by `calculateRevelationScore(thief)` descending, with favorited-first still applied as the primary sort key, and insufficient-data (`-1`) Thieves ordered last among non-favorites

#### Scenario: Sort by alpha selected

- **WHEN** user selects alphabetical sort
- **THEN** standard favorited-first + alpha sort from the roster spec is applied with no level or score comparator

### Requirement: P5X roster search keys

The system SHALL search the P5X roster using Fuse.js with keys: name, codename,
personaName, role, element.

#### Scenario: Search by codename

- **WHEN** user searches for a codename (e.g., Panther, Joker)
- **THEN** Thieves matching that codename are returned via fuzzy search

#### Scenario: Search by Persona name

- **WHEN** user searches for a Persona name (e.g., Arsene)
- **THEN** Thieves whose bound Persona matches are returned via fuzzy search

#### Scenario: Search by role

- **WHEN** user searches for a role name (e.g., Healer, Debuffer)
- **THEN** Thieves matching that role are returned via fuzzy search

#### Scenario: Search by element

- **WHEN** user searches for an element name (e.g., Nuclear, Bless)
- **THEN** Thieves matching that element are returned via fuzzy search

### Requirement: Thief card collapsed-summary composition

The collapsed (read-only) state of the Thief card SHALL present investment as
gradient-colored stat chips using the shared `getProgressStyle(value, min, max)`
color language (rust → teal), matching the other four games. The card SHALL render
the Thief's role and element as `GameBadge`s and the bound Persona's name on a
static line. The card SHALL NOT render a rarity-star indicator (rarity remains a
catalog field, matching AE).

When at least one revelation card is equipped, the summary SHALL show a single
**set-independent count** revelation `StatChip` labelled `Rev {n}/5`, where `n` is
the number of equipped revelation cards (across the five slots) and `5` is the slot
count. The chip's width does NOT depend on which sets are equipped. The chip SHALL be
colored by the **revelation match score** via `getProgressStyle(score, 0, 100)`, so
its color reflects how well the equipped cards match preferences (not raw piece
count); when the score is insufficient (`-1` — no preferences or no cards), the chip
SHALL fall back to the top Heavens bonus piece count via `getProgressStyle(pieces, 0, 4)`.
When no card is equipped, no revelation chip is shown.

The equipped **set names** SHALL NOT appear on any chip. Instead, when an active set
bonus exists, the card's `summaryLine` SHALL render the **Space-first, lossless**
consolidation from `getRevelationSummary` (see "Consolidated revelation set summary")
— the Space set (bare name) followed by each active Heavens bonus as `{name} {pieces}pc`,
joined by `·` (e.g. `Meditation · Power 2pc · Peace 2pc`) — on the **same line** as the
bound-Persona name but **visually distinct** from it: the set text SHALL carry the
revelation-score gradient color (the same color as the `Rev {n}/5` chip) in normal
(non-italic) weight, a divider glyph SHALL separate the set text from the Persona name,
and the Persona name SHALL keep its dim italic treatment. When no active set bonus
exists, the `summaryLine` SHALL show the Persona name alone (no divider).

Summary chip ordering SHALL be: Level → Awareness → Weapon → **Mindscape →
Core → Revelations** → Skills. The Mindscape chip precedes the Revelations chip so the short
fixed-width chips pack the first row consistently. This deviates deliberately from the
edit-body section ordering (Level → Weapon → Revelations → Mindscape → Skills), which
is unchanged.

#### Scenario: Level chip colored by investment

- **WHEN** a Thief card renders its collapsed summary
- **THEN** the `Lv {level}` `StatChip` text and border color are computed via `getProgressStyle(level, 1, cap)`, where `cap` is the Thief's level cap

#### Scenario: Awareness chip colored by investment

- **WHEN** a Thief card renders its collapsed summary
- **THEN** an `A{awareness}` `StatChip` is shown, colored via `getProgressStyle(awareness, 0, 6)`

#### Scenario: Persona name line present

- **WHEN** a Thief card renders with no active revelation set bonus
- **THEN** the bound Persona's name is shown alone on the `summaryLine`, in its dim italic treatment, with no divider or set text

#### Scenario: Set summary joins the Persona line, visually distinct

- **WHEN** a Thief card renders with an active revelation set bonus (e.g. Meditation space + Power 2pc)
- **THEN** the `summaryLine` shows the set summary (`Meditation · Power 2pc`) in the revelation-score gradient color, non-italic, followed by a divider glyph and then the bound-Persona name in its dim italic treatment

#### Scenario: Level slider uses the canonical class and shared gradient

- **WHEN** a Thief card's edit body renders the level slider
- **THEN** the input uses the canonical `.level-slider` class and sets `--slider-fill-color` and `--slider-fill-glow` from `getProgressStyle(level, 1, cap)`, with the track fill percentage computed as `(level − 1) / (max − 1)` where `max` is the slider max from "Level over-cap flag"

#### Scenario: No rarity-star indicator

- **WHEN** a Thief card renders
- **THEN** no `.rarity-indicator` element is present

#### Scenario: Revelation count chip shows equipped-card count

- **WHEN** a Thief has three revelation cards equipped
- **THEN** a `StatChip` labelled `Rev 3/5` is shown in the summary, its width independent of the equipped set names

#### Scenario: No revelation chip when no cards equipped

- **WHEN** a Thief has no revelation cards equipped
- **THEN** no revelation `StatChip` is shown in the summary and the `summaryLine` shows the Persona name alone

#### Scenario: Set summary is space-first and lossless

- **WHEN** a Thief has a Space set plus two Heavens sets at 2pc each (e.g. Meditation space, Peace×2, Power×2)
- **THEN** the `summaryLine` set text reads `Meditation · Peace 2pc · Power 2pc` — the Space set first, then both Heavens bonuses in `4pc → 2pc → name` order (neither dropped)

#### Scenario: Heavens 4pc shown at 4pc on the summary line

- **WHEN** a Thief has four cards of one Heavens set and no Space set
- **THEN** the `summaryLine` set text shows `{Heavens} 4pc`

#### Scenario: No set summary when no active bonus

- **WHEN** a Thief has revelation cards equipped but only single-card Heavens sets with no Space set (no active bonus)
- **THEN** no set text is rendered on the `summaryLine` (Persona name alone), while the `Rev {n}/5` count chip still reflects the equipped-card count

#### Scenario: Revelation count chip colored by match score

- **WHEN** a Thief card renders its collapsed summary with an equipped card and a computed score ≥ 0
- **THEN** the `Rev {n}/5` `StatChip` text and border color are computed via `getProgressStyle(score, 0, 100)`

#### Scenario: Revelation chip color falls back to pieces when unscored

- **WHEN** a Thief has an equipped card but the score is `-1` (e.g. no preferences set)
- **THEN** the `Rev {n}/5` chip color falls back to `getProgressStyle(topHeavensPieces, 0, 4)`

#### Scenario: Summary chip ordering places Mindscape before Revelations

- **WHEN** the summary stat chips render with every chip present
- **THEN** order is: Level → Awareness → Weapon → Mindscape → Core → Revelations → Skills

### Requirement: Revelation score header badge

The Thief card SHALL render a revelation-score badge in `GameCardShell`'s `headerExtra` slot
when `calculateRevelationScore(thief)` returns a non-negative score, matching the HSR relic /
N2E cartridge header-badge convention. The badge SHALL display the score as a whole-number
percentage and carry a grade class derived from the score. When the score is `-1`
(insufficient data), no badge is rendered.

Grade thresholds SHALL match N2E's `getScoreGrade` scale (S ≥ 90, A ≥ 70, B ≥ 50, C ≥ 30, else
D). The `score-badge` and grade classes are defined in `ThiefCard.css` (per-game, mirroring the
duplicated HSR/N2E convention).

#### Scenario: Badge shown when a score is computed

- **WHEN** a Thief has revelation preferences and at least one equipped card, yielding a score ≥ 0
- **THEN** a score badge is rendered in the card header showing the score as a whole-number percentage with its grade class

#### Scenario: Grade class reflects the score

- **WHEN** the computed score is 82
- **THEN** the badge carries the A grade class (score ≥ 70 and < 90)

#### Scenario: No badge on insufficient data

- **WHEN** `calculateRevelationScore(thief)` returns `-1`
- **THEN** no score badge is rendered in the card header

### Requirement: Consolidated revelation set summary

The system SHALL export a pure helper `getRevelationSummary(revelations)` returning
`{ spaceSet: { id, name } | null, heavensBonuses: { id, name, pieces }[] }`, the single source for
every revelation set display (summary line and editor modal).

- **heavensBonuses**: group the four Heavens slot cards (`sun`, `moon`, `star`, `sky`) by `setId`;
  for each set with **≥2** matching cards emit a bonus with `pieces = 4` when exactly four cards
  match, otherwise `pieces = 2` (two or three cards → 2pc). Sets with a single card are omitted.
  Ordered `4pc` before `2pc`, then by set name.
- **spaceSet**: the Space slot card's set resolved to `{ id, name }`, or `null` when no Space card
  with a set is equipped.

Every surface that displays revelation sets SHALL render **Space first, then Heavens bonuses**, and
SHALL show **names and piece counts only** (no set-effect descriptions).

The edit-mode "Revelations" `ProgressSection` SHALL render a five-cell slot grid (see
`shared-equipment-editor` "Slot-grid card entry") in place of the previous text readout and
"Edit Revelations" button: one `.equip-slot-cell` per slot (Sun, Moon, Star, Sky, Space) showing a
per-slot glyph (no set art exists in the catalog), active-styled when the slot holds a card with a
non-null `setId`. Clicking a cell opens the `RevelationEditorModal` anchored to that slot. The
section header `value` SHALL show `—` when no card is equipped and be omitted otherwise. Full set
names remain available on the collapsed-summary line and inside the editor modal.

#### Scenario: Helper omits single-card sets and honors the 2/3-card breakpoint

- **WHEN** `getRevelationSummary` runs on Heavens cards of {Power, Power, Power, Peace}
- **THEN** `heavensBonuses` is `[{ Power, pieces: 2 }]` — Power at 2pc (three cards, not enough for 4pc), and the single Peace card omitted

#### Scenario: Helper resolves the space set independently

- **WHEN** a Space card with a set is equipped
- **THEN** `spaceSet` is its `{ id, name }` regardless of the Heavens bonuses

#### Scenario: Edit section renders the slot grid

- **WHEN** the edit Revelations section renders for a Thief with cards in Sun and Space
- **THEN** a five-cell slot grid renders with the Sun and Space cells active and the Moon, Star, and Sky cells inactive, and no text readout or "Edit Revelations" button is present

#### Scenario: Clicking a cell opens the modal anchored

- **WHEN** the user clicks the Star cell in the slot grid
- **THEN** the `RevelationEditorModal` opens on the Equip tab with the Star slot card scrolled into view

#### Scenario: Edit section empty state

- **WHEN** the edit Revelations section renders with no cards equipped
- **THEN** the section `value` shows `—` and all five grid cells render inactive

### Requirement: Thief aggregate skill-progress fields

The system SHALL track a Thief's Persona skill progress as an ordered integer
field `skillProgress` in the range 0–2, defaulting to `0` on add: `0` means not
started, `1` means skills are brought up to the level-8 incense cap, `2` means
pushed past the rose gate to the level-10 max. Progress is tracked in
**aggregate** for the Thief, not per individual skill. The single field encodes
the monotone progression; no combination can express rose-maxed without the
Lv8 cap. Updates SHALL be clamped to the 0–2 range before persisting, are
optimistic, and are persisted via debounced save.

Existing rows migrated from the former `skillsLeveled` / `roseMaxed` boolean
pair SHALL be backfilled with `2` where `rose_maxed` was `true`, `1` where only
`skills_leveled` was `true`, and `0` otherwise.

#### Scenario: Default skill-progress state

- **WHEN** a Thief is added to the roster
- **THEN** `skillProgress` is `0`

#### Scenario: Progress updated within range

- **WHEN** user sets a Thief's skill progress to 0, 1, or 2
- **THEN** the value is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Progress clamped to range

- **WHEN** an update would set `skillProgress` outside 0–2
- **THEN** the value is clamped to the range before update

#### Scenario: Legacy boolean pair backfilled

- **WHEN** the migration runs against rows with the legacy boolean pair
- **THEN** a `rose_maxed` row backfills to `2`, a `skills_leveled`-only row to `1`, and an untouched row to `0`

### Requirement: Skill-progress invariant

The system SHALL make the invalid state "rose-maxed without the Lv8 cap"
unrepresentable by encoding skill progress as the single ordered
`skillProgress` field. No interaction-layer coupling or hook normalization is
required; the database SHALL enforce only the 0–2 range via a `CHECK`
constraint on `p5x_tracked_thieves`, replacing the former
`p5x_thief_skill_gate` pair constraint.

#### Scenario: Invalid combination is unrepresentable

- **WHEN** any skill-progress update is applied
- **THEN** the resulting state is one of exactly three valid values (0, 1, 2) — no representable state corresponds to rose-maxed without the Lv8 cap

#### Scenario: Database rejects out-of-range values

- **WHEN** a row with `skill_progress` outside 0–2 is written to `p5x_tracked_thieves`
- **THEN** the `CHECK` constraint rejects the write

### Requirement: Rose-gated summary indicator

The collapsed (read-only) state of the Thief card SHALL derive a **rose-gated**
state as `skillProgress === 1` and present it as a distinct "Gated" chip among the
summary chips, led by the Everlasting Incense item icon (the in-game skill
Lv10 material, drawn as a golden rose) whose alternative text names the item,
so the chip is distinguishable from the Venus-gated Mindscape chip by name as
well as by image. When `skillProgress` is `2`, the card SHALL instead present a
"skills maxed" indicator. When `skillProgress` is `0`, the card SHALL present
no skill indicator, keeping the untouched card uncluttered.

#### Scenario: Rose-gated badge shown

- **WHEN** a Thief card renders its collapsed summary with `skillProgress` `1`
- **THEN** a "Gated" chip led by the Everlasting Incense icon is shown, and its accessible text names Everlasting Incense

#### Scenario: Maxed indicator shown

- **WHEN** a Thief card renders its collapsed summary with `skillProgress` `2`
- **THEN** a "skills maxed" indicator is shown and no Everlasting Incense chip is present

#### Scenario: No indicator when untouched

- **WHEN** a Thief card renders its collapsed summary with `skillProgress` `0`
- **THEN** no skill indicator is present

### Requirement: Skill-progress edit controls

The Thief card's edit body SHALL provide a single segmented control for skill
progression, rendered in a "Skills" `ProgressSection` below the Mindscape
section — the identical control design as the Mindscape section, since both
dimensions are monotone two-milestone progressions. The control SHALL offer the
two milestone options "Lv8" and "Rose Lv10" (in that order), with deselection
allowed to return to not started. The "Rose Lv10" option SHALL be led by the
Everlasting Incense item icon (decorative: the text already names the gate)
and its tooltip SHALL name the item ("Rose Lv10 — Everlasting Incense"). The control SHALL be the shared
segmented-buttons component with investment coloring, not `.btn`. The section's
value readout SHALL reflect the state: "Maxed" at progress 2, "Rose-gated" at
progress 1, and an em-dash placeholder at 0.

#### Scenario: Skills section rendered below Mindscape

- **WHEN** a Thief card's edit body renders
- **THEN** a "Skills" `ProgressSection` with the Lv8/Rose segmented row appears below the Mindscape `ProgressSection`

#### Scenario: Selecting a milestone invokes the updater

- **WHEN** user selects "Lv8" or "Rose Lv10" in the Skills segmented row
- **THEN** the card invokes the field update handler with `skillProgress` `1` or `2` respectively

#### Scenario: Deselecting returns to not started

- **WHEN** user deselects the active Skills milestone
- **THEN** the card invokes the field update handler with `skillProgress` `0`

#### Scenario: Section value reflects state

- **WHEN** the Skills section renders
- **THEN** its value readout is "Maxed" at `skillProgress` `2`, "Rose-gated" at `1`, otherwise the em-dash placeholder

#### Scenario: Rose option carries the item icon

- **WHEN** the Skills segmented row renders
- **THEN** the "Rose Lv10" button shows the Everlasting Incense icon before its text, the icon has empty alternative text, and the button's tooltip names Everlasting Incense

### Requirement: Thief Mindscape maxed field

The system SHALL track a Thief's Mindscape completion as an ordered integer
field `mindscapeProgress` in the range 0–3, defaulting to `0` on add: `0` means
not started, `1` means the Outer half of the Mindscape node tree is fully
unlocked (Inner pending), `2` means every Inner node reachable with common
materials is unlocked and the tree is waiting on the Venus Gem (Venus-gated),
and `3` means the entire tree is unlocked. Inner nodes are blocked until Outer
is done, so the single field encodes a monotone progression; no value can
express Inner without Outer. Updates SHALL be clamped to the 0–3 range before
persisting, are optimistic, and are persisted via debounced save to the DB
column `mindscape_progress` (`CHECK 0..3`).

Existing rows migrated from the former `mindscapeMaxed` boolean SHALL be
backfilled with `2` where the boolean was `true` (the old "maxed" meant the
entire tree) and `0` otherwise. When the Venus gate is introduced, every stored
`2` (then the whole tree) SHALL be remapped to `3`, and every stored `1` SHALL
stay `1`.

#### Scenario: Default mindscape state

- **WHEN** a Thief is added to the roster
- **THEN** `mindscapeProgress` is `0`

#### Scenario: Progress updated within range

- **WHEN** user sets a Thief's Mindscape progress to 0, 1, 2, or 3
- **THEN** the value is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Progress clamped to range

- **WHEN** an update would set `mindscapeProgress` outside 0–3
- **THEN** the value is clamped to the range before update

#### Scenario: Legacy maxed value backfilled

- **WHEN** the migration runs against a row whose `mindscape_maxed` is `true`
- **THEN** the row's `mindscape_progress` is `2`

#### Scenario: Whole-tree rows remapped when the Venus gate is introduced

- **WHEN** the Venus-gate migration runs against rows whose `mindscape_progress` is `2` and `1`
- **THEN** the `2` row becomes `3` and the `1` row stays `1`

#### Scenario: Value 3 persists

- **WHEN** user sets a Thief's Mindscape to the whole tree
- **THEN** `mindscape_progress` `3` is written and accepted by the column CHECK

### Requirement: Mindscape summary indicator

The collapsed (read-only) state of the Thief card SHALL derive a graded visual
indicator from `mindscapeProgress`. At `3`, an "MS ✓" chip SHALL appear among
the summary chips. At `2`, the chip SHALL read "Gated" led by the Venus Gem
item icon, whose alternative text names the item, mirroring the Skills
Everlasting Incense "Gated" chip. At `1`, the chip SHALL read "MS O". At `0`, no Mindscape
indicator is shown, keeping the untouched card uncluttered. The chip's colour
SHALL follow the investment gradient over 0–3. The chip's position in the
summary ordering is unchanged.

#### Scenario: Whole tree maxed shows check mark

- **WHEN** a Thief card renders its collapsed summary with `mindscapeProgress` `3`
- **THEN** an "MS ✓" chip is shown among the summary chips

#### Scenario: Venus-gated shows the gem chip

- **WHEN** a Thief card renders its collapsed summary with `mindscapeProgress` `2`
- **THEN** a "Gated" chip led by the Venus Gem icon is shown in the Mindscape position among the summary chips, and its accessible text names the Venus Gem

#### Scenario: Outer only shows O

- **WHEN** a Thief card renders its collapsed summary with `mindscapeProgress` `1`
- **THEN** an "MS O" chip is shown among the summary chips

#### Scenario: No indicator when not started

- **WHEN** a Thief card renders its collapsed summary with `mindscapeProgress` `0`
- **THEN** no Mindscape indicator is present

### Requirement: Mindscape edit toggle

The Thief card's edit body SHALL provide a single segmented control for
Mindscape progression, rendered in a "Mindscape" `ProgressSection` below the
Weapon section. The control SHALL offer the three milestone options "Outer",
"Inner", and "Venus" (in that order), with deselection allowed to return to
not started. Selecting "Inner" means the common-material Inner nodes are done
and the tree waits on the Venus Gem; selecting "Venus" means the whole tree
is done. The "Venus" option SHALL be led by the Venus Gem item icon
(decorative: the text already names the item) and its tooltip SHALL read
"Venus — Venus Gem spent, whole tree". The control SHALL be the shared segmented-buttons component with
investment coloring (matching the Awareness, Weapon-forge, and Skills rows),
not `.btn`. The section's value readout SHALL reflect the state: "Maxed" at
progress 3, "Venus-gated" at 2, "Outer" at 1, and an em-dash placeholder at 0.

#### Scenario: Mindscape section rendered below Weapon

- **WHEN** a Thief card's edit body renders
- **THEN** a "Mindscape" `ProgressSection` with the Outer/Inner/Venus segmented row appears below the Weapon section

#### Scenario: Selecting a milestone invokes the updater

- **WHEN** user selects "Outer", "Inner", or "Venus" in the Mindscape segmented row
- **THEN** the card invokes the field update handler with `mindscapeProgress` `1`, `2`, or `3` respectively

#### Scenario: Deselecting returns to not started

- **WHEN** user deselects the active Mindscape milestone
- **THEN** the card invokes the field update handler with `mindscapeProgress` `0`

#### Scenario: Section value reflects state

- **WHEN** the Mindscape section renders
- **THEN** its value readout is "Maxed" at `mindscapeProgress` `3`, "Venus-gated" at `2`, "Outer" at `1`, otherwise the em-dash placeholder

#### Scenario: Venus option carries the item icon

- **WHEN** the Mindscape segmented row renders
- **THEN** the "Venus" button shows the Venus Gem icon before its text and the icon has empty alternative text

### Requirement: Weapon rarity field

The system SHALL track the rarity of a Thief's equipped weapon as a **non-null**
integer in the set {2, 3, 4, 5}, defaulting to `2` (the lowest tier) on add.
Every Thief has the lowest-tier weapon equipped for free from day one, so the
rarity is always present and can never be cleared. There is no "untracked"
(`null`) weapon state.

#### Scenario: Default weapon rarity state

- **WHEN** a Thief is added to the roster
- **THEN** `weaponRarity` is `2`

#### Scenario: Weapon rarity set

- **WHEN** user selects a weapon rarity (2, 3, 4, or 5)
- **THEN** `weaponRarity` is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Weapon rarity cannot be cleared

- **WHEN** the weapon rarity control renders
- **THEN** it offers no deselect affordance; `weaponRarity` always holds one of 2, 3, 4, or 5

### Requirement: Weapon level field

The system SHALL track the level of a Thief's weapon as an integer in the range
1–80, defaulting to 1 on add. Updates SHALL be clamped to this range before
persisting. Weapon level is shared across all weapons on the same Thief in-game,
so this is effectively a per-Thief stat.

#### Scenario: Weapon level updated within range

- **WHEN** user sets a Thief's weapon level to a value between 1 and 80 inclusive
- **THEN** weapon level is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Weapon level clamped below minimum

- **WHEN** user sets a Thief's weapon level below 1
- **THEN** weapon level is clamped to 1 before update

#### Scenario: Weapon level clamped above maximum

- **WHEN** user sets a Thief's weapon level above 80
- **THEN** weapon level is clamped to 80 before update

### Requirement: Weapon forge field

The system SHALL track the forge level (dupe-based upgrade) of a Thief's
equipped weapon as an integer in the range 0–6, defaulting to 0 on add.
Updates SHALL be clamped to this range before persisting.

#### Scenario: Default weapon forge state

- **WHEN** a Thief is added to the roster
- **THEN** `weaponForge` is 0

#### Scenario: Weapon forge updated within range

- **WHEN** user sets a Thief's weapon forge to a value between 0 and 6 inclusive
- **THEN** weapon forge is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Weapon forge clamped to range

- **WHEN** user sets a Thief's weapon forge below 0 or above 6
- **THEN** weapon forge is clamped to 0 or 6 respectively before update

### Requirement: Weapon summary chip

The collapsed (read-only) state of the Thief card SHALL present weapon
investment as a single `StatChip`, always shown (rarity is never absent). The
chip SHALL display the equipped rarity and forge level (e.g., `⚔ 5★ F4`). The
chip color SHALL use `getProgressStyle` based on forge (0–6) to match the
investment-gradient language used by other chips.

#### Scenario: Weapon chip always shown

- **WHEN** a Thief card renders its collapsed summary with `weaponRarity` (e.g., 5) and `weaponForge` at 4
- **THEN** a `StatChip` with label `⚔ 5★ F4` is shown, colored via `getProgressStyle(weaponForge, 0, 6)`

#### Scenario: Weapon chip shown at default rarity

- **WHEN** a freshly added Thief card renders its collapsed summary (`weaponRarity` 2, `weaponForge` 0)
- **THEN** a `StatChip` with label `⚔ 2★ F0` is shown

### Requirement: Weapon edit section

The Thief card's edit body SHALL provide a "Weapon" `ProgressSection` after the
Awareness section, containing three controls:

1. **Rarity** — `SegmentedButtons` with options 2★, 3★, 4★, 5★ using
   `coloring="static"` and **no** `allowDeselect` (rarity is always one of the
   four options and cannot be cleared). Each option uses a rarity modifier class
   for per-star color coding.
2. **Level** — `LevelSlider` (1–80) with `getProgressStyle(weaponLevel, 1, 80)`
   gradient fill, matching the thief level slider.
3. **Forge** — `SegmentedButtons` with options F0–F6 using
   `coloring="investment"`, matching the awareness segmented-buttons pattern.

#### Scenario: Weapon section rendered after Awareness

- **WHEN** a Thief card's edit body renders
- **THEN** a "Weapon" `ProgressSection` appears below the Awareness section

#### Scenario: Rarity buttons use static coloring without deselect

- **WHEN** the weapon rarity control renders
- **THEN** it is a `SegmentedButtons` with `coloring="static"`, no `allowDeselect`, and four options (2★–5★)

#### Scenario: Level slider shows weapon level

- **WHEN** the weapon level slider renders
- **THEN** it uses `LevelSlider` with min=1, max=80, value=`weaponLevel`

#### Scenario: Forge buttons use investment coloring

- **WHEN** the weapon forge control renders
- **THEN** it is a `SegmentedButtons` with `coloring="investment"` and seven options (F0–F6)

#### Scenario: Weapon section value label reflects state

- **WHEN** `weaponRarity` is 5 with `weaponLevel` 45 and `weaponForge` 4
- **THEN** the `ProgressSection` value displays `5★ · Lv 45 · F4`

### Requirement: Revelation editor modal

The system SHALL provide a `RevelationEditorModal` opened from the Thief card's
revelation slot grid (each cell passes its slot as the anchor). The modal SHALL follow the
canonical build-preference editor modal layout pattern defined in the `shared-ui-components`
spec — `Modal` shell, `.modal-tabs` with `.tab-btn` for "Equip Cards" and "Build Preferences"
tabs, a `.revelation-editor-body` flex-column container, and `FormGroup` components grouped in
per-slot cards. Per-game CSS SHALL define only the body layout rule.

The modal SHALL receive the current thief, an optional anchor slot (scrolled into view on
mount per the `shared-equipment-editor` contract), and callbacks for slot updates and
preference saves. It SHALL NOT be inline in the card's edit collapse body.

#### Scenario: Modal opens from slot grid

- **WHEN** user clicks a cell in the Thief card's revelation slot grid
- **THEN** the `RevelationEditorModal` opens showing the Equip tab with that slot's card scrolled into view

#### Scenario: Modal closes

- **WHEN** user clicks close or the overlay
- **THEN** the modal closes and no state is lost (changes are saved on interaction, not on close)

#### Scenario: Tab switching

- **WHEN** user clicks the "Preferences" tab
- **THEN** the preferences panel is shown; clicking "Equip" returns to the slot editors

### Requirement: Revelation modal — Equip tab

The Equip tab SHALL render per-slot card editors for all 5 slots (Sun, Moon, Star,
Sky, Space). Each slot editor presents: a `Select` for the set (Heavens catalog for
sun/moon/star/sky; Space catalog for space), a `Select` for main stat (filtered by
slot from `MAIN_STATS`; disabled for Sun and Space since they're fixed), and a
`SubStatList` for substats (stat-value variant, max 4 entries, stat options from
`SUB_STATS` pool excluding the card's main stat).

#### Scenario: Slot editor renders set dropdown

- **WHEN** the Equip tab renders a Heavens slot
- **THEN** a `Select` dropdown lists all Heavens sets plus a "None" option

#### Scenario: Main stat dropdown respects slot

- **WHEN** the Moon slot editor renders its main stat dropdown
- **THEN** only Moon-valid main stats are listed (ATK%, DEF%, HP%, HP Recovery%, DMG Multiplier%)

#### Scenario: Sun slot main stat is fixed

- **WHEN** the Sun slot editor renders
- **THEN** main stat is displayed as "Flat HP" without a dropdown (or a disabled dropdown)

#### Scenario: Substats exclude main stat

- **WHEN** a Moon card has main stat "ATK%"
- **THEN** the substat picker excludes "ATK%" from available options

#### Scenario: Substat limit enforced

- **WHEN** a card already has 4 substats
- **THEN** no additional substats can be added

### Requirement: Revelation modal — Preferences tab

The Preferences tab SHALL contain, in order: preferred Space set (`Select`),
preferred Heavens set (`Select`) — Space first, matching the Space-first rule for
every set-display surface — then a main stat `PreferenceChain` for Moon/Star/Sky
(each filtered to the slot's valid main stats), a substat `PreferenceChain` (full
`SUB_STATS` pool), and a `BuildComments` field for free-text build notes.

#### Scenario: Preferred set dropdowns

- **WHEN** the Preferences tab renders
- **THEN** Heavens and Space set dropdowns show all sets from their respective catalogs

#### Scenario: Main stat chain for Star slot

- **WHEN** user edits Star main stat preferences
- **THEN** only Star-valid stats are offered in the chain picker (ATK%, DEF%, HP%, Crit Rate%, Crit Multiplier%, Ailment Accuracy%)

#### Scenario: Substat preference chain

- **WHEN** user edits substat preferences
- **THEN** all 13 substats from the shared pool are available in the chain picker

#### Scenario: Comments edited

- **WHEN** user enters text in the `BuildComments` field
- **THEN** `revelationPreferences.comments` is updated and queued for persistence

### Requirement: P5X card fixed-height collapsed summary

The P5X Thief card SHALL reserve a fixed two-line height for its collapsed summary
chip row via the shared `GameCardShell` opt-in reserve (see `shared-card-collapse`),
so that cards whose chips occupy only one line report the same measured summary
height as cards whose chips occupy two lines. Because every summary chip — including
the `Rev {n}/5` count chip — now has a fixed, set-independent width, the worst-case
chip row is bounded to two lines, so this reserve yields a uniform collapsed body
height across the P5X roster grid.

#### Scenario: One-line card reserves two chip lines

- **WHEN** a Thief card's summary chips fit on a single line
- **THEN** the chip row still reserves the height of two chip lines, matching a two-line card's summary height

#### Scenario: Uniform collapsed height across the grid

- **WHEN** the P5X roster renders a mix of Thieves with one-line and two-line chip rows
- **THEN** every collapsed card body has the same height

### Requirement: Thief card Target Build readout

The Thief card's edit body SHALL render a read-only "Target Build" `ProgressSection` when any revelation preference is set (a preferred set, any main-stat chain entry, any substat chain entry, or comments), displaying the preferred Heavens/Space sets, the per-slot main-stat chains, the substat chain (stat badges with operator badges), and comments. When no preference is set, the section SHALL NOT render.

#### Scenario: Readout shows preference chains

- **WHEN** a Thief has a preferred Heavens set and a Moon main-stat chain and the card is in editing state
- **THEN** the Target Build section shows the set name and the Moon chain as stat badges with operator badges

#### Scenario: No readout without preferences

- **WHEN** a Thief has default (empty) revelation preferences
- **THEN** no Target Build section renders in the edit body

### Requirement: P5X roster filter facets

The P5X roster toolbar SHALL declare five filter facets holding eleven chips
through the shared `roster-predicate-filter` pattern (off by default,
page-local, composing with search and sort), rendered as a matrix in this
order — the card summary's Weapon → Mindscape → Core → Revelations → Skills sequence:

| facet       | mode  | chip            | keeps thieves where                                                                                                                                                                                     | single-chip no-match copy                               |
| ----------- | ----- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Weapon      | `any` | `Sub-5★`        | `weaponRarity < 5`                                                                                                                                                                                      | `No thieves with a sub-5★ weapon.`                      |
| Weapon      | `any` | `Under Lv 80`   | `weaponLevel < 80`                                                                                                                                                                                      | `No thieves with a weapon below Lv 80.`                 |
| Mindscape   | `one` | `No Outer`      | `mindscapeProgress === 0`                                                                                                                                                                               | `No thieves without Outer Mindscape.`                   |
| Mindscape   | `one` | `Inner pending` | `mindscapeProgress === 1`                                                                                                                                                                               | `No thieves with Outer done and Inner pending.`         |
| Mindscape   | `one` | `Venus-gated`   | `mindscapeProgress === 2`                                                                                                                                                                               | `No Venus-gated thieves found.`                         |
| Core        | `one` | `Not activated` | `hasMindscapeCore && mindscapeCoreProgress === 0`                                                                                                                                                       | `No eligible thieves without Mindscape Core activated.` |
| Core        | `one` | `Unfinished`    | `hasMindscapeCore && mindscapeCoreProgress` is 1–4                                                                                                                                                      | `No thieves with Mindscape Core unfinished.`            |
| Revelations | `any` | `Open slots`    | fewer than five equipped revelation cards (a card without a set does not count, the same test as the card's `Rev n/5` chip)                                                                             | `No thieves with open revelation slots.`                |
| Revelations | `any` | `No build`      | no revelation Target Build is set — no Heavens set, no Space set, no sub-stat chain, and no Moon/Star/Sky main-stat chain (the same test the revelation scorer uses for its insufficient-data sentinel) | `No thieves without a revelation Target Build.`         |
| Skills      | `one` | `Under Lv 8`    | `skillProgress === 0`                                                                                                                                                                                   | `No thieves with skills below Lv8.`                     |
| Skills      | `one` | `Rose-gated`    | `skillProgress === 1`                                                                                                                                                                                   | `No rose-gated thieves found.`                          |

Every chip label is a noun phrase naming the missing progression; no chip
label carries a dimension prefix, a `<` threshold, or a `✗` glyph. The
Mindscape, Core, and Skills facets are `one` mode: within each at most one chip is
active and the facet renders as one joined segment (three chips for Mindscape,
two for Core and Skills). `Venus-gated` mirrors `Rose-gated`: both keep
thieves stalled on a rare item, and each declares that item's icon (Venus Gem,
Everlasting Incense), which leads the chip in the editor and its summary pill.
The icon never enters the chip's text, so ghost tags, no-match copy, pill
labels, and accessible names read the plain label (`Skills · Rose-gated`).
Each gate chip's inactive tooltip names the item: `Show only thieves waiting on
Everlasting Incense` and `Show only thieves whose Inner Mindscape waits on a
Venus Gem`. Both Core chips keep only
thieves whose catalog entry sets `hasMindscapeCore`; an ineligible thief never
matches either, whatever its stored Core progress. Weapon and Revelations are
`any` mode. Chips across facets compose as a logical AND; when two or more
chips are active and nothing matches, the no-match copy is the generic
`No thieves match the active filters.` The `No build` predicate and the
revelation scorer SHALL share one preference-presence definition so the chip
and the score badge never disagree.

#### Scenario: Facet rows render in card order

- **WHEN** the P5X roster view renders with tracked thieves
- **THEN** the filter row shows five labelled group rows, top to bottom "Weapon", "Mindscape", "Core", "Revelations", "Skills", holding in order `Sub-5★`, `Under Lv 80`; `No Outer`, `Inner pending`, `Venus-gated`; `Not activated`, `Unfinished`; `Open slots`, `No build`; `Under Lv 8`, `Rose-gated`

#### Scenario: Mindscape and Skills render as joined segments

- **WHEN** the filter row renders
- **THEN** the Mindscape chip trio and the Core and Skills chip pairs each render as one joined segmented pill, while the Weapon and Revelations pairs render as spaced pills

#### Scenario: Weapon-rarity chip narrows roster

- **WHEN** user activates `Sub-5★`
- **THEN** only thieves with `weaponRarity < 5` are shown

#### Scenario: Weapon-level chip narrows roster

- **WHEN** user activates `Under Lv 80`
- **THEN** only thieves with `weaponLevel < 80` are shown; a thief with a 5★ weapon at Lv 79 is shown, one at Lv 80 is not

#### Scenario: Weapon chips toggle independently

- **WHEN** user activates `Sub-5★` and then `Under Lv 80`
- **THEN** both are active and only thieves with `weaponRarity < 5` AND `weaponLevel < 80` are shown

#### Scenario: Outer-Mindscape chip narrows roster

- **WHEN** user activates `No Outer`
- **THEN** only thieves with `mindscapeProgress === 0` are shown; thieves at `1`, `2`, or `3` are excluded

#### Scenario: Inner-Mindscape chip narrows roster

- **WHEN** user activates `Inner pending`
- **THEN** only thieves with `mindscapeProgress === 1` are shown; thieves at `0`, `2`, or `3` are excluded

#### Scenario: Venus-gated chip narrows roster

- **WHEN** user activates `Venus-gated`
- **THEN** only thieves with `mindscapeProgress === 2` are shown; thieves at `0`, `1`, or `3` are excluded

#### Scenario: Card held after the Venus Gem is spent mid-edit

- **WHEN** `Venus-gated` is active and the user sets a rendered thief's Mindscape to Venus
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Mindscape · Venus-gated` until the edit commits, then plays its exit animation

#### Scenario: Mindscape chips are mutually exclusive

- **WHEN** `No Outer` is active and the user clicks `Venus-gated`
- **THEN** `Venus-gated` becomes active, `No Outer` becomes inactive, and the roster shows thieves at `mindscapeProgress === 2`

#### Scenario: Clicking the active Mindscape chip clears the facet

- **WHEN** `Inner pending` is active and the user clicks it
- **THEN** no Mindscape chip is active and the roster widens accordingly

#### Scenario: Not-activated Core chip narrows roster

- **WHEN** user activates `Not activated`
- **THEN** only eligible thieves with `mindscapeCoreProgress === 0` are shown; ineligible thieves are excluded

#### Scenario: Unfinished Core chip narrows roster

- **WHEN** user activates `Unfinished`
- **THEN** only eligible thieves with `mindscapeCoreProgress` from 1 to 4 are shown; thieves at `0` or `5` are excluded

#### Scenario: Ineligible thief never matches a Core chip

- **WHEN** a thief's catalog entry has `hasMindscapeCore` `false` and its stored Core progress is 2, and either Core chip is active
- **THEN** that thief is not shown

#### Scenario: Core chips are mutually exclusive

- **WHEN** `Not activated` is active and the user clicks `Unfinished`
- **THEN** `Unfinished` becomes active, `Not activated` becomes inactive, and the roster shows eligible thieves with Core progress 1–4

#### Scenario: Open-slots chip narrows roster

- **WHEN** user activates `Open slots`
- **THEN** only thieves whose equipped-card count is 0–4 are shown; a thief with five slot entries one of which has no set counts as four and is shown

#### Scenario: No-build chip narrows roster

- **WHEN** user activates `No build`
- **THEN** only thieves whose revelation preferences have no Heavens set, no Space set, no sub-stat chain, and empty Moon/Star/Sky main-stat chains are shown, regardless of how many cards they have equipped

#### Scenario: No-build chip agrees with the score badge

- **WHEN** a thief has cards equipped and the `No build` chip keeps it
- **THEN** that thief's revelation score is the insufficient-data sentinel and no score badge is shown

#### Scenario: Skills-below-Lv8 chip narrows roster

- **WHEN** user activates `Under Lv 8`
- **THEN** only thieves with `skillProgress === 0` are shown

#### Scenario: Rose-gated chip narrows roster

- **WHEN** user activates `Rose-gated`
- **THEN** only thieves with `skillProgress === 1` are shown

#### Scenario: Skills chips are mutually exclusive

- **WHEN** `Rose-gated` is active and the user clicks `Under Lv 8`
- **THEN** `Under Lv 8` becomes active, `Rose-gated` becomes inactive, and the roster shows thieves at `skillProgress === 0`

#### Scenario: Chips across facets compose as AND

- **WHEN** `No Outer`, `Sub-5★`, and `Rose-gated` are active
- **THEN** only thieves with `mindscapeProgress === 0` AND `weaponRarity < 5` AND `skillProgress === 1` are shown, and the no-match copy (when none does) is `No thieves match the active filters.`

#### Scenario: Chips compose with search and sort

- **WHEN** `Sub-5★` is active, sort is LEVEL, and user searches "fire"
- **THEN** only sub-5★-weapon thieves matching "fire" are shown, sorted by level descending (favorites first)

#### Scenario: Deactivating a chip restores the roster

- **WHEN** user deactivates the only active chip
- **THEN** all tracked thieves (matching current search/sort) are shown again

#### Scenario: Single-chip empty states use the chip's copy

- **WHEN** exactly one chip is active and no thief matches it
- **THEN** the roster shows that chip's no-match copy from the table above

#### Scenario: Card held after Outer is set mid-edit

- **WHEN** `No Outer` is active and the user sets a rendered thief's Mindscape to Outer
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Mindscape · No Outer` until the edit commits, then plays its exit animation

#### Scenario: Card held after Inner is set mid-edit

- **WHEN** `Inner pending` is active and the user sets a rendered thief's Mindscape to Inner
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Mindscape · Inner pending` until the edit commits, then plays its exit animation

#### Scenario: Card held until the revelation editor closes

- **WHEN** `Open slots` is active and the user equips a thief's fifth card in the revelation editor
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Revelations · Open slots` until the editor closes, then plays its exit animation

#### Scenario: Card held after a Target Build is saved

- **WHEN** `No build` is active and the user saves a Heavens set preference for a rendered thief in the revelation editor
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Revelations · No build` until the editor closes, then plays its exit animation

#### Scenario: Gate chips show their item icons

- **WHEN** the filter editor renders, and `Rose-gated` is applied
- **THEN** the `Venus-gated` and `Rose-gated` editor chips each show their item icon before the label, the summary pill reads `Skills · Rose-gated` led by the Everlasting Incense icon, and the pill's accessible name is `Remove filter Skills · Rose-gated`

### Requirement: Thief Mindscape Core progress field

The system SHALL track a Thief's Mindscape Core progress as an ordered integer
field `mindscapeCoreProgress` in the range 0–5, defaulting to `0` on add: `0`
none, `1` Strengthen Mindscape, `2` Increase Level Cap 1, `3` Increase Level Cap 2,
`4` Enhance Attribute 1, `5` Enhance Attribute 2. Each stage requires the one
before, so the single value expresses every legal state. The game's later Add
Skill stages are not tracked. Updates SHALL be clamped to 0–5, are optimistic,
and are persisted via debounced save to the DB column `mindscape_core_progress`
(`CHECK 0..5`). The value is kept whatever the catalog's `hasMindscapeCore` says.

#### Scenario: Default Core progress

- **WHEN** a Thief is added to the roster
- **THEN** `mindscapeCoreProgress` is `0`

#### Scenario: Progress updated within range

- **WHEN** user sets a Thief's Core progress to a value from 0 to 5
- **THEN** the value is updated in local state immediately and queued for DB write via debounced save

#### Scenario: Progress clamped to range

- **WHEN** an update would set `mindscapeCoreProgress` outside 0–5
- **THEN** the value is clamped to the range before update

### Requirement: Thief level cap

The system SHALL derive a Thief's level cap from one pure function of the
catalog's `hasMindscapeCore` and the tracked `mindscapeCoreProgress`: 100 when
eligible and progress ≥ 3 (Increase Level Cap 2), 90 when eligible and progress
is 2 (Increase Level Cap 1), otherwise 80. The cap is never stored and never
clamps the level.

#### Scenario: Cap follows Core Advancement

- **WHEN** an eligible Thief's Core progress is 0 or 1, then 2, then 3 or above
- **THEN** its level cap is 80, then 90, then 100

#### Scenario: Ineligible Thief stays at 80

- **WHEN** a Thief's catalog entry has `hasMindscapeCore` `false` and its stored Core progress is 3
- **THEN** its level cap is 80

#### Scenario: Lowering Core progress keeps the level

- **WHEN** a Thief at level 95 has its Core progress lowered from 3 to 1
- **THEN** its stored level stays 95

### Requirement: Level over-cap flag

The Thief card SHALL show the level against the Thief's cap and flag a level
above it. The Level section value SHALL read `{level} / {cap}`; when
`level > cap` it SHALL append a `⚠` with a title naming the cap. The level
slider's max SHALL be `max(cap, level)`, so rendering or first touching the
slider never changes a stored level above the cap.

#### Scenario: Readout uses the cap

- **WHEN** an eligible Thief at Increase Level Cap 1 and level 85 renders its edit body
- **THEN** the Level section value reads `85 / 90` with no warning

#### Scenario: Level above cap is flagged

- **WHEN** a Thief at level 95 has a level cap of 80
- **THEN** the Level section value reads `95 / 80` followed by a `⚠` whose title names the cap of 80

#### Scenario: Slider does not pull an over-cap level down

- **WHEN** a Thief at level 95 with a cap of 80 renders its level slider
- **THEN** the slider's max is 95 and its value is 95

### Requirement: Mindscape Core edit section

When the catalog's `hasMindscapeCore` is `true`, the Thief card's edit body
SHALL render a "Mindscape Core" `ProgressSection` directly below the Mindscape
section, holding one shared `SegmentedButtons` row with investment coloring,
cumulative fill (each stage needs the one before), compact size, and
deselection allowed. Its five options, in order, SHALL be the stages Strengthen
Mindscape, Increase Level Cap 1, Increase Level Cap 2, Enhance Attribute 1 and
Enhance Attribute 2, named as in the game, mapping to values 1–5; deselecting
returns to `0`. The game's unreleased Add Skill stages SHALL NOT be shown. So
the row fits one line from the 280 px desktop card width up (on a narrower card
it wraps whole options, never clipping a label), each option is labelled
`Unlock`, `Cap 1`, `Cap 2`, `Attr 1`, `Attr 2`, with the full stage name as its
title and accessible name. The section value SHALL read the active option's
short label, or the em-dash placeholder at `0`. When `hasMindscapeCore` is
`false` the section SHALL NOT render.

#### Scenario: Section shown for an eligible Thief

- **WHEN** an eligible Thief's card renders its edit body
- **THEN** a "Mindscape Core" section with the five stage options appears directly below the Mindscape section

#### Scenario: Options use the game's stage names

- **WHEN** an eligible Thief's card renders its Mindscape Core row
- **THEN** its options read `Unlock`, `Cap 1`, `Cap 2`, `Attr 1`, `Attr 2`, with accessible names `Strengthen Mindscape`, `Increase Level Cap 1`, `Increase Level Cap 2`, `Enhance Attribute 1`, `Enhance Attribute 2`, and no Add Skill option is present

#### Scenario: Section value reads the short label

- **WHEN** an eligible Thief with Core progress 3 renders its edit body
- **THEN** the Mindscape Core section value reads `Cap 2`

#### Scenario: Section hidden for an ineligible Thief

- **WHEN** a Thief with `hasMindscapeCore` `false` renders its edit body
- **THEN** no "Mindscape Core" section is present

#### Scenario: Selecting a stage invokes the updater

- **WHEN** user selects "Increase Level Cap 2"
- **THEN** the card invokes the Core update handler with `3`

#### Scenario: Deselecting returns to none

- **WHEN** user deselects the active stage
- **THEN** the card invokes the Core update handler with `0`

### Requirement: Mindscape Core summary chip

The collapsed Thief card SHALL show a Core chip when `hasMindscapeCore` is
`true` and `mindscapeCoreProgress` is above `0`: `Core {n}` for 1–4 and
`Core ✓` at 5, colored via `getProgressStyle(n, 0, 5)`, placed directly after
the Mindscape chip. Otherwise no Core chip is shown.

#### Scenario: Partial progress shows the stage number

- **WHEN** an eligible Thief with Core progress 2 renders its collapsed summary
- **THEN** a `Core 2` chip appears directly after the Mindscape chip

#### Scenario: Full progress shows a check

- **WHEN** an eligible Thief with Core progress 5 renders its collapsed summary
- **THEN** a `Core ✓` chip is shown

#### Scenario: No chip at zero or when ineligible

- **WHEN** a Thief's Core progress is 0, or its `hasMindscapeCore` is `false`
- **THEN** no Core chip is shown
