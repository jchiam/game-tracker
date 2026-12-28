# Design

## Context

See proposal.md for motivation. Three existing behaviours combine to cause the false "finished" readings:

- The blended scorers renormalize to the one active side, so a `-1` gear score gives the cone, engine, or Partner term the full weight.
- `scoreGap` closes on `-1`, and no rule covers empty gear slots.
- `resolveGlance` checks only the glance order, which deliberately leaves out level and equipment presence.

## Goals / Non-Goals

**Goals:**

- One source for each fact: the badge reads the blended score, and the gear gap reads the gear score.
- Keep the shared scoring core (`createEquipmentScore`) and the grade scale untouched.

**Non-Goals:**

- Renaming the Endfield `phase` property or column.
- Changing how partially filled Target Builds are scored.

## Decisions

**Count a missing gear score as 0 only when item preferences exist.** With no preferences on either side the score stays `-1` and the badge stays hidden, since there is nothing to judge. The alternative, returning `-1` whenever the gear score is `-1`, would hide a real cone match and drop such characters to the bottom of the score sort.

A character with cone preferences but no relic preferences also falls from 100 to 25. This follows the decision that no target build earns no gear score.

**An empty item preference list stays "don't care".** The gear score still passes through alone. Changing it would lower the badge of every character with relic targets only, which is not one of the reported faults.

**Slot gaps use `levelGap`, not `equipGap`.** `equipGap` is `blocked` and barred from glance orders. Gear pieces are farmable, so a counted, `finite` gap is right. The Silver Palace `implements` rule is the precedent. Each slot rule sits directly before its score rule in both the rule list and the glance order. A partly filled character can show both `Relics 4/6` and `Relics B`, as Silver Palace does today.

Count filled slots the way the card does: HSR by `setId`, P5X through `countEquippedRevelations`, ZZZ and CZN by non-null slot.

**`resolveGlance` falls back to all rules.** After the glance order, it returns the first open rule in declaration order, and `built` only when none is open. Glance orders keep their contract (grindable ladders only), so farmable work still comes first. The alternative, adding level and equipment rules to every glance order, would break that contract and its test.

**Keep `phase` in code and storage.** The database lives in another repository, and a rename would need a coordinated migration for no user benefit. A comment on the type and on `AE_MAX_PHASE` records that it holds Potential.

**Removing a relic stores `null`.** That is what a reload gives. `emptyRelic` may still seed the editor's draft.

## Risks / Trade-offs

- [Scores drop for some characters] → Intended. Only characters with item preferences and no gear score change.
- [Priority lists grow, because empty slots now count] → Intended. These characters were hidden by the fault.
- [An off-build Light Cone no longer opens any gap] → The gap it opened was mislabelled. The match badge still shows it, and `add-completion-percent` lowers completion for it.
- [Code may assume a removed HSR relic is an object] → The type already allows `null` and fresh characters hold it. Task 1.3 checks every reader.
