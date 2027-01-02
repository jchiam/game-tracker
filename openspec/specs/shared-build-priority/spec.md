# shared-build-priority Specification

## Purpose

Turns party tier into an ordered build todo list. For each roster-modality game it lists the tracked entities that belong to a party and still have unfinished investment, highest party tier first, so the user can see who to grind for next.

## Requirements

### Requirement: Priority view available on roster-modality games

Every roster-modality game page (HSR, ZZZ, R1999, P5X, AE, N2E, CZN, SP) SHALL offer a view labelled "Priority" as a third tab after the roster view and the lineups view. Collection-modality trackers SHALL NOT offer it.

#### Scenario: Roster game shows the Priority tab

- **WHEN** a signed-in user opens any roster-modality game page
- **THEN** the view selector shows three tabs in the order Roster, the game's lineups label, Priority

#### Scenario: Collection tracker has no Priority tab

- **WHEN** a user opens the Digimon page
- **THEN** the view selector shows only its two existing tabs

### Requirement: Priority tier derived from party tier

An entity's priority tier SHALL be the best tier among the parties that hold it as a member, ordered `S+`, `S`, `A`, `B`, then untiered (a party with no tier). The tier SHALL be derived on every render from the loaded parties and SHALL NOT be stored. Party-level companion picks SHALL NOT count as members.

#### Scenario: Best tier wins

- **WHEN** an entity is a member of one `A` party and one `S+` party
- **THEN** its priority tier is `S+`

#### Scenario: Untiered party is the lowest tier

- **WHEN** an entity's only party has no tier
- **THEN** its priority tier is untiered and it is listed after every `B` entity

#### Scenario: Tier follows the party

- **WHEN** the user changes a party's tier from `B` to `S` and the parties reload
- **THEN** every member whose best tier is now `S` moves to the `S` group without any other action

#### Scenario: Companion pick is not a member

- **WHEN** a party's companion pick shares an id with nothing in the party's members
- **THEN** the companion contributes no row and no tier to the Priority view

### Requirement: Only party members are listed

The Priority view SHALL list only tracked entities that are a member of at least one party. A party member whose entity is no longer tracked SHALL be ignored.

#### Scenario: Entity in no party

- **WHEN** a tracked entity with unfinished investment belongs to no party
- **THEN** it does not appear in the Priority view

#### Scenario: Stale party member

- **WHEN** a party still names an entity the user has removed from the roster
- **THEN** no row is rendered for it and the rest of the list is unaffected

### Requirement: Gaps evaluated from per-game gap rules

Each roster-modality game SHALL declare an ordered set of gap rules. A gap rule names one investment field, decides from the tracked entity alone whether that investment is unfinished (open), and provides a label showing the current value. An entity's open gaps SHALL be the rules that evaluate open, in declaration order. A rule that does not apply to an entity SHALL NOT be open for it.

#### Scenario: Below the cap is open

- **WHEN** an HSR character is at level 70 of 80
- **THEN** its level gap is open and labelled with the current and target level

#### Scenario: At the cap is closed

- **WHEN** the same character reaches level 80
- **THEN** its level gap is closed

#### Scenario: Nothing equipped is one gap

- **WHEN** an entity has no equipment in a slot whose rule requires an item
- **THEN** the "equipped" gap is open and the gaps for that item's level are not also open

#### Scenario: Rule that does not apply

- **WHEN** a P5X thief has no Mindscape Core
- **THEN** no Mindscape Core gap is open for that thief

### Requirement: Dupe-gated ranks are gaps only when they need no pulls

No gap rule SHALL depend on a rank that is raised by obtaining duplicate copies, for the entity or for its equipment, unless the game lets players raise that rank to its maximum without pulling for copies. R1999 psychube amplification is the only rank that qualifies. The ranks raised by duplicate copies are at least: R1999 portrait and psychube amplification; N2E awakening and arc tier; ZZZ mindscape and W-Engine phase; CZN ego and Partner ego; P5X awareness, weapon forge, and weapon rarity; SP psyche and Motive rank; HSR Eidolons and Light Cone superimposition; AE Potential.

