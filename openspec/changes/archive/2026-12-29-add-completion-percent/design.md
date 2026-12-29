# Design

## Context

See proposal.md for motivation. The weights and scoring rules are in `specs/shared-completion-percent/spec.md`. Caps already live in `src/hooks/{game}/*Limits.ts`, and gear scores in `src/utils/*Scoring.ts`. `GlanceConfig.score` is defined as an equipment-match score and drives the tile's grade and edge, so completion must not go through it.

## Goals / Non-Goals

**Goals:**

- One derivation, with games contributing data only.
- One place per game to tune weights.

**Non-Goals:**

- Weights that model real material cost.
- Making completion comparable across games. Each game tracks different things.

## Decisions

**A separate number, not a wider equipment score.** `scoreGap` compares the equipment score with the pass grade and calls the result RNG farming. Mixing level into it would report an under-levelled character as a gear problem.

**Parts declared as data.** `src/utils/completion.ts` holds the pure function. Each game declares its parts in `src/pages/{game}/completionWeights.ts`: `id`, `weight`, `value(entity)` in 0–1, optional `applies(entity)`, and optional `target` (`name` for the marker, `isSet(entity)`). The function returns the percentage and the missing target names. `PriorityViewConfig` gains a `completion` field so tiles receive it the way they receive the glance config.

**Use the gear scorers directly, never the blended score.** The blended score already contains the cone, engine, or Partner term, which would then count twice. A `-1` becomes 0. The rank terms in the three blended scorers are exported and reused, and AE uses the same steps.

**Weights are judgement.** Basics are heavier where the tracker holds little gear data (R1999, AE, SP), and gear is heavier where it is tracked in detail (HSR, CZN). They are constants in one file per game, so tuning them later is a small edit plus the spec's list.

**Level progress is linear.** Late levels probably cost more, but no cost data is in the repo, and the existing level colours are linear too. A curve can replace it later without touching the parts.

**P5X level targets the highest reachable cap.** The live cap rises with Mindscape Core progress, so using it would make completion fall when the Core improves. The target comes from `p5xLevelCap` at full Core progress.

**Equipped checks use the item id.** Several games keep an item's level after it is unequipped. N2E uses `cartridgeId`, because a leftover main stat can remain after the cartridge is cleared.

**Round down for display.** 100% then always means every part is done. The gear scorers sum decimal weights, so a perfect score computes as 99.99999999999999; add a tiny tolerance (1e-6) before flooring, or a finished build would read 99%. Sorting uses the unrounded value.

**Own readout, no grade.** Maxed basics with poor relics reach about 74, which the S–D scale would call an A. The readout is a new component coloured by `getProgressStyle`, with its own label.

## Risks / Trade-offs

- [Two percentages in one header may confuse] → Different label and shape, and only the equipment score has a letter. Check both at phone width before finishing.
- [`Built ✓` can sit beside a completion below 100%] → The marker means nothing is left worth farming (gear passes at grade A). Completion measures distance to perfect. `CONTEXT.md` states the difference.
- [All-or-nothing flags jump: HSR traces is 20 points, AE skills 30] → The tracker stores only a flag. Finer steps need new fields.
- [Completion overstates builds in games with untracked gear, Endfield above all] → Named in the proposal. The number covers tracked investment only.
- [Setting a target can only add points, but a target the gear misses adds none] → Intended. The marker disappears and the gear gap takes over.
- [A gear target without a set caps the gear score at 65] → Existing scorer behaviour, left alone.
