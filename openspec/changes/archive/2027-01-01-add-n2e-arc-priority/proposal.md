# Proposal

## Why

HSR, ZZZ, CZN, AE and SP all rank the weapon analog a character should hold. Neverness to Everness
stores only the equipped Arc, not whether it is the right one, so a character holding a leveled but
wrong Arc counts as fully built.

## What Changes

- **Preferred Arcs.** Each tracked NTE character gains an ordered list of preferred Arcs, first
  choice first, edited as a ranked list in a new **Preferred Arcs** section directly after the Arc
  section. It has the shape of HSR's Light Cone and SP's Motive preferences.
- **Match badge.** The collapsed card shows `#n` or `Off-build` beside the equipped Arc's name once
  the character has preferred Arcs.
- **Two summary lines.** The Arc and the cartridge, which share one line today, each get their own,
  so the badge has room.
- **Arc choices limited by type.** The Arc picker and the preferred list offer only Arcs of the
  character's own Arc type. The game allows off-type Arcs; the tracker leaves them out for now, as
  it does in the other games. An off-type Arc that is already equipped stays visible and changeable.
- **Completion.** NTE gains an **Arc match** part worth 10. To make room, "Arc equipped" (5) is
  removed and Arc level drops from 15 to 10, which matches HSR's Light Cone level. Other weights do
  not change.

Completion changes for existing characters: one that is fully built today shows 90% and a
`No Arc target` marker until its Arcs are ranked.

Not included: Priority gaps (an off-build Arc opens none, as in HSR and AE), suggested rankings from
guides, and any effect of Arc tier on ranking.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `n2e-character-detail`: adds the preferred Arcs list, the match badge and the Arc type limit;
  changes the collapsed summary to two equipment lines and its height budget, the Arc picker's
  options, and the edit-section order (Preferred Arcs between Arc and Console).
- `shared-completion-percent`: changes the N2E weights and adds N2E to the games with a match part.

## Impact

- `jonzone-supabase` (separate repo): a migration adds `arc_preferences` to
  `n2e_tracked_characters`. It must be live before the app change merges.
- `src/types.ts`, `src/services/neverness-to-everness/characterService.ts` and
  `src/hooks/neverness-to-everness/useCharacters.ts`: the new field and its updater.
- `src/pages/neverness-to-everness/`: `CharacterCard.tsx`, `N2ePage.tsx`, `completionWeights.ts` and
  a new `arcMatch.ts`.
- `CONTEXT.md`: an Arc (N2E) term.
- No new dependencies.