#### Scenario: AE Potential does not open a gap

- **WHEN** an AE operator is at Potential 0 and every other investment is maxed
- **THEN** the operator has no open gaps

#### Scenario: Low dupe rank does not open a gap

- **WHEN** a ZZZ agent is at mindscape 0 and every non-dupe investment is maxed
- **THEN** the agent has no open gaps

#### Scenario: Low equipment dupe rank does not open a gap

- **WHEN** an HSR character's Light Cone is level 80 at superimposition 1
- **THEN** no gap is open for the Light Cone

#### Scenario: Low Eidolon rank does not open a gap

- **WHEN** an HSR character is at Eidolon rank 0 and every other investment is maxed
- **THEN** the character has no open gaps

#### Scenario: Arcanist portrait does not open a gap

- **WHEN** an R1999 arcanist is at portrait 0 and every other investment is maxed
- **THEN** the arcanist has no open gaps

### Requirement: Gap sets for HSR, ZZZ, and CZN

The gap rules SHALL cover these investments. HSR: level, traces, Light Cone equipped, Light Cone level, relic slots filled, relic score. ZZZ: level, core skill, skill progress, W-Engine equipped, W-Engine level, disc slots filled, disc score. CZN: level, potential, Partner equipped, Partner level, fragment slots filled, fragment score.

#### Scenario: HSR character with traces pending

- **WHEN** an HSR character is otherwise maxed and traces are not attained
- **THEN** exactly one gap, traces, is open

#### Scenario: ZZZ item-gated rung is still a gap

- **WHEN** a ZZZ agent's skills sit at the base cap waiting on Hamster Cage Passes
- **THEN** the skill progress gap is open and its chip carries the pass icon

#### Scenario: CZN Partner missing

- **WHEN** a CZN combatant has no Partner equipped
- **THEN** the Partner equipped gap is open

### Requirement: Gap sets for R1999, AE, and SP

The gap rules SHALL cover these investments. R1999: level, resonance, euphoria (only for arcanists that have it), psychube equipped, psychube level, psychube amplification. AE: level, skills, weapon equipped, weapon level. SP: level, Method progress, Motive equipped, Motive level, Implements equipped, Implement set.

#### Scenario: Fully invested entity has no gaps

- **WHEN** an SP character is at max level with Methods at Lv 10, a max-level Motive equipped, all four Implement slots filled, and a complete set equal to its first preferred set (or no preferred sets)
- **THEN** it has no open gaps regardless of psyche and Motive rank

#### Scenario: Arcanist without euphoria

- **WHEN** an R1999 arcanist has no euphoria upgrade
- **THEN** no euphoria gap is open for it

#### Scenario: AE skills pending

- **WHEN** an AE operator is otherwise maxed and skills are not maxed
- **THEN** exactly one gap, skills, is open

#### Scenario: SP Methods below the gate

- **WHEN** an SP character is otherwise maxed and its Method progress is `0`
- **THEN** exactly one gap, labelled "Methods", is open

#### Scenario: SP gated rung is still a gap

- **WHEN** an SP character's Methods sit at the gated rung, all at Lv 9
- **THEN** the Method gap is open, labelled "Methods gated", and its chip carries no icon

#### Scenario: Psychube below A5

- **WHEN** an R1999 arcanist has a level 60 Psychube at A1
- **THEN** its amplification gap is open with kind `finite` and reads `Amplify 1/5`

#### Scenario: No Psychube equipped

- **WHEN** an R1999 arcanist has no Psychube equipped
- **THEN** its Psychube equipped gap is open, and neither its Psychube level gap nor its amplification gap is

### Requirement: Gap sets for N2E and P5X

The gap rules SHALL cover these investments. N2E: level, abilities, modules, arc equipped, arc level, cartridge equipped, cartridge level, cartridge score. P5X: level, skill progress, mindscape progress, Mindscape Core (only for thieves that have one), weapon level, revelation card slots filled, revelation score.

