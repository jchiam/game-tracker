## MODIFIED Requirements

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
