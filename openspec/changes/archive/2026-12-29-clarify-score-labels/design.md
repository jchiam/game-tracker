# Design

## Context

See proposal.md for motivation. `CompletionReadout` and `ScoreBadge` are two separate glass boxes stacked in `GameCardShell`'s `headerExtra` slot, and each card composes them itself. `ScoreBadge` returns nothing on the `-1` sentinel, a behaviour several game specs rely on. `Completion` reports `missingTargets` but not whether any target is set.

## Goals / Non-Goals

**Goals:**

- One component owns the panel, so the eight cards cannot drift.
- Existing score, grade, and sentinel rules stay as they are.

**Non-Goals:**

- Renaming "build score", "cartridge score", or "revelation score" in code or in the per-game specs. `Gear` is the display label only.
- Explaining why completion has its value (`add-completion-breakdown`).

## Decisions

**A panel component composes the rows.** A new `BuildReadout` takes `completion` and an optional `score`, owns the glass backing, and renders the completion row, then the `ScoreBadge` row, then the marker. Cards pass it once as `headerExtra`. Alternative: keep composing two boxes per card. Rejected because the marker now depends on both numbers.

**`CompletionReadout` folds into the panel; `ScoreBadge` stays.** Nothing else renders the completion readout, while the badge is named by many specs and keeps its sentinel contract.

**The badge still hides on `-1`; the marker takes its place.** `Gear No target` is a marker row, not a badge state. This leaves every per-game "no badge on `-1`" rule true.

**`Completion` gains a `noTargetSet` flag**, true when at least one part has a target and none is set. It decides between `Gear No target` and the named form. Without it, a character with a relic target, no relics, and no Light Cone target would read `Gear No target`, which is false.

**Target names become singular nouns** (`relic`, `Memory Fragment`, `Drive Disc`, `Revelation`), so `No {name} target` reads correctly.

**Letter before number** (`B 58`). The letter is the part people read first, and it keeps the number away from the label so it does not look like a count of gear.

**Gear without `%`** rather than a label alone. The `%` sort button is then unambiguous as well.

**Digimon keeps its look.** `ProductCard` borrows `.score-badge`, `.score-badge-readout`, and `.score-badge-value` for a real percentage. If the shared rules lose their backing or layout, those declarations move to its own `.product-progress-badge`.

**`--gradient-temper-ramp` stays.** Digimon's completion bars use it.

## Risks / Trade-offs

- [`No Memory Fragment target` is long, and the narrowest real card is 280px with badges on the left] → Let the marker wrap within the panel's maximum width, and measure the longest badge and marker pair per game at 280px.
- [`Gear B` may not fit the 85px tile corner] → Measure first. If it does not fit, reduce the corner's padding or font size; the label must stay.
- [`Gear` includes the Light Cone, W-Engine, or Partner in HSR, ZZZ, and CZN] → Accepted; short and true in every game.
- [The number is rounded but the grade is not, so 89.6 reads `A 90`] → Existing behaviour, left alone.
- [e2e fixtures in `compact-roster.spec.ts` hardcode tile markup] → Update the fixture with the component, or the layout check tests old markup.
