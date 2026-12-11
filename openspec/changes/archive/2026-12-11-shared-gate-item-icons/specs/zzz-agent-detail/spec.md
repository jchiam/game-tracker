## MODIFIED Requirements

### Requirement: Pass-gated summary indicator

The collapsed (read-only) state of the agent card SHALL derive a **Pass-gated** state as
`skillProgress === 1` and present it as a distinct "Gated" summary chip led by the Hamster Cage
Pass item icon, whose alt text is "Hamster Cage Pass" (a named gate icon, `gate-item-icons`).
When `skillProgress` is `2`, the card SHALL instead present a "skills maxed" indicator. When
`skillProgress` is `0`, the card SHALL present no skill indicator, keeping the untouched card
uncluttered.

#### Scenario: Pass-gated badge shown

- **WHEN** an agent card renders its collapsed summary with `skillProgress` `1`
- **THEN** a "Gated" chip is shown with an image whose alt text is "Hamster Cage Pass"

#### Scenario: Maxed indicator shown

- **WHEN** an agent card renders its collapsed summary with `skillProgress` `2`
- **THEN** a "skills maxed" indicator is shown and no Pass-gated badge is present

#### Scenario: No indicator when untouched

- **WHEN** an agent card renders its collapsed summary with `skillProgress` `0`
- **THEN** no skill indicator is present

### Requirement: Skill-progress edit controls

The agent card's edit body SHALL provide a single segmented control for skill progression,
rendered in a "Skills" `ProgressSection` in the former skills row's position — directly after the
Core Skill control and before the W-Engine group. The control SHALL offer the two milestone
options "Lv11" and "Pass Lv12" (in that order), with deselection allowed to return to not started.
The "Pass Lv12" option SHALL be led by the Hamster Cage Pass icon as a decorative image (empty alt
text) and SHALL carry the title "Pass Lv12 — Hamster Cage Pass".
The control SHALL be the shared segmented-buttons component with investment coloring and the
default exact fill. The section's value readout SHALL reflect the state: "Maxed" at progress 2,
"Pass-gated" at progress 1, and an em-dash placeholder at 0.

#### Scenario: Skills section rendered after Core Skill

- **WHEN** an agent card's edit body renders
- **THEN** a "Skills" `ProgressSection` with the Lv11/Pass segmented row appears after the Core
  Skill section and before the W-Engine group

#### Scenario: Pass option carries the item icon

- **WHEN** the Skills segmented row renders
- **THEN** the "Pass Lv12" button holds a decorative Hamster Cage Pass image and the title "Pass Lv12 — Hamster Cage Pass"; "Lv11" holds no image

#### Scenario: Selecting a milestone invokes the updater

- **WHEN** user selects "Lv11" or "Pass Lv12" in the Skills segmented row
- **THEN** the card invokes the field update handler with `skillProgress` `1` or `2` respectively

#### Scenario: Deselecting returns to not started

- **WHEN** user deselects the active Skills milestone
- **THEN** the card invokes the field update handler with `skillProgress` `0`

#### Scenario: Section value reflects state

- **WHEN** the Skills section renders
- **THEN** its value readout is "Maxed" at `skillProgress` `2`, "Pass-gated" at `1`, otherwise the
  em-dash placeholder

### Requirement: Pass-gated roster filter

The ZZZ roster toolbar SHALL render a "Pass-gated" filter chip, led by the Hamster Cage Pass icon
as a decorative image, that, when active, narrows the displayed roster to only agents in the
Pass-gated state (`skillProgress === 1`), following the shared `roster-predicate-filter` pattern.
The chip's summary pill and held-card ghost tag SHALL use the text label "Pass-gated" alone. The
chip composes with existing search and sort.

#### Scenario: Filter chip shown in toolbar

- **WHEN** the ZZZ roster view renders
- **THEN** a "Pass-gated" filter chip with a Hamster Cage Pass image is visible in the toolbar area

#### Scenario: Activating the filter narrows roster

- **WHEN** user activates the "Pass-gated" filter chip
- **THEN** only agents with `skillProgress === 1` are shown

#### Scenario: Deactivating the filter restores full roster

- **WHEN** user deactivates the "Pass-gated" filter chip
- **THEN** all tracked agents (matching current search/sort) are shown again

#### Scenario: Filter composes with search and sort

- **WHEN** the Pass-gate filter is active with a search term and a non-default sort
- **THEN** only Pass-gated agents matching the search are shown, in the selected sort order

#### Scenario: Empty state when no agents are Pass-gated

- **WHEN** the Pass-gate filter is active but no agents have `skillProgress === 1`
- **THEN** a filter-specific empty state message is shown

#### Scenario: Pill and ghost tag carry the text label only

- **WHEN** the Pass-gated chip is applied and a held agent stops matching it
- **THEN** the pill reads "Pass-gated" with the icon beside it, and the ghost tag reads `no longer matches Pass-gated`
