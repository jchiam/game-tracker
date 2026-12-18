# Proposal

## Why

The Build Priority keeps an equipment-score gap open until the score reaches grade S (90%). That last stretch is diminishing-returns RNG farming, so characters whose gear is already good stay on the todo list and crowd out work that matters. The cutoff is also not a value anywhere: it is "not grade S" written into the score rule, so it cannot be tuned.

## What Changes

- Introduce one central, editable setting: the **equipment pass grade**, set to `A`.
- An equipment-score gap is open only while the score's grade is below the pass grade. With the pass grade at `A`, grades S and A are closed; B, C, and D are open.
- Applies to every game with an equipment-match score (HSR relics, ZZZ discs, CZN fragments, N2E cartridge score, P5X revelations), in both the Priority view and the Grind Brief, since both read the same gap rules.
- An entity whose only open gap was a score at grade A leaves both lists.
- Unchanged: the grade scale and its boundaries, the score badge on roster cards, the chip label (still the current grade), and the rule that no score (no build preferences) means no gap.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shared-build-priority`: the "Equipment score gap" requirement closes at a configurable pass grade (A) instead of only at the top grade.

## Impact

- New `src/config/thresholds.ts` holding the pass grade: the first cross-game tuning value, so it gets a central home rather than a per-game `*Limits.ts`.
- `src/utils/scoring/equipmentScore.ts`: an exported grade order, so "below the pass grade" is a comparison rather than a list of letters.
- `src/utils/buildPriority.ts`: `scoreGap` compares against the pass grade.
- Tests: `src/utils/buildPriority.test.ts`, scoring tests, and any per-game `priorityGaps.test.ts` or page test that expects a grade-A score to be an open gap.
- `CONTEXT.md` (Gap Rule entry) and `CLAUDE.md` (Key Files).
- No database, service, hook, component, or CSS change.
- Depends on nothing in `add-grind-brief`, but touches `scoreGap` in the same file; apply after it.
