# Tasks

## 1. Foundations

- [x] 1.1 Add `COMPACT_ROSTER_MAX_WIDTH = 640` to `src/config/layout.ts` and a shared `useMediaQuery(query)` hook (`src/hooks/useMediaQuery.ts`) that tracks `matchMedia` changes; verify with `useMediaQuery.test.ts` (initial match, change event, listener cleanup)
- [x] 1.2 Make `Modal` close only the topmost open instance on Escape (module-level open-modal stack) so an equipment editor stacked above the card sheet does not close both; verify with a `Modal.test.tsx` case for two stacked modals
- [x] 1.3 Add the card-sheet variant to `Modal` (bottom-anchored, full width, capped height; `variant="sheet"` → `.modal-overlay.is-sheet` / `.modal-content.is-sheet` in `Modal.css`, tokens only; add tokens to `design-tokens.json` if missing and rebuild); verify with a `Modal.test.tsx` class assertion and a `Sheet` story in `Modal.stories.tsx`

## 2. Glance ladder

- [x] 2.1 Add the optional `glance: { order, level, score? }` block to `PriorityViewConfig` and a pure `resolveGlance(entity, rules, order)` in `src/utils/buildPriority.ts` returning the first open rule's `{ label, icon }` or the `Built ✓` marker; verify with `buildPriority.test.ts` cases for first-open, precedence, skipped inapplicable rule, all-closed, and gate icon pass-through
- [x] 2.2 Declare the glance block in all eight `src/pages/{game}/priorityGaps.ts` files with the orders from the `shared-compact-roster` spec (HSR `traces, relics`; ZZZ `skills, coreSkill, discs`; R1999 `resonance, euphoria`; P5X `skills, mindscape, mindscapeCore, revelations`; AE `phase, skills`; N2E `modules, cartridgeScore`; CZN `potential, fragments`; SP `implements, implementSet`), with `score` set to the same function the card's score badge uses; verify with a contract test (`src/components/priority/glanceOrder.test.ts`) asserting every order id names a rule in its config and no order holds `level` or an equipment-presence rule
- [x] 2.3 Add Compact Roster, Glance Ladder, and Card Sheet to `CONTEXT.md`; verify the terms match the spec wording

## 3. Roster tile

- [x] 3.1 Create `src/components/RosterTile.tsx` + `RosterTile.css`: a button showing portrait (`config.resolveImage`), name, `Lv{n}`, the glance ladder with its gate icon (ellipsis, full label in the accessible name), the score grade corner and temper edge when `glance.score` is present, and held / exiting modifiers; no favorite, remove, edit control, or badge; verify with `RosterTile.test.tsx` (content, unscored tile, `Built ✓`, keyboard activation, held dim, no controls)
- [x] 3.2 Add `RosterTile.stories.tsx` covering scored, unscored, gated ladder, built, and held tiles, and list `RosterTile` in the CLAUDE.md L3 table; verify the stories render in `npm run build:storybook`

## 4. View-state hook

- [x] 4.1 Extend `useRosterView` with a `compactTiles` config flag: expose `isCompact` (flag && `useMediaQuery`), sheet state (`sheetEntityId`, `openSheet`, `closeSheet`), and close the sheet when its entity leaves the tracked roster or the viewport leaves compact width; `closeSheet` refreshes that entity's basis exactly once; verify with `useRosterView.test.ts` cases
- [x] 4.2 Branch `openEntity` in compact mode to open the sheet without changing the view, search term, or marks; verify with `useRosterView.test.ts` cases mirroring the `shared-roster` delta scenarios
- [x] 4.3 Add a `cardProps(id, inSheet)` helper returning the shell wiring (`autoEdit`, `onEditCommit` → refresh basis or close sheet, `heldReason`, `isExiting`, `onExitEnd`, `inSheet`); verify with `useRosterView.test.ts` cases for both grid and sheet wiring

## 5. Card in the sheet

- [x] 5.1 Add an `inSheet` prop to `GameCardShell` that starts the card in edit mode at once (no `AUTO_EDIT_DELAY_MS` beat), and have every game card forward the shell wiring props; verify with `GameCardShell.test.tsx` (opens editing immediately; done toggle fires `onEditCommit`) and a story

## 6. Layout

- [x] 6.1 Replace `RosterPageLayout`'s `cards` prop with `entities` + `renderCard(entity, shellProps)` + the hook's card descriptor; render cards above the breakpoint exactly as before; verify the existing `RosterPageLayout.test.tsx` passes after the prop migration
- [x] 6.2 In compact mode, render the three-column tile grid from an optional `tileConfig` (the page's priority config) and host the card sheet (`Modal` sheet variant, `bodyClassName="modal-body card-sheet-body"`) rendering `renderCard(sheetEntity, cardProps(id, true))`, returning focus to the opening tile on close; verify with `RosterPageLayout.test.tsx` cases (tiles at compact width, tile opens sheet in edit mode, Escape closes, remove closes, no tiles without `tileConfig`) and a compact story

## 7. Page migration

- [x] 7.1 Migrate R1999, AE, and SP pages to `renderCard` + `compactTiles` + `tileConfig`; verify their page tests pass
- [x] 7.2 Migrate HSR, ZZZ, and P5X pages, including their equipment editor modals opened from a card in the sheet; verify their page tests pass
- [x] 7.3 Migrate N2E and CZN pages; verify their page tests pass
- [x] 7.4 Migrate the Digimon page to `renderCard` without `compactTiles`; verify its page test passes and it keeps full cards at 390px

## 8. Integration

- [x] 8.1 Add `tests/compact-roster.spec.ts` (Playwright, 390×844 viewport). The e2e suite runs signed out, so, as in `grind-brief.spec.ts`, it checks the signed-out gate plus a layout probe of the real cascade: three equal tile columns, ladder truncation, card columns without the compact class at 1024px, and a bottom-anchored, full-width, scrolling, transform-free sheet. Tile → sheet → Escape is covered by the `RosterPageLayout` and `HsrPage` unit tests. Verify with `npm run test:e2e`
- [x] 8.2 Run `npm run format:check`, `npm run lint`, `npm test`, `npm run build`, and `npx openspec validate --all`; verify all pass
- [x] 8.3 Check the dev server at 390px width across the eight roster games (tile crop, label truncation, sheet scroll, equipment editor stacking); verify by screenshot

## Workflow follow-up

- Archive the change after review and merge.
