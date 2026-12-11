# Proposal

## Why

In practice, finishing a Thief's Inner Mindscape is gated by the rare **Venus Gem**: the normal Inner nodes fall to common materials, then the tree stalls on the Gem. The tracker's Mindscape model (`0` none / `1` Outer / `2` whole tree) cannot tell "Inner still has common-material work" from "stuck on a Venus Gem", so the roster cannot answer the question that matters when a Gem drops — who should get it. Skills already models its equivalent item gate (`🌹 Rose-gated`); Mindscape should too.

## What Changes

- **BREAKING (data)**: `mindscapeProgress` widens from 0–2 to 0–3: `0` not started, `1` Outer maxed (Inner pending), `2` Inner common nodes done and waiting on the Venus Gem (Venus-gated), `3` whole tree maxed.
- A `jonzone-supabase` migration widens the `p5x_tracked_thieves.mindscape_progress` CHECK to 0–3 and remaps stored `2` → `3` (the old `2` meant the whole tree). Stored `1` stays `1` (Inner pending); the user re-marks Gem-gated Thieves by hand. The migration ships before the app.
- Thief card:
  - The edit row becomes `Outer` / `Inner` / `💎 Venus`.
  - The edit value reads — / `Outer` / `Venus-gated` / `Maxed`.
  - The summary chip reads `MS O` / `💎 Gated` / `MS ✓`.
  - The progress gradient spans 0–3.
- P5X Mindscape filter facet (`one` mode) becomes `No Outer` (0) / `Inner pending` (1) / `💎 Venus-gated` (2), replacing `No Inner`.
- The Venus Gem gates nothing else: Mindscape Core and the level cap are unaffected.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `roster-predicate-filter`: on viewports 600px wide or narrower, facet labels stack above their chips so the three-chip Mindscape facet fits (design D6).
- `p5x-thief-detail`: the Mindscape field range and its migration, the Mindscape summary indicator, the Mindscape edit control, and the P5X roster filter facets (the Mindscape facet gains a third chip).

## Impact

- `jonzone-supabase`: new migration `YYYYMMDD000000_game_p5x_mindscape_venus_gate.sql` (CHECK widening plus the 2 → 3 remap).
- `src/types.ts` (comment and range), `src/hooks/persona-5-phantom-x/useThieves.ts` (clamp), and `src/services/persona-5-phantom-x/thiefService.ts` (only if it clamps or validates).
- `src/pages/persona-5-phantom-x/components/ThiefCard.tsx` (+ test): options, value readout, summary chip, gradient.
- `src/pages/persona-5-phantom-x/P5xPage.tsx` (+ test): Mindscape facet chips.
- `openspec/specs/p5x-thief-detail/spec.md` Purpose line (0–2 → 0–3), edited directly at archive.
- Deploy order: apply the migration, then merge the app. In between, the old app shows maxed Thieves (now `3`) as `MS O`. This is cosmetic only.
