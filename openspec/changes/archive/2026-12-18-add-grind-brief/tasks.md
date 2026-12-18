# Tasks

## 1. Gap Kind in the derivation

- [x] 1.1 Add `GapKind` (`'finite' | 'rng' | 'blocked'`) and optional `kind?: (entity) => GapKind` to `GapRule` in `src/utils/buildPriority.ts`; add `kind` to `PriorityGap`, resolved in `buildPriority` as declared kind, else `blocked` when the rule returns an icon, else `finite` (design D1). Verify with new cases in `src/utils/buildPriority.test.ts` for all three resolution steps.
- [x] 1.2 Set `kind: () => 'rng'` in `scoreGap`; add `equipGap(id, label, equipped)` with `kind: () => 'blocked'`; leave `levelGap` and `flagGap` without a kind (design D2). Verify with helper tests in `buildPriority.test.ts` asserting each helper's resolved kind.
- [x] 1.3 Verify the Priority view is unchanged: existing `buildPriority.test.ts` ordering/grouping tests and `PriorityView.test.tsx` pass without edits to their expectations. One exact-shape assertion on `gaps` gains the new `kind` field; no ordering or grouping expectation changes.
- [x] 1.4 Add Gap Kind to `CONTEXT.md` (new term; extend the Gap Rule entry with `kind` and `equipGap`). Verify the entry names all three kinds and the icon-implies-blocked rule.

## 2. Per-game rule tables

- [x] 2.1 Move every "nothing equipped" rule from `flagGap` to `equipGap` in the eight `src/pages/{game}/priorityGaps.ts` files (HSR `lightCone`; ZZZ `wEngine`; CZN `partner`; R1999 `psychube`; AE `weapon`; SP `motive`; N2E `arc`, `cartridge`). Verify `npm run lint` and the existing per-game `priorityGaps.test.ts` suites pass.
- [x] 2.2 Add kind assertions to each game's `priorityGaps.test.ts`: every rule's resolved kind, including ZZZ `skills` and P5X `skills` / `mindscape` as `blocked` at the gated rung and `finite` elsewhere. Verify the eight suites pass. Kinds are resolved through an exported `gapKind(rule, entity)`, the same function `buildPriority` uses.
- [x] 2.3 Declare `kind: () => 'rng'` on the Silver Palace `implementSet` rule (arrived with `main` after this change was planned) and leave `implements` to resolve `finite`. Verify the SP kind table in `src/pages/silver-palace/priorityGaps.test.ts` lists both.

## 3. Brief derivation

- [x] 3.1 Add `buildGrindBrief(groups, limit = 3)` to `src/utils/buildPriority.ts` (design D3): drop blocked gaps, drop rows left with none, order by tier, finite-before-rng-only, farmable count ascending, favorites, name; take `limit`. Verify with tests in `buildPriority.test.ts` covering each scenario of the `shared-grind-brief` ordering, farmable-only, and top-three requirements.

## 4. GrindBrief component

- [x] 4.1 Create `src/components/priority/GrindBrief.tsx` and `GrindBrief.css` (design D4, D7): props `config`, `parties`, `entities`, `onOpenEntity`, `onOpenPriority`; returns `null` with no rows; each row a keyboard-activatable button with face, name, tier badge, farmable `StatChip`s; a Priority control. Token-only CSS, no `transition: all`, reuse existing priority/tier rules. Verify with `GrindBrief.test.tsx`: row content, blocked chip omitted, null on no parties / nothing farmable, row click calls `onOpenEntity`, Priority control calls `onOpenPriority`.
- [x] 4.2 Add `GrindBrief.stories.tsx` with Controls and `fn()` callbacks: three rows, fewer than three, mixed finite/rng, gate-icon entity excluded. Verify it renders in `npm run storybook` at desktop and mobile widths.
- [x] 4.3 Add `GrindBrief` to the L3 Shared Components table in `CLAUDE.md` and a Grind Brief term to `CONTEXT.md`. Verify both entries exist and name the hide rules.

## 5. Layout slot

- [x] 5.1 Add optional `brief?: ReactNode` to `RosterPageLayout`, rendered between the toolbar and the roster grid only on the roster view when signed in, loaded without error, `hasTracked`, search empty, and no active filter (design D4, D5). Verify with new cases in `RosterPageLayout.test.tsx` for each hide condition and for the visible case.
- [x] 5.2 Update the `RosterPageLayout` story to pass a brief. Verify it renders above the cards.

## 6. Page wiring

- [x] 6.1 Pass `<GrindBrief>` as `brief` from the eight roster-modality pages, using the page's existing priority config, parties, tracked array, `openEntity`, and a view switch to the third view; pass `undefined` while parties are loading or failed. Verify each page test (`{Game}Page.test.tsx`) asserts the brief renders with tiered-party fixtures and is absent with no parties.
- [x] 6.2 Confirm the Digimon page passes no brief. Verify its page test asserts none is rendered.

## 7. Integration checks

- [x] 7.1 Add `tests/grind-brief.spec.ts`. The e2e suite runs signed out and the roster is auth-gated, so it covers what a browser can reach: no brief signed out on all eight roster games and on Digimon, and a real-cascade layout probe (injected `GrindBrief` markup, the `roster-filter-editor.spec.ts` pattern) asserting three rows on one line above the grid at 1280px and a stacked, non-overflowing strip at 375px. The row-activation / search-hides / search-cleared-restores flow is verified by the page tests (6.1) and the layout tests (5.1), which can supply a session and parties. Verify `npm run test:e2e` passes.
- [x] 7.2 Run `npm run lint && npm run format:check && npm test && npm run build` and `npx openspec validate --all`. Verify all pass.

## Workflow follow-up

- Settle the strip heading text (design Open Questions) before merge.
- Archive the change after review.
