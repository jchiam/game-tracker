# Spec Delta

## MODIFIED Requirements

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

### Requirement: P5X roster filter facets

The P5X roster toolbar SHALL declare five filter facets holding ten chips
through the shared `roster-predicate-filter` pattern (off by default,
page-local, composing with search and sort), rendered as a matrix in this
order — the card summary's Weapon → Mindscape → Core → Revelations → Skills sequence:

| facet       | mode  | chip            | keeps thieves where                                                                                                                                                                                     | single-chip no-match copy                               |
| ----------- | ----- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Weapon      | `any` | `Sub-5★`        | `weaponRarity < 5`                                                                                                                                                                                      | `No thieves with a sub-5★ weapon.`                      |
| Weapon      | `any` | `Under Lv 80`   | `weaponLevel < 80`                                                                                                                                                                                      | `No thieves with a weapon below Lv 80.`                 |
| Mindscape   | `one` | `No Outer`      | `mindscapeProgress === 0`                                                                                                                                                                               | `No thieves without Outer Mindscape.`                   |
| Mindscape   | `one` | `No Inner`      | `mindscapeProgress === 1`                                                                                                                                                                               | `No thieves with Outer done and Inner pending.`         |
| Core        | `one` | `Not activated` | `hasMindscapeCore && mindscapeCoreProgress === 0`                                                                                                                                                       | `No eligible thieves without Mindscape Core activated.` |
| Core        | `one` | `Unfinished`    | `hasMindscapeCore && mindscapeCoreProgress` is 1–4                                                                                                                                                      | `No thieves with Mindscape Core unfinished.`            |
| Revelations | `any` | `Open slots`    | fewer than five equipped revelation cards (a card without a set does not count, the same test as the card's `Rev n/5` chip)                                                                             | `No thieves with open revelation slots.`                |
| Revelations | `any` | `No build`      | no revelation Target Build is set — no Heavens set, no Space set, no sub-stat chain, and no Moon/Star/Sky main-stat chain (the same test the revelation scorer uses for its insufficient-data sentinel) | `No thieves without a revelation Target Build.`         |
| Skills      | `one` | `Under Lv 8`    | `skillProgress === 0`                                                                                                                                                                                   | `No thieves with skills below Lv8.`                     |
| Skills      | `one` | `🌹 Rose-gated` | `skillProgress === 1`                                                                                                                                                                                   | `No rose-gated thieves found.`                          |

Every chip label is a noun phrase naming the missing progression; no chip
label carries a dimension prefix, a `<` threshold, or a `✗` glyph. The
Mindscape, Core, and Skills facets are `one` mode: within each at most one chip is
active and the pair renders as one joined segment. Both Core chips keep only
thieves whose catalog entry sets `hasMindscapeCore`; an ineligible thief never
matches either, whatever its stored Core progress. Weapon and Revelations are
`any` mode. Chips across facets compose as a logical AND; when two or more
chips are active and nothing matches, the no-match copy is the generic
`No thieves match the active filters.` The `No build` predicate and the
revelation scorer SHALL share one preference-presence definition so the chip
and the score badge never disagree.

#### Scenario: Facet rows render in card order

- **WHEN** the P5X roster view renders with tracked thieves
- **THEN** the filter row shows five labelled group rows, top to bottom "Weapon", "Mindscape", "Core", "Revelations", "Skills", holding in order `Sub-5★`, `Under Lv 80`; `No Outer`, `No Inner`; `Not activated`, `Unfinished`; `Open slots`, `No build`; `Under Lv 8`, `🌹 Rose-gated`

#### Scenario: Mindscape and Skills render as joined segments

- **WHEN** the filter row renders
- **THEN** the Mindscape, Core, and Skills chip pairs each render as one joined segmented pill, while the Weapon and Revelations pairs render as spaced pills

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
- **THEN** only thieves with `mindscapeProgress === 0` are shown; thieves at `1` or `2` are excluded

#### Scenario: Inner-Mindscape chip narrows roster

- **WHEN** user activates `No Inner`
- **THEN** only thieves with `mindscapeProgress === 1` are shown; thieves at `0` or `2` are excluded

#### Scenario: Mindscape chips are mutually exclusive

- **WHEN** `No Outer` is active and the user clicks `No Inner`
- **THEN** `No Inner` becomes active, `No Outer` becomes inactive, and the roster shows thieves at `mindscapeProgress === 1`

#### Scenario: Clicking the active Mindscape chip clears the facet

- **WHEN** `No Inner` is active and the user clicks it
- **THEN** neither Mindscape chip is active and the roster widens accordingly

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

- **WHEN** user activates `🌹 Rose-gated`
- **THEN** only thieves with `skillProgress === 1` are shown

#### Scenario: Skills chips are mutually exclusive

- **WHEN** `🌹 Rose-gated` is active and the user clicks `Under Lv 8`
- **THEN** `Under Lv 8` becomes active, `🌹 Rose-gated` becomes inactive, and the roster shows thieves at `skillProgress === 0`

#### Scenario: Chips across facets compose as AND

- **WHEN** `No Outer`, `Sub-5★`, and `🌹 Rose-gated` are active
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

- **WHEN** `No Inner` is active and the user sets a rendered thief's Mindscape to Inner
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Mindscape · No Inner` until the edit commits, then plays its exit animation

#### Scenario: Card held until the revelation editor closes

- **WHEN** `Open slots` is active and the user equips a thief's fifth card in the revelation editor
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Revelations · Open slots` until the editor closes, then plays its exit animation

#### Scenario: Card held after a Target Build is saved

- **WHEN** `No build` is active and the user saves a Heavens set preference for a rendered thief in the revelation editor
- **THEN** the card stays in the grid dimmed with the ghost tag `no longer matches Revelations · No build` until the editor closes, then plays its exit animation

## ADDED Requirements

### Requirement: Thief Mindscape Core progress field

The system SHALL track a Thief's Mindscape Core progress as an ordered integer
field `mindscapeCoreProgress` in the range 0–5, defaulting to `0` on add: `0`
none, `1` Activated, `2` Advancement 1, `3` Advancement 2, `4` Amplification 1,
`5` Amplification 2. Each stage requires the one before, so the single value
expresses every legal state. Updates SHALL be clamped to 0–5, are optimistic,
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
eligible and progress ≥ 3 (Advancement 2), 90 when eligible and progress is 2
(Advancement 1), otherwise 80. The cap is never stored and never clamps the
level.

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

- **WHEN** an eligible Thief at Advancement 1 and level 85 renders its edit body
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
deselection allowed. Its five options, in order, SHALL be the stages Activated,
Advancement 1, Advancement 2, Amplification 1, Amplification 2, mapping to
values 1–5; deselecting returns to `0`. So the row fits one line from the
280 px desktop card width up (on a narrower card it wraps whole options, never
clipping a label), each option is labelled `Act`, `Adv 1`, `Adv 2`, `Amp 1`, `Amp 2`, with
the full stage name as its title and accessible name. The section value SHALL
read the active option's short label, or the em-dash placeholder at `0`. When
`hasMindscapeCore` is `false` the section SHALL NOT render.

#### Scenario: Section shown for an eligible Thief

- **WHEN** an eligible Thief's card renders its edit body
- **THEN** a "Mindscape Core" section with the five stage options appears directly below the Mindscape section

#### Scenario: Section hidden for an ineligible Thief

- **WHEN** a Thief with `hasMindscapeCore` `false` renders its edit body
- **THEN** no "Mindscape Core" section is present

#### Scenario: Selecting a stage invokes the updater

- **WHEN** user selects "Advancement 2"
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
