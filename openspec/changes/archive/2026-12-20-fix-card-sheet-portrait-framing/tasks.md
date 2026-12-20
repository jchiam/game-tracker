# Tasks

## 1. Failing probe for in-sheet header framing

- [x] 1.1 In `tests/compact-roster.spec.ts`, add a test that injects card-sheet markup on `/honkai-star-rail` at `PHONE` width (390px), with a `.game-card.in-sheet` holding a `.game-card-header` inside `.card-sheet-body`. It asserts that the header's height is 0.75 × its width (±1px). Add a second assertion that a bare `.game-card` header outside the sheet, injected into `.roster-grid` at `DESKTOP` width, stays 250px tall. Verify: `npx playwright test tests/compact-roster.spec.ts` fails on the sheet assertion (header 200px, from the leaking HSR rule) before section 2.

## 2. Shared in-sheet header ratio and HSR leak removal

- [x] 2.1 In `src/styles/card.css`, beside the "Card-sheet remove" rules, add `.game-card.in-sheet .game-card-header { height: auto; aspect-ratio: 4 / 3; }`, with a comment that points to the `shared-compact-roster` framing requirement. Verify: the 1.1 probe passes.
- [x] 2.2 In `src/pages/honkai-star-rail/components/CharacterCard.css`, delete `.game-card-header { height: 200px; }` from the `@media (max-width: 480px)` block. Keep the block's other rules. Verify: `grep -rn "game-card-header" src/pages/*/components/*.css` shows no bare height rule, and the 1.1 probe still passes.
- [x] 2.3 Update the `InSheet` story in `src/components/GameCardShell.stories.tsx` so it renders at phone width (a mobile viewport parameter, or a wrapper about 390px wide). The story should show the 4:3 header with a close-up portrait. Verify: `npm run build:storybook` succeeds, and the story's header is 4:3.

## 3. Verification

- [x] 3.1 Run `npm run lint`, `npm run format:check`, `npm test` and `npm run test:e2e`. Verify: all four pass.
- [x] 3.2 Run `npm run dev` with a signed-in session at a 390px viewport. Open the card sheet for HSR Acheron, AE Ardelia, ZZZ Zhao, SP Gratia and one R1999 Arcanist, and check each face. Verify: eyes and mouth are in frame for all five, and the grid card at desktop width looks unchanged.
