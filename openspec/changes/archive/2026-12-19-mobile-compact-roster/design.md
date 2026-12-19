# Design

## Context

See proposal.md for the motivation. The current state that shapes this design:

- `RosterPageLayout` receives the roster as `cards: ReactNode`, which each page has already mapped. The layout cannot render one entity on its own, and a sheet needs exactly that.
- Each page passes per-card wiring for projection stability: `autoEdit={projection.shouldAutoEdit(id)}`, `onEditCommit={() => projection.refreshBasis(id)}`, and `heldReason`, all forwarded to `GameCardShell`.
- Each roster-modality game already has a `PriorityViewConfig` in `src/pages/{game}/priorityGaps.ts`. It holds `resolveImage` (face crops for CZN, trimmed art for ZZZ) and `rules`, the Gap Rules. A rule's `label` already formats its current value ("Resonance 7/10", "Core C", "Relics B"), and `icon` already returns the gate item.
- `GrindBrief.css` and `PriorityView.css` already switch layout at `max-width: 640px`.
- `Modal` already provides the overlay, close button, and Escape handling.

## Goals / Non-Goals

**Goals:**

- Derive tiles from configuration that already exists. Each game adds one glance block next to its Gap Rules, with no new tile component per game.
- Show the same card component in the sheet as in the desktop grid, so the edit surface does not split in two.
- Keep one implementation of the projection-stability wiring for the sheet.

**Non-Goals:**

- No change to the card's content, edit sections, or equipment editors.
- No mobile redesign of the Lineups or Priority views, the filter editor, or the add modal.
- No stored density preference.

## Decisions

### 1. The viewport decides, through a shared `useMediaQuery` hook

The compact flag comes from `matchMedia('(max-width: 640px)')` through a new shared hook. The 640px value lives once in `src/config/` and matches the existing 640px media queries.

- _Alternative: CSS only._ Render both cards and tiles and hide one of them. Rejected: it mounts every card twice, which means twice the image loads and twice the layout measurement, and `openEntity` must behave differently in compact mode, which CSS cannot express.
- _Alternative: a user toggle._ Rejected in discussion. One layout per device is enough, and a toggle adds a preference to persist.

### 2. The layout renders entities through `renderCard` instead of receiving `cards`

`RosterPageLayout` takes the filtered entities and `renderCard(entity, shellProps)`. Above the breakpoint it maps entities to cards, as pages do today. In compact mode it maps them to tiles, and it renders `renderCard(sheetEntity, …)` inside the sheet. `shellProps` carries the projection wiring (`autoEdit`, `onEditCommit`, `heldReason`, exit props) plus a sheet flag. Each game card forwards these props to `GameCardShell`, so pages stop hand-writing the wiring.

- _Alternative: pages pass both `cards` and a separate `sheetCard`._ Rejected: all eight pages would duplicate card construction and projection wiring for a second call site.

### 3. Tiles come from the priority config plus a glance block

`PriorityViewConfig` gains:

```
glance: {
  order: string[];            // Gap Rule ids, e.g. ['skills', 'mindscape', 'mindscapeCore', 'revelations']
  level: (e) => number;       // the tile's Lv value
  score?: (e) => number;      // grade corner + temper edge; omitted for R1999 / AE / SP
}
```

A shared pure function resolves the glance ladder. It takes the rules in `order`, picks the first whose `isOpen(e)` is true, and returns `{ label, icon }`; if none is open it returns `Built ✓`. Unit tests cover it once. Because the ladder reuses the rule's `label` and `icon`, the tile, the Brief, and the Priority view share one vocabulary. Tile portraits use `config.resolveImage`, the face-oriented crops the Priority rows already use, so no new image transform is needed.

A test asserts that every id in `order` names a rule in the same config, so a misspelled id fails in CI instead of being skipped without a warning. The test also asserts that no `order` contains `level` or an `equipGap` rule.

- _Alternative: an explicit `glance` slot on each game card (option 1 from discussion)._ Superseded by the first-open-ladder rule, which needs Gap Rule `isOpen` anyway. Per-game JSX would duplicate the rules' labels.
- _Alternative: score from the `scoreGap` rule._ Rejected: a rule exposes only `isOpen` and `label`, not the numeric score the temper edge needs. The card already computes the same score function, so the glance block references it directly.

### 4. The sheet is a `Modal` variant

The card sheet is the base `Modal` with a sheet modifier: anchored to the bottom, full width, capped height, and scrolling its body. Overlay, close button, and Escape come from the base `Modal`. The sheet passes `bodyClassName="modal-body card-sheet-body"`, following the modal body convention.

- _Alternative: a standalone `BottomSheet` component._ Rejected: it would re-implement overlay, Escape, and focus handling that `Modal` already owns.

### 5. The card opens in edit mode at once, and its commit closes the sheet

`GameCardShell` gains a sheet flag. It starts in edit mode with no `AUTO_EDIT_DELAY_MS` beat, because there is no collapsed state to see first. Its `onEditCommit` closes the sheet. The sheet's close path (close button, backdrop, Escape, edit toggle) runs `projection.refreshBasis(id)` exactly once, in the view hook's `closeSheet` (the layout passes it to the sheet as `onClose`, and the in-sheet card's `onEditCommit` is the same function), which makes it the single sheet release point the spec requires.

### 6. Sheet state lives in `useRosterView`

The hook owns the sheet's entity id (`sheetId`), `openSheet(id)`, and `closeSheet()`, and exposes the resolved `sheetEntity`. It reads the compact flag and branches `openEntity`. In compact mode it calls `openSheet(id)` and leaves the view, the search term, and the marks alone. Otherwise it behaves as today. A sheet whose entity leaves the tracked roster (removed from inside the sheet) closes itself, because the entity lookup returns nothing.

### 7. Held tiles dim, and the tag stays on the card

The tile reads the same `heldReason(id)` and applies a dimmed modifier. At about 115px wide there is no room for the ghost-tag text, so the full card in the sheet keeps the tag. The exit animation applies to tiles through the same `isExiting` / `completeExit` props.

## Risks / Trade-offs

- [Long rule labels on a ~115px tile ("Inner Mindscape", "Resonance 7/10")] → The tile gives the ladder its own line with ellipsis, and the full label goes in the tile's accessible name. If truncation hides the value in practice, add an optional short-label function to the glance block later. No spec change is needed.
- [Escape with an equipment editor open above the sheet could close both] → Escape must close only the topmost modal. Check this when stacking; if `Modal` handles it per instance, add a topmost guard there, which also helps the desktop equipment editors.
- [Switching the `cards` prop to `renderCard` touches all nine pages, Digimon included] → Do it mechanically in one task, with each page's existing tests as the safety net. Digimon passes `renderCard` and never enters compact mode.
- [Rotating a phone across 640px while the sheet is open] → On leaving compact mode the sheet closes through its normal release path, so no basis is left stale.
- [Brief/Priority rows used to land on a searched roster; on mobile they no longer do] → This is intended: the sheet is faster. Desktop behaviour is unchanged.

## Migration Plan

Front-end only: no schema, service, or pipeline change. Ship in one PR. Roll back by reverting it.

## Open Questions

- Tile portrait height and crop for full-body art (ZZZ, SP): adjust visually during implementation. This does not affect the specs.
