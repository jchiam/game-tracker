# Design

## Context

See proposal.md for motivation. `GameCardShell` takes `temperScore`, and five cards pass their gear score. `RosterTile` derives its edge from `score`, which also gives the grade. `add-completion-percent` kept completion out of the edge on purpose, because the edge was then defined as a gear cue; this change reverses that definition.

## Goals / Non-Goals

**Goals:**

- Card edge, tile edge, and completion number always agree.

**Non-Goals:**

- Changing the edge's look, the gradient, or the grade colours.

## Decisions

**The shell takes the whole `completion` object instead of `temperScore`.** The edge needs only the percentage, but `add-completion-breakdown` renders its parts from the same prop, so cards are edited once. Alternative: rename the prop to a plain number and add another later. Rejected as two edits to eight cards.

**Each card computes completion once** and passes the result to both the header panel and the shell.

**The edge uses the unrounded percentage**, the same input as the readout's colour, so the two cannot differ.

**No sentinel.** Completion always exists for a roster entity, so the negative-score branch goes away. Only an omitted prop (Digimon) means no edge.

**The tile derives its edge from its `completion` prop**; `score` then drives only the grade corner.

## Risks / Trade-offs

- [Existing users know the edge as gear] → The gear row is labelled by `clarify-score-labels`, and the wiki change says what the edge means.
- [Every card now has an edge, including new ones in the rust colour] → Intended: rust means not started, as everywhere else in the app.
- [Archiving before `clarify-score-labels` would lose or overwrite its tile text] → The `Tile content` delta here is written on top of that change; archive in order.
