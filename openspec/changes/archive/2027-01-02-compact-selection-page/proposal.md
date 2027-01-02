# Proposal

## Why

On a phone the selection page shows nine full cards in a single column, each with a 320px cover, so reaching a game takes several screens of scrolling. Game pages already have a phone-width layout (`shared-compact-roster`); the page used to enter them does not.

## What Changes

- At viewports 640px wide or narrower, each selection section shows compact cover tiles in three equal columns instead of full cards in one column.
- A compact tile shows the cover and the full game name. The developer tag, description, and per-card "Requires Login" badge are not shown.
- Signed-out phone visitors see one page-level sign-in hint in place of the nine badges.
- The hero shrinks to its title, section subtitles are not shown, page padding tightens, and the entrance and hover animations are off at phone width.
- The page no longer exceeds the viewport width on phones. Today the 360px minimum column is wider than the space available.
- Above 640px one thing changes: a section with a single game (Collections today) keeps the normal card width instead of stretching across the row, as `selection-page-layout` already required.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `selection-page-layout`: the 360px column rules now apply only above 640px and use `auto-fill`; new requirements cover the compact grid, tile content, sign-in hint, and reduced page chrome.
- `shared-tracker-modality`: the home-page section requirement defers to `selection-page-layout` for what is visible at phone width.

## Impact

- Code: `src/pages/SelectionPage.tsx` and `src/pages/SelectionPage.css`.
- Tests: `src/pages/SelectionPage.test.tsx`, `tests/selection-page.spec.ts`.
- Docs: the SelectionPage section of `src/styles/components.md`, and the new-game checklist in `CLAUDE.md` (check the cover at tile size).
- No dependency, data, route, or registry changes.
