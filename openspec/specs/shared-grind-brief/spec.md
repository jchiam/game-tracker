# shared-grind-brief Specification

## Purpose

Gives each roster-modality game page an at-a-glance answer to "who do I farm for today": a short strip on the landing Roster view naming the next few party members with work that can actually be farmed, derived from the same parties, roster, and gap rules as the Build Priority.

## Requirements

### Requirement: Grind brief shown on the roster view

Every roster-modality game page SHALL show a grind brief on its Roster view, above the roster cards. Collection-modality trackers SHALL NOT show one. The brief SHALL NOT appear on the lineups view or the Priority view.

#### Scenario: Roster game landing

- **WHEN** a signed-in user with tiered parties and unfinished members opens a roster-modality game page
- **THEN** the Roster view shows the grind brief above the roster cards without any further input

#### Scenario: Collection tracker

- **WHEN** a user opens the Digimon page
- **THEN** no grind brief is shown

#### Scenario: Other views

- **WHEN** the user switches to the lineups view or the Priority view
- **THEN** the grind brief is not shown

### Requirement: Brief lists only farmable work

A gap SHALL be farmable when its gap kind is `finite` or `rng`. The brief SHALL consider only tracked entities that are a member of at least one party and have at least one farmable open gap. An entity whose open gaps are all `blocked` SHALL NOT be listed.

#### Scenario: Entity with only a missing-equipment gap

- **WHEN** an `S+` party member's only open gap is "No Light Cone"
- **THEN** the brief does not list it, and it is still listed in the Priority view

#### Scenario: Entity with only a gate-item gap

- **WHEN** a party member's only open gap is a skill rung waiting on a Gate Item
- **THEN** the brief does not list it

#### Scenario: Entity in no party

- **WHEN** a tracked entity with farmable gaps belongs to no party
- **THEN** the brief does not list it

### Requirement: Brief ordering

Brief candidates SHALL be ordered by priority tier (`S+`, `S`, `A`, `B`, untiered), then entities with at least one `finite` gap before entities whose farmable gaps are all `rng`, then farmable-gap count ascending, then favorited entities first, then name alphabetically. The priority tier SHALL be the one the Build Priority derives.

#### Scenario: Tier beats gap kind

- **WHEN** an `S+` entity has only an `rng` gap and an `A` entity has a `finite` gap
- **THEN** the `S+` entity is ordered first

#### Scenario: Finite before score-only inside a tier

- **WHEN** two `S` entities exist, one with only a relic score gap and one with level and traces gaps
- **THEN** the entity with level and traces gaps is ordered first, although it has more gaps

#### Scenario: Blocked gaps do not count

- **WHEN** two `S` entities each have a `finite` gap, the first with one farmable gap plus two `blocked` gaps and the second with two farmable gaps
- **THEN** the first is ordered ahead of the second

#### Scenario: Tie

- **WHEN** two entities tie on tier, finite presence, and farmable-gap count, and only one is favorited
- **THEN** the favorited one is ordered first, and with equal favorite status the earlier name alphabetically is first

### Requirement: Brief shows the top three

The brief SHALL show at most the first three candidates in brief order. When fewer than three candidates exist it SHALL show them all.

#### Scenario: More than three candidates

- **WHEN** seven party members have farmable gaps
- **THEN** the brief shows exactly the first three in brief order

#### Scenario: Next candidate surfaces

- **WHEN** the user closes the last farmable gap of a listed entity and the roster view re-renders with no search active
- **THEN** that entity leaves the brief and the fourth candidate takes the freed place

### Requirement: Brief row content

Each brief row SHALL show the entity's portrait, name, priority tier, and one chip per farmable open gap in rule order, each with the gap's current value. A `blocked` gap SHALL NOT produce a chip in the brief.

#### Scenario: Mixed gaps

- **WHEN** a listed entity has open level, "No Light Cone", and relic score gaps
- **THEN** its brief row shows the level chip and the relic score chip, and no "No Light Cone" chip

### Requirement: Brief is read-only navigation

The brief SHALL NOT change any tracked entity or party. Activating a row SHALL open that entity in the roster exactly as activating a Priority view row does. The brief SHALL offer a control that switches to the Priority view. Rows and that control SHALL be reachable and activatable by keyboard.

#### Scenario: Row opens the entity

- **WHEN** the user activates a brief row
- **THEN** the roster search holds that entity's name, its card expands into edit mode on its own, and no save is queued

#### Scenario: Link to the full list

- **WHEN** the user activates the brief's Priority control
- **THEN** the Priority view is shown

### Requirement: Brief hidden when it has nothing to say

The brief SHALL NOT be rendered when it has no rows: no parties, no party member with a farmable gap, or signed out. It SHALL NOT be rendered while the roster or the parties are loading, or when either failed to load. In none of these cases SHALL it render a placeholder, empty state, loading indicator, or error surface.

#### Scenario: No parties

- **WHEN** a signed-in user has tracked entities and no parties
- **THEN** the Roster view shows the roster cards with no brief and no brief placeholder

#### Scenario: Parties failed to load

- **WHEN** the roster loads and the parties load fails
- **THEN** the Roster view shows the roster cards with no brief, and the Priority view still shows its error surface

#### Scenario: Everything farmable is finished

- **WHEN** every party member has no farmable open gap
- **THEN** no brief is rendered

### Requirement: Brief yields to search and filters

The brief SHALL NOT be rendered while the roster search term is non-empty or at least one roster filter is active. It SHALL return when both are cleared.

#### Scenario: Searching

- **WHEN** the user types in the roster search field
- **THEN** the brief is not shown

#### Scenario: Opened from the brief

- **WHEN** the user activates a brief row and the search is set to that entity's name
- **THEN** the brief is not shown until the search is cleared

#### Scenario: Filter active

- **WHEN** the user applies a roster filter
- **THEN** the brief is not shown, and it returns when the filter is cleared