#### Scenario: N2E modules pending

- **WHEN** an N2E character is otherwise maxed and modules are not configured
- **THEN** exactly one gap, modules, is open

#### Scenario: N2E abilities pending

- **WHEN** an N2E character is otherwise maxed and abilities are not maxed
- **THEN** exactly one gap, abilities, is open

#### Scenario: Level cap follows the game's own cap

- **WHEN** a P5X thief's level cap is raised by Mindscape Core progress
- **THEN** the level gap is evaluated against the raised cap

#### Scenario: Item-gated rung is still a gap

- **WHEN** a P5X thief's skills sit at the incense cap waiting on Everlasting Incense
- **THEN** the skill progress gap is open and its chip carries the gate item's icon

### Requirement: Equipment score gap

For games with an equipment-match score, the score gap SHALL be open while the score's grade is below the equipment pass grade, and closed at the pass grade or any better grade. The pass grade SHALL be a single setting shared by every game, and SHALL be A. When no score can be computed because the entity has no build preferences, the score gap SHALL be closed.

#### Scenario: Grade below top is open

- **WHEN** a character's equipment score grades as B
- **THEN** the score gap is open and labelled with the current grade

#### Scenario: Pass grade is closed

- **WHEN** the score grades as A
- **THEN** the score gap is closed

#### Scenario: Top grade is closed

- **WHEN** the score grades as S
- **THEN** the score gap is closed

#### Scenario: Lowest score at the pass grade

- **WHEN** a character's equipment score is exactly the lowest score that grades as A
- **THEN** the score gap is closed

#### Scenario: Passing score leaves the list

- **WHEN** a party member's only unfinished investment is an equipment score that grades as A
- **THEN** the member has no open gaps and is not listed

#### Scenario: Same pass grade in every game

- **WHEN** an HSR character, a ZZZ agent, a CZN combatant, an N2E character, and a P5X thief each have an equipment score that grades as A
- **THEN** the score gap is closed for all five

#### Scenario: No preferences set

- **WHEN** a character has no build preferences and so no score
- **THEN** the score gap is closed

### Requirement: Finished entities are hidden

An entity with zero open gaps SHALL NOT appear in the Priority view. A tier group with no remaining entities SHALL NOT be rendered.

#### Scenario: Last gap closed

- **WHEN** the user closes an entity's last open gap in the roster view and returns to the Priority view
- **THEN** that entity is no longer listed

#### Scenario: Empty tier group omitted

- **WHEN** every `S` entity is finished
- **THEN** no `S` heading is rendered

### Requirement: Priority ordering

Listed entities SHALL be grouped by priority tier in the order `S+`, `S`, `A`, `B`, untiered. Inside a group, entities SHALL be ordered by open-gap count ascending, then favorited entities first, then by name alphabetically. Each row SHALL carry its rank, numbered continuously across groups.

#### Scenario: Tier beats gap count

- **WHEN** an `S+` entity has five open gaps and an `A` entity has one
- **THEN** the `S+` entity is listed first

#### Scenario: Fewest gaps first inside a tier

- **WHEN** two `S` entities have one and three open gaps
- **THEN** the one-gap entity is listed above the three-gap entity

#### Scenario: Tie on gap count

- **WHEN** two entities in one tier have the same gap count and only one is favorited
- **THEN** the favorited one is listed first, and with equal favorite status the earlier name alphabetically is first

### Requirement: Priority row content

Each row SHALL show the entity's rank, portrait, name, one chip per open gap in rule order, and the names of the parties that gave the entity its priority tier. Each tier group SHALL carry a heading naming its tier.

#### Scenario: Row shows what is left

- **WHEN** an entity has open level and weapon-level gaps
- **THEN** its row shows exactly those two chips, each with the current value, and no chip for any closed gap

#### Scenario: Source parties named

- **WHEN** an entity is in two `S` parties and one `B` party
- **THEN** its row names the two `S` parties and not the `B` party

