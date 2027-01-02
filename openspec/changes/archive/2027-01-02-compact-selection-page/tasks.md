# Tasks

## 1. Page markup

- [x] 1.1 Add unit tests to `src/pages/SelectionPage.test.tsx` for the sign-in hint (one when signed out, none when signed in); verify they fail for the missing hint
- [x] 1.2 Render the hint in `SelectionPage.tsx` between the hero and the first section when there is no session, worded differently from "Requires Login"; hide it by default in `SelectionPage.css`; verify the unit tests pass
- [x] 1.3 Move the inline `minHeight` and `padding` from `<main>` to a `.main-content.selection-content` rule with the same values; verify the computed padding is still 32px at 700px and 1280px wide

## 2. Compact layout

- [x] 2.1 Add phone-width tests to `tests/selection-page.spec.ts` covering the `selection-page-layout` delta: three equal columns at 390px, equal tile width for the single-game section, no horizontal overflow at 360px, full names unclipped at 360px, hidden tag/description/badge/subtitles, visible hint, all eight roster tiles inside 390x844, full cards at 641px, and hint hidden with badges visible at 1024px; verify the phone-layout assertions fail before the CSS exists
- [x] 2.2 Add the `@media (max-width: 640px)` block to `SelectionPage.css`: three-column grid, tighter page padding and section gaps, smaller titles, hidden subtitles, visible hint, and a comment naming `COMPACT_ROSTER_MAX_WIDTH`; verify the grid, chrome, and hint tests pass in Chromium
- [x] 2.3 In the same block, style the compact tile: 4:3 cover area, `object-fit: cover` fallback, small wrapping name, hidden tag/description/badge, no entrance animation or hover lift; verify all of `tests/selection-page.spec.ts` passes in Chromium
- [x] 2.4 View all nine covers in a 390px-wide screenshot and add a phone-width `object-position` for any game whose subject is cropped out; verify each game is recognisable in a final screenshot
- [x] 2.5 Update the SelectionPage section of `src/styles/components.md` with the compact layout and the current class names, and add a cover check at 390px to the new-game checklist in `CLAUDE.md`; verify every class named there exists in the source

## 3. Wide grid

- [x] 3.1 Add tests to `tests/selection-page.spec.ts` for the column count at 700, 900, 1280, and 2560px wide, and for the lone Collections card matching the roster card width; verify the lone-card check fails under `auto-fit`
- [x] 3.2 Switch `.selection-grid` to `auto-fill` and update `src/styles/components.md`; verify the new tests pass

## 4. Integration checks

- [x] 4.1 Compare before and after screenshots at 700px and 1280px wide; verify the only visible difference is the lone Collections card at 1280px
- [x] 4.2 Run `npm run lint`, `npm run format:check`, `npm run test`, `npm run build`, and `npm run test:e2e`; verify all pass, with the e2e server serving this worktree and not another checkout
- [x] 4.3 View the page at 390x844 with a stubbed signed-in session; verify all eight roster tiles are inside the viewport and no hint shows
