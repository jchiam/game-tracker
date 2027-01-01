# Proposal

## Why

Honkai: Star Rail is the only roster game here that does not track a character's own duplicate rank.
ZZZ, CZN, SP, P5X, AE, N2E and R1999 all do. An E6 character looks the same as an E0 one, although
the tracker already records the matching rank for Light Cones (Superimposition).

## What Changes

- **Eidolon rank.** Each tracked HSR character gains a rank from 0 to 6, shown as `E0`–`E6` and
  starting at `E0`.
- **Edit control.** A new **Eidolons** section between Level and Traces has one button per rank, like
  ZZZ's Mindscape.
- **Summary chip.** The collapsed card shows an `E{n}` chip directly after the level chip.
- **Trailblazer.** Each path form keeps its own Eidolon rank, as it already does for level and traces.

Characters already in a roster start at `E0`, so their real ranks have to be entered by hand.

Not included: any effect on completion, build score or Priority gaps, because duplicate ranks never
count there. Eidolon names, effects and the trace-level bonuses from E3 and E5 are also left out, as
is sorting or filtering by Eidolon.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `hsr-character-detail`: adds the Eidolon rank; changes the collapsed summary from three chips to
  four, and adds Eidolons to the ungrouped progression sections.
- `hsr-trailblazer-tracking`: adds the Eidolon rank to what each form tracks by itself.
- `shared-build-priority`: adds HSR Eidolons to the duplicate ranks that never open a gap.
  `shared-completion-percent` refers to that list, so its text does not change.

## Impact

- `jonzone-supabase` (separate repo): a migration adds `eidolon` to `hsr_tracked_characters`. It must
  be live before the app change merges.
- `src/types.ts`, `src/services/honkai-star-rail/characterService.ts` and
  `src/hooks/honkai-star-rail/useCharacters.ts`: the new field and its updater.
- `src/pages/honkai-star-rail/`: `CharacterCard.tsx` and `HsrPage.tsx`, plus comments in
  `completionWeights.ts` and `priorityGaps.ts`.
- `CONTEXT.md`: Eidolons in the games table.
- No new dependencies.