### Requirement: Priority view is read-only

The Priority view SHALL NOT change any tracked entity or party. Activating a row SHALL switch to the roster view with the search term set to that entity's name, where that entity's card is shown collapsed and then expands into edit mode on its own. In the compact layout (see `shared-compact-roster`), activating a row SHALL instead open the card sheet for that entity over the Priority view. The row SHALL be reachable and activatable by keyboard.

#### Scenario: Row opens the entity in the roster

- **WHEN** the user activates a row
- **THEN** the roster view is shown with the search field holding that entity's name, and no save is queued

#### Scenario: Opened card expands by itself

- **WHEN** the user activates a row and the roster view appears
- **THEN** that entity's card is first shown collapsed, then expands into edit mode without further input, and any other card the search matches stays collapsed

#### Scenario: Row opens the card sheet in the compact layout

- **WHEN** the user activates a row in the compact layout
- **THEN** the card sheet opens for that entity in edit mode, the Priority view stays active behind it, and no save is queued

#### Scenario: No edit controls

- **WHEN** the Priority view is rendered
- **THEN** it contains no control that edits a level, equipment, tier, or favorite

### Requirement: Priority view load and empty states

The Priority view SHALL show the shared loading surface while the roster or the parties are loading, and the shared error surface with a retry action when either load failed. When signed out it SHALL show the sign-in prompt. When loaded with no rows it SHALL show an empty state that distinguishes "no parties yet" from "every party member is finished".

#### Scenario: Parties failed to load

- **WHEN** the parties load fails
- **THEN** the Priority view shows the error surface and its retry reloads the parties

#### Scenario: No parties saved

- **WHEN** the user has tracked entities and no parties
- **THEN** the empty state says to create a party in the lineups view to build a priority list

#### Scenario: Everything finished

- **WHEN** every party member has zero open gaps
- **THEN** the empty state says there is nothing left to build

### Requirement: SP Implement gaps

The SP Implements-equipped gap SHALL be open while fewer than four Implement slots are filled, labelled `Implements {n}/4`. The SP Implement set gap SHALL be open while the preferred-sets list is non-empty and the Character's complete set is not the first preferred set, labelled with the Implement match badge's text (`Set #{k}`, `Set Off-build`, or `Set {n}/4`). With no preferred sets the set gap SHALL be closed, as the equipment score gap is closed without build preferences.

#### Scenario: Slots missing

- **WHEN** an SP character has two of four Implement slots filled
- **THEN** the `Implements 2/4` gap is open

#### Scenario: Complete first choice

- **WHEN** an SP character's complete set equals its first preferred set
- **THEN** the Implement set gap is closed

#### Scenario: Complete lower choice

- **WHEN** an SP character's complete set is its second preferred set
- **THEN** the Implement set gap is open, labelled `Set #2`

#### Scenario: No preferred sets

- **WHEN** an SP character has an empty preferred-sets list
- **THEN** the Implement set gap is closed, whatever its slots hold

### Requirement: Open gaps carry a gap kind

Every open gap SHALL carry exactly one gap kind: `finite` (closes after a bounded amount of farming), `rng` (farmable but open-ended), or `blocked` (cannot be farmed). The kind SHALL be decided per entity, so one rule can yield different kinds for different entities. The gap kind SHALL NOT change which entities the Priority view lists, their order, or their chips.

#### Scenario: Level gap is finite

- **WHEN** an HSR character is at level 70 of 80
- **THEN** its level gap is open with kind `finite`

#### Scenario: Flag investment is finite

- **WHEN** an HSR character's traces are not attained
- **THEN** its traces gap is open with kind `finite`

#### Scenario: Priority view unaffected

- **WHEN** the Priority view renders a roster whose gaps span all three kinds
- **THEN** it lists the same rows, in the same order, with the same chips as before gap kinds existed

### Requirement: Equipment score gaps are rng

An open equipment-score gap SHALL have kind `rng` in every game that has one (HSR relics, ZZZ discs, CZN fragments, N2E cartridge score, P5X revelations).

