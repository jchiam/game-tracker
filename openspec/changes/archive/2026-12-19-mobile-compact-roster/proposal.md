# Proposal

## Why

On a phone the roster grid falls to a single column: the mobile grid track is `minmax(240px, 1fr)` and every card carries a fixed 250px portrait header, so a collapsed card is about 400px tall and a phone shows roughly 1.5 cards per screen. On mobile the tracker is used for two things, a quick reference to what to grind and quick updates after growing a unit away from home. Both need the whole roster in view, not one card at a time. The full card shows more up front than either job needs.

## What Changes

- Below a phone-width breakpoint, roster-modality game pages render the Roster view as a **compact tile grid** (three columns) instead of full cards. Above the breakpoint nothing changes. No density preference is stored: the viewport decides.
- A **tile** is read-only. It shows a short portrait crop, the name, the level, one **glance ladder**, the equipment score grade in a corner (games that score equipment), the anodized temper edge, and the gate-item icon when the shown ladder is item-gated. Badges, summary lines, and the favorite, remove, and edit controls are not on the tile.
- The **glance ladder** is the first ladder, in a per-game order, whose Gap Rule is still open. Each game declares its order as a list of its Gap Rule ids: only grindable rungs appear, never dupe-gated ranks or equipment-presence gaps. A tile whose ladders are all closed shows `Built ✓`. Orders:
  - HSR: `traces > relics`
  - ZZZ: `skills > coreSkill > discs`
  - R1999: `resonance > euphoria`
  - P5X: `skills > mindscape > mindscapeCore > revelations`
  - AE: `phase > skills`
  - N2E: `modules > cartridgeScore`
  - CZN: `potential > fragments`
  - SP: `implements > implementSet`
- Tapping a tile opens a **card sheet**: a bottom sheet holding that entity's full roster card, already in edit mode. Closing the sheet is a release point for projection stability, like collapsing a card's edit mode.
- In the compact layout, **opening an entity** from a Priority view row or a Grind Brief row opens the card sheet over the current view. It no longer switches to the Roster view or writes the entity's name into the search field. The desktop behaviour is unchanged.
- Out of scope: the Digimon collection tracker, which keeps its card grid at every width. N2E skill tracking is a separate change: N2E tracks no skills today, so `skills` joins the front of its glance order once that change adds the field and its Gap Rule.

## Capabilities

### New Capabilities

- `shared-compact-roster`: the phone-width roster layout for roster-modality games. Covers the breakpoint, the tile and its contents, the per-game glance order and the first-open-ladder rule, and the card sheet that hosts the full card for editing.

### Modified Capabilities

- `roster-projection-stability`: closing the card sheet joins the per-entity release points.
- `shared-roster`: the view hook's open-entity operation opens the card sheet in the compact layout instead of switching views and setting the search term. The open-entity mark is not used there.
- `shared-build-priority`: activating a Priority view row in the compact layout opens the card sheet over the Priority view. The Grind Brief needs no delta because its rows already open an entity "exactly as" a Priority row does.

## Impact

- `src/components/RosterPageLayout.tsx` / `.css`: compact layout below the breakpoint, the tile grid, and the card sheet host.
- `src/components/GameCardShell.tsx`: the card must work inside the sheet, opening in edit mode, with sheet close acting as the commit.
- New shared tile and sheet components in `src/components/` (with CSS, tests, and stories).
- `src/hooks/useRosterView.ts`: open-entity behaviour in the compact layout and sheet state.
- `src/components/priority/`: per-game glance order next to the Gap Rules, and the first-open-ladder evaluation. All eight `src/pages/{game}/priorityGaps.ts` files gain a glance order.
- All eight roster-modality `{Game}Page.tsx` files: wiring for the sheet's release point.
- Design tokens: possibly a breakpoint/tile-size token, and the sheet's z-index and motion tokens.
- No database, service, or data-pipeline change.
