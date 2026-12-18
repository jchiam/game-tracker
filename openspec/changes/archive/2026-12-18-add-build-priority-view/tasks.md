# Tasks

## 1. Derivation core

- [x] 1.1 Add `src/utils/buildPriority.ts` with the `GapRule` type, the tier rank order (`S+`, `S`, `A`, `B`, untiered), and the pure function that maps `(parties, tracked, rules)` to tier groups of ranked rows (open gaps, source party names); verify `npm test` passes a new `buildPriority.test.ts`
- [x] 1.2 Cover in `buildPriority.test.ts`: best tier wins, untiered party is lowest, entity in no party omitted, stale party member ignored, zero-gap entity hidden, empty tier group omitted, ordering by gap count then favorite then name, continuous rank numbers, source parties limited to the best tier; verify every scenario in `specs/shared-build-priority/spec.md` for tier, membership, and ordering has a matching test
- [x] 1.3 Add the glossary entries Build Priority, Priority Tier, and Gap Rule to `CONTEXT.md`; verify each term used in `buildPriority.ts` is defined there

## 2. Third view on the shared layout

- [x] 2.1 Widen the view type in `src/hooks/useRosterView.ts` to include the third view; verify `useRosterView.test.ts` gains a case that returning from the third view to the roster refreshes all bases, and existing cases pass
- [x] 2.2 Add optional `thirdView` / `thirdViewLabel` to `src/components/RosterPageLayout.tsx`, rendering the third tab only when both are given and hiding the roster controls while it is active; verify new layout tests cover third tab rendered, third view replaces the grid, and two-view pages unchanged
- [x] 2.3 Add a three-view story to the `RosterPageLayout` stories; verify `npm run build:storybook` succeeds

## 3. Shared Priority view

- [x] 3.1 Add `src/components/priority/PriorityView.tsx` and `PriorityView.css` (tokens only, no hue literals): tier group headings, ranked rows as buttons with face, name, gap chips via `StatChip`, source party names; verify a component test renders rows in the order the core returns
- [x] 3.2 Add the state ladder (auth loading, loading, error with retry, signed out, no parties, nothing left to build) using `LoadingState`, `ErrorState`, `AuthGate`, and `.empty-state`; verify a test per state, including that retry on a parties failure reloads parties
- [x] 3.3 Wire row activation to switch to the roster view and set the search term to the entity name; verify a test asserts both callbacks fire and no update callback exists on the component's props
- [x] 3.4 Add `PriorityView.stories.tsx` with populated, empty, loading, and error variants and interactive controls; verify the stories render in `npm run storybook`
- [x] 3.5 Add `PriorityView` to the shared-component table in `CLAUDE.md`; verify the row names its stylesheet and purpose

## 4. Per-game gap rules and page wiring

- [x] 4.1 HSR: add `src/pages/honkai-star-rail/priorityGaps.ts` (level, traces, Light Cone equipped, Light Cone level, relic score) and pass the Priority view from `HsrPage.tsx`; verify `priorityGaps.test.ts` asserts a maxed character at superimposition 1 has zero gaps and a level-70 character has an open level gap
- [x] 4.2 ZZZ: add gap rules (level, core skill, skill progress with the Hamster Cage Pass icon, W-Engine equipped, W-Engine level, disc score) and wire `ZzzPage.tsx`; verify the test asserts mindscape 0 and W-Engine phase 1 open no gap
- [x] 4.3 P5X: add gap rules (level against `p5xLevelCap`, skill progress and mindscape progress with their gate icons, Mindscape Core only when `hasMindscapeCore`, weapon level, revelation score) and wire `P5xPage.tsx`; verify the test asserts a thief without a Mindscape Core has no core gap and the level gap follows the raised cap
- [x] 4.4 CZN: add gap rules (level, potential, Partner equipped, Partner level, fragment score) and wire `CznPage.tsx`; verify the test asserts ego and Partner ego open no gap
- [x] 4.5 N2E: add gap rules (level, modules, arc equipped, arc level, cartridge equipped, cartridge level, cartridge score) and wire `N2ePage.tsx`; verify the test asserts awakening and arc tier open no gap
- [x] 4.6 R1999: add gap rules (level, resonance, euphoria where the arcanist has it, psychube equipped, psychube level) and wire `Reverse1999Page.tsx`; verify the test asserts portrait and psychube amplification open no gap
- [x] 4.7 AE: add gap rules (level, phase, skills, weapon equipped, weapon level) and wire `ArknightsEndfieldPage.tsx`; verify the test asserts an operator with no weapon has one weapon gap, not two
- [x] 4.8 SP: add gap rules (level, Motive equipped, Motive level) and wire `SpPage.tsx`; verify the test asserts psyche and Motive rank open no gap
- [x] 4.9 For every game, take caps and rung maxima from the constants the card already uses rather than new literals; verify a search of the eight `priorityGaps.ts` files finds no cap number that duplicates a card constant
- [x] 4.10 Extend each of the eight page tests with one case: selecting the Priority tab renders the view; verify `npm test` passes

## 5. Integration checks

- [x] 5.1 Confirm the Digimon page still shows two tabs; verify its page test asserts no Priority tab
- [x] 5.2 Add a Playwright check that every roster game offers Priority as the third tab, that it replaces the grid, and that Digimon has none (the e2e suite runs signed out, so row activation is asserted in the eight page unit tests of 4.10 instead); verify `npm run test:e2e` passes
- [x] 5.3 Run `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, and `npx openspec validate --all`; verify all pass

## 6. Auto-edit on open

- [x] 6.1 Add `autoEdit` to `GameCardShell`: stay collapsed for `AUTO_EDIT_DELAY_MS`, then enter edit mode; verify shell tests cover collapsed-then-expanded, late flag, withdrawn flag, and manual collapse not reopening
- [x] 6.2 Add `openEntity` and `projection.shouldAutoEdit` to `useRosterView`, dropping the target on a search edit or on leaving the roster view; verify hook tests cover all three
- [x] 6.3 Pass `autoEdit` through the eight game cards and wire the eight pages to `openEntity`; verify each page test asserts the opened card is collapsed first and then in edit mode

## Workflow follow-up

- Decide the score grade that closes the score gap (design.md Open Questions) after using the view.
- Archive the change once implementation is verified.
