# Tasks

## 1. Rating

- [x] 1.1 Declare each game's gear once for both the score and the ratings, and move the five scoring adapters onto it; verify all existing scoring tests pass with unchanged scores
- [x] 1.2 Add set places to the configuration of each adapter and the shared assignment of places to slots; verify tests for a spare piece, the same ZZZ suit in both targets, CZN 2+2+2, free slots, empty slots first, slot-bound HSR and P5X sets, and N2E lower rarity
- [x] 1.3 Build the piece rater (grade, per-criterion state, wanted names, gap, farm order); verify a test for every scenario of the grade, judged-criteria, substat, and farm-order requirements
- [x] 1.4 Add a test for each of the five games that the gear match score plus all gaps equals 100, less the share of any missing set target; verify it covers full, partial, and empty loadouts
- [x] 1.5 Add piece grade, gap, and set place to `CONTEXT.md`; verify the terms match the code

## 2. Shared UI

- [x] 2.1 Add the optional tab `header` to `TabbedEditorShell` and `equipHeader` to `EquipmentEditorShell`; verify tests that it sits outside the scrolling body and is absent on the other tab, and that existing anchor and scroll-reset tests pass
- [x] 2.2 Build the gear strip with tests and stories; verify groups, the caption, farm marks, the empty and no-target states, accessible names, and keyboard activation
- [x] 2.3 Build the slot grade and explanation with tests and stories; verify the right, partly right, wrong, and not-judged states, each with text as well as colour
- [x] 2.4 Document both components and the shell props in `CLAUDE.md` and `src/styles/components.md`; verify they match the code

## 3. Games

- [x] 3.1 Add the strip and explanations to the HSR relic editor, grouped Relics and Planar; verify modal tests for grades, a jump, an edit updating a grade, and no target
- [x] 3.2 Add them to the P5X revelation editor, grouped Heavens and Space; verify the same cases, plus Space's two fixed mains
- [x] 3.3 Add them to the ZZZ disc editor; verify the same cases, plus a spare piece
- [x] 3.4 Add them to the CZN fragment editor; verify the same cases, plus a spare piece
- [x] 3.5 Add the grade and explanation, without the strip, to the N2E cartridge editor; verify modal tests for a full match, a lower rarity, and no target
- [x] 3.6 Describe piece grades and farm order in the wiki, including that roll values are not considered; verify against a rendered editor

## 4. Integration

- [x] 4.1 Check the HSR and CZN editors in a real browser at desktop and phone width; verify the strip fits, stays visible when opened at the last slot, and leaves the slots usable
- [x] 4.2 Add an e2e layout test that the strip stays visible when the editor is scrolled to the last slot; verify it passes in all three browsers
- [x] 4.3 Run lint, unit tests, build, e2e, and `npx openspec validate --all`; verify all pass
