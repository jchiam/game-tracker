# Design

## Context

The labels live in one constant, `CORE_OPTIONS` in `ThiefCard.tsx`. The value 1–5,
the DB column, the level cap function, the summary chip and the priority gap are
all keyed by number, never by label. So the rename touches only display strings,
tests, a story and comments. The row is a compact `SegmentedButtons` and must fit
one line at the 280 px desktop card width. The current longest label is 5
characters (`Adv 1`).

## Goals / Non-Goals

**Goals:**

- Short labels and full titles that match the game's wording.
- No change to stored data or derived behaviour.

**Non-Goals:**

- The Add Skill stages 6–7. They will need a max of 7, a DB `CHECK` migration, a
  `Core ✓` threshold change, a new priority gap max and a second look at the row
  width. That belongs in a later change, once the game releases them.
- Renaming exported or stored identifiers. `mindscapeCoreProgress` and
  `P5X_MAX_CORE_PROGRESS` stay as they are. The comments describing the stages
  change, and so do the module-private stage constants in `p5xLevelCap.ts`
  (`ADVANCEMENT_1/2` become `LEVEL_CAP_1/2_STAGE`), so names and comments agree.

## Decisions

- **Game-name labels (`Unlock` / `Cap 1` / `Cap 2` / `Attr 1` / `Attr 2`).** We
  chose these over effect labels (`Lv90` / `Lv100`) so that the short label and
  the game's menu read the same. The level readout `85 / 90` already shows the
  cap's effect.
- **`Unlock` for Strengthen Mindscape.** The first stage unlocks the Core.
  `Str` or `Strgth` would be an invented abbreviation.
- **Numbered titles (`Increase Level Cap 1`, `Enhance Attribute 2`).** The game
  repeats each name for two stages. A suffix keeps each option's accessible name
  unique, which tests and screen readers rely on.
- **Numeric summary chip stays (`Core 3`).** A label in the chip (`Core Cap 2`) is
  longer and gains little on a collapsed card.

## Risks / Trade-offs

- [`Unlock`, `Attr 1` and `Attr 2` are 6 characters, one more than the current
  longest label, so the row might not fit one line at 280 px] → Check it at 280 px
  in Storybook or the dev server before merging. If it wraps, shorten the label
  that overflows (for example `Attr1`, with no space, or `Unlk`) and update the spec
  to match. Do not shrink the font.
- [The `SegmentedButtons` story still shows the old P5X labels] → Update
  `coreStages` in the same change so the workshop matches the app.
