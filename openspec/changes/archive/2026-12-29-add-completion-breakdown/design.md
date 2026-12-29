# Design

## Context

See proposal.md for motivation. `calculateCompletion` returns only the total and the missing target names. `GameCardShell` collapses its edit body with a `max-height` measured in a layout effect that runs when the shell itself re-renders, so content that grows from a child's own state is clipped.

## Goals / Non-Goals

**Goals:**

- One breakdown for all games, driven by the parts data.

**Non-Goals:**

- Advice on how to raise a part. Gap rules, the Priority view, and the Grind Brief do that.
- A breakdown of the gear score.
- Showing it on tiles or in the collapsed card.

## Decisions

**`calculateCompletion` returns the rows** (`id`, `label`, `earned`, `possible`, `hasTarget`), already rescaled, from the same loop that adds up the total, so the two cannot disagree. The total is summed from the raw weights before rescaling: adding up rescaled rows would add floating-point error, and equal totals could stop sorting as ties.

**`label` is a required field of `CompletionPart`**, so TypeScript rejects a part without one.

| Game  | Labels in part order                                                                 |
| ----- | ------------------------------------------------------------------------------------ |
| HSR   | Level, Traces, Light Cone level, Light Cone match, Relic score                       |
| ZZZ   | Level, Core Skill, Skills, W-Engine level, W-Engine match, Disc score                |
| CZN   | Level, Potential, Partner level, Partner match, Fragment score                       |
| N2E   | Level, Abilities, Modules, Arc equipped, Arc level, Cartridge level, Cartridge score |
| P5X   | Level, Skills, Mindscape, Mindscape Core, Weapon level, Revelation score             |
| R1999 | Level, Resonance, Euphoria, Psychube equipped, Psychube level                        |
| AE    | Level, Skills, Weapon equipped, Weapon level, Weapon match                           |
| SP    | Level, Motive equipped, Motive level, Implements equipped, Implement set             |

**One row per part, not per item.** Merging Light Cone level and match would hide which of them is short.

**The shell renders it and owns the open state.** It already has `completion`, and a toggle in the shell re-renders it, which re-measures the height. Alternative: a self-contained `<details>`. Rejected because its toggle would not trigger the measurement.

**Collapsed, at the top of the edit view.** The edit view is mainly for editing; five to seven open rows would push the level slider down on every edit. At the top it is still the first thing seen. It collapses again each time editing starts, for the same reason.

**Points, not percentages.** `15 / 20` shows both progress and weight, and keeps `%` for the total.

**Round points down**, with the same tolerance as the total, so a row looks full only when it is.

## Risks / Trade-offs

- [Shown points can add up to slightly less than the shown total] → Each row is off by less than 0.1; accepted over showing long decimals.
- [`Most to gain` can point at a part blocked by a gate item or an unset target] → It states where the points are, not what to do next, and the unset target is named in the row.
- [Weights become visible and invite disagreement] → Wanted; they are one constant per part.
