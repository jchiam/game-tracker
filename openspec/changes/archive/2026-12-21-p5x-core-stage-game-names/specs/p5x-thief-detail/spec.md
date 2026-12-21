## MODIFIED Requirements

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
