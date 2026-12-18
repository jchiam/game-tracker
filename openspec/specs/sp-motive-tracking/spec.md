# sp-motive-tracking Specification

## Purpose

Per-character Motive tracking for Silver Palace: the equipped Motive (id, level 1–80, rank 1–5 shown R1–R5), the Identity-scoped Motive picker, the ordered preferred-Motives list, the equipped-vs-preferred match badge, and the card's Motive summary line and edit sections.

## Requirements

### Requirement: Equipped Motive fields

The system SHALL track one equipped Motive per Character as fields on the tracked character row, never as independently tracked Motives: `motiveId` (catalog id or `null`), `motiveLevel` (integer 1–80), and `motiveRank` (integer 1–5, where one owned copy is rank 1). Defaults on add: `null`, 1, 1. Level and rank updates SHALL be clamped to range before persisting. A tracked row that lacks a Motive column SHALL load with these defaults.

#### Scenario: Motive equipped

- **WHEN** user selects a Motive from the picker
- **THEN** `motiveId` is set to that Motive's id in local state immediately and queued for DB write via debounced save

#### Scenario: Motive unequipped

- **WHEN** user clears the Motive selection
- **THEN** `motiveId` is set to `null`; `motiveLevel` and `motiveRank` retain their values but are not displayed in the summary

#### Scenario: Motive level and rank updated

- **WHEN** user sets the Motive level to a value in 1–80 or the rank to 1–5
- **THEN** the value is updated optimistically and queued for DB write

#### Scenario: Motive level and rank clamped

- **WHEN** an update would set the Motive level outside 1–80 or the rank outside 1–5
- **THEN** the persisted value is clamped to the nearest bound

#### Scenario: Row without Motive columns

- **WHEN** a tracked character row with no Motive values is loaded
- **THEN** it carries `motiveId: null`, `motiveLevel: 1`, `motiveRank: 1`, and an empty preference list

### Requirement: Motive limits in one file

The Motive bounds SHALL be the constants `SP_MOTIVE_MAX_LEVEL` (80), `SP_MOTIVE_MIN_RANK` (1), and `SP_MOTIVE_MAX_RANK` (5) in `src/hooks/silver-palace/characterLimits.ts`, paired with the CHECKs on `sp_tracked_characters`. The slider maximum, the rank control, and the clamps in `updateMotive` SHALL all read these constants, so a change to the rank cap is made in that one file plus a migration.

#### Scenario: Rank cap widened

- **WHEN** `SP_MOTIVE_MAX_RANK` is raised and the `motive_rank` CHECK is widened to match
- **THEN** the rank control offers the new top rank and updates clamp to it, with no other code change

### Requirement: Motive rank displayed with R prefix

A Motive's rank SHALL be displayed as `R{n}` (R1–R5) and edited with a single-select segmented control. The `R` prefix is presentation only: the stored value is the integer.

#### Scenario: Rank rendered

- **WHEN** the card renders a Motive rank value `n`
- **THEN** it is shown as `R{n}` (e.g. `R1`, `R5`)

### Requirement: Motive picker scoped to the Character's Identity

The Motive picker and the preferred-Motives options SHALL offer the catalog Motives whose `identity` equals the Character's `identity`, sorted by rarity descending then name ascending, each labelled `{name} ({rarity}★)`. A currently equipped Motive that falls outside that set SHALL be appended to both option lists, so a stored id never renders as a blank selection and the Motive in use can still be ranked. The picker SHALL always offer a "No Motive" option first.

#### Scenario: Options filtered by Identity

- **WHEN** a Hero character's card renders its Motive picker
- **THEN** the options are the Hero Motives from the catalog, 5★ first, alphabetical within a rarity, after "No Motive"

#### Scenario: No Motive chosen

- **WHEN** user selects "No Motive"
- **THEN** `motiveId` is set to `null`

#### Scenario: Equipped off-Identity Motive kept visible

