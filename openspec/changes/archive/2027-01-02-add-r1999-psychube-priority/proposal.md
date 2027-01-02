# Proposal

## Why

Reverse: 1999 stores the equipped Psychube but not whether it is the right one, so an arcanist holding
a leveled but wrong Psychube counts as fully built. HSR, ZZZ, CZN, AE, SP and N2E already rank their
weapon analog.

Amplification does not count toward completion either, because every rank raised by copies is left out as
depending on pulls. That reason does not hold for Psychubes, whose Amplification can be raised without
pulling for copies.

## What Changes

- **Preferred Psychubes.** Each tracked arcanist gains an ordered list of preferred Psychubes, first
  choice first, edited as a ranked list in a new **Preferred Psychubes** section directly after the
  Psychube section.
- **Match badge.** The collapsed card shows `#n` or `Off-build` on the Psychube line once the arcanist
  has preferred Psychubes. A long Psychube name is cut short so the badge stays visible.
- **Completion.** R1999 gains a **Psychube match** part worth 10 and an **Amplification** part worth 5
  (A1 earns nothing, A5 earns all). To make room, "Psychube equipped" (5) is removed and Psychube level
  drops from 20 to 10, as in HSR, ZZZ and N2E. The Psychube total stays at 25, and no other weight changes.
- **Amplification gap.** An equipped Psychube below A5 opens a Priority gap (`Amplify 1/5`), which the Grind
  Brief also shows.
- **A standard for copy ranks, in every game.** A rank raised by copies counts toward completion and opens a
  gap only where the game lets players raise it to its maximum without pulling for copies. Its points come out
  of the weight its item already has. Only Amplification qualifies, so no other game changes.

Completion changes for existing arcanists. One that shows 100% today drops to between 85% (A1) and
90% (A5), or 83% and 88% without Euphoria, and shows a `No Psychube target` marker. Ranking its Psychubes
returns 10 points to an arcanist with Euphoria, and raising Amplification to A5 returns the rest.

Not included: a gap for an off-build Psychube (none opens, as in HSR, AE and N2E), suggested rankings from
guides, and any effect of Amplification on ranking.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `r1999-arcanist-detail`: adds the preferred Psychubes list and the match badge.
- `shared-completion-percent`: changes the R1999 weights, adds R1999 to the games with a match part,
  replaces the scenario that used R1999 as the game without one, and lets a copy rank count where it can be
  raised without pulls.
- `shared-build-priority`: adds the R1999 Amplification gap and the same exception for copy ranks.

## Impact

- `jonzone-supabase` (separate repo): a migration adds `psychube_preferences` to
  `r1999_tracked_arcanists`. It must be live before the app change merges.
- `src/types.ts`, `src/services/reverse1999/arcanistService.ts` and
  `src/hooks/reverse1999/useArcanists.ts`: the new field and its updater.
- `src/hooks/reverse1999/arcanistLimits.ts`: a constant for the Amplification cap.
- `src/pages/reverse1999/`: `ArcanistCard.tsx`, `ArcanistCard.css`, `Reverse1999Page.tsx`,
  `completionWeights.ts`, `priorityGaps.ts` and a new `components/psychubeMatch.ts`.
- `CONTEXT.md`, and the separate wiki repository after the merge.
- No new dependencies, and no change to the data pipeline.
