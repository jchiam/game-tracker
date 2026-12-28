# Proposal

## Why

Several readouts call a character finished when it is not. In HSR, ZZZ, and CZN, equipping the first-choice Light Cone, W-Engine, or Partner with no relics, discs, or fragments scores 100% S and closes the gear gap. Compact tiles show `Built ✓` for level 1 characters, and Endfield lists a duplicate-gated rank as farmable work. These need fixing before a completion percentage is built on the same data.

## What Changes

- **No gear no longer scores 100%.** In HSR, ZZZ, and CZN, a missing gear score counts as 0 at its full weight when cone, engine, or Partner preferences exist. The first choice alone is worth 25, not 100.
- **Empty gear slots are a gap.** HSR relics, ZZZ discs, CZN fragments, and P5X revelation cards get a gap such as `Relics 4/6`, whether or not a Target Build is set.
- **Gear gaps read gear only.** The relic, disc, and fragment score gaps stop reading the blended score, so an off-build Light Cone no longer shows up as a relic problem, and a preferred Partner no longer hides poor fragments.
- **`Built ✓` means no open gap at all.** When a tile's usual ladders are closed but another gap is open (level, missing equipment), the tile shows that gap.
- **Endfield `Phase` becomes `Potential`.** It is raised by duplicate copies, so its gap rule and tile ladder go, and the card label changes. Stored values are kept.
- **Removing an HSR relic empties the slot at once.** Today the slot keeps a blank relic that still counts as gear until the page reloads.

Visible effect: some characters' scores drop (100 to 25 in the no-gear case), and some characters return to the Priority list.

Not in this change:

- A gap for an off-build Light Cone, W-Engine, Partner, Motive, or weapon. The card's match badge still shows it.
- The 65% ceiling on a gear score whose Target Build has no set.
- The completion percentage (`add-completion-percent`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `hsr-build-scoring`: a missing relic score counts as 0 instead of handing its weight to the Light Cone.
- `zzz-build-scoring`: the same for discs and the W-Engine.
- `czn-build-scoring`: the same for fragments and the Partner.
- `hsr-character-detail`: removing a relic empties its slot at once.
- `ae-operator-detail`: the phase field is named Potential.
- `shared-build-priority`: gear slot gaps are added, score gaps read the gear score alone, and AE Potential is excluded as duplicate-gated.
- `shared-compact-roster`: `Built ✓` requires no open gap, and four glance orders gain a slot ladder while AE's loses `phase`.

## Impact

- **Scoring**: `src/utils/buildScore.ts`, `zzzBuildScore.ts`, `cznBuildScore.ts`.
- **Gaps and tiles**: `src/utils/buildPriority.ts` (`resolveGlance`) and `priorityGaps.ts` for HSR, ZZZ, CZN, P5X, and AE. The Priority view, Grind Brief, and Grind Dashboard follow from these.
- **HSR hook**: `src/hooks/honkai-star-rail/useCharacters.ts` (`removeRelicData`).
- **Endfield**: the label in `OperatorCard.tsx`. The `phase` property and database column stay.
- **Docs**: `CONTEXT.md` (Gap Rule, Glance Ladder).
- No migration, service, or RPC change.
