# Tasks

## 1. Data

- [x] 1.1 Return rescaled part rows from `calculateCompletion` and compute the total in the same loop; verify existing completion tests pass, with exact-match assertions loosened only for the new `parts` field, plus tests for a dropped part and an unset target
- [x] 1.2 Add the required `label` and set it for every part in the eight `completionWeights.ts` files; verify with `tsc -b` and a contract test that labels are non-empty and unique within a game
- [x] 1.3 Add the round-down formatter for points; verify tests for 19.97, 22.22, 37.5, and a full part with floating-point error

## 2. Breakdown

- [x] 2.1 Build the breakdown component with tests and stories; verify a test for every scenario of the points, largest-part, and unset-target requirements
- [x] 2.2 Render it first in the `GameCardShell` edit body, with the open state in the shell; verify tests for collapsed start, `aria-expanded`, keyboard use, no `completion` prop, and no access while the card is collapsed
- [x] 2.3 Verify in a real browser, in the grid and in the card sheet, that expanding does not clip the last edit section
- [x] 2.4 Document the component in `CLAUDE.md` and `src/styles/components.md`, and the `label` field in the Completion entry of `CONTEXT.md`; verify they match the code

## 3. Games

- [x] 3.1 Add a card test per game that its breakdown lists the expected labels; verify all eight pass, and that Digimon shows no breakdown
- [x] 3.2 Describe the breakdown in the wiki; verify against a rendered card

## 4. Integration

- [x] 4.1 Run lint, unit tests, build, e2e, and `npx openspec validate --all`; verify all pass