#### Scenario: Relic score below top grade

- **WHEN** an HSR character's relic score grades as B
- **THEN** its relic score gap is open with kind `rng`

### Requirement: Implement set gap is rng

The Silver Palace Implement set gap, open while the equipped set is not the first preferred set, SHALL have kind `rng`. The Implements filled gap SHALL have kind `finite`.

#### Scenario: Wrong set equipped

- **WHEN** an SP character has preferred Implement sets and a complete set that is not the first of them
- **THEN** its Implement set gap is open with kind `rng`

#### Scenario: Slots still empty

- **WHEN** an SP character has fewer Implements equipped than slots
- **THEN** its Implements gap is open with kind `finite`

### Requirement: Missing equipment gaps are blocked

An open "equipped" gap, the gap for a slot that holds nothing, SHALL have kind `blocked` in every game: HSR Light Cone, ZZZ W-Engine, CZN Partner, R1999 psychube, AE weapon, SP Motive, N2E arc and cartridge.

#### Scenario: No Light Cone equipped

- **WHEN** an HSR character has no Light Cone equipped
- **THEN** its Light Cone equipped gap is open with kind `blocked`

### Requirement: Gate-item rungs are blocked

A gap that is open at a rung waiting on a Gate Item, the same condition under which its chip carries the gate item's icon, SHALL have kind `blocked`. A rung waiting on rare items the app does not name SHALL also have kind `blocked`, with no icon; the SP Method rung at Lv 9 is the only one. The same rule at any other rung SHALL have kind `finite`.

#### Scenario: ZZZ skills at the pass-gated rung

- **WHEN** a ZZZ agent's skills sit at the base cap waiting on Hamster Cage Passes
- **THEN** its skill progress gap is open with kind `blocked`

#### Scenario: Same rule below the gated rung

- **WHEN** a ZZZ agent's skills are below the base cap
- **THEN** its skill progress gap is open with kind `finite`

#### Scenario: P5X mindscape at the Venus-gated rung

- **WHEN** a P5X thief's mindscape progress waits on a Venus Gem
- **THEN** its mindscape gap is open with kind `blocked`

#### Scenario: SP Methods at the gated rung

- **WHEN** an SP character's Methods sit at the gated rung, all at Lv 9
- **THEN** its Method gap is open with kind `blocked`, and with kind `finite` while its Method progress is `0`

### Requirement: Gear slot gaps

HSR relics, ZZZ discs, CZN fragments, and P5X revelation cards SHALL each have a gear slot gap, open while any of the game's gear slots is empty and labelled with the filled and total slot counts. It SHALL be evaluated whether or not a Target Build is set, and SHALL have kind `finite`.

#### Scenario: No gear equipped

- **WHEN** a ZZZ agent has its #1 W-Engine equipped, every other ladder maxed, and no discs
- **THEN** its disc slot gap is open, labelled `Discs 0/6`, and the agent stays on the Priority list

#### Scenario: Some slots empty

- **WHEN** an HSR character has relics in four of six slots
- **THEN** its relic slot gap is open, labelled `Relics 4/6`, with kind `finite`

#### Scenario: No Target Build

- **WHEN** a P5X thief has no revelation preferences and no cards
- **THEN** its card slot gap is open and its revelation score gap is closed

### Requirement: Score gaps read the gear score alone

An equipment score gap SHALL be decided and labelled by the score of the named gear alone: relics, discs, fragments, cartridge, or revelations. The equipped Light Cone, W-Engine, or Partner SHALL NOT affect it.

#### Scenario: Off-build Light Cone does not open the relic gap

- **WHEN** an HSR character has a relic score of 90 and a Light Cone outside its preference list
- **THEN** the relic score gap is closed

#### Scenario: Preferred Partner does not close the fragment gap

- **WHEN** a CZN combatant has a fragment score of 60 and its #1 Partner equipped
- **THEN** the fragment score gap is open, labelled with grade B
