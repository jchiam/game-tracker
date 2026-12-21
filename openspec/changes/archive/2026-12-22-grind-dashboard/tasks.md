## 1. Registry brief sources

- [x] 1.1 Add `BriefSource` type and optional lazy `brief` to `Game` in `src/lib/games.ts`
- [x] 1.2 Add `src/pages/<game>/briefSource.ts` for HSR, ZZZ, R1999, P5X, AE, N2E, CZN, SP and wire each `brief: () => import(...)`
- [x] 1.3 Extend `games.test.tsx`: every roster game has a `brief` resolving to its page's Priority config; Digimon has none

## 2. Shared pieces

- [x] 2.1 `GrindBrief`: optional `title` prop, heading id from `useId()`; update tests and story
- [x] 2.2 `useRosterView`: `deepLinkReady` option handling `open` / `view=priority` query params, cleared with replace; unit tests
- [x] 2.3 Pass `deepLinkReady` from all eight roster game pages

## 3. Dashboard

- [x] 3.1 `useGrindDashboard(session)` hook: per-game parallel load, per-game state, `retry(gameId)`; tests (one game failing, retry one game, removed entity excluded, signed out loads nothing)
- [x] 3.2 `src/pages/dashboard/DashboardPage.tsx` + CSS: auth gate (returns to `/dashboard`), per-game sections (loading, error + Retry, nothing to farm, brief), row and All-priorities navigation; responsive to 375px; tests and story
- [x] 3.3 Lazy `/dashboard` route in `App.tsx`; Navbar Dashboard link

## 4. Docs and checks

- [x] 4.1 `CONTEXT.md` Grind Dashboard entry; `CLAUDE.md` L3 table row
- [x] 4.2 Playwright spec: signed-out prompt and no horizontal scroll at 375px (the Navbar link is covered by `Navbar.test.tsx`, since e2e runs signed out)
- [x] 4.3 `npm run format`, `lint`, `test`, `build`, `npx openspec validate --all`