- **WHEN** a character's `motiveId` names a Motive whose Identity differs from the character's
- **THEN** that Motive is appended to the picker options so the selection still displays and can be changed

#### Scenario: Same-named Motives both offered

- **WHEN** two Motives of the character's Identity share a name but have distinct ids
- **THEN** both appear as separate options and selecting one stores that option's id

#### Scenario: No Motive of that Identity

- **WHEN** no catalog Motive shares the character's Identity and none is equipped
- **THEN** the picker shows only "No Motive" and the summary renders the empty dash

### Requirement: Preferred Motives list

The system SHALL track an ordered list of preferred Motives per Character as `motivePreferences`: an array of catalog ids, highest priority first, with no duplicates and no comparison operators, defaulting to an empty array on add. It SHALL be persisted as a single ordered array column (`motive_preferences`) via the field-update path (`updateMotivePreferences`, which removes duplicates) — never as preference rows. It SHALL be edited as a ranked list (`PreferenceChain variant="ranked-list"`).

#### Scenario: Preference added

- **WHEN** user adds a Motive to the preferred list
- **THEN** its id is appended to `motivePreferences` and the array is queued for DB write

#### Scenario: Preference reordered or removed

- **WHEN** user moves a preferred Motive up or down, or removes it
- **THEN** `motivePreferences` reflects the new ranking and is queued for DB write

#### Scenario: Duplicate rejected

- **WHEN** a Motive already in `motivePreferences` would be added again
- **THEN** the stored list holds that id once

### Requirement: Equipped-vs-preferred match badge

The card SHALL render the shared `.pref-match-badge` reporting whether the equipped Motive is in `motivePreferences` and at which rank. Both sides are catalog ids, so the rank is the equipped id's index in the list. Colour SHALL use the shared rust→teal progress language: first choice reads full, lower ranks step toward rust, an equipped Motive absent from a non-empty list reads `Off-build`. The badge SHALL NOT render when the list is empty or no Motive is equipped.

#### Scenario: Equipped Motive is first choice

- **WHEN** `motiveId` equals index 0 of a non-empty `motivePreferences`
- **THEN** the badge shows `#1` in the full (teal) colour

#### Scenario: Equipped Motive is a lower choice

- **WHEN** `motiveId` equals index 2 of `motivePreferences`
- **THEN** the badge shows `#3`, stepped toward rust

#### Scenario: Equipped Motive not preferred

- **WHEN** `motiveId` is set and absent from a non-empty `motivePreferences`
- **THEN** the badge shows `Off-build` in the rust colour

#### Scenario: No preferences or no Motive

- **WHEN** `motivePreferences` is empty or `motiveId` is `null`
- **THEN** no match badge is rendered

### Requirement: Motive summary line and edit sections

The collapsed card SHALL show one Motive summary line, the first of its summary lines, as text with no Motive icon: name, level, rank and the match badge, or a dimmed dash when no Motive is equipped. The expanded card SHALL present a **Motive** section (picker, level slider, rank control) followed by a **Preferred Motives** section (ranked list), after the Level, Psyche, and Avatar sections and before the Implements group. Both editors SHALL live in the shared Game Card Shell's edit body, hidden (`aria-hidden`) while the card is collapsed.

#### Scenario: Summary with Motive equipped

- **WHEN** a character has a Motive equipped at level 80, rank 2
- **THEN** the collapsed card shows `{name} · Lv 80 · R2` on the summary line

#### Scenario: Summary without Motive

- **WHEN** a character has no Motive equipped
- **THEN** the summary line renders a dimmed dash and no match badge

#### Scenario: Editors only in edit mode

- **WHEN** the card is collapsed
- **THEN** the Motive picker and the preferred-Motives list sit in the shell's edit body, which is collapsed and marked `aria-hidden`; both are shown when the card is expanded

#### Scenario: Section order

- **WHEN** the card is expanded
- **THEN** the Motive section follows the Level, Psyche, and (when present) Avatar sections, the Preferred Motives section follows it, and the Implements group comes last
